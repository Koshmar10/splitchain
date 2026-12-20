// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ListingFactory} from "../src/ListingFactory.sol";
import {FractionVault} from "../src/FractionVault.sol";
import {FractionToken} from "../src/FractionToken.sol";
import {AssetNFT} from "../src/AssetNFT.sol";

contract ListingFactoryTest is Test {
    ListingFactory public factory;
    AssetNFT public nft;

    address seller = makeAddr("seller");
    address otherSeller = makeAddr("otherSeller");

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
        assertEq(uint256(vault.status()), uint256(FractionVault.Status.Open));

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

    function test_AssetNft_RevertWhen_MintNotThroughFactory() public {
        vm.prank(seller);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, seller));
        nft.mint(seller, "ipfs://fake");
    }
}
