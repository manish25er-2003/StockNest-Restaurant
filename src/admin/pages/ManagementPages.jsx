import { ArrowDownRight, ArrowUpRight, BarChart3, Check, Plus, Save, Users } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useEffect, useState } from 'react'
import PageHeading from '../../components/PageHeading.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice } from '../../utils/format.js'

const reportSales = [
  { day: 'Mon', sales: 8200, orders: 31 },
  { day: 'Tue', sales: 9400, orders: 37 },
  { day: 'Wed', sales: 7600, orders: 29 },
  { day: 'Thu', sales: 10800, orders: 41 },
  { day: 'Fri', sales: 9900, orders: 39 },
  { day: 'Sat', sales: 13600, orders: 52 },
  { day: 'Sun', sales: 12450, orders: 48 },
]

export function ReportsPage() {
  const stats = useDemoStore((state) => state.stats)
  const averageOrder = stats.totalOrders ? Math.round(stats.revenuePaise / stats.totalOrders) : 0
  return (
    <div className="workspace-page">
      <PageHeading eyebrow="INSIGHTS FOR YOUR NEXT GREAT SERVICE" title="Reports & analytics" description="A clear look at how the restaurant is doing this week." action={<span className="queue-count"><BarChart3 size={17} /> This week</span>} />
      <div className="report-metric-grid">
        <article className="report-metric-card"><span>Revenue this week</span><strong>{formatPrice(7195000)}</strong><small className="positive-note"><ArrowUpRight size={14} /> 12.8% vs. last week</small></article>
        <article className="report-metric-card"><span>Orders this week</span><strong>277</strong><small className="positive-note"><ArrowUpRight size={14} /> 8.4% vs. last week</small></article>
        <article className="report-metric-card"><span>Average order value</span><strong>{formatPrice(averageOrder)}</strong><small className="positive-note"><ArrowUpRight size={14} /> 3.1% vs. last week</small></article>
        <article className="report-metric-card"><span>Completion rate</span><strong>98.2%</strong><small className="positive-note"><ArrowDownRight size={14} /> 0.6% fewer delays</small></article>
      </div>
      <section className="admin-panel reports-chart-panel">
        <div className="panel-heading"><div><p className="eyebrow">WEEKLY PERFORMANCE</p><h2>Revenue by day</h2><p>Mock sales trend for this frontend demo</p></div><span className="chart-period-label">Last 7 days</span></div>
        <div className="report-chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={reportSales} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
              <defs><linearGradient id="reportFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#119b70" stopOpacity={0.18} /><stop offset="95%" stopColor="#119b70" stopOpacity={0.01} /></linearGradient></defs>
              <CartesianGrid stroke="#edf1ee" vertical={false} />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#8a9690', fontSize: 12 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#8a9690', fontSize: 11 }} tickFormatter={(value) => `₹${value / 1000}k`} />
              <Tooltip formatter={(value) => [formatPrice(value * 100), 'Revenue']} contentStyle={{ borderRadius: 12, border: '1px solid #e7ede9' }} />
              <Area type="monotone" dataKey="sales" stroke="#119b70" strokeWidth={2.5} fill="url(#reportFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="admin-panel report-table-panel">
        <div className="panel-heading"><div><p className="eyebrow">DAILY SUMMARY</p><h2>Orders & revenue</h2></div></div>
        <div className="responsive-table-wrap"><table className="admin-table"><thead><tr><th>DAY</th><th>ORDERS</th><th>REVENUE</th><th>AVERAGE ORDER</th></tr></thead><tbody>
          {reportSales.map((day) => <tr key={day.day}><td><strong>{day.day}</strong></td><td>{day.orders}</td><td>{formatPrice(day.sales * 100)}</td><td>{formatPrice((day.sales * 100) / day.orders)}</td></tr>)}
        </tbody></table></div>
      </section>
    </div>
  )
}

