// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {AssetNFT} from "./AssetNFT.sol";
import {FractionVault} from "./FractionVault.sol";

/// @title ListingFactory
/// @notice Creează listări: pentru fiecare activ face un NFT, un vault și tokenul de fracțiuni.
contract ListingFactory {
    AssetNFT public immutable assetNft;

    uint256 public listingCount;
    mapping(uint256 listingId => address vault) public vaults;
    mapping(address seller => uint256[] listingIds) private _listingsOf;

    event ListingCreated(
        uint256 indexed listingId,
        address indexed seller,
        address vault,
        address fractionToken,
        uint256 tokenId,
        uint256 totalFractions,
        uint256 pricePerFraction,
        uint256 reservePrice
    );

    error ZeroFractions();
    error ZeroPrice();
    error ZeroReservePrice();

    constructor() {
        // Factory-ul devine owner-ul AssetNFT, deci singurul care poate face mint.
        assetNft = new AssetNFT();
    }

    function createListing(
        string memory uri,
        uint256 totalFractions,
        uint256 pricePerFraction,
        uint256 reservePrice,
        string memory tokenName,
        string memory tokenSymbol
    ) external returns (uint256 listingId, address vault) {
        if (totalFractions == 0) revert ZeroFractions();
        if (pricePerFraction == 0) revert ZeroPrice();
        if (reservePrice == 0) revert ZeroReservePrice();

        listingId = listingCount++;
        uint256 tokenId = assetNft.nextTokenId();
        FractionVault newVault = new FractionVault(
            msg.sender,
            address(assetNft),
            tokenId,
            totalFractions,
            pricePerFraction,
            reservePrice,
            tokenName,
            tokenSymbol
        );
        vault = address(newVault);
        vaults[listingId] = vault;
        _listingsOf[msg.sender].push(listingId);

        // NFT-ul stă în vault cât timp activul e listat.
        assetNft.mint(vault, uri);

        emit ListingCreated(
            listingId,
            msg.sender,
            vault,
            address(newVault.fractionToken()),
            tokenId,
            totalFractions,
            pricePerFraction,
            reservePrice
        );
    }

    function listingsOf(address seller) external view returns (uint256[] memory) {
        return _listingsOf[seller];
    }
}
