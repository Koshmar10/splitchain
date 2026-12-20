// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {AssetNFT} from "../src/AssetNFT.sol";
import {FractionVault} from "../src/FractionVault.sol";
import {FractionToken} from "../src/FractionToken.sol";
import {IFractionVault} from "../src/interfaces/IFractionVault.sol";

contract ReentrantSeller {
    FractionVault public vault;
    bool public tried;
    bool public reentrySucceeded;
    bytes public reentryError;

    function attack(FractionVault v) external {
        vault = v;
        v.withdraw();
    }

    receive() external payable {
        if (tried) return;
        tried = true;
        (bool ok, bytes memory err) = address(vault).call(abi.encodeWithSignature("withdraw()"));
        reentrySucceeded = ok;
        reentryError = err;
    }
}

contract RejectingSeller {
    receive() external payable {
        revert();
    }

    function pull(FractionVault v) external {
        v.withdraw();
    }
}

contract FractionVaultTest is Test {
    FractionVault public vault;
    FractionToken public token;
    AssetNFT public nft;

    address seller = makeAddr("seller");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address carol = makeAddr("carol");

    uint256 constant N = 10;
    uint256 constant PRICE = 0.1 ether;
    uint256 constant RESERVE = 1.2 ether;

    function setUp() public {
        nft = new AssetNFT(); // contractul de test e owner, deci poate face mint
        vault = _newVault(seller, N, RESERVE);
        token = vault.fractionToken();
        deal(alice, 10 ether);
        deal(bob, 10 ether);
        deal(carol, 10 ether);
    }

    function _newVault(address _seller, uint256 total, uint256 reserve) internal returns (FractionVault v) {
        v = new FractionVault(
            _seller, address(nft), nft.nextTokenId(), total, PRICE, reserve, "Apartment Fractions", "APT"
        );
        nft.mint(address(v), "ipfs://apartment");
    }

    function _buyout(address who) internal {
        vm.prank(who);
        vault.buyout{value: RESERVE}();
    }

    function _buy(address buyer, uint256 amount) internal {
        vm.prank(buyer);
        vault.buyFractions{value: amount * PRICE}(amount);
    }

    function test_InitialState() public view {
        assertEq(vault.fractionsSold(), 0);
        assertEq(vault.availableFractions(), N);
        assertEq(vault.sellerProceeds(), 0);
        assertEq(uint256(vault.status()), uint256(IFractionVault.Status.Open));
    }

    function test_BuyFractions() public {
        _buy(alice, 3);

        assertEq(token.balanceOf(alice), 3);
        assertEq(token.totalSupply(), 3);
        assertEq(vault.fractionsSold(), 3);
        assertEq(vault.availableFractions(), N - 3);
        assertEq(vault.sellerProceeds(), 3 * PRICE);
        assertEq(address(vault).balance, 3 * PRICE);
        assertEq(alice.balance, 10 ether - 3 * PRICE);
        assertEq(uint256(vault.status()), uint256(IFractionVault.Status.Open));
    }

    function test_BuyFractions_EmitsFractionsBought() public {
        _buy(alice, 2);

        vm.expectEmit(address(vault));
        emit FractionVault.FractionsBought(bob, 3, 3 * PRICE, 5);
        _buy(bob, 3);
    }

    function test_BuyFractions_LastFractionMarksSoldOut() public {
        _buy(alice, 4);
        _buy(bob, 6);

        assertEq(vault.fractionsSold(), N);
        assertEq(vault.availableFractions(), 0);
        assertEq(vault.sellerProceeds(), N * PRICE);
        assertEq(uint256(vault.status()), uint256(IFractionVault.Status.SoldOut));
    }

    function test_BuyFractions_RevertWhen_Overbuy() public {
        _buy(alice, 8);

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.NotEnoughFractions.selector, 3, 2));
        vault.buyFractions{value: 3 * PRICE}(3);
    }

    function test_BuyFractions_RevertWhen_PaymentTooLow() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.WrongPayment.selector, 2 * PRICE, 2 * PRICE - 1));
        vault.buyFractions{value: 2 * PRICE - 1}(2);
    }

    function test_BuyFractions_RevertWhen_PaymentTooHigh() public {
        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.WrongPayment.selector, 2 * PRICE, 3 * PRICE));
        vault.buyFractions{value: 3 * PRICE}(2);
    }

    function test_BuyFractions_RevertWhen_ZeroAmount() public {
        vm.prank(alice);
        vm.expectRevert(FractionVault.ZeroAmount.selector);
        vault.buyFractions(0);
    }

    function test_BuyFractions_RevertWhen_SoldOut() public {
        _buy(alice, N);

        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.ListingNotOpen.selector, IFractionVault.Status.SoldOut));
        vault.buyFractions{value: PRICE}(1);
    }

    function test_GetHolding() public {
        _buy(alice, 3);

        // 3 * 1.2 ether / 10 = 0.36 ether
        (uint256 fractions, uint256 redeemValue) = vault.getHolding(alice);
        assertEq(fractions, 3);
        assertEq(redeemValue, 0.36 ether);

        (fractions, redeemValue) = vault.getHolding(bob);
        assertEq(fractions, 0);
        assertEq(redeemValue, 0);
    }

    function test_BuyFractions_RevertKeepsStateUnchanged() public {
        _buy(alice, 5);

        vm.prank(bob);
        vm.expectRevert();
        vault.buyFractions{value: PRICE}(2);

        assertEq(vault.fractionsSold(), 5);
        assertEq(vault.sellerProceeds(), 5 * PRICE);
        assertEq(token.balanceOf(bob), 0);
        assertEq(bob.balance, 10 ether);
    }

    function test_Buyout_WhenOpen() public {
        _buy(alice, 3);
        _buyout(bob);

        assertEq(uint256(vault.status()), uint256(IFractionVault.Status.BoughtOut));
        assertEq(nft.ownerOf(0), bob);
        // 3 * 0.1 + 7 * 1.2 / 10
        assertEq(vault.sellerProceeds(), 1.14 ether);
        assertEq(address(vault).balance, 1.5 ether);
        assertEq(bob.balance, 8.8 ether);
    }

    function test_Buyout_EmitsBuyoutCompleted() public {
        _buy(alice, 3);

        vm.expectEmit(address(vault));
        emit FractionVault.BuyoutCompleted(bob, 1.2 ether, 0.84 ether);
        _buyout(bob);
    }

    function test_Buyout_NoFractionsSold() public {
        _buyout(bob);

        assertEq(vault.sellerProceeds(), 1.2 ether);
    }

    function test_Buyout_AfterSoldOut() public {
        _buy(alice, 4);
        _buy(bob, 6);
        _buyout(carol);

        assertEq(vault.sellerProceeds(), 1 ether);
        assertEq(uint256(vault.status()), uint256(IFractionVault.Status.BoughtOut));
        assertEq(nft.ownerOf(0), carol);
    }

    function test_Buyout_RevertWhen_AlreadyBoughtOut() public {
        _buyout(bob);

        vm.prank(carol);
        vm.expectRevert(FractionVault.AlreadyBoughtOut.selector);
        vault.buyout{value: RESERVE}();
    }

    function test_Buyout_RevertWhen_PaymentTooLow() public {
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.WrongPayment.selector, RESERVE, RESERVE - 1));
        vault.buyout{value: RESERVE - 1}();
    }

    function test_Buyout_RevertWhen_PaymentTooHigh() public {
        vm.prank(bob);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.WrongPayment.selector, RESERVE, RESERVE + 1));
        vault.buyout{value: RESERVE + 1}();
    }

    function test_BuyFractions_RevertWhen_BoughtOut() public {
        _buyout(bob);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.ListingNotOpen.selector, IFractionVault.Status.BoughtOut));
        vault.buyFractions{value: PRICE}(1);
    }

    function test_Redeem() public {
        _buy(alice, 3);
        _buy(bob, 2);
        _buyout(carol);
        uint256 aliceBefore = alice.balance;
        uint256 vaultBefore = address(vault).balance;

        vm.prank(alice);
        vault.redeem();

        // 3 * 1.2 ether / 10
        assertEq(alice.balance, aliceBefore + 0.36 ether);
        assertEq(token.balanceOf(alice), 0);
        assertEq(token.totalSupply(), 2);
        assertEq(address(vault).balance, vaultBefore - 0.36 ether);
    }

    function test_Redeem_EmitsRedeemed() public {
        _buy(alice, 3);
        _buyout(carol);

        vm.expectEmit(address(vault));
        emit FractionVault.Redeemed(alice, 3, 0.36 ether);
        vm.prank(alice);
        vault.redeem();
    }

    function test_Redeem_RevertWhen_BeforeBuyout() public {
        _buy(alice, 3);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.NotBoughtOut.selector, IFractionVault.Status.Open));
        vault.redeem();
    }

    function test_Redeem_RevertWhen_SoldOutNotBoughtOut() public {
        _buy(alice, N);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.NotBoughtOut.selector, IFractionVault.Status.SoldOut));
        vault.redeem();
    }

    function test_Redeem_RevertWhen_Twice() public {
        _buy(alice, 3);
        _buyout(carol);

        vm.startPrank(alice);
        vault.redeem();
        vm.expectRevert(FractionVault.NothingToRedeem.selector);
        vault.redeem();
        vm.stopPrank();
    }

    function test_Redeem_AfterTransfer() public {
        _buy(alice, 3);
        vm.prank(alice);
        token.transfer(bob, 1);
        _buyout(carol);
        uint256 aliceBefore = alice.balance;
        uint256 bobBefore = bob.balance;

        vm.prank(alice);
        vault.redeem();
        vm.prank(bob);
        vault.redeem();

        assertEq(alice.balance - aliceBefore, 0.24 ether);
        assertEq(bob.balance - bobBefore, 0.12 ether);
    }

    function test_Withdraw_SaleProceedsBeforeBuyout() public {
        _buy(alice, 3);

        vm.expectEmit(address(vault));
        emit FractionVault.Withdrawn(seller, 0.3 ether);
        vm.prank(seller);
        vault.withdraw();

        assertEq(seller.balance, 0.3 ether);
        assertEq(vault.sellerProceeds(), 0);
        assertEq(address(vault).balance, 0);
    }

    function test_Withdraw_AfterBuyout() public {
        _buy(alice, 3);
        _buyout(bob);

        vm.prank(seller);
        vault.withdraw();

        assertEq(seller.balance, 1.14 ether);
        assertEq(address(vault).balance, 0.36 ether);
    }

    function test_Withdraw_RevertWhen_NotSeller() public {
        _buy(alice, 3);

        vm.prank(alice);
        vm.expectRevert(abi.encodeWithSelector(FractionVault.NotSeller.selector, alice));
        vault.withdraw();
    }

    function test_Withdraw_RevertWhen_Twice() public {
        _buy(alice, 3);

        vm.startPrank(seller);
        vault.withdraw();
        vm.expectRevert(FractionVault.NothingToWithdraw.selector);
        vault.withdraw();
        vm.stopPrank();
    }

    function test_Withdraw_ReentrancyBlocked() public {
        ReentrantSeller attacker = new ReentrantSeller();
        FractionVault v = _newVault(address(attacker), N, RESERVE);
        vm.prank(alice);
        v.buyFractions{value: 3 * PRICE}(3);

        attacker.attack(v);

        // fără guard ar fi NothingToWithdraw; selectorul arată că a oprit-o nonReentrant
        assertFalse(attacker.reentrySucceeded());
        assertEq(bytes4(attacker.reentryError()), ReentrancyGuard.ReentrancyGuardReentrantCall.selector);
        assertEq(address(attacker).balance, 0.3 ether);
        assertEq(v.sellerProceeds(), 0);
        assertEq(address(v).balance, 0);
    }

    function test_Withdraw_RevertWhen_TransferFailed() public {
        RejectingSeller rejecting = new RejectingSeller();
        FractionVault v = _newVault(address(rejecting), N, RESERVE);
        vm.prank(alice);
        v.buyFractions{value: 3 * PRICE}(3);

        vm.expectRevert(FractionVault.TransferFailed.selector);
        rejecting.pull(v);

        assertEq(v.sellerProceeds(), 3 * PRICE);
        assertEq(address(v).balance, 3 * PRICE);
    }

    function test_FullFlow_RoundingDust() public {
        uint256 reserve = 1 ether + 1;
        FractionVault v = _newVault(seller, 3, reserve);
        FractionToken t = v.fractionToken();

        vm.prank(alice);
        v.buyFractions{value: PRICE}(1);
        vm.prank(bob);
        v.buyFractions{value: PRICE}(1);
        vm.prank(carol);
        v.buyout{value: reserve}();

        vm.prank(seller);
        v.withdraw();
        vm.prank(alice);
        v.redeem();
        vm.prank(bob);
        v.redeem();

        assertEq(alice.balance, 10 ether - PRICE + 333333333333333333);
        assertEq(bob.balance, 10 ether - PRICE + 333333333333333333);
        assertEq(seller.balance, 2 * PRICE + 333333333333333334);
        assertEq(t.totalSupply(), 0);
        assertEq(address(v).balance, 1);
    }

    function testFuzz_Solvency(uint256 a, uint256 b, uint256 reserve) public {
        a = bound(a, 0, 10);
        b = bound(b, 0, 10 - a);
        reserve = bound(reserve, 1, 1000 ether);
        FractionVault v = _newVault(seller, N, reserve);
        FractionToken t = v.fractionToken();

        if (a > 0) {
            vm.prank(alice);
            v.buyFractions{value: a * PRICE}(a);
        }
        if (b > 0) {
            vm.prank(bob);
            v.buyFractions{value: b * PRICE}(b);
        }
        deal(carol, reserve);
        vm.prank(carol);
        v.buyout{value: reserve}();

        if (v.sellerProceeds() > 0) {
            vm.prank(seller);
            v.withdraw();
        }
        if (t.balanceOf(alice) > 0) {
            vm.prank(alice);
            v.redeem();
        }
        if (t.balanceOf(bob) > 0) {
            vm.prank(bob);
            v.redeem();
        }

        assertLe(address(v).balance, 1);
    }
}
