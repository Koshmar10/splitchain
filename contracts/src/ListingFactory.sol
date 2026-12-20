// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {AssetNFT} from "./AssetNFT.sol";
import {FractionVault} from "./FractionVault.sol";
import {IFractionVault} from "./interfaces/IFractionVault.sol";
import {PayoutMath} from "./libraries/PayoutMath.sol";

/// @title ListingFactory
/// @notice Creează listări: pentru fiecare activ face un NFT, un vault și tokenul de fracțiuni.
contract ListingFactory {
    AssetNFT public immutable assetNft;

    uint256 public listingCount;
    mapping(uint256 listingId => address vault) public vaults;
    mapping(address seller => uint256[] listingIds) private _listingsOf;

    struct Holding {
        uint256 listingId;
        uint256 fractions;
        uint256 redeemValue;
        IFractionVault.ListingInfo listing;
    }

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

    function getListings() external view returns (IFractionVault.ListingInfo[] memory listings) {
        listings = new IFractionVault.ListingInfo[](listingCount);
        for (uint256 i = 0; i < listingCount; i++) {
            // apel view, nu rulează în tranzacție
            // forge-lint: disable-next-line(calls-loop)
            listings[i] = IFractionVault(vaults[i]).getListingInfo();
        }
    }

    function getHoldings(address user) external view returns (Holding[] memory holdings) {
        holdings = new Holding[](_countHoldings(user));

        uint256 next = 0;
        for (uint256 i = 0; i < listingCount; i++) {
            // apel view, nu rulează în tranzacție
            // forge-lint: disable-next-line(calls-loop)
            (uint256 fractions, uint256 redeemValue) = IFractionVault(vaults[i]).getHolding(user);
            if (fractions > 0) {
                holdings[next] = Holding({
                    listingId: i,
                    fractions: fractions,
                    redeemValue: redeemValue,
                    // forge-lint: disable-next-line(calls-loop)
                    listing: IFractionVault(vaults[i]).getListingInfo()
                });
                next++;
            }
        }
    }

    // wrapper: frontend-ul nu poate apela direct funcția internal a librăriei
    function suggestedReserve(uint256 totalFractions, uint256 pricePerFraction, uint256 percent)
        external
        pure
        returns (uint256)
    {
        return PayoutMath.suggestedReserve(totalFractions, pricePerFraction, percent);
    }

    function _countHoldings(address user) private view returns (uint256 count) {
        for (uint256 i = 0; i < listingCount; i++) {
            // apel view, nu rulează în tranzacție
            // forge-lint: disable-next-line(calls-loop, unused-return)
            (uint256 fractions,) = IFractionVault(vaults[i]).getHolding(user);
            if (fractions > 0) count++;
        }
    }
}
