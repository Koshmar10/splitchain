import { useEffect, useState, type RefObject } from 'react'
import menuUser from '../assets/icons/menu-user.svg'
import { networkName } from '../config/network.ts'
import { formatEth, shortAddress } from '../lib/format.ts'
import { useWallet } from './useWallet.ts'
import './UserMenu.css'

// Unde merge focusul după închidere: pe avatar (Escape) sau pe butonul de conectare (Deconectare).
export type FocusAfterClose = 'avatar' | 'connect'

type UserMenuProps = {
  // Avatarul + meniul: un click aici nu e "în afară".
  containerRef: RefObject<HTMLElement | null>
  onClose: (focus?: FocusAfterClose) => void
}

export function UserMenu({ containerRef, onClose }: UserMenuProps) {
  const { address, chainId, balance, disconnect } = useWallet()
  const [feedback, setFeedback] = useState<{ text: string; error: boolean } | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose('avatar')
    }
    const onPointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [containerRef, onClose])

  useEffect(() => {
    if (!feedback) return
    const timer = setTimeout(() => setFeedback(null), 2000)
    return () => clearTimeout(timer)
  }, [feedback])

  const copyAddress = async () => {
    if (!address) return
    try {
      await navigator.clipboard.writeText(address)
      setFeedback({ text: 'Adresa a fost copiată', error: false })
    } catch {
      // clipboard lipsește pe http (în afară de localhost)
      setFeedback({ text: 'Nu s-a putut copia adresa', error: true })
    }
  }

  const handleDisconnect = async () => {
    onClose('connect')
    await disconnect()
  }

  return (
    <div className="user-menu" id="user-menu">
      <div className="user-menu__account">
        <div className="user-menu__avatar">
          <img src={menuUser} alt="" />
        </div>
        <div className="user-menu__account-text">
          <span className="mono" title={address ?? undefined}>
            {address && shortAddress(address)}
          </span>
          <span className="user-menu__network">MetaMask · {networkName(chainId)}</span>
        </div>
      </div>

      <hr className="user-menu__divider" />

      <div className="user-menu__balance">
        <span className="user-menu__balance-label">Sold</span>
        <span className="mono">{balance !== null ? formatEth(balance) : '—'}</span>
      </div>

      <button type="button" className="user-menu__link" onClick={copyAddress}>
        Copiază adresa
      </button>
      <span className={`user-menu__feedback${feedback?.error ? ' user-menu__feedback--error' : ''}`} role="status">
        {feedback?.text}
      </span>

      <hr className="user-menu__divider" />

      <button type="button" className="user-menu__disconnect" onClick={handleDisconnect}>
        Deconectare
      </button>
    </div>
  )
}
