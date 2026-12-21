import { ipfsGateway } from '../config/ipfs.ts'
import { parseMetadata } from './metadata.ts'
import type { AssetMetadata } from './metadata.ts'

const uploadPath = '/api/pinata/files'

async function request(url: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch {
    throw new Error('Nu m-am putut conecta la IPFS. Verifică conexiunea la internet.')
  }
}

export async function uploadFile(file: File): Promise<string> {
  const form = new FormData()
  form.append('file', file)
  form.append('network', 'public') // Pinata încarcă implicit privat
  form.append('name', file.name)

  const response = await request(uploadPath, { method: 'POST', body: form })

  if (response.status === 401 || response.status === 403) {
    throw new Error(`Încărcarea a fost refuzată (${response.status}): cheia Pinata lipsește sau e greșită. Verifică PINATA_JWT în frontend/.env.`)
  }
  if (!response.ok) throw new Error(`Încărcarea pe IPFS a eșuat (eroare ${response.status}).`)

  const body = await response.json().catch(() => null)
  const cid = body?.data?.cid
  if (typeof cid !== 'string' || cid === '') throw new Error('Pinata nu a returnat un CID pentru fișier.')
  return `ipfs://${cid}`
}

export function uploadMetadata(metadata: AssetMetadata): Promise<string> {
  const file = new File([JSON.stringify(metadata)], 'metadata.json', { type: 'application/json' })
  return uploadFile(file)
}

export function ipfsToHttp(uri: string): string {
  return `${ipfsGateway}/ipfs/${uri.replace('ipfs://', '')}`
}

export async function fetchMetadata(uri: string): Promise<AssetMetadata> {
  const response = await request(ipfsToHttp(uri))
  if (!response.ok) throw new Error(`Nu am putut citi metadatele de pe IPFS (eroare ${response.status}).`)

  const data = await response.json().catch(() => {
    throw new Error('Răspunsul de pe IPFS nu este un JSON valid.')
  })
  return parseMetadata(data)
}
