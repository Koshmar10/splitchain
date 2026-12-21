import addresses from '../contracts/addresses.json'
import ListingFactoryAbi from '../contracts/abi/ListingFactory.json'
import AssetNFTAbi from '../contracts/abi/AssetNFT.json'
import FractionVaultAbi from '../contracts/abi/FractionVault.json'
import FractionTokenAbi from '../contracts/abi/FractionToken.json'
import { expectedNetwork } from './network.ts'

type DeployedAddresses = { ListingFactory: string; AssetNFT: string; deployBlock: number }

const allAddresses: Record<string, DeployedAddresses | undefined> = addresses
const found = allAddresses[String(expectedNetwork.chainId)]

if (!found) {
  throw new Error(
    `Nu există contracte deploy-uite pentru ${expectedNetwork.name} (chainId ${expectedNetwork.chainId}). Rulează deploy-ul și apoi: node scripts/export-contracts.mjs ${expectedNetwork.chainId}`,
  )
}

export const contractAddresses: DeployedAddresses = found

export const abis = {
  ListingFactory: ListingFactoryAbi,
  AssetNFT: AssetNFTAbi,
  FractionVault: FractionVaultAbi,
  FractionToken: FractionTokenAbi,
}
