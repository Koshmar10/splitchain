// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {FractionVault} from "../src/FractionVault.sol";
import {FractionToken} from "../src/FractionToken.sol";
import {IFractionVault} from "../src/interfaces/IFractionVault.sol";

contract FractionVaultTest is Test {
    FractionVault public vault;
    FractionToken public token;

    address seller = makeAddr("seller");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    uint256 constant N = 10;
    uint256 constant PRICE = 0.1 ether;
    uint256 constant RESERVE = 1.2 ether;

    function setUp() public {
        // Vault-ul se testează direct, fără factory; adresa NFT-ului nu contează aici.
        vault = new FractionVault(seller, makeAddr("assetNft"), 0, N, PRICE, RESERVE, "Apartment Fractions", "APT");
        token = vault.fractionToken();
        deal(alice, 10 ether);
        deal(bob, 10 ether);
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
}
