const raw = import.meta.env.VITE_PINATA_GATEWAY?.trim()

// Acceptă host-ul cu sau fără https:// și cu sau fără slash la final.
export const ipfsGateway = raw
  ? `https://${raw.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`
  : 'https://ipfs.io'
