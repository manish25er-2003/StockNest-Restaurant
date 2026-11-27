import { ChefHat, Clock3, ClipboardList, Home, ShoppingBag, Sparkles } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { useCartStore } from '../store/useCartStore.js'
import { useDemoStore } from '../store/useDemoStore.js'
import { formatPrice } from '../utils/format.js'

export default function CustomerLayout() {
  const { tableId } = useParams()
  const location = useLocation()
  const restaurantName = useDemoStore((state) => state.restaurantName)
  const lastTableId = useDemoStore((state) => state.lastTableId)
  const setLastTableId = useDemoStore((state) => state.setLastTableId)
  const lines = useCartStore((state) => state.lines)
  const itemCount = lines.reduce((total, line) => total + line.quantity, 0)
  const cartTotal = lines.reduce((total, line) => total + line.unitPricePaise * line.quantity, 0)
  const activeTableId = tableId || lastTableId || 'T05'
  const isCartPage = location.pathname === '/cart'

  useEffect(() => {
    if (tableId) setLastTableId(tableId.toUpperCase())
  }, [setLastTableId, tableId])

  const navClass = ({ isActive }) => `customer-nav-link${isActive ? ' is-active' : ''}`

  return (
    <div className="customer-app">
      <header className="customer-header">
        <div className="customer-header-inner">
          <Link className="brand-lockup" to={`/menu/${activeTableId}`}>
            <span className="brand-mark"><ChefHat size={20} strokeWidth={2.2} /></span>
            <span className="brand-copy">
              <strong>{restaurantName}</strong>
              <small>Freshly made, with love</small>
            </span>
          </Link>
          <div className="table-pill">
            <span className="table-indicator" />
            <span>Table <strong>{activeTableId}</strong></span>
          </div>
        </div>
      </header>

      <main className="customer-main">
        <Outlet />
      </main>

      {itemCount > 0 && !isCartPage && (
        <Link className="sticky-cart" to="/cart">
          <span className="sticky-cart-count">{itemCount}</span>
          <span><strong>View your cart</strong><small>{itemCount} item{itemCount === 1 ? '' : 's'}</small></span>
          <strong>{formatPrice(cartTotal)}</strong>
          <ShoppingBag size={19} />
        </Link>
      )}

      <nav className="customer-bottom-nav" aria-label="Customer navigation">
        <NavLink end to={`/menu/${activeTableId}`} className={navClass}>
          <Home size={19} /><span>Menu</span>
        </NavLink>
        <NavLink to="/order-history" className={navClass}>
          <ClipboardList size={19} /><span>My orders</span>
        </NavLink>
        <NavLink to="/service-requests" className={navClass}>
          <Sparkles size={19} /><span>Service</span>
        </NavLink>
        <NavLink to="/cart" className={navClass}>
          <span className="nav-icon-wrap">
            <ShoppingBag size={19} />
            {itemCount > 0 && <span className="nav-badge">{itemCount}</span>}
          </span>
          <span>Cart</span>
        </NavLink>
      </nav>
      <span className="customer-open-hours"><Clock3 size={14} /> Open today · 11:00 AM – 11:00 PM</span>
    </div>
  )
}
