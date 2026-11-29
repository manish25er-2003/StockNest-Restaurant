import {
  BarChart3,
  Bell,
  ChefHat,
  ChevronDown,
  ClipboardList,
  ClipboardCheck,
  CookingPot,
  CreditCard,
  Grid2X2,
  LayoutDashboard,
  Menu,
  QrCode,
  Settings,
  Tags,
  Users,
  Utensils,
  UserRound,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import { useDemoStore } from '../store/useDemoStore.js'

const navigation = [
  { section: 'Workspace' },
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, roles: ['Admin', 'Kitchen', 'Reception', 'Waiter'] },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList, roles: ['Admin', 'Kitchen', 'Reception', 'Waiter'] },
  { to: '/admin/table-orders', label: 'Table orders', icon: ClipboardCheck, roles: ['Admin'] },
  { to: '/admin/kitchen', label: 'Kitchen', icon: CookingPot, roles: ['Admin', 'Kitchen'] },
  { to: '/admin/reception', label: 'Reception', icon: Grid2X2, roles: ['Admin', 'Reception'] },
  { to: '/admin/waiter', label: 'Waiter requests', icon: Bell, roles: ['Admin', 'Waiter'] },
  { section: 'Restaurant' },
  { to: '/admin/menu', label: 'Menu overview', icon: Utensils, roles: ['Admin'] },
  { to: '/admin/categories', label: 'Categories', icon: Tags, roles: ['Admin'] },
  { to: '/admin/food-items', label: 'Food items', icon: ChefHat, roles: ['Admin'] },
  { to: '/admin/variants', label: 'Variants & add-ons', icon: Grid2X2, roles: ['Admin'] },
  { to: '/admin/tables', label: 'Tables', icon: Grid2X2, roles: ['Admin', 'Waiter'] },
  { to: '/admin/qr-codes', label: 'QR codes', icon: QrCode, roles: ['Admin'] },
  { to: '/admin/billing', label: 'Billing', icon: CreditCard, roles: ['Admin', 'Reception'] },
  { section: 'Management' },
  { to: '/admin/staff', label: 'Staff', icon: Users, roles: ['Admin'] },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3, roles: ['Admin'] },
  { to: '/admin/settings', label: 'Settings', icon: Settings, roles: ['Admin'] },
  { to: '/admin/profile', label: 'My profile', icon: UserRound, roles: ['Admin', 'Kitchen', 'Reception', 'Waiter'] },
]

const roleAccess = {
  Admin: ['/admin'],
  Kitchen: ['/admin/dashboard', '/admin/orders', '/admin/kitchen', '/admin/profile'],
  Reception: ['/admin/dashboard', '/admin/orders', '/admin/reception', '/admin/billing', '/admin/profile'],
  Waiter: ['/admin/dashboard', '/admin/orders', '/admin/tables', '/admin/waiter', '/admin/profile'],
}

function AccessDenied() {
  return (
    <section className="admin-panel access-denied">
      <div className="empty-cart-icon"><UserRound size={23} /></div>
      <h2>This workspace is not available for your demo role</h2>
      <p>Use the role switcher in the header to preview another team workspace.</p>
    </section>
  )
}

