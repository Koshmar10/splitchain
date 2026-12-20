// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IAssetNFT} from "./interfaces/IAssetNFT.sol";

/// @title AssetNFT
/// @notice Un NFT = un activ real (un tablou, o mașină, ...).
///         Fiecare NFT păstrează un link (tokenURI) către descrierea lui pe IPFS.
contract AssetNFT is ERC721URIStorage, Ownable, IAssetNFT {
    // Id-ul pe care îl va primi următorul NFT: 0, 1, 2, ...
    uint256 public nextTokenId;

    constructor() ERC721("Asset NFT", "ASSET") Ownable(msg.sender) {}

    // Creează un NFT nou pentru `to`, cu link-ul IPFS `uri` (ex. "ipfs://Qm...").
    // Doar owner-ul o poate apela (mai târziu, owner-ul va fi ListingFactory).
    function mint(address to, string memory uri) public onlyOwner returns (uint256) {
        uint256 tokenId = nextTokenId;
        nextTokenId++;

        // „safe” = dacă `to` e un contract, verifică întâi că știe să primească NFT-uri
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);

        return tokenId;
    }
}
