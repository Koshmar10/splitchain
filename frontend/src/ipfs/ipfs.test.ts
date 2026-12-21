import { afterEach, describe, expect, it, vi } from 'vitest'
import { ipfsGateway } from '../config/ipfs.ts'
import { fetchMetadata, ipfsToHttp, uploadFile, uploadMetadata } from './ipfs.ts'
import { buildMetadata } from './metadata.ts'

const metadata = buildMetadata({
  name: 'Teren Sibiu',
  description: 'Teren intravilan',
  category: 'land',
  areaSqm: 500,
  images: ['ipfs://bafyphoto'],
  documents: [],
})

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

function stubFetch(response: Response | Error) {
  const fetchMock = vi.fn(() => (response instanceof Error ? Promise.reject(response) : Promise.resolve(response)))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('uploadFile', () => {
  it('trimite fișierul public la proxy și returnează ipfs://', async () => {
    const fetchMock = stubFetch(jsonResponse({ data: { cid: 'bafyabc' } }))
    const file = new File(['salut'], 'poza.png', { type: 'image/png' })

    expect(await uploadFile(file)).toBe('ipfs://bafyabc')

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const form = init.body as FormData
    expect(url).toBe('/api/pinata/files')
    expect(init.method).toBe('POST')
    expect(form.get('network')).toBe('public')
    expect((form.get('file') as File).name).toBe('poza.png')
  })

  it('arată că lipsește cheia la 401', async () => {
    stubFetch(jsonResponse({}, 401))
    await expect(uploadFile(new File(['a'], 'a.txt'))).rejects.toThrow('PINATA_JWT')
  })

  it('include statusul la 500', async () => {
    stubFetch(jsonResponse({}, 500))
    await expect(uploadFile(new File(['a'], 'a.txt'))).rejects.toThrow('500')
  })

  it('dă eroare când fetch eșuează', async () => {
    stubFetch(new TypeError('Failed to fetch'))
    await expect(uploadFile(new File(['a'], 'a.txt'))).rejects.toThrow('conecta')
  })

  it('dă eroare când răspunsul nu are CID', async () => {
    stubFetch(jsonResponse({ data: {} }))
    await expect(uploadFile(new File(['a'], 'a.txt'))).rejects.toThrow('CID')
  })
})

describe('uploadMetadata', () => {
  it('trimite un JSON care se citește înapoi la fel', async () => {
    const fetchMock = stubFetch(jsonResponse({ data: { cid: 'bafymeta' } }))

    expect(await uploadMetadata(metadata)).toBe('ipfs://bafymeta')

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    const sent = (init.body as FormData).get('file') as File
    expect(sent.name).toBe('metadata.json')
    expect(JSON.parse(await sent.text())).toEqual(metadata)
  })
})

describe('ipfsToHttp', () => {
  it('transformă ipfs:// în link de gateway', () => {
    expect(ipfsToHttp('ipfs://bafyabc')).toBe(`${ipfsGateway}/ipfs/bafyabc`)
  })

  it('acceptă și un CID simplu', () => {
    expect(ipfsToHttp('bafyabc')).toBe(`${ipfsGateway}/ipfs/bafyabc`)
  })
})

describe('fetchMetadata', () => {
  it('cere URL-ul de gateway și returnează metadatele', async () => {
    const fetchMock = stubFetch(jsonResponse(metadata))

    expect(await fetchMetadata('ipfs://bafymeta')).toEqual(metadata)
    expect(fetchMock).toHaveBeenCalledWith(`${ipfsGateway}/ipfs/bafymeta`, undefined)
  })

  it('dă eroare la 404', async () => {
    stubFetch(jsonResponse({}, 404))
    await expect(fetchMetadata('ipfs://bafymeta')).rejects.toThrow('404')
  })

  it('dă eroare când răspunsul nu e JSON', async () => {
    stubFetch(new Response('<html>', { status: 200 }))
    await expect(fetchMetadata('ipfs://bafymeta')).rejects.toThrow('JSON')
  })

  it('dă eroare la metadate invalide', async () => {
    stubFetch(jsonResponse({ name: '' }))
    await expect(fetchMetadata('ipfs://bafymeta')).rejects.toThrow('Numele')
  })
})
