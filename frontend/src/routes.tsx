import { createBrowserRouter } from 'react-router'
import { AppLayout } from './layout/AppLayout.tsx'
import { Landing } from './pages/Landing.tsx'
import { Marketplace } from './pages/Marketplace.tsx'
import { Asset } from './pages/Asset.tsx'
import { Portfolio } from './pages/Portfolio.tsx'
import { SellNew } from './pages/SellNew.tsx'
import { SellerDashboard } from './pages/SellerDashboard.tsx'
import { NotFound } from './pages/NotFound.tsx'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <Landing /> },
      { path: '/marketplace', element: <Marketplace /> },
      { path: '/asset/:id', element: <Asset /> },
      { path: '/portfolio', element: <Portfolio /> },
      { path: '/sell/new', element: <SellNew /> },
      { path: '/sell', element: <SellerDashboard /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])
