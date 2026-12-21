// Copiază în frontend adresele din ultimul deploy și ABI-urile contractelor.
// Folosire: node scripts/export-contracts.mjs <chainId>   (implicit 31337 = anvil)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const chainId = process.argv[2] ?? '31337'
const contractsDir = new URL('../../contracts/', import.meta.url)
const outDir = new URL('../src/contracts/', import.meta.url)
const names = ['ListingFactory', 'AssetNFT', 'FractionVault', 'FractionToken']
const readJson = (url) => JSON.parse(readFileSync(url, 'utf8'))
const writeJson = (url, data) => writeFileSync(url, JSON.stringify(data, null, 2) + '\n')

// 1. Adresele: ListingFactory e tranzacția de deploy, AssetNFT e creat de factory în constructor.
const run = readJson(new URL(`broadcast/Deploy.s.sol/${chainId}/run-latest.json`, contractsDir))
const deployTx = run.transactions.find((tx) => tx.contractName === 'ListingFactory')
const nft = deployTx.additionalContracts.find((c) => c.contractName === 'AssetNFT')
const addressesFile = new URL('addresses.json', outDir)
const addresses = existsSync(addressesFile) ? readJson(addressesFile) : {}
// Blocul deploy-ului: de aici începem să citim istoricul de evenimente.
const receipt = run.receipts.find((r) => r.transactionHash === deployTx.hash)
addresses[chainId] = {
  ListingFactory: deployTx.contractAddress,
  AssetNFT: nft.address,
  deployBlock: Number(receipt.blockNumber),
}
mkdirSync(new URL('abi/', outDir), { recursive: true })
writeJson(addressesFile, addresses)

// 2. ABI-urile, din artefactele compilate de forge (contracts/out).
for (const name of names) {
  const artifact = readJson(new URL(`out/${name}.sol/${name}.json`, contractsDir))
  writeJson(new URL(`abi/${name}.json`, outDir), artifact.abi)
}
console.log(`Exportat pentru chainId ${chainId}:`, addresses[chainId])
