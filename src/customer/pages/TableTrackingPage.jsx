import { BadgeCheck, ChefHat, CircleCheck, Clock3, Download, ReceiptText, Utensils } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice, formatTime } from '../../utils/format.js'

const trackingSteps = [
  { status: 'pending', label: 'Order received', Icon: BadgeCheck },
  { status: 'accepted', label: 'Accepted', Icon: CircleCheck },
  { status: 'preparing', label: 'Preparing', Icon: ChefHat },
  { status: 'ready', label: 'Ready to collect', Icon: Utensils },
  { status: 'completed', label: 'Completed', Icon: CircleCheck },
]

export default function TableTrackingPage() {
  const { orderId, tableToken } = useParams()
  const table = useDemoStore((state) => state.tables.find((entry) => entry.qrToken === tableToken))
  const order = useDemoStore((state) => state.orders.find((entry) => entry.id === orderId))

  if (!table || !order || order.source !== 'qr' || order.tableId !== table.id) {
    return (
      <div className="customer-page">
        <div className="empty-cart-card">
          <h1>We could not find this table order</h1>
          <p>Return to the table menu to start a new order.</p>
          <Link className="button button-primary" to={`/table/${tableToken}`}>Back to table menu</Link>
        </div>
      </div>
    )
  }

  const activeStep = trackingSteps.findIndex((step) => step.status === order.status)

  return (
    <div className="customer-page qr-tracking-page">
      <section className="order-confirmation-card">
        <div className="confirmation-icon"><CircleCheck size={30} /></div>
        <p className="eyebrow">ORDER RECEIVED</p>
        <h1>Thank you, {order.customerName}.</h1>
        <p>Your order has been sent to our team. We’ll update your status here.</p>
        <div className="order-reference">
          <span>Order <strong>#{order.orderNumber}</strong></span>
          <span><Clock3 size={15} /> {formatTime(order.createdAt)}</span>
        </div>
        <div className="receipt-actions">
          <Link className="button button-outline" to={`/table/${tableToken}/receipt/${order.id}`}>
            <ReceiptText size={16} /> View receipt
          </Link>
          <Link className="button button-primary" to={`/table/${tableToken}/receipt/${order.id}?download=1`}>
            <Download size={16} /> Download PDF
          </Link>
        </div>
      </section>

      <section className="order-tracking-card">
        <div className="section-title-row">
          <div><p className="eyebrow">TABLE {order.tableId}</p><h2>Order progress</h2></div>
          <StatusBadge status={order.status} />
        </div>
        <div className="qr-order-timeline">
          {trackingSteps.map(({ status, label, Icon }, index) => (
            <div className={`qr-order-step${index <= activeStep ? ' is-complete' : ''}`} key={status}>
              <span><Icon size={17} /></span><strong>{label}</strong>
            </div>
          ))}
        </div>
        {order.status === 'ready' && (
          <p className="ready-message">Your order is ready to collect. Please collect your food from the restaurant counter.</p>
        )}
        {order.status === 'completed' && (
          <div className="qr-completion-message">
            <p>Your order is ready! Please collect your food from the restaurant counter.</p>
            <strong>Thank you for visiting us!</strong>
          </div>
        )}
      </section>

      <section className="cart-lines-card qr-tracking-details">
        <div className="cart-card-heading"><div><h2>Order details</h2><p>{order.customerName} · Table {order.tableId}</p></div></div>
        {order.items.map((item, index) => (
          <div className="order-line" key={`${item.itemId}-${index}`}>
            <div><strong>{item.quantity} × {item.name}</strong></div>
            <strong>{formatPrice(item.unitPricePaise * item.quantity)}</strong>
          </div>
        ))}
        <div className="summary-total"><span>Total</span><strong>{formatPrice(order.totalPaise)}</strong></div>
      </section>
    </div>
  )
}
