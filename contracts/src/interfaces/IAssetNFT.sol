// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {IERC721Metadata} from "@openzeppelin/contracts/token/ERC721/extensions/IERC721Metadata.sol";

/// @notice Interfața NFT-ului unui activ: un ERC-721 cu metadate, plus mint și contorul de id-uri.
interface IAssetNFT is IERC721Metadata {
    function nextTokenId() external view returns (uint256);

    function mint(address to, string memory uri) external returns (uint256);
}
