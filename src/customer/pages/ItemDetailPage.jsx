import { ArrowLeft, Minus, Plus, ShoppingBag, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FoodImage from '../../components/FoodImage.jsx'
import { useCartStore } from '../../store/useCartStore.js'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice } from '../../utils/format.js'

export default function ItemDetailPage({ tableIdOverride, tableToken }) {
  const params = useParams()
  const tableId = tableIdOverride ?? params.tableId ?? 'T05'
  const itemId = params.itemId
  const navigate = useNavigate()
  const menuPath = tableToken ? `/table/${tableToken}` : `/menu/${tableId}`
  const checkoutPath = tableToken ? `/table/${tableToken}/checkout` : '/cart'
  const item = useDemoStore((state) => state.menuItems.find((entry) => entry.id === itemId))
  const addItem = useCartStore((state) => state.addItem)
  const [quantity, setQuantity] = useState(1)
  const [variantId, setVariantId] = useState('')
  const [addonIds, setAddonIds] = useState([])
  const [instructions, setInstructions] = useState('')

  if (!item) {
    return (
      <div className="customer-empty-page">
        <h1>We could not find that dish</h1>
        <Link className="button button-primary" to={menuPath}>Back to menu</Link>
      </div>
    )
  }

  const selectedVariant = item.variants?.find((option) => option.id === variantId)
  const selectedAddons = item.addons?.filter((addon) => addonIds.includes(addon.id)) ?? []
  const unitPrice = item.pricePaise + (selectedVariant?.pricePaise ?? 0) +
    selectedAddons.reduce((total, addon) => total + addon.pricePaise, 0)

  const toggleAddon = (addonId) => {
    setAddonIds((current) =>
      current.includes(addonId)
        ? current.filter((entry) => entry !== addonId)
        : [...current, addonId],
    )
  }

  const addToCart = () => {
    addItem(item, {
      variant: selectedVariant?.name ?? '',
      addons: selectedAddons,
      quantity,
      instructions: instructions.trim(),
    })
    navigate(checkoutPath)
  }

  return (
    <div className="customer-page item-detail-page">
      <Link to={menuPath} className="back-link"><ArrowLeft size={17} /> Back to menu</Link>
      <div className="item-detail-card">
        <div className="item-detail-photo">
          <FoodImage item={item} />
          {item.featured && <span className="gold-label"><Sparkles size={13} /> Guest favourite</span>}
        </div>
        <div className="item-detail-content">
          <span className={`veg-indicator item-veg${item.vegetarian ? '' : ' is-non-veg'}`} />
          <h1>{item.name}</h1>
          <p className="item-detail-description">{item.description}</p>
          <div className="item-detail-price">{formatPrice(item.pricePaise)} <span>per serving</span></div>

          {item.variants?.length > 0 && (
            <fieldset className="customization-group">
              <legend>Choose a variant</legend>
              {item.variants.map((variant) => (
                <label className="customization-option" key={variant.id}>
                  <input
                    type="radio"
                    name="variant"
                    checked={variantId === variant.id}
                    onChange={() => setVariantId(variant.id)}
                  />
                  <span>{variant.name}</span>
                  <strong>{variant.pricePaise ? `+${formatPrice(variant.pricePaise)}` : 'Included'}</strong>
                </label>
              ))}
            </fieldset>
          )}

          {item.addons?.length > 0 && (
            <fieldset className="customization-group">
              <legend>Add something extra</legend>
              {item.addons.map((addon) => (
                <label className="customization-option" key={addon.id}>
                  <input
                    type="checkbox"
                    checked={addonIds.includes(addon.id)}
                    onChange={() => toggleAddon(addon.id)}
                  />
                  <span>{addon.name}</span>
                  <strong>{formatPrice(addon.pricePaise)}</strong>
                </label>
              ))}
            </fieldset>
          )}

          <label className="field-label" htmlFor="special-instructions">Special instructions</label>
          <textarea
            id="special-instructions"
            className="text-area"
            placeholder="Allergies or preferences? Let our kitchen know."
            maxLength={200}
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
          />
          {!item.variants?.length && !item.addons?.length && (
            <p className="menu-price-note">Only confirmed menu prices are shown. Ask the team about custom options.</p>
          )}

          <div className="item-detail-actions">
            <div className="quantity-control" aria-label="Quantity">
              <button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))}><Minus size={16} /></button>
              <span>{quantity}</span>
              <button type="button" aria-label="Increase quantity" onClick={() => setQuantity((value) => value + 1)}><Plus size={16} /></button>
            </div>
            <button type="button" className="button button-primary button-grow" onClick={addToCart} disabled={!item.available}>
              <ShoppingBag size={18} /> Add · {formatPrice(unitPrice * quantity)}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
