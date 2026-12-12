// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {AssetNFT} from "../src/AssetNFT.sol";

contract AssetNFTTest is Test {
    AssetNFT public nft;

    // Contractul de test face deploy la AssetNFT, deci el este owner-ul.
    address alice = makeAddr("alice");
    address stranger = makeAddr("stranger");

    function setUp() public {
        nft = new AssetNFT();
    }

    function test_NameAndSymbol() public view {
        assertEq(nft.name(), "Asset NFT");
        assertEq(nft.symbol(), "ASSET");
    }

    function test_Mint() public {
        uint256 id = nft.mint(alice, "ipfs://painting");

        assertEq(id, 0);
        assertEq(nft.ownerOf(0), alice);
        assertEq(nft.tokenURI(0), "ipfs://painting");
        assertEq(nft.balanceOf(alice), 1);
        assertEq(nft.nextTokenId(), 1);
    }

    function test_Mint_IdsGoUp() public {
        nft.mint(alice, "ipfs://painting");
        uint256 secondId = nft.mint(alice, "ipfs://car");

        assertEq(secondId, 1);
        assertEq(nft.tokenURI(1), "ipfs://car");
        assertEq(nft.balanceOf(alice), 2);
    }

    function test_Mint_RevertWhen_NotOwner() public {
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, stranger));
        nft.mint(stranger, "ipfs://fake");
    }
}
