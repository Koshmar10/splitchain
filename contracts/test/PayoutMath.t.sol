// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Test, stdError} from "forge-std/Test.sol";
import {PayoutMath} from "../src/libraries/PayoutMath.sol";

// Expune funcțiile internal ale librăriei ca external.
contract PayoutMathHarness {
    function redeemPayout(uint256 fractions, uint256 totalFractions, uint256 reservePrice)
        external
        pure
        returns (uint256)
    {
        return PayoutMath.redeemPayout(fractions, totalFractions, reservePrice);
    }

    function unsoldShare(uint256 fractionsSold, uint256 totalFractions, uint256 reservePrice)
        external
        pure
        returns (uint256)
    {
        return PayoutMath.unsoldShare(fractionsSold, totalFractions, reservePrice);
    }

    function suggestedReserve(uint256 totalFractions, uint256 pricePerFraction, uint256 percent)
        external
        pure
        returns (uint256)
    {
        return PayoutMath.suggestedReserve(totalFractions, pricePerFraction, percent);
    }
}

contract PayoutMathTest is Test {
    PayoutMathHarness math;

    function setUp() public {
        math = new PayoutMathHarness();
    }

    function test_RedeemPayout() public view {
        // 250 * 12 ether / 1000 = 3 ether
        assertEq(math.redeemPayout(250, 1000, 12 ether), 3 ether);
    }

    function test_RedeemPayout_ZeroFractions() public view {
        assertEq(math.redeemPayout(0, 1000, 12 ether), 0);
    }

    function test_RedeemPayout_OneFraction() public view {
        // 1 * 12 ether / 1000 = 0.012 ether
        assertEq(math.redeemPayout(1, 1000, 12 ether), 0.012 ether);
    }

    function test_RedeemPayout_AllFractions() public view {
        assertEq(math.redeemPayout(1000, 1000, 12 ether), 12 ether);
    }

    function test_RedeemPayout_RoundsDown() public view {
        // 1e18 / 3 → rotunjit în jos
        assertEq(math.redeemPayout(1, 3, 1 ether), 333333333333333333);
        // 2 / 3 → 0
        assertEq(math.redeemPayout(1, 3, 2), 0);
    }

    function test_RedeemPayout_MaxReserve() public view {
        assertEq(math.redeemPayout(1, 1, type(uint256).max), type(uint256).max);
    }

    function test_RedeemPayout_RevertWhen_Overflow() public {
        // 2 * max depășește uint256 înainte de împărțire
        vm.expectRevert(stdError.arithmeticError);
        math.redeemPayout(2, 2, type(uint256).max);
    }

    function test_RedeemPayout_RevertWhen_ZeroTotalFractions() public {
        vm.expectRevert(PayoutMath.ZeroTotalFractions.selector);
        math.redeemPayout(0, 0, 1 ether);
    }

    function test_RedeemPayout_RevertWhen_FractionsExceedTotal() public {
        vm.expectRevert(abi.encodeWithSelector(PayoutMath.FractionsExceedTotal.selector, 1001, 1000));
        math.redeemPayout(1001, 1000, 12 ether);
    }

    function test_UnsoldShare() public view {
        // 12 - 7.2 = 4.8 ether
        assertEq(math.unsoldShare(600, 1000, 12 ether), 4.8 ether);
    }

    function test_UnsoldShare_NothingSold() public view {
        assertEq(math.unsoldShare(0, 1000, 12 ether), 12 ether);
    }

    function test_UnsoldShare_AllSold() public view {
        assertEq(math.unsoldShare(1000, 1000, 12 ether), 0);
    }

    function test_UnsoldShare_SellerGetsRoundingRest() public view {
        // vânzătorul primește restul de la rotunjire
        assertEq(math.unsoldShare(1, 3, 1 ether), 666666666666666667);
        assertEq(math.redeemPayout(1, 3, 1 ether) + math.unsoldShare(1, 3, 1 ether), 1 ether);
        assertEq(math.unsoldShare(1, 3, 2), 2);
    }

    function test_UnsoldShare_RevertWhen_SoldExceedsTotal() public {
        vm.expectRevert(abi.encodeWithSelector(PayoutMath.FractionsExceedTotal.selector, 1001, 1000));
        math.unsoldShare(1001, 1000, 12 ether);
    }

    function test_SuggestedReserve_Min110() public view {
        // 1000 * 0.01 ether = 10 ether; 10 * 110 / 100 = 11 ether
        assertEq(math.suggestedReserve(1000, 0.01 ether, 110), 11 ether);
    }

    function test_SuggestedReserve_Max130() public view {
        assertEq(math.suggestedReserve(1000, 0.01 ether, 130), 13 ether);
    }

    function test_SuggestedReserve_Middle120() public view {
        assertEq(math.suggestedReserve(1000, 0.01 ether, 120), 12 ether);
    }

    function test_SuggestedReserve_RoundsDown() public view {
        // 1,1 → 1
        assertEq(math.suggestedReserve(1, 1, 110), 1);
        // 3,45 → 3
        assertEq(math.suggestedReserve(1, 3, 115), 3);
    }

    function test_SuggestedReserve_ZeroPrice() public view {
        assertEq(math.suggestedReserve(1000, 0, 120), 0);
    }

    function test_SuggestedReserve_RevertWhen_109() public {
        vm.expectRevert(abi.encodeWithSelector(PayoutMath.ReservePercentOutOfRange.selector, 109));
        math.suggestedReserve(1000, 0.01 ether, 109);
    }

    function test_SuggestedReserve_RevertWhen_131() public {
        vm.expectRevert(abi.encodeWithSelector(PayoutMath.ReservePercentOutOfRange.selector, 131));
        math.suggestedReserve(1000, 0.01 ether, 131);
    }

    function test_SuggestedReserve_LargestNoOverflow() public view {
        // max / 130 este ultimul preț care nu depășește uint256
        uint256 price = type(uint256).max / 130;
        assertEq(math.suggestedReserve(1, price, 130), price * 130 / 100);
    }

    function test_SuggestedReserve_RevertWhen_Overflow() public {
        // (max / 130 + 1) * 130 > max
        vm.expectRevert(stdError.arithmeticError);
        math.suggestedReserve(1, type(uint256).max / 130 + 1, 130);
    }

    function testFuzz_RedeemPlusUnsoldEqualsReserve(uint256 n, uint256 sold, uint256 reserve) public view {
        n = bound(n, 1, 1e18);
        sold = bound(sold, 0, n);
        reserve = bound(reserve, 0, 1e30);

        assertEq(math.redeemPayout(sold, n, reserve) + math.unsoldShare(sold, n, reserve), reserve);
    }

    function testFuzz_TwoHoldersPlusSellerNeverExceedReserve(uint256 n, uint256 a, uint256 b, uint256 reserve)
        public
        view
    {
        n = bound(n, 1, 1e18);
        a = bound(a, 0, n);
        b = bound(b, 0, n - a);
        reserve = bound(reserve, 0, 1e30);

        uint256 total =
            math.redeemPayout(a, n, reserve) + math.redeemPayout(b, n, reserve) + math.unsoldShare(a + b, n, reserve);
        assertLe(total, reserve);
    }

    function testFuzz_SuggestedReserveBetweenMinAndMax(uint256 n, uint256 price, uint256 percent) public view {
        n = bound(n, 1, 1e9);
        price = bound(price, 0, 1e24);
        percent = bound(percent, 110, 130);

        uint256 result = math.suggestedReserve(n, price, percent);
        assertGe(result, n * price);
        assertGe(result, math.suggestedReserve(n, price, 110));
        assertLe(result, math.suggestedReserve(n, price, 130));
    }

    function testFuzz_SuggestedReserve_RevertOutsideRange(uint256 percent) public {
        if (percent % 2 == 0) {
            percent = bound(percent, 0, 109);
        } else {
            percent = bound(percent, 131, type(uint256).max);
        }

        vm.expectRevert(abi.encodeWithSelector(PayoutMath.ReservePercentOutOfRange.selector, percent));
        math.suggestedReserve(1000, 0.01 ether, percent);
    }
}
