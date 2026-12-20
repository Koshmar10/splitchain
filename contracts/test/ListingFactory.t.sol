// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ListingFactory} from "../src/ListingFactory.sol";
import {FractionVault} from "../src/FractionVault.sol";
import {FractionToken} from "../src/FractionToken.sol";
import {IFractionVault} from "../src/interfaces/IFractionVault.sol";
import {AssetNFT} from "../src/AssetNFT.sol";
import {PayoutMath} from "../src/libraries/PayoutMath.sol";

contract ListingFactoryTest is Test {
    ListingFactory public factory;
    AssetNFT public nft;

    address seller = makeAddr("seller");
    address otherSeller = makeAddr("otherSeller");
    address alice = makeAddr("alice");

    string constant URI = "ipfs://apartment";
    uint256 constant N = 1000;
    uint256 constant PRICE = 0.01 ether;
    uint256 constant RESERVE = 12 ether;

    function setUp() public {
        factory = new ListingFactory();
        nft = factory.assetNft();
    }

    function _createListing(address who) internal returns (uint256 listingId, address vault) {
        vm.prank(who);
        return factory.createListing(URI, N, PRICE, RESERVE, "Apartment Fractions", "APT");
    }

    function test_Constructor_FactoryOwnsAssetNft() public view {
        assertEq(nft.owner(), address(factory));
    }

    function test_CreateListing() public {
        (uint256 listingId, address vaultAddr) = _createListing(seller);
        FractionVault vault = FractionVault(vaultAddr);
        FractionToken token = vault.fractionToken();

        assertEq(listingId, 0);
        assertEq(factory.listingCount(), 1);
        assertEq(factory.vaults(0), vaultAddr);
        uint256[] memory ids = factory.listingsOf(seller);
        assertEq(ids.length, 1);
        assertEq(ids[0], 0);

        assertEq(nft.ownerOf(0), vaultAddr);
        assertEq(nft.tokenURI(0), URI);

        assertEq(vault.seller(), seller);
        assertEq(vault.assetNft(), address(nft));
        assertEq(vault.tokenId(), 0);
        assertEq(vault.totalFractions(), N);
        assertEq(vault.pricePerFraction(), PRICE);
        assertEq(vault.reservePrice(), RESERVE);
        assertEq(uint256(vault.status()), uint256(IFractionVault.Status.Open));

        assertEq(token.vault(), vaultAddr);
        assertEq(token.name(), "Apartment Fractions");
        assertEq(token.symbol(), "APT");
        assertEq(token.totalSupply(), 0);
    }

    function test_CreateListing_EmitsListingCreated() public {
        // Adresele unui contract nou depind doar de creator și de nonce-ul lui,
        // deci le putem calcula înainte. Un contract își începe nonce-ul de la 1.
        address expectedVault = vm.computeCreateAddress(address(factory), vm.getNonce(address(factory)));
        address expectedToken = vm.computeCreateAddress(expectedVault, 1);

        vm.expectEmit(address(factory));
        emit ListingFactory.ListingCreated(0, seller, expectedVault, expectedToken, 0, N, PRICE, RESERVE);
        _createListing(seller);
    }

    function test_CreateListing_IdsGoUpAcrossSellers() public {
        (uint256 first, address firstVault) = _createListing(seller);
        (uint256 second, address secondVault) = _createListing(otherSeller);
        (uint256 third,) = _createListing(seller);

        assertEq(first, 0);
        assertEq(second, 1);
        assertEq(third, 2);
        assertEq(factory.listingCount(), 3);
        assertTrue(firstVault != secondVault);

        assertEq(nft.ownerOf(1), secondVault);
        assertEq(FractionVault(secondVault).tokenId(), 1);

        uint256[] memory sellerIds = factory.listingsOf(seller);
        assertEq(sellerIds.length, 2);
        assertEq(sellerIds[0], 0);
        assertEq(sellerIds[1], 2);
        assertEq(factory.listingsOf(otherSeller).length, 1);
    }

    function test_CreateListing_RevertWhen_ZeroFractions() public {
        vm.prank(seller);
        vm.expectRevert(ListingFactory.ZeroFractions.selector);
        factory.createListing(URI, 0, PRICE, RESERVE, "Apartment Fractions", "APT");
    }

    function test_CreateListing_RevertWhen_ZeroPrice() public {
        vm.prank(seller);
        vm.expectRevert(ListingFactory.ZeroPrice.selector);
        factory.createListing(URI, N, 0, RESERVE, "Apartment Fractions", "APT");
    }

    function test_CreateListing_RevertWhen_ZeroReservePrice() public {
        vm.prank(seller);
        vm.expectRevert(ListingFactory.ZeroReservePrice.selector);
        factory.createListing(URI, N, PRICE, 0, "Apartment Fractions", "APT");
    }

    function test_GetListings_Empty() public view {
        assertEq(factory.getListings().length, 0);
    }

    function test_GetListings() public {
        (, address vault0) = _createListing(seller);
        (, address vault1) = _createListing(otherSeller);
        deal(alice, 10 ether);
        vm.prank(alice);
        FractionVault(vault0).buyFractions{value: 3 * PRICE}(3);

        IFractionVault.ListingInfo[] memory listings = factory.getListings();
        assertEq(listings.length, 2);

        assertEq(listings[0].vault, vault0);
        assertEq(listings[0].seller, seller);
        assertEq(listings[0].fractionToken, address(FractionVault(vault0).fractionToken()));
        assertEq(listings[0].tokenId, 0);
        assertEq(listings[0].tokenURI, URI);
        assertEq(listings[0].totalFractions, N);
        assertEq(listings[0].fractionsSold, 3);
        assertEq(listings[0].pricePerFraction, PRICE);
        assertEq(listings[0].reservePrice, RESERVE);
        assertEq(listings[0].sellerProceeds, 0.03 ether);
        assertEq(uint256(listings[0].status), uint256(IFractionVault.Status.Open));

        assertEq(listings[1].vault, vault1);
        assertEq(listings[1].seller, otherSeller);
        assertEq(listings[1].tokenId, 1);
        assertEq(listings[1].fractionsSold, 0);
        assertEq(listings[1].sellerProceeds, 0);
    }

    function test_GetListings_ShowsSoldOut() public {
        (, address vault0) = _createListing(seller);
        deal(alice, 100 ether);
        vm.prank(alice);
        FractionVault(vault0).buyFractions{value: 10 ether}(N);

        IFractionVault.ListingInfo[] memory listings = factory.getListings();
        assertEq(listings[0].fractionsSold, N);
        assertEq(uint256(listings[0].status), uint256(IFractionVault.Status.SoldOut));
    }

    function test_GetHoldings() public {
        (, address vault0) = _createListing(seller);
        _createListing(seller);
        (, address vault2) = _createListing(otherSeller);
        deal(alice, 10 ether);

        vm.startPrank(alice);
        FractionVault(vault0).buyFractions{value: 250 * PRICE}(250);
        FractionVault(vault2).buyFractions{value: 100 * PRICE}(100);
        vm.stopPrank();

        ListingFactory.Holding[] memory holdings = factory.getHoldings(alice);
        assertEq(holdings.length, 2);

        assertEq(holdings[0].listingId, 0);
        assertEq(holdings[0].fractions, 250);
        // 250 * 12 ether / 1000 = 3 ether
        assertEq(holdings[0].redeemValue, 3 ether);
        assertEq(holdings[0].listing.vault, vault0);

        assertEq(holdings[1].listingId, 2);
        assertEq(holdings[1].fractions, 100);
        assertEq(holdings[1].redeemValue, 1.2 ether);
        assertEq(holdings[1].listing.vault, vault2);
    }

    function test_GetHoldings_NoFractions() public {
        _createListing(seller);
        assertEq(factory.getHoldings(alice).length, 0);
    }

    function test_SuggestedReserve() public view {
        // 1000 * 0.01 ether * 120 / 100 = 12 ether
        assertEq(factory.suggestedReserve(1000, 0.01 ether, 120), 12 ether);
    }

    function test_SuggestedReserve_RevertWhen_OutOfRange() public {
        vm.expectRevert(abi.encodeWithSelector(PayoutMath.ReservePercentOutOfRange.selector, 131));
        factory.suggestedReserve(1000, 0.01 ether, 131);
    }

    function test_AssetNft_RevertWhen_MintNotThroughFactory() public {
        vm.prank(seller);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, seller));
        nft.mint(seller, "ipfs://fake");
    }
}
