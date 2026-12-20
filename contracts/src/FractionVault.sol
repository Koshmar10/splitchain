// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {ERC721Holder} from "@openzeppelin/contracts/token/ERC721/utils/ERC721Holder.sol";
import {FractionToken} from "./FractionToken.sol";
import {IAssetNFT} from "./interfaces/IAssetNFT.sol";
import {IFractionVault} from "./interfaces/IFractionVault.sol";
import {PayoutMath} from "./libraries/PayoutMath.sol";

/// @title FractionVault
/// @notice Vault-ul unei listări: ține NFT-ul activului, datele listării și starea ei.
contract FractionVault is ERC721Holder, IFractionVault {
    address public immutable seller;
    address public immutable assetNft;
    uint256 public immutable tokenId;
    FractionToken public immutable fractionToken;

    uint256 public immutable totalFractions;
    uint256 public immutable pricePerFraction; // wei
    uint256 public immutable reservePrice; // wei

    Status public status;
    uint256 public fractionsSold;
    uint256 public sellerProceeds; // wei, retras de vânzător

    event FractionsBought(address indexed buyer, uint256 amount, uint256 paid, uint256 fractionsSold);

    error ListingNotOpen(Status status);
    error ZeroAmount();
    error NotEnoughFractions(uint256 requested, uint256 available);
    error WrongPayment(uint256 expected, uint256 sent);

    modifier whenOpen() {
        if (status != Status.Open) revert ListingNotOpen(status);
        _;
    }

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

    function buyFractions(uint256 amount) external payable whenOpen {
        if (amount == 0) revert ZeroAmount();
        uint256 available = availableFractions();
        if (amount > available) revert NotEnoughFractions(amount, available);
        uint256 cost = amount * pricePerFraction;
        if (msg.value != cost) revert WrongPayment(cost, msg.value);

        fractionsSold += amount;
        sellerProceeds += msg.value;
        if (fractionsSold == totalFractions) status = Status.SoldOut;

        emit FractionsBought(msg.sender, amount, msg.value, fractionsSold);

        fractionToken.mint(msg.sender, amount);
    }

    function availableFractions() public view returns (uint256) {
        return totalFractions - fractionsSold;
    }

    function getListingInfo() external view returns (ListingInfo memory info) {
        info.vault = address(this);
        info.seller = seller;
        info.fractionToken = address(fractionToken);
        info.tokenId = tokenId;
        info.tokenURI = IAssetNFT(assetNft).tokenURI(tokenId);
        info.totalFractions = totalFractions;
        info.fractionsSold = fractionsSold;
        info.pricePerFraction = pricePerFraction;
        info.reservePrice = reservePrice;
        info.sellerProceeds = sellerProceeds;
        info.status = status;
    }

    function getHolding(address holder) external view returns (uint256 fractions, uint256 redeemValue) {
        fractions = fractionToken.balanceOf(holder);
        redeemValue = PayoutMath.redeemPayout(fractions, totalFractions, reservePrice);
    }
}
