import { useParams } from 'react-router'
import { PagePlaceholder } from './PagePlaceholder.tsx'

export function Asset() {
  const { id } = useParams()

  return (
    <PagePlaceholder title={`Activul #${id}`}>
      Galerie, informații, documente IPFS, istoric și panoul de cumpărare / buyout.
    </PagePlaceholder>
  )
}
