import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import PageHeading from '../../components/PageHeading.jsx'
import { useCartStore } from '../../store/useCartStore.js'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice } from '../../utils/format.js'

export default function TableCheckoutPage() {
  const { tableToken } = useParams()
  const navigate = useNavigate()
  const table = useDemoStore((state) => state.tables.find((entry) => entry.qrToken === tableToken))
  const addOrder = useDemoStore((state) => state.addOrder)
  const lines = useCartStore((state) => state.lines)
  const setQuantity = useCartStore((state) => state.setQuantity)
  const clearCart = useCartStore((state) => state.clearCart)
  const [customerName, setCustomerName] = useState('')
  const [error, setError] = useState('')
  const total = lines.reduce((sum, line) => sum + line.unitPricePaise * line.quantity, 0)

  const confirmOrder = (event) => {
    event.preventDefault()
    const name = customerName.trim()
    if (!name) {
      setError('Enter your name to confirm the order.')
      return
    }
    if (!lines.length) {
      setError('Add at least one menu item before confirming your order.')
      return
    }
    if (!table?.active) {
      setError('This table is no longer accepting orders.')
      return
    }

    const order = addOrder({
      tableId: table.id,
      lines,
      customerName: name,
      source: 'qr',
    })
    clearCart()
    navigate(`/table/${tableToken}/track/${order.id}`)
  }

  return (
    <div className="customer-page qr-checkout-page">
      <Link className="back-link" to={`/table/${tableToken}`}><ArrowLeft size={17} /> Back to menu</Link>
      <PageHeading eyebrow={`TABLE ${table?.id ?? ''}`} title="Confirm your order" description="Add your name so the team knows which order to call." />
      {!lines.length ? (
        <div className="empty-cart-card">
          <span className="empty-cart-icon"><ShoppingBag size={26} /></span>
          <h2>Your order is empty</h2>
          <p>Browse the menu and add your favourites first.</p>
          <Link className="button button-primary" to={`/table/${tableToken}`}>Explore the menu</Link>
        </div>
      ) : (
        <form className="qr-confirm-layout" onSubmit={confirmOrder}>
          <section className="cart-lines-card">
            <div className="cart-card-heading">
              <div><h2>Your selection</h2><p>Table {table?.id}</p></div>
            </div>
            {lines.map((line) => (
              <article className="cart-line" key={line.lineId}>
                <div className="cart-line-symbol">{line.name.includes('Burger') ? '🍔' : line.name.includes('Pizza') ? '🍕' : '🍛'}</div>
                <div className="cart-line-main">
                  <strong>{line.name}</strong>
                  {line.variant && <small>Variant · {line.variant}</small>}
                  {line.addons?.length > 0 && <small>{line.addons.map((addon) => addon.name).join(', ')}</small>}
                  <div className="quantity-control quantity-control-small">
                    <button type="button" aria-label={`Decrease ${line.name}`} onClick={() => setQuantity(line.lineId, line.quantity - 1)}><Minus size={14} /></button>
                    <span>{line.quantity}</span>
                    <button type="button" aria-label={`Increase ${line.name}`} onClick={() => setQuantity(line.lineId, line.quantity + 1)}><Plus size={14} /></button>
                  </div>
                </div>
                <strong className="cart-line-price">{formatPrice(line.unitPricePaise * line.quantity)}</strong>
              </article>
            ))}
            <label className="field-label qr-customer-name" htmlFor="qr-customer-name">Your name</label>
            <input
              id="qr-customer-name"
              className="text-input"
              type="text"
              autoComplete="name"
              maxLength={60}
              placeholder="Name for your order"
              value={customerName}
              onChange={(event) => { setCustomerName(event.target.value); setError('') }}
              required
            />
            {error && <p className="form-feedback form-error">{error}</p>}
          </section>

          <aside className="order-summary-card">
            <h2>Order summary</h2>
            <div className="summary-row"><span>Items ({lines.reduce((count, line) => count + line.quantity, 0)})</span><strong>{formatPrice(total)}</strong></div>
            <div className="summary-row"><span>Table</span><strong>{table?.id}</strong></div>
            <div className="summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
            <button className="button button-primary button-full" type="submit">Confirm order · {formatPrice(total)}</button>
            <p className="summary-footnote">No online payment required. Pay at the restaurant counter.</p>
          </aside>
        </form>
      )}
    </div>
  )
}
