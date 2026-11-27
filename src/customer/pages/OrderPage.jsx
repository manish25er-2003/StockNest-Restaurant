import { BadgeCheck, BellRing, ChefHat, CircleCheck, Clock3, ReceiptText, Utensils } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice, formatTime } from '../../utils/format.js'

const orderSteps = [
  { key: 'pending', label: 'Order received', icon: BadgeCheck },
  { key: 'preparing', label: 'In the kitchen', icon: ChefHat },
  { key: 'ready', label: 'Ready to serve', icon: Utensils },
  { key: 'completed', label: 'Enjoy your meal', icon: CircleCheck },
]

const orderStepIndex = { pending: 0, preparing: 1, ready: 2, completed: 3 }

export default function OrderPage() {
  const { orderId } = useParams()
  const order = useDemoStore((state) => state.orders.find((entry) => entry.id === orderId))
  const addServiceRequest = useDemoStore((state) => state.addServiceRequest)

  if (!order) {
    return (
      <div className="customer-page">
        <div className="empty-cart-card">
          <h1>We could not find this order</h1>
          <p>It may have been cleared from this demo device.</p>
          <Link className="button button-primary" to="/order-history">View order history</Link>
        </div>
      </div>
    )
  }

  const activeIndex = orderStepIndex[order.status] ?? 0

  return (
    <div className="customer-page order-page">
      <section className="order-confirmation-card">
        <div className="confirmation-icon"><CircleCheck size={30} /></div>
        <p className="eyebrow">THANK YOU FOR ORDERING</p>
        <h1>Your order is in good hands.</h1>
        <p>We have sent your order to the kitchen. Sit back and we will keep you updated.</p>
        <div className="order-reference">
          <span>Order <strong>#{order.orderNumber}</strong></span>
          <span><Clock3 size={15} /> Placed at {formatTime(order.createdAt)}</span>
        </div>
      </section>

      <section className="order-tracking-card">
        <div className="section-title-row">
          <div><p className="eyebrow">LIVE ORDER TRACKING</p><h2>Made with care, step by step</h2></div>
          <StatusBadge status={order.status} />
        </div>
        <div className="order-progress">
          {orderSteps.map((step, index) => {
            const Icon = step.icon
            const complete = index <= activeIndex
            return (
              <div className={`progress-step${complete ? ' is-complete' : ''}`} key={step.key}>
                <span className="progress-icon"><Icon size={18} /></span>
                <span>{step.label}</span>
              </div>
            )
          })}
        </div>
        {order.status === 'ready' && <p className="ready-message"><SparkleIcon /> Your order is ready. Our team will bring it to your table.</p>}
      </section>

      <div className="order-detail-grid">
        <section className="cart-lines-card">
          <div className="cart-card-heading"><div><h2>Order details</h2><p>Table {order.tableId}</p></div></div>
          {order.items.map((item, index) => (
            <div className="order-line" key={`${item.itemId}-${index}`}>
              <div><strong>{item.quantity} × {item.name}</strong>
                {item.variant && <small>{item.variant}</small>}
                {item.addons?.length > 0 && <small>{item.addons.map((addon) => addon.name).join(', ')}</small>}
                {item.instructions && <small>Note · {item.instructions}</small>}
              </div>
              <strong>{formatPrice(item.unitPricePaise * item.quantity)}</strong>
            </div>
          ))}
          <div className="summary-total"><span>Total</span><strong>{formatPrice(order.totalPaise)}</strong></div>
        </section>

        <aside className="order-help-card">
          <h2>Need anything?</h2>
          <p>Our team is just a tap away.</p>
          <button type="button" className="service-action" onClick={() => addServiceRequest({ tableId: order.tableId, type: 'waiter' })}>
            <span className="service-action-icon"><BellRing size={18} /></span>
            <span><strong>Call a waiter</strong><small>We will be right over</small></span>
          </button>
          <button type="button" className="service-action" onClick={() => addServiceRequest({ tableId: order.tableId, type: 'bill' })}>
            <span className="service-action-icon"><ReceiptText size={18} /></span>
            <span><strong>Request the bill</strong><small>Settle up when you are ready</small></span>
          </button>
          <Link className="order-more-link" to={`/menu/${order.tableId}`}>Order something else <span>→</span></Link>
        </aside>
      </div>
    </div>
  )
}

function SparkleIcon() {
  return <span aria-hidden="true">✦</span>
}
