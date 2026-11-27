import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  Clock3,
  CookingPot,
  Plus,
  QrCode,
  TableProperties,
  Utensils,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import PageHeading from '../../components/PageHeading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice, formatTime } from '../../utils/format.js'

const sales = [
  { day: 'Mon', sales: 8200 },
  { day: 'Tue', sales: 9400 },
  { day: 'Wed', sales: 7600 },
  { day: 'Thu', sales: 10800 },
  { day: 'Fri', sales: 9900 },
  { day: 'Sat', sales: 13600 },
  { day: 'Sun', sales: 12450 },
]

const statusColors = ['#d6a64f', '#119b70', '#6dbf9a', '#075b46']

function MetricCard({ label, value, note, icon: Icon, tone, trend }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon metric-${tone}`}><Icon size={19} /></div>
      <div className="metric-label">{label}</div>
      <strong className="metric-value">{value}</strong>
      <div className="metric-note">
        {trend && <span className={`metric-trend${trend.direction === 'down' ? ' trend-down' : ''}`}>{trend.direction === 'down' ? <ArrowDownRight size={13} /> : <ArrowUpRight size={13} />}{trend.value}</span>}
        <span>{note}</span>
      </div>
    </article>
  )
}

export default function DashboardPage() {
  const stats = useDemoStore((state) => state.stats)
  const orders = useDemoStore((state) => state.orders)
  const items = useDemoStore((state) => state.menuItems)
  const tables = useDemoStore((state) => state.tables)
  const popularCounts = useDemoStore((state) => state.popularCounts)
  const activeTables = tables.filter((table) => table.active).length
  const recentOrders = orders.slice(0, 5)
  const popularItems = [...items].sort(
    (first, second) => (popularCounts[second.id] ?? 0) - (popularCounts[first.id] ?? 0),
  ).slice(0, 4)
  const orderStatus = [
    { name: 'Pending', value: stats.pendingOrders },
    { name: 'Preparing', value: stats.preparingOrders },
    { name: 'Ready', value: stats.readyOrders },
    { name: 'Completed', value: stats.completedOrders },
  ]

  return (
    <div className="dashboard-page">
      <PageHeading
        eyebrow={new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()).toUpperCase()}
        title="Good afternoon, Aarav"
        description="Here is the heartbeat of your restaurant today."
        action={<Link className="button button-dark" to="/admin/orders"><ClipboardList size={16} /> View live orders</Link>}
      />

      <div className="dashboard-welcome-strip">
        <div><span className="welcome-strip-icon"><BellRing size={17} /></span><span><strong>Looking good today</strong><small>Your team is serving guests across {activeTables} active tables.</small></span></div>
        <span className="service-live"><i /> Live overview</span>
      </div>

      <section className="metrics-grid" aria-label="Today's key metrics">
        <MetricCard label="Today's revenue" value={formatPrice(stats.revenuePaise)} note="vs. yesterday" icon={CircleDollarSign} tone="green" trend={{ value: '12.8%', direction: 'up' }} />
        <MetricCard label="Total orders" value={stats.totalOrders} note="orders today" icon={ClipboardList} tone="gold" trend={{ value: '8.4%', direction: 'up' }} />
        <MetricCard label="Pending orders" value={stats.pendingOrders} note="need attention" icon={Clock3} tone="orange" />
        <MetricCard label="Completed" value={stats.completedOrders} note="successfully served" icon={CheckCircle2} tone="mint" trend={{ value: '6.2%', direction: 'up' }} />
        <MetricCard label="Active tables" value={`${activeTables}/${tables.length}`} note="currently occupied" icon={TableProperties} tone="blue" />
      </section>

      <section className="dashboard-chart-grid">
        <article className="admin-panel sales-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">YOUR PERFORMANCE</p><h2>Sales overview</h2><p>Revenue trend over the last 7 days</p></div>
            <select className="select-compact" aria-label="Sales chart period" defaultValue="7 days"><option>7 days</option><option>30 days</option></select>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#119b70" stopOpacity={0.2} /><stop offset="95%" stopColor="#119b70" stopOpacity={0.01} /></linearGradient></defs>
                <CartesianGrid stroke="#edf1ee" vertical={false} />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8a9690', fontSize: 12 }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#8a9690', fontSize: 11 }} tickFormatter={(value) => `₹${value / 1000}k`} />
                <Tooltip formatter={(value) => [formatPrice(value * 100), 'Sales']} contentStyle={{ borderRadius: 12, border: '1px solid #e7ede9', boxShadow: '0 8px 24px rgba(20,60,45,.08)' }} />
                <Area type="monotone" dataKey="sales" stroke="#119b70" strokeWidth={2.5} fill="url(#salesFill)" activeDot={{ r: 5, fill: '#075b46', strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="admin-panel order-status-panel">
          <div className="panel-heading"><div><p className="eyebrow">LIVE KITCHEN PULSE</p><h2>Order activity</h2><p>Today's order status</p></div><span className="panel-live-dot" /></div>
          <div className="order-status-content">
            <div className="status-donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={orderStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={76} paddingAngle={3} stroke="none">
                  {orderStatus.map((entry, index) => <Cell key={entry.name} fill={statusColors[index]} />)}
                </Pie><Tooltip /></PieChart>
              </ResponsiveContainer>
              <div className="donut-label"><strong>{stats.totalOrders}</strong><small>orders</small></div>
            </div>
            <div className="status-legend">
              {orderStatus.map((entry, index) => <div key={entry.name}><span><i style={{ backgroundColor: statusColors[index] }} />{entry.name}</span><strong>{entry.value}</strong></div>)}
            </div>
          </div>
        </article>
      </section>

      <section className="dashboard-lower-grid">
        <article className="admin-panel recent-orders-panel">
          <div className="panel-heading"><div><p className="eyebrow">FRESH OFF THE PASS</p><h2>Recent orders</h2></div><Link className="panel-link" to="/admin/orders">All orders <ArrowRight size={15} /></Link></div>
          <div className="responsive-table-wrap">
            <table className="admin-table">
              <thead><tr><th>ORDER</th><th>TABLE</th><th>ITEMS</th><th>TIME</th><th>STATUS</th><th>TOTAL</th></tr></thead>
              <tbody>
                {recentOrders.map((order) => <tr key={order.id}>
                  <td><strong className="order-number">#{order.orderNumber}</strong></td>
                  <td><span className="table-tag">{order.tableId}</span></td>
                  <td className="table-item-names">{order.items.map((item) => `${item.quantity} × ${item.name}`).join(', ')}</td>
                  <td>{formatTime(order.createdAt)}</td>
                  <td><StatusBadge status={order.status} /></td>
                  <td><strong>{formatPrice(order.totalPaise)}</strong></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </article>

        <article className="admin-panel popular-items-panel">
          <div className="panel-heading"><div><p className="eyebrow">GUEST FAVOURITES</p><h2>Popular dishes</h2></div><Utensils size={18} className="muted-icon" /></div>
          <div className="popular-items-list">
            {popularItems.map((item, index) => (
              <div className="popular-item-row" key={item.id}>
                <span className={`popular-rank rank-${index + 1}`}>{String(index + 1).padStart(2, '0')}</span>
                <span className="popular-item-avatar">{item.emoji}</span>
                <span className="popular-item-name"><strong>{item.name}</strong><small>{popularCounts[item.id] ?? 0} orders today</small></span>
                <strong className="popular-item-price">{formatPrice(item.pricePaise)}</strong>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="quick-actions-section">
        <div className="section-title-row"><div><p className="eyebrow">A FEW SHORTCUTS</p><h2>Quick actions</h2></div><Plus size={18} className="muted-icon" /></div>
        <div className="quick-action-grid">
          <Link to="/admin/kitchen"><span className="quick-action-icon quick-action-green"><CookingPot size={19} /></span><span><strong>Kitchen queue</strong><small>Manage preparation</small></span><ArrowRight size={16} /></Link>
          <Link to="/admin/qr-codes"><span className="quick-action-icon quick-action-gold"><QrCode size={19} /></span><span><strong>Table QR codes</strong><small>Preview and print</small></span><ArrowRight size={16} /></Link>
          <Link to="/admin/food-items"><span className="quick-action-icon quick-action-mint"><Utensils size={19} /></span><span><strong>Update menu</strong><small>Items and availability</small></span><ArrowRight size={16} /></Link>
          <Link to="/admin/reports"><span className="quick-action-icon quick-action-blue"><ArrowUpRight size={19} /></span><span><strong>View reports</strong><small>Explore performance</small></span><ArrowRight size={16} /></Link>
        </div>
      </section>
    </div>
  )
}
