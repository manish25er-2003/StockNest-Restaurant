import { BellRing, Check, Clock3, Eye, ReceiptText, ShoppingBag } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '../../components/PageHeading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { nextTableOrderStatus, tableOrderStatuses } from '../../mock-data/tableOrderingData.js'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice, formatTime } from '../../utils/format.js'

export default function TableOrdersPage() {
  const [filter, setFilter] = useState('active')
  const orders = useDemoStore((state) => state.orders)
  const updateOrderStatus = useDemoStore((state) => state.updateOrderStatus)
  const tableOrders = useMemo(() => orders.filter((order) => order.source === 'qr'), [orders])
  const filteredOrders = tableOrders.filter((order) => (
    filter === 'all'
      || (filter === 'active' ? order.status !== 'completed' : order.status === filter)
  ))
  const pendingCount = tableOrders.filter((order) => order.status === 'pending').length

  return (
    <div className="workspace-page">
      <PageHeading
        eyebrow="TABLE QR ORDERS"
        title="Table orders"
        description="Review guest orders from table QR codes and move them through service."
        action={(
          <label className="filter-select-label">Status
            <select className="select-compact" value={filter} onChange={(event) => setFilter(event.target.value)}>
              <option value="active">Active orders</option>
              <option value="all">All orders</option>
              {tableOrderStatuses.map((status) => <option value={status.value} key={status.value}>{status.label}</option>)}
            </select>
          </label>
        )}
      />

      <div className="workspace-summary">
        <span><ShoppingBag size={16} /> {filteredOrders.length} {filter === 'all' ? 'table orders' : 'active table orders'}</span>
        <span className={pendingCount ? 'table-order-alert' : 'service-live'}>
          {pendingCount ? <BellRing size={14} /> : <i />}
          {pendingCount ? `${pendingCount} new order${pendingCount === 1 ? '' : 's'} to accept` : 'Live mock data'}
        </span>
      </div>

      {filteredOrders.length ? (
        <div className="work-order-grid table-order-grid">
          {filteredOrders.map((order) => {
            const nextStatus = nextTableOrderStatus[order.status]
            const nextStatusLabel = tableOrderStatuses.find((status) => status.value === order.status)?.action
            const tableToken = useDemoStore.getState().tables.find((table) => table.id === order.tableId)?.qrToken
            return (
              <article className={`work-order-card table-order-card${order.status === 'pending' ? ' is-new' : ''}`} key={order.id}>
                {order.status === 'pending' && <div className="new-order-label"><BellRing size={14} /> NEW ORDER RECEIVED</div>}
                <div className="work-order-top">
                  <div>
                    <span className="work-order-number">#{order.orderNumber}</span>
                    <span className="table-tag">Table {order.tableId}</span>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="table-order-customer">
                  <small>Customer</small>
                  <strong>{order.customerName || 'Guest'}</strong>
                </div>
                <div className="work-order-items">
                  {order.items.map((item, index) => (
                    <div className="work-order-item" key={`${item.itemId}-${index}`}>
                      <span><strong>{item.name} × {item.quantity}</strong></span>
                      <strong>{formatPrice(item.unitPricePaise * item.quantity)}</strong>
                    </div>
                  ))}
                </div>
                <div className="work-order-footer table-order-footer">
                  <span><Clock3 size={14} /> {formatTime(order.createdAt)} · <strong>{formatPrice(order.totalPaise)}</strong></span>
                  <div>
                    {tableToken && (
                      <Link className="button button-outline button-small" to={`/table/${tableToken}/track/${order.id}`}>
                        <Eye size={14} /> View
                      </Link>
                    )}
                    <Link className="button button-outline button-small" to={`/admin/receipts/${order.id}`}>
                      <ReceiptText size={14} /> Receipt
                    </Link>
                    {nextStatus && (
                      <button
                        type="button"
                        className="button button-primary button-small"
                        onClick={() => updateOrderStatus(order.id, nextStatus)}
                      >
                        {order.status === 'ready' ? <Check size={14} /> : null}
                        {nextStatusLabel}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="admin-empty-state table-orders-empty">
          <span><Check size={23} /></span>
          <h3>{tableOrders.length ? 'No orders match this status' : 'No table QR orders yet'}</h3>
          <p>Orders placed from guest table QR links will appear here.</p>
        </div>
      )}
    </div>
  )
}
