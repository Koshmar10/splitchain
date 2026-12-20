// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @notice Calcule pure pentru plata la redeem, partea nevândută și sugestia de rezervă.
library PayoutMath {
    uint256 internal constant MIN_RESERVE_PERCENT = 110;
    uint256 internal constant MAX_RESERVE_PERCENT = 130;

    error ZeroTotalFractions();
    error FractionsExceedTotal(uint256 fractions, uint256 totalFractions);
    error ReservePercentOutOfRange(uint256 percent);

    // rotunjit în jos: vault-ul nu plătește niciodată mai mult decât are
    function redeemPayout(uint256 fractions, uint256 totalFractions, uint256 reservePrice)
        internal
        pure
        returns (uint256)
    {
        if (totalFractions == 0) revert ZeroTotalFractions();
        if (fractions > totalFractions) revert FractionsExceedTotal(fractions, totalFractions);

        return fractions * reservePrice / totalFractions;
    }

    // vânzătorul primește restul rotunjirii; totalFractions e fix, nu totalSupply()
    function unsoldShare(uint256 fractionsSold, uint256 totalFractions, uint256 reservePrice)
        internal
        pure
        returns (uint256)
    {
        return reservePrice - redeemPayout(fractionsSold, totalFractions, reservePrice);
    }

    // procent din prețul total, rotunjit în jos
    function suggestedReserve(uint256 totalFractions, uint256 pricePerFraction, uint256 percent)
        internal
        pure
        returns (uint256)
    {
        if (percent < MIN_RESERVE_PERCENT || percent > MAX_RESERVE_PERCENT) {
            revert ReservePercentOutOfRange(percent);
        }

        return totalFractions * pricePerFraction * percent / 100;
    }
}
