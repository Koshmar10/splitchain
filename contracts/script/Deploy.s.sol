// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {ListingFactory} from "../src/ListingFactory.sol";

/// @notice Face deploy la ListingFactory, care își creează singur AssetNFT.
contract Deploy is Script {
    function run() external returns (ListingFactory factory) {
        vm.startBroadcast();
        factory = new ListingFactory();
        vm.stopBroadcast();

        console.log("ListingFactory:", address(factory));
        console.log("AssetNFT:", address(factory.assetNft()));
    }
}
