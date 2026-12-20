// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {ERC721Holder} from "@openzeppelin/contracts/token/ERC721/utils/ERC721Holder.sol";
import {FractionToken} from "./FractionToken.sol";

/// @title FractionVault
/// @notice Vault-ul unei listări: ține NFT-ul activului, datele listării și starea ei.
contract FractionVault is ERC721Holder {
    enum Status {
        Open,
        SoldOut,
        BoughtOut
    }

    address public immutable seller;
    address public immutable assetNft;
    uint256 public immutable tokenId;
    FractionToken public immutable fractionToken;

    uint256 public immutable totalFractions;
    uint256 public immutable pricePerFraction; // wei
    uint256 public immutable reservePrice; // wei

    Status public status;

    constructor(
        address _seller,
        address _assetNft,
        uint256 _tokenId,
        uint256 _totalFractions,
        uint256 _pricePerFraction,
        uint256 _reservePrice,
        string memory _tokenName,
        string memory _tokenSymbol
    ) {
        seller = _seller;
        assetNft = _assetNft;
        tokenId = _tokenId;
        totalFractions = _totalFractions;
        pricePerFraction = _pricePerFraction;
        reservePrice = _reservePrice;

        // Tokenul e creat aici ca să aibă acest vault drept singurul care face mint / burn.
        fractionToken = new FractionToken(_tokenName, _tokenSymbol, address(this));
        status = Status.Open;
    }
}
