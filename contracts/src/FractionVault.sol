// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {ERC721Holder} from "@openzeppelin/contracts/token/ERC721/utils/ERC721Holder.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {FractionToken} from "./FractionToken.sol";
import {IAssetNFT} from "./interfaces/IAssetNFT.sol";
import {IFractionVault} from "./interfaces/IFractionVault.sol";
import {PayoutMath} from "./libraries/PayoutMath.sol";

/// @title FractionVault
/// @notice Vault-ul unei listări: ține NFT-ul activului, datele listării și starea ei.
contract FractionVault is ERC721Holder, ReentrancyGuard, IFractionVault {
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

    event BuyoutCompleted(address indexed buyer, uint256 price, uint256 sellerShare);
    event Redeemed(address indexed holder, uint256 fractions, uint256 payout);
    event Withdrawn(address indexed seller, uint256 amount);

    error ListingNotOpen(Status status);
    error ZeroAmount();
    error NotEnoughFractions(uint256 requested, uint256 available);
    error WrongPayment(uint256 expected, uint256 sent);
    error AlreadyBoughtOut();
    error NotBoughtOut(Status status);
    error NotSeller(address caller);
    error NothingToRedeem();
    error NothingToWithdraw();
    error TransferFailed();

    modifier whenOpen() {
        if (status != Status.Open) revert ListingNotOpen(status);
        _;
    }

    modifier afterBuyout() {
        if (status != Status.BoughtOut) revert NotBoughtOut(status);
        _;
    }

    modifier onlySeller() {
        if (msg.sender != seller) revert NotSeller(msg.sender);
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

    function buyout() external payable nonReentrant {
        if (status == Status.BoughtOut) revert AlreadyBoughtOut();
        if (msg.value != reservePrice) revert WrongPayment(reservePrice, msg.value);

        uint256 sellerShare = PayoutMath.unsoldShare(fractionsSold, totalFractions, reservePrice);

        status = Status.BoughtOut;
        sellerProceeds += sellerShare;

        emit BuyoutCompleted(msg.sender, msg.value, sellerShare);

        // NFT-ul pleacă la final, după ce starea e deja schimbată (CEI)
        IAssetNFT(assetNft).safeTransferFrom(address(this), msg.sender, tokenId);
    }

    function redeem() external nonReentrant afterBuyout {
        uint256 fractions = fractionToken.balanceOf(msg.sender);
        if (fractions == 0) revert NothingToRedeem();
        uint256 payout = PayoutMath.redeemPayout(fractions, totalFractions, reservePrice);

        emit Redeemed(msg.sender, fractions, payout);

        fractionToken.burn(msg.sender, fractions);

        // fals pozitiv: fiecare primește doar plata pentru fracțiunile arse mai sus
        // slither-disable-next-line arbitrary-send-eth
        (bool ok,) = msg.sender.call{value: payout}("");
        if (!ok) revert TransferFailed();
    }

    function withdraw() external nonReentrant onlySeller {
        uint256 amount = sellerProceeds;
        if (amount == 0) revert NothingToWithdraw();

        // punem 0 înainte de trimitere, ca un apel repetat să nu mai primească nimic
        sellerProceeds = 0;

        emit Withdrawn(msg.sender, amount);

        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert TransferFailed();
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
