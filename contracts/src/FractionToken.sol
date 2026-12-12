// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title FractionToken
/// @notice Bucățile (fracțiunile) unui activ. 1 token = 1 bucată.
///         Doar vault-ul acelui activ poate crea (mint) sau distruge (burn) bucăți.
contract FractionToken is ERC20 {
    // Vault-ul care controlează acest token. Se setează o singură dată, în constructor.
    address public immutable vault;

    // ── Erori custom ─────────────────────────────────────────────
    error NotVault(address caller);
    error ZeroAddressVault();

    // ── Modifier: doar vault-ul poate continua ───────────────────
    modifier onlyVault() {
        if (msg.sender != vault) revert NotVault(msg.sender);
        _;
    }

    constructor(string memory name, string memory symbol, address _vault) ERC20(name, symbol) {
        // address(0) înseamnă „nimeni”: tokenul ar rămâne blocat pentru totdeauna.
        if (_vault == address(0)) revert ZeroAddressVault();
        vault = _vault;
    }

    // Doar bucăți întregi: poți avea 3 bucăți, dar nu 2,5.
    function decimals() public pure override returns (uint8) {
        return 0;
    }

    // Creează `amount` bucăți noi pentru `to` (când cineva cumpără).
    function mint(address to, uint256 amount) public onlyVault {
        _mint(to, amount);
    }

    // Distruge `amount` bucăți ale lui `from` (când cineva își încasează banii).
    function burn(address from, uint256 amount) public onlyVault {
        _burn(from, amount);
    }
}