export default function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const role = useDemoStore((state) => state.role)
  const setRole = useDemoStore((state) => state.setRole)
  const profile = useDemoStore((state) => state.profile)
  const requests = useDemoStore((state) => state.serviceRequests)
  const orders = useDemoStore((state) => state.orders)
  const location = useLocation()
  const openRequests = requests.filter((request) => request.status === 'open').length
  const pendingOrders = orders.filter((order) => order.status === 'pending').length
  const pendingTableOrders = orders.filter((order) => order.source === 'qr' && order.status === 'pending').length
  const notifications = openRequests + pendingOrders
  const activeAccess = roleAccess[role] ?? roleAccess.Admin
  const permitted = activeAccess.some((path) => location.pathname === path || location.pathname.startsWith(`${path}/`))
  const visibleNav = navigation.filter((entry, index) => {
    if (!entry.section) return entry.roles?.includes(role)
    const nextSectionIndex = navigation.findIndex((candidate, candidateIndex) => candidateIndex > index && candidate.section)
    const groupEnd = nextSectionIndex < 0 ? navigation.length : nextSectionIndex
    return navigation.slice(index + 1, groupEnd).some((candidate) => candidate.roles?.includes(role))
  })

  const closeDrawer = () => setDrawerOpen(false)

  return (
    <div className="admin-app">
      {drawerOpen && <button className="admin-drawer-scrim" aria-label="Close navigation" onClick={closeDrawer} />}
      <aside className={`admin-sidebar${drawerOpen ? ' is-open' : ''}`}>
        <Link className="admin-brand" to="/admin/dashboard" onClick={closeDrawer}>
          <BrandLogo className="admin-brand-logo" />
          <span><strong>STOCKNEST</strong><small>Restaurant suite</small></span>
          <button type="button" className="sidebar-close" aria-label="Close navigation" onClick={(event) => { event.preventDefault(); closeDrawer() }}><X size={18} /></button>
        </Link>
        <div className="sidebar-location"><span className="location-dot" /><span><strong>Downtown branch</strong><small>Service is online</small></span></div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {visibleNav.map((entry, index) => entry.section ? (
            <p className="nav-section-label" key={`${entry.section}-${index}`}>{entry.section}</p>
          ) : (
            <NavLink
              to={entry.to}
              key={entry.to}
              className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
              onClick={closeDrawer}
            >
              <entry.icon size={17} strokeWidth={1.9} />
              <span>{entry.label}</span>
              {entry.to === '/admin/waiter' && openRequests > 0 && <span className="nav-count">{openRequests}</span>}
              {entry.to === '/admin/table-orders' && pendingTableOrders > 0 && <span className="nav-count">{pendingTableOrders}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-role-card">
            <span className="role-avatar">{role.slice(0, 1)}</span>
            <span><strong>{role} workspace</strong><small>Demo role active</small></span>
            <ChevronDown size={15} />
          </div>
          <Link className="sidebar-customer-link" to={`/menu/${useDemoStore.getState().lastTableId}`}>
            <Utensils size={15} /> Open customer menu
          </Link>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-start">
            <button type="button" className="icon-button mobile-menu-button" aria-label="Open navigation" onClick={() => setDrawerOpen(true)}><Menu size={21} /></button>
            <div className="admin-breadcrumb"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{navigation.find((entry) => entry.to === location.pathname)?.label ?? 'Overview'}</strong></div>
          </div>
          <div className="admin-topbar-actions">
            <div className="role-select-wrap">
              <span>Preview as</span>
              <select aria-label="Preview role" value={role} onChange={(event) => setRole(event.target.value)}>
                {['Admin', 'Kitchen', 'Reception', 'Waiter'].map((option) => <option key={option}>{option}</option>)}
              </select>
              <ChevronDown size={13} />
            </div>
            <div className="notification-wrap">
              <button type="button" className="icon-button notification-button" aria-label={`Notifications${notifications ? `, ${notifications} new` : ''}`} onClick={() => setNotificationsOpen((open) => !open)}>
                <Bell size={19} />
                {notifications > 0 && <span className="notification-dot">{notifications}</span>}
              </button>
              {notificationsOpen && (
                <div className="notification-popover">
                  <div className="popover-heading"><strong>Updates</strong><span>{notifications} active</span></div>
                  {pendingOrders > 0 && <Link to="/admin/orders" onClick={() => setNotificationsOpen(false)}><span className="notification-icon"><ClipboardList size={16} /></span><span><strong>{pendingOrders} new orders</strong><small>Ready for the team to review</small></span></Link>}
                  {openRequests > 0 && <Link to="/admin/waiter" onClick={() => setNotificationsOpen(false)}><span className="notification-icon notification-gold"><Bell size={16} /></span><span><strong>{openRequests} service requests</strong><small>Guests are waiting for assistance</small></span></Link>}
                  {!notifications && <p className="popover-empty">You are all caught up.</p>}
                </div>
              )}
            </div>
            <div className="admin-user-chip"><span className="user-avatar">{profile.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span><span><strong>{role === 'Admin' ? profile.name : `${role} team`}</strong><small>{role}</small></span></div>
          </div>
        </header>
        <main className="admin-content">
          {permitted ? <Outlet /> : <AccessDenied />}
          <footer className="admin-footer"><span>StockNest Restaurant · Demo workspace</span><span>Changes are saved on this device</span></footer>
        </main>
      </div>
    </div>
  )
}
