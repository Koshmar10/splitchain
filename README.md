# splitchain

- `contracts/`: Solidity contracts (Foundry)
- `frontend/`: web app (Vite + React + TypeScript, ethers v6)

## Local development

```bash
git clone --recurse-submodules <repo-url>
./dev.sh
```

`dev.sh` starts everything with one command:

1. Starts `anvil` on `127.0.0.1:8545` (chain ID 31337). If a node is already running there, it reuses it.
2. Deploys the contracts to it with anvil account 0.
3. Runs the frontend (`npm run dev`, http://localhost:5173).

On a fresh clone it also fetches the contract libraries (git submodules) and installs the frontend packages.

`Ctrl+C` stops the frontend and the anvil the script started. anvil keeps its state only in memory, so every run starts from a clean chain.

Logs: `contracts/.logs/anvil.log`, `contracts/.logs/deploy.log`.

Options:

```bash
ANVIL_PORT=8546 ./dev.sh                               # another port
DEPLOY_SCRIPT=script/Other.s.sol ./dev.sh              # another forge script (default: script/Deploy.s.sol)
```

### MetaMask

Add the network manually: RPC URL `http://127.0.0.1:8545`, chain ID `31337`, currency `ETH`. Import anvil account 0 with its private key, which `anvil` prints at startup. That key is public: use it only on the local network.
