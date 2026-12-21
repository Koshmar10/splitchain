import { describe, expect, it } from 'vitest'
import { buildMetadata, parseMetadata } from './metadata.ts'
import type { AssetDetails } from './metadata.ts'

const apartment: AssetDetails = {
  name: 'Apartament Cluj',
  description: 'Două camere, central',
  category: 'apartment',
  areaSqm: 54.5,
  location: 'Cluj-Napoca',
  images: ['ipfs://bafyphoto1', 'ipfs://bafyphoto2'],
  documents: [{ name: 'Act proprietate', uri: 'ipfs://bafydoc' }],
}

const valid = () => buildMetadata(apartment)
const withChange = (changes: Record<string, unknown>) => ({ ...valid(), ...changes })

describe('parseMetadata', () => {
  it('acceptă un apartament valid', () => {
    expect(parseMetadata(valid()).name).toBe('Apartament Cluj')
  })

  it('acceptă artă fără suprafață', () => {
    const art = buildMetadata({ ...apartment, category: 'art', areaSqm: undefined })
    expect(parseMetadata(art).areaSqm).toBeUndefined()
  })

  it('respinge nume lipsă sau gol', () => {
    expect(() => parseMetadata(withChange({ name: undefined }))).toThrow('Numele')
    expect(() => parseMetadata(withChange({ name: '   ' }))).toThrow('Numele')
  })

  it('respinge o categorie necunoscută', () => {
    expect(() => parseMetadata(withChange({ category: 'car' }))).toThrow('Categoria')
  })

  it.each([0, -5, '50'])('respinge suprafața %j', (areaSqm) => {
    expect(() => parseMetadata(withChange({ areaSqm }))).toThrow('Suprafața')
  })

  it.each(['apartment', 'land'])('cere suprafața pentru %s', (category) => {
    expect(() => parseMetadata(withChange({ category, areaSqm: undefined }))).toThrow('Suprafața')
  })

  it('respinge lipsa fotografiilor', () => {
    expect(() => parseMetadata(withChange({ images: [] }))).toThrow('fotografie')
  })

  it('respinge linkurile care nu sunt ipfs://', () => {
    expect(() => parseMetadata(withChange({ images: ['https://exemplu.ro/a.png'] }))).toThrow('ipfs://')
    expect(() => parseMetadata(withChange({ image: 'http://exemplu.ro/a.png' }))).toThrow('ipfs://')
    expect(() => parseMetadata(withChange({ documents: [{ name: 'Act', uri: 'https://x.ro/a.pdf' }] }))).toThrow('ipfs://')
  })

  it.each([null, 'text', 42, []])('respinge intrarea %j care nu e obiect', (input) => {
    expect(() => parseMetadata(input)).toThrow('obiect')
  })

  it('elimină câmpurile necunoscute', () => {
    expect(parseMetadata(withChange({ extra: 1 }))).not.toHaveProperty('extra')
  })
})

describe('buildMetadata', () => {
  it('pune prima fotografie ca imagine principală', () => {
    expect(buildMetadata(apartment).image).toBe('ipfs://bafyphoto1')
  })

  it('păstrează valorile la o dus-întors prin JSON', () => {
    const built = buildMetadata(apartment)
    expect(parseMetadata(JSON.parse(JSON.stringify(built)))).toEqual(built)
  })

  it('are exact câmpurile formatului', () => {
    expect(Object.keys(buildMetadata(apartment)).sort()).toEqual(
      ['areaSqm', 'category', 'description', 'documents', 'image', 'images', 'location', 'name'],
    )
  })
})
