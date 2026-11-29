import { BellRing, Check, Clock3, CookingPot, CreditCard, ReceiptText, Utensils } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '../../components/PageHeading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice, formatTime } from '../../utils/format.js'

function OrderCard({ order, actionLabel, onAction, secondaryLabel, onSecondary, showPayment = false, showReceipt = false }) {
  return (
    <article className="work-order-card">
      <div className="work-order-top">
        <div><span className="work-order-number">#{order.orderNumber}</span><span className="table-tag">{order.tableId}</span>{order.customerName && <span className="table-tag">{order.customerName}</span>}</div>
        <StatusBadge status={order.status} />
      </div>
      <div className="work-order-items">
        {order.items.map((item, index) => (
          <div className="work-order-item" key={`${item.itemId}-${index}`}>
            <span><strong>{item.quantity}×</strong> {item.name}</span>
            <strong>{formatPrice(item.unitPricePaise * item.quantity)}</strong>
          </div>
        ))}
      </div>
      {order.items.some((item) => item.instructions) && (
        <div className="order-instructions"><strong>Kitchen note</strong>{order.items.filter((item) => item.instructions).map((item) => item.instructions).join(' · ')}</div>
      )}
      <div className="work-order-footer">
        <span><Clock3 size={14} /> {formatTime(order.createdAt)} · {formatPrice(order.totalPaise)}</span>
        <div>
          {showPayment && <StatusBadge status={order.paymentStatus} />}
          {showReceipt && <Link className="button button-outline button-small" to={`/admin/receipts/${order.id}`}><ReceiptText size={14} /> View receipt</Link>}
          {secondaryLabel && <button type="button" className="button button-outline button-small" onClick={onSecondary}>{secondaryLabel}</button>}
          {actionLabel && <button type="button" className="button button-primary button-small" onClick={onAction}>{actionLabel}</button>}
        </div>
      </div>
    </article>
  )
}

function EmptyQueue({ title, message }) {
  return <div className="admin-empty-state"><span><Check size={23} /></span><h3>{title}</h3><p>{message}</p></div>
}

export function OrdersPage() {
  const [filter, setFilter] = useState('all')
  const orders = useDemoStore((state) => state.orders)
  const updateOrderStatus = useDemoStore((state) => state.updateOrderStatus)
  const filtered = orders.filter((order) => filter === 'all' || order.status === filter)
  const nextStatus = (order) => {
    if (order.status === 'pending') return order.source === 'qr' ? 'accepted' : 'preparing'
    if (order.status === 'accepted') return 'preparing'
    if (order.status === 'preparing') return 'ready'
    if (order.status === 'ready') return 'completed'
    return null
  }

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="SERVICE FLOOR" title="Orders" description="Follow every order from the first tap to the last bite." action={
        <label className="filter-select-label">Status
          <select className="select-compact" value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="all">All statuses</option><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="preparing">Preparing</option><option value="ready">Ready to collect</option><option value="completed">Completed</option>
          </select>
        </label>
      } />
      <div className="workspace-summary"><span><ClipboardIcon /> {filtered.length} {filter === 'all' ? 'recent orders' : `${filter} orders`}</span><span className="service-live"><i /> Live mock data</span></div>
      {filtered.length ? <div className="work-order-grid">
        {filtered.map((order) => <OrderCard
          key={order.id}
          order={order}
          showReceipt
          actionLabel={order.status === 'pending' ? order.source === 'qr' ? 'Accept order' : 'Start preparing' : order.status === 'accepted' ? 'Start preparing' : order.status === 'preparing' ? 'Mark ready' : order.status === 'ready' ? 'Mark collected' : ''}
          onAction={() => {
            const status = nextStatus(order)
            if (status) updateOrderStatus(order.id, status)
          }}
        />)}
      </div> : <EmptyQueue title="No orders match this filter" message="Choose another status to see more orders." />}
    </div>
  )
}

export function KitchenPage() {
  const orders = useDemoStore((state) => state.orders)
  const updateOrderStatus = useDemoStore((state) => state.updateOrderStatus)
  const queue = orders.filter((order) => order.status === 'pending' || order.status === 'accepted' || order.status === 'preparing')
  return (
    <div className="workspace-page">
      <PageHeading eyebrow="BACK OF HOUSE" title="Kitchen workspace" description="A clear view of what is cooking and what comes next." action={<span className="queue-count"><CookingPot size={17} /> {queue.length} in queue</span>} />
      <div className="kitchen-callout"><span><Utensils size={18} /></span><p><strong>Keep the pass moving.</strong> Update each order when it is ready for the floor team.</p></div>
      {queue.length ? <div className="work-order-grid">
        {queue.map((order) => <OrderCard
          key={order.id}
          order={order}
          actionLabel={order.status === 'pending' ? order.source === 'qr' ? 'Accept order' : 'Start preparing' : order.status === 'accepted' ? 'Start preparing' : 'Mark ready'}
          onAction={() => updateOrderStatus(order.id, order.status === 'pending' ? order.source === 'qr' ? 'accepted' : 'preparing' : order.status === 'accepted' ? 'preparing' : 'ready')}
        />)}
      </div> : <EmptyQueue title="Kitchen is all caught up" message="New orders will appear here as soon as guests place them." />}
    </div>
  )
}

