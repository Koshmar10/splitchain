// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IERC20Errors} from "@openzeppelin/contracts/interfaces/draft-IERC6093.sol";
import {FractionToken} from "../src/FractionToken.sol";

contract FractionTokenTest is Test {
    FractionToken public token;

    // Deocamdată o adresă obișnuită joacă rolul vault-ului (Vault-ul real vine mai târziu).
    address vault = makeAddr("vault");
    address alice = makeAddr("alice");
    address stranger = makeAddr("stranger");

    function setUp() public {
        token = new FractionToken("Painting Fractions", "PNT", vault);
    }

    function test_NameSymbolDecimals() public view {
        assertEq(token.name(), "Painting Fractions");
        assertEq(token.symbol(), "PNT");
        assertEq(token.decimals(), 0);
        assertEq(token.vault(), vault);
    }

    function test_Constructor_RevertWhen_VaultIsZero() public {
        vm.expectRevert(FractionToken.ZeroAddressVault.selector);
        new FractionToken("Painting Fractions", "PNT", address(0));
    }

    function test_Mint_ByVault() public {
        vm.prank(vault);
        token.mint(alice, 10);

        assertEq(token.balanceOf(alice), 10);
        assertEq(token.totalSupply(), 10);
    }

    function test_Burn_ByVault() public {
        vm.prank(vault);
        token.mint(alice, 10);

        vm.prank(vault);
        token.burn(alice, 4);

        assertEq(token.balanceOf(alice), 6);
        assertEq(token.totalSupply(), 6);
    }

    function test_Mint_RevertWhen_NotVault() public {
        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(FractionToken.NotVault.selector, stranger));
        token.mint(stranger, 100);
    }

    function test_Burn_RevertWhen_NotVault() public {
        vm.prank(vault);
        token.mint(alice, 10);

        vm.prank(stranger);
        vm.expectRevert(abi.encodeWithSelector(FractionToken.NotVault.selector, stranger));
        token.burn(alice, 10);

        // Alice are în continuare toate bucățile.
        assertEq(token.balanceOf(alice), 10);
    }

    function test_Burn_RevertWhen_NotEnoughTokens() public {
        vm.prank(vault);
        token.mint(alice, 5);

        vm.prank(vault);
        vm.expectRevert(abi.encodeWithSelector(IERC20Errors.ERC20InsufficientBalance.selector, alice, 5, 6));
        token.burn(alice, 6);
    }
}
