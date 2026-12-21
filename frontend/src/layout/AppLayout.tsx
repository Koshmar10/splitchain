import { Outlet } from 'react-router'
import { WalletBanner } from '../wallet/WalletBanner.tsx'
import { Header } from './Header.tsx'
import './AppLayout.css'

export function AppLayout() {
  return (
    <>
      <Header />

      <div className="banners">
        <WalletBanner />
      </div>

      <main className="page">
        <Outlet />
      </main>
    </>
  )
}
