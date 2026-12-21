// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Deploy} from "../script/Deploy.s.sol";
import {ListingFactory} from "../src/ListingFactory.sol";

contract DeployTest is Test {
    function test_Run_DeploysFactoryThatOwnsNft() public {
        ListingFactory factory = new Deploy().run();

        assertEq(factory.assetNft().owner(), address(factory));
        assertEq(factory.listingCount(), 0);
    }
}
