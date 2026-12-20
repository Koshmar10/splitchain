// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

/// @notice Interfața vault-ului unei listări, folosită de factory și de frontend.
interface IFractionVault {
    enum Status {
        Open,
        SoldOut,
        BoughtOut
    }

    struct ListingInfo {
        address vault;
        address seller;
        address fractionToken;
        uint256 tokenId;
        string tokenURI;
        uint256 totalFractions;
        uint256 fractionsSold;
        uint256 pricePerFraction;
        uint256 reservePrice;
        uint256 sellerProceeds;
        Status status;
    }

    function buyFractions(uint256 amount) external payable;

    function buyout() external payable;

    function redeem() external;

    function withdraw() external;

    function status() external view returns (Status);

    function availableFractions() external view returns (uint256);

    function getListingInfo() external view returns (ListingInfo memory);

    // înainte de un buyout, redeemValue e doar o estimare
    function getHolding(address holder) external view returns (uint256 fractions, uint256 redeemValue);
}