export function StaffPage() {
  const staff = useDemoStore((state) => state.staff)
  const addStaffMember = useDemoStore((state) => state.addStaffMember)
  const [form, setForm] = useState({ name: '', email: '', role: 'Waiter' })
  const [notice, setNotice] = useState('')
  const submit = (event) => {
    event.preventDefault()
    addStaffMember({ ...form, name: form.name.trim(), email: form.email.trim() })
    setForm({ name: '', email: '', role: 'Waiter' })
    setNotice('Team member added to the local demo.')
  }
  return (
    <div className="workspace-page">
      <PageHeading eyebrow="THE PEOPLE WHO MAKE IT HAPPEN" title="Staff" description="Manage the restaurant team and preview their role-based workspaces." />
      <form className="admin-panel inline-create-form staff-create-form" onSubmit={submit}>
        <label><span>Full name</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Team member name" required /></label>
        <label><span>Email</span><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@example.com" required /></label>
        <label><span>Role</span><select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>{['Admin', 'Kitchen', 'Reception', 'Waiter'].map((role) => <option key={role}>{role}</option>)}</select></label>
        <button className="button button-primary" type="submit"><Plus size={16} /> Add team member</button>
        {notice && <span className="form-feedback form-success">{notice}</span>}
      </form>
      <div className="admin-panel staff-list-panel">
        <div className="panel-heading"><div><p className="eyebrow">YOUR PEOPLE</p><h2>{staff.length} team members</h2></div><Users size={19} className="muted-icon" /></div>
        <div className="staff-list">
          {staff.map((member) => <article className="staff-row" key={member.id}>
            <span className="staff-avatar">{member.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
            <span className="staff-main"><strong>{member.name}</strong><small>{member.email}</small></span>
            <span className={`staff-role role-${member.role.toLowerCase()}`}>{member.role}</span>
            <span className="staff-active"><i /> Active</span>
          </article>)}
        </div>
      </div>
    </div>
  )
}

export function SettingsPage() {
  const restaurantName = useDemoStore((state) => state.restaurantName)
  const restaurantTagline = useDemoStore((state) => state.restaurantTagline)
  const updateRestaurant = useDemoStore((state) => state.updateRestaurant)
  const [form, setForm] = useState({ restaurantName, restaurantTagline })
  const [saved, setSaved] = useState(false)

  useEffect(() => setForm({ restaurantName, restaurantTagline }), [restaurantName, restaurantTagline])

  const submit = (event) => {
    event.preventDefault()
    updateRestaurant({ restaurantName: form.restaurantName.trim(), restaurantTagline: form.restaurantTagline.trim() })
    setSaved(true)
  }

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="MAKE IT YOURS" title="Restaurant settings" description="Update the branding guests see when they scan a table QR code." />
      <form className="admin-panel settings-form" onSubmit={submit}>
        <div className="form-section-heading"><span className="form-section-icon"><Save size={18} /></span><div><h2>Brand details</h2><p>Your changes update the customer menu immediately in this browser.</p></div></div>
        <div className="form-grid form-grid-two">
          <label><span>Restaurant name</span><input value={form.restaurantName} onChange={(event) => { setForm({ ...form, restaurantName: event.target.value }); setSaved(false) }} required /></label>
          <label><span>Tagline</span><input value={form.restaurantTagline} onChange={(event) => { setForm({ ...form, restaurantTagline: event.target.value }); setSaved(false) }} /></label>
          <label><span>Currency</span><input value="Indian Rupee (INR)" readOnly /></label>
          <label><span>Ordering mode</span><input value="QR code · Table service" readOnly /></label>
        </div>
        <div className="settings-note"><Check size={16} /> Mock settings are stored locally. No backend or Firebase connection is active.</div>
        <div className="form-actions"><button type="submit" className="button button-primary"><Save size={16} /> Save changes</button>{saved && <span className="form-feedback form-success">Settings saved</span>}</div>
      </form>
    </div>
  )
}

export function ProfilePage() {
  const profile = useDemoStore((state) => state.profile)
  const updateProfile = useDemoStore((state) => state.updateProfile)
  const [form, setForm] = useState(profile)
  const [saved, setSaved] = useState(false)
  useEffect(() => setForm(profile), [profile])

  const submit = (event) => {
    event.preventDefault()
    updateProfile({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() })
    setSaved(true)
  }

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="YOUR ACCOUNT" title="My profile" description="Keep your demo workspace contact details up to date." />
      <form className="admin-panel settings-form profile-form" onSubmit={submit}>
        <span className="profile-large-avatar">{form.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}</span>
        <div className="form-grid form-grid-two">
          <label><span>Full name</span><input value={form.name} onChange={(event) => { setForm({ ...form, name: event.target.value }); setSaved(false) }} required /></label>
          <label><span>Email address</span><input type="email" value={form.email} onChange={(event) => { setForm({ ...form, email: event.target.value }); setSaved(false) }} required /></label>
          <label><span>Phone number</span><input value={form.phone} onChange={(event) => { setForm({ ...form, phone: event.target.value }); setSaved(false) }} /></label>
        </div>
        <div className="form-actions"><button type="submit" className="button button-primary"><Save size={16} /> Save profile</button>{saved && <span className="form-feedback form-success">Profile updated</span>}</div>
      </form>
    </div>
  )
}
