import { Link, Outlet, useLocation, useParams } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import { useCartStore } from '../store/useCartStore.js'
import { useDemoStore } from '../store/useDemoStore.js'
import { formatPrice } from '../utils/format.js'

export default function TableOrderingLayout() {
  const { tableToken } = useParams()
  const location = useLocation()
  const restaurantName = useDemoStore((state) => state.restaurantName)
  const table = useDemoStore((state) => state.tables.find((entry) => entry.qrToken === tableToken))
  const lines = useCartStore((state) => state.lines)
  const itemCount = lines.reduce((total, line) => total + line.quantity, 0)
  const cartTotal = lines.reduce((total, line) => total + line.unitPricePaise * line.quantity, 0)
  const isMenuRoute = location.pathname === `/table/${tableToken}`
  const isCheckoutRoute = location.pathname.endsWith('/checkout')
  const isTrackingRoute = location.pathname.includes('/track/')

  if (!table || !table.active) {
    return (
      <main className="customer-app">
        <div className="customer-page qr-table-unavailable">
          <div className="qr-unavailable-mark"><BrandLogo /></div>
          <p className="eyebrow">STOCKNEST RESTAURANT</p>
          <h1>{table ? 'This table is not accepting orders' : 'This table link is not available'}</h1>
          <p>Please ask a member of our restaurant team for assistance.</p>
          <Link className="button button-outline" to="/admin/login">Staff workspace</Link>
        </div>
      </main>
    )
  }

  return (
    <div className="customer-app qr-customer-app">
      <header className="customer-header">
        <div className="customer-header-inner">
          <Link className="brand-lockup" to={`/table/${tableToken}`}>
            <BrandLogo className="customer-brand-logo" />
            <span className="brand-copy"><strong>{restaurantName}</strong></span>
          </Link>
          <div className="table-pill">
            <span className="table-indicator" />
            <span>Table <strong>{table.id}</strong></span>
          </div>
        </div>
      </header>

      {isMenuRoute && (
        <section className="qr-welcome-card">
          <p className="eyebrow">YOUR TABLE IS READY</p>
          <h1>Welcome to {restaurantName}</h1>
          <p>You’re seated at <strong>Table {table.id}</strong>. Explore the menu and order whenever you’re ready.</p>
        </section>
      )}

      <main className="customer-main qr-customer-main">
        <Outlet context={{ table, restaurantName }} />
      </main>

      {itemCount > 0 && !isCheckoutRoute && !isTrackingRoute && (
        <Link className="sticky-cart qr-sticky-cart" to={`/table/${tableToken}/checkout`}>
          <span className="sticky-cart-count">{itemCount}</span>
          <span><strong>Review your order</strong><small>{itemCount} item{itemCount === 1 ? '' : 's'}</small></span>
          <strong>{formatPrice(cartTotal)}</strong>
        </Link>
      )}
    </div>
  )
}
