import { ArrowRight, ClipboardList } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeading from '../../components/PageHeading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice, formatTime } from '../../utils/format.js'

export default function OrderHistoryPage() {
  const orders = useDemoStore((state) => state.orders)
  const tableId = useDemoStore((state) => state.lastTableId)
  const tableOrders = orders.filter((order) => order.tableId === tableId)

  return (
    <div className="customer-page history-page">
      <PageHeading eyebrow={`TABLE ${tableId}`} title="Your orders" description="Every delicious moment, all in one place." />
      {tableOrders.length ? (
        <div className="history-list">
          {tableOrders.map((order) => (
            <Link className="history-order-card" key={order.id} to={`/order/${order.id}`}>
              <span className="history-order-icon"><ClipboardList size={20} /></span>
              <span className="history-order-main">
                <span><strong>Order #{order.orderNumber}</strong><StatusBadge status={order.status} /></span>
                <small>{order.items.map((item) => `${item.quantity} × ${item.name}`).join(' · ')}</small>
                <small>{formatTime(order.createdAt)} · Table {order.tableId}</small>
              </span>
              <strong className="history-order-price">{formatPrice(order.totalPaise)}</strong>
              <ArrowRight className="history-arrow" size={17} />
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-cart-card">
          <h2>No orders just yet</h2>
          <p>Your next favourite meal is only a few taps away.</p>
          <Link className="button button-primary" to={`/menu/${tableId}`}>Browse menu</Link>
        </div>
      )}
    </div>
  )
}