export function ReceptionPage() {
  const orders = useDemoStore((state) => state.orders)
  const updateOrderStatus = useDemoStore((state) => state.updateOrderStatus)
  const readyOrders = orders.filter((order) => order.status === 'ready')
  return (
    <div className="workspace-page">
      <PageHeading eyebrow="FRONT OF HOUSE" title="Reception" description="Coordinate collection and keep guests informed." action={<span className="queue-count"><BellRing size={17} /> {readyOrders.length} ready</span>} />
      <div className="reception-banner"><span className="reception-banner-icon"><Check size={17} /></span><span><strong>Ready for collection</strong><small>Mark each order collected once it reaches the guest.</small></span></div>
      {readyOrders.length ? <div className="work-order-grid">
        {readyOrders.map((order) => <OrderCard
          key={order.id}
          order={order}
          actionLabel="Mark collected"
          onAction={() => updateOrderStatus(order.id, 'completed')}
        />)}
      </div> : <EmptyQueue title="Nothing waiting at reception" message="Orders marked ready by the kitchen will show up here." />}
    </div>
  )
}

export function WaiterPage() {
  const requests = useDemoStore((state) => state.serviceRequests)
  const resolveRequest = useDemoStore((state) => state.resolveServiceRequest)
  const openRequests = requests.filter((request) => request.status === 'open')
  return (
    <div className="workspace-page">
      <PageHeading eyebrow="GUEST CARE" title="Waiter requests" description="Help guests feel looked after, one table at a time." action={<span className="queue-count"><BellRing size={17} /> {openRequests.length} open</span>} />
      {requests.length ? (
        <div className="request-list admin-panel">
          {requests.map((request) => (
            <article className="admin-request-row" key={request.id}>
              <span className={`request-history-icon${request.type === 'bill' ? ' request-gold' : ''}`}>{request.type === 'bill' ? <ReceiptText size={17} /> : <BellRing size={17} />}</span>
              <div><strong>{request.type === 'bill' ? 'Bill requested' : 'Waiter requested'}</strong><small>Table {request.tableId} · {formatTime(request.createdAt)}</small>{request.note && <small>{request.note}</small>}</div>
              <StatusBadge status={request.status} />
              {request.status === 'open' && <button className="button button-outline button-small" type="button" onClick={() => resolveRequest(request.id)}>Resolve</button>}
            </article>
          ))}
        </div>
      ) : <EmptyQueue title="No service requests" message="Guest requests from the customer menu will appear here." />}
    </div>
  )
}

export function BillingPage() {
  const orders = useDemoStore((state) => state.orders)
  const updatePayment = useDemoStore((state) => state.updateOrderPayment)
  const payments = orders.filter((order) => order.status === 'ready' || order.status === 'completed')
  const paidTotal = payments.filter((order) => order.paymentStatus === 'paid').reduce((total, order) => total + order.totalPaise, 0)
  const unpaidTotal = payments.filter((order) => order.paymentStatus !== 'paid').reduce((total, order) => total + order.totalPaise, 0)

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="PAYMENTS & RECORDS" title="Billing" description="A simple view of bills ready to settle at the counter." />
      <div className="billing-summary-grid">
        <div className="billing-summary-card"><span className="metric-icon metric-green"><CreditCard size={19} /></span><span><small>Collected in demo</small><strong>{formatPrice(paidTotal)}</strong></span></div>
        <div className="billing-summary-card"><span className="metric-icon metric-gold"><ReceiptText size={19} /></span><span><small>Awaiting payment</small><strong>{formatPrice(unpaidTotal)}</strong></span></div>
      </div>
      {payments.length ? <div className="work-order-grid">
        {payments.map((order) => <OrderCard
          key={order.id}
          order={order}
          showPayment
          actionLabel={order.paymentStatus === 'paid' ? '' : 'Mark paid'}
          onAction={() => updatePayment(order.id, 'paid')}
          secondaryLabel={order.paymentStatus === 'paid' ? 'Mark unpaid' : ''}
          onSecondary={() => updatePayment(order.id, 'unpaid')}
        />)}
      </div> : <EmptyQueue title="No bills yet" message="Orders ready for collection will be listed here." />}
    </div>
  )
}

function ClipboardIcon() {
  return <ReceiptText size={16} />
}
