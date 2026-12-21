export const assetCategories = ['apartment', 'land', 'art', 'nft'] as const

export type AssetCategory = (typeof assetCategories)[number]

export type AssetDocument = { name: string; uri: string }

export type AssetMetadata = {
  name: string
  description: string
  category: AssetCategory
  areaSqm?: number
  location?: string
  image: string
  images: string[]
  documents: AssetDocument[]
}

export type AssetDetails = {
  name: string
  description: string
  category: AssetCategory
  areaSqm?: number
  location?: string
  images: string[]
  documents: AssetDocument[]
}

// Pentru aceste categorii suprafața e obligatorie.
const categoriesWithArea: AssetCategory[] = ['apartment', 'land']

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const isIpfsUri = (value: unknown): value is string =>
  typeof value === 'string' && value.startsWith('ipfs://') && value.length > 'ipfs://'.length

export function parseMetadata(data: unknown): AssetMetadata {
  if (!isObject(data)) throw new Error('Metadatele trebuie să fie un obiect JSON.')

  const { name, description, category, areaSqm, location, image, images, documents } = data

  if (typeof name !== 'string' || name.trim() === '') throw new Error('Numele activului este obligatoriu.')
  if (typeof description !== 'string') throw new Error('Descrierea trebuie să fie text.')
  if (!assetCategories.some((c) => c === category)) {
    throw new Error(`Categoria trebuie să fie una dintre: ${assetCategories.join(', ')}.`)
  }
  const validCategory = category as AssetCategory

  if (areaSqm === undefined) {
    if (categoriesWithArea.includes(validCategory)) throw new Error('Suprafața (m²) este obligatorie pentru această categorie.')
  } else if (typeof areaSqm !== 'number' || !Number.isFinite(areaSqm) || areaSqm <= 0) {
    throw new Error('Suprafața (m²) trebuie să fie un număr mai mare ca 0.')
  }

  if (location !== undefined && typeof location !== 'string') throw new Error('Locația trebuie să fie text.')

  if (!Array.isArray(images) || images.length === 0) throw new Error('Este necesară cel puțin o fotografie.')
  if (!images.every(isIpfsUri)) throw new Error('Fotografiile trebuie să fie linkuri ipfs://.')
  if (!isIpfsUri(image)) throw new Error('Imaginea principală trebuie să fie un link ipfs://.')

  if (!Array.isArray(documents)) throw new Error('Documentele trebuie să fie o listă.')
  const parsedDocuments = documents.map((doc: unknown) => {
    if (!isObject(doc) || typeof doc.name !== 'string' || doc.name.trim() === '') {
      throw new Error('Fiecare document are nevoie de un nume.')
    }
    if (!isIpfsUri(doc.uri)) throw new Error('Documentele trebuie să fie linkuri ipfs://.')
    return { name: doc.name, uri: doc.uri }
  })

  const result: AssetMetadata = {
    name,
    description,
    category: validCategory,
    image,
    images: [...images],
    documents: parsedDocuments,
  }
  if (areaSqm !== undefined) result.areaSqm = areaSqm
  if (location !== undefined) result.location = location
  return result
}

export function buildMetadata(details: AssetDetails): AssetMetadata {
  return parseMetadata({ ...details, image: details.images[0] })
}
