import type { Eip1193Provider } from "ethers";

// MetaMask (and other injected wallets) expose an EIP-1193 provider
// as window.ethereum. It is undefined when no wallet is installed.
declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}
