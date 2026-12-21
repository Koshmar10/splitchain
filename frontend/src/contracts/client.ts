import { Contract, JsonRpcProvider, type ContractRunner } from 'ethers'
import { abis, contractAddresses } from '../config/contracts.ts'
import { expectedNetwork } from '../config/network.ts'

// polling: fără el ethers folosește eth_newFilter, care nu merge pe RPC-urile publice cu load balancer.
export const readProvider = new JsonRpcProvider(expectedNetwork.rpcUrl, expectedNetwork.chainId, {
  staticNetwork: true,
  polling: true,
})

export function getFactory(runner: ContractRunner = readProvider) {
  return new Contract(contractAddresses.ListingFactory, abis.ListingFactory, runner)
}

export function getVault(address: string, runner: ContractRunner = readProvider) {
  return new Contract(address, abis.FractionVault, runner)
}

export function getToken(address: string, runner: ContractRunner = readProvider) {
  return new Contract(address, abis.FractionToken, runner)
}
