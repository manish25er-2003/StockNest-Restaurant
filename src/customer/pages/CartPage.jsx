import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import PageHeading from '../../components/PageHeading.jsx'
import { useCartStore } from '../../store/useCartStore.js'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice } from '../../utils/format.js'

export default function CartPage() {
  const navigate = useNavigate()
  const lines = useCartStore((state) => state.lines)
  const setQuantity = useCartStore((state) => state.setQuantity)
  const removeItem = useCartStore((state) => state.removeItem)
  const clearCart = useCartStore((state) => state.clearCart)
  const addOrder = useDemoStore((state) => state.addOrder)
  const tableId = useDemoStore((state) => state.lastTableId)
  const total = lines.reduce((sum, line) => sum + line.unitPricePaise * line.quantity, 0)
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0)

  const placeOrder = () => {
    if (lines.length === 0) return
    const order = addOrder({ tableId, lines })
    clearCart()
    navigate(`/order/${order.id}`)
  }

  return (
    <div className="customer-page cart-page">
      <Link className="back-link" to={`/menu/${tableId}`}><ArrowLeft size={17} /> Continue browsing</Link>
      <PageHeading eyebrow={`TABLE ${tableId}`} title="Your cart" description="A little something delicious is almost yours." />
      {lines.length === 0 ? (
        <div className="empty-cart-card">
          <span className="empty-cart-icon"><ShoppingBag size={26} /></span>
          <h2>Your cart is waiting for something lovely</h2>
          <p>Take a look through the menu and add your favourites.</p>
          <Link className="button button-primary" to={`/menu/${tableId}`}>Explore the menu</Link>
        </div>
      ) : (
        <div className="cart-layout">
          <section className="cart-lines-card">
            <div className="cart-card-heading">
              <div><h2>Your selection</h2><p>{itemCount} item{itemCount === 1 ? '' : 's'} from our kitchen</p></div>
              <button type="button" className="text-button text-danger" onClick={clearCart}>Clear cart</button>
            </div>
            {lines.map((line) => (
              <article className="cart-line" key={line.lineId}>
                <div className="cart-line-symbol">{line.name.includes('Burger') ? '🍔' : line.name.includes('Pizza') ? '🍕' : '🍛'}</div>
                <div className="cart-line-main">
                  <strong>{line.name}</strong>
                  {line.variant && <small>Variant · {line.variant}</small>}
                  {line.addons?.length > 0 && <small>{line.addons.map((addon) => addon.name).join(', ')}</small>}
                  {line.instructions && <small>Note · {line.instructions}</small>}
                  <div className="cart-line-controls">
                    <div className="quantity-control quantity-control-small">
                      <button type="button" aria-label={`Decrease ${line.name}`} onClick={() => setQuantity(line.lineId, line.quantity - 1)}><Minus size={14} /></button>
                      <span>{line.quantity}</span>
                      <button type="button" aria-label={`Increase ${line.name}`} onClick={() => setQuantity(line.lineId, line.quantity + 1)}><Plus size={14} /></button>
                    </div>
                    <button className="icon-button subtle-danger" type="button" aria-label={`Remove ${line.name}`} onClick={() => removeItem(line.lineId)}><Trash2 size={16} /></button>
                  </div>
                </div>
                <strong className="cart-line-price">{formatPrice(line.unitPricePaise * line.quantity)}</strong>
              </article>
            ))}
          </section>

          <aside className="order-summary-card">
            <h2>Order summary</h2>
            <div className="summary-row"><span>Items ({itemCount})</span><strong>{formatPrice(total)}</strong></div>
            <div className="summary-row"><span>Service</span><span className="summary-included">At your table</span></div>
            <div className="summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
            <button className="button button-primary button-full" type="button" onClick={placeOrder}>
              Place order <span>·</span> {formatPrice(total)}
            </button>
            <p className="summary-footnote">No payment is collected in this demo. You can pay at the counter.</p>
          </aside>
        </div>
      )}
    </div>
  )
}
