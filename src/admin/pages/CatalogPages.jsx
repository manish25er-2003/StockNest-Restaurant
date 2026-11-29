import { ArrowRight, Check, Download, Edit3, Plus, Printer, QrCode, Save, ToggleLeft, ToggleRight, Trash2, Utensils, X } from 'lucide-react'
import QRCode from 'qrcode'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeading from '../../components/PageHeading.jsx'
import FoodImage from '../../components/FoodImage.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice } from '../../utils/format.js'

export function MenuOverviewPage() {
  const categories = useDemoStore((state) => state.categories)
  const items = useDemoStore((state) => state.menuItems)
  const availableCount = items.filter((item) => item.available).length
  return (
    <div className="workspace-page">
      <PageHeading eyebrow="YOUR RESTAURANT, YOUR RECIPES" title="Menu overview" description="Keep your dishes and categories tidy, fresh and ready to order." action={<Link className="button button-primary" to="/admin/food-items"><Plus size={16} /> Add a food item</Link>} />
      <div className="catalog-summary-grid">
        <div className="catalog-summary-card"><span className="quick-action-icon quick-action-green"><Utensils size={19} /></span><span><small>Priced menu items</small><strong>{items.length}</strong></span></div>
        <div className="catalog-summary-card"><span className="quick-action-icon quick-action-gold"><ToggleRight size={19} /></span><span><small>Available to order</small><strong>{availableCount}</strong></span></div>
        <div className="catalog-summary-card"><span className="quick-action-icon quick-action-blue"><QrCode size={19} /></span><span><small>Menu categories</small><strong>{categories.length}</strong></span></div>
      </div>
      <div className="section-title-row admin-section-heading"><div><p className="eyebrow">MENU SECTIONS</p><h2>Browse by category</h2></div><Link className="panel-link" to="/admin/categories">Manage categories <ArrowRight size={15} /></Link></div>
      <div className="admin-category-grid">
        {categories.map((category) => {
          const count = items.filter((item) => item.categoryId === category.id).length
          return <Link to="/admin/food-items" className="admin-category-card" key={category.id}>
            <span className="category-card-emoji">{category.name === 'Burger' ? '🍔' : category.name === 'Pizza' ? '🍕' : category.name === 'Coffee' ? '☕' : '🍽️'}</span>
            <strong>{category.name}</strong>
            <small>{count} {count === 1 ? 'item' : 'items'}</small>
            <ArrowRight size={15} />
          </Link>
        })}
      </div>
    </div>
  )
}

export function CategoriesPage() {
  const categories = useDemoStore((state) => state.categories)
  const items = useDemoStore((state) => state.menuItems)
  const addCategory = useDemoStore((state) => state.addCategory)
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const submit = (event) => {
    event.preventDefault()
    const cleanName = name.trim()
    if (!cleanName) return
    if (categories.some((category) => category.name.toLowerCase() === cleanName.toLowerCase())) {
      setError('That category already exists.')
      return
    }
    addCategory(cleanName)
    setName('')
    setError('')
    setSaved(true)
  }

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="MENU ORGANIZATION" title="Categories" description="Group your dishes so guests can find exactly what they are craving." />
      <form className="inline-create-form admin-panel" onSubmit={submit}>
        <label><span>New category name</span><input value={name} onChange={(event) => { setName(event.target.value); setSaved(false); setError('') }} placeholder="e.g. Seasonal specials" required /></label>
        <button type="submit" className="button button-primary"><Plus size={16} /> Add category</button>
        {error && <span className="form-feedback form-error">{error}</span>}
        {saved && <span className="form-feedback form-success"><Check size={15} /> Category added</span>}
      </form>
      <div className="category-management-grid">
        {categories.map((category) => {
          const count = items.filter((item) => item.categoryId === category.id).length
          return <article className="category-management-card" key={category.id}>
            <span className="category-card-emoji">🍽️</span><div><strong>{category.name}</strong><small>{count} priced {count === 1 ? 'dish' : 'dishes'}</small></div>
          </article>
        })}
      </div>
    </div>
  )
}

export function FoodItemsPage() {
  const items = useDemoStore((state) => state.menuItems)
  const categories = useDemoStore((state) => state.categories)
  const addMenuItem = useDemoStore((state) => state.addMenuItem)
  const toggleMenuItem = useDemoStore((state) => state.toggleMenuItem)
  const [form, setForm] = useState({ name: '', description: '', categoryId: categories[0]?.id ?? '', price: '', image: '' })
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  const submit = (event) => {
    event.preventDefault()
    const price = Number(form.price)
    if (!Number.isFinite(price) || price <= 0) {
      setError('Enter a valid price greater than ₹0.')
      return
    }
    addMenuItem({
      id: `${form.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      name: form.name.trim(),
      description: form.description.trim() || 'Made fresh by our kitchen.',
      categoryId: form.categoryId,
      pricePaise: Math.round(price * 100),
      image: form.image.trim(),
      emoji: '🍽️',
      vegetarian: true,
    })
    setForm({ name: '', description: '', categoryId: categories[0]?.id ?? '', price: '', image: '' })
    setError('')
    setFeedback('Menu item added to this device.')
  }

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="DISHES & AVAILABILITY" title="Food items" description="Update what guests can order. Prices entered here are demo data stored in this browser." />
      <form className="admin-panel item-create-form" onSubmit={submit}>
        <div className="form-section-heading"><span className="form-section-icon"><Plus size={18} /></span><div><h2>Add a menu item</h2><p>Enter the confirmed menu price in rupees.</p></div></div>
        <div className="form-grid form-grid-two">
          <label><span>Dish name</span><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Garden salad" required /></label>
          <label><span>Category</span><select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
          <label><span>Price (₹)</span><input type="number" min="1" step="1" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="0" required /></label>
          <label><span>Photo URL <small>optional</small></span><input type="url" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} placeholder="https://..." /></label>
          <label className="form-field-wide"><span>Description <small>optional</small></span><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="A short, appetizing description" rows="2" /></label>
        </div>
        {(error || feedback) && <p className={`form-feedback${error ? ' form-error' : ' form-success'}`}>{error || feedback}</p>}
        <div className="form-actions"><button type="submit" className="button button-primary"><Plus size={16} /> Add food item</button></div>
      </form>
      <section className="admin-panel item-list-panel">
        <div className="panel-heading"><div><p className="eyebrow">CURRENT MENU</p><h2>{items.length} food items</h2></div><Link to="/admin/variants" className="panel-link">Variants & add-ons <ArrowRight size={15} /></Link></div>
        <div className="food-item-management-list">
          {items.map((item) => (
            <article className="food-item-management-row" key={item.id}>
              <FoodImage item={item} />
              <div className="food-item-management-main"><strong>{item.name}</strong><small>{categories.find((category) => category.id === item.categoryId)?.name ?? 'Uncategorized'}</small></div>
              <strong className="food-item-price">{formatPrice(item.pricePaise)}</strong>
              <span className={`availability-label${item.available ? ' is-available' : ''}`}>{item.available ? 'Available' : 'Hidden'}</span>
              <button type="button" className="icon-button" aria-label={`${item.available ? 'Hide' : 'Show'} ${item.name}`} onClick={() => toggleMenuItem(item.id)}>{item.available ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}</button>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

export function VariantsPage() {
  const items = useDemoStore((state) => state.menuItems)
  const addCustomization = useDemoStore((state) => state.addCustomization)
  const [itemId, setItemId] = useState(items[0]?.id ?? '')
  const [type, setType] = useState('variant')
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [message, setMessage] = useState('')
  const selectedItem = items.find((item) => item.id === itemId)
  const customizationOptions = (selectedItem ? [selectedItem] : []).flatMap((item) => [
    ...(item.variants ?? []).map((option) => ({ ...option, itemName: item.name, type: 'Variant' })),
    ...(item.addons ?? []).map((option) => ({ ...option, itemName: item.name, type: 'Add-on' })),
  ])

  const submit = (event) => {
    event.preventDefault()
    const priceValue = Number(price)
    if (!name.trim() || !Number.isFinite(priceValue) || priceValue < 0) return
    addCustomization({ itemId, type, name: name.trim(), pricePaise: Math.round(priceValue * 100) })
    setMessage('Option added. It will now appear in the customer item details.')
    setName('')
    setPrice('')
  }

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="CUSTOM ORDER OPTIONS" title="Variants & add-ons" description="Add confirmed option names and prices. These appear on customer item pages." />
      <form className="admin-panel inline-create-form customization-form" onSubmit={submit}>
        <label><span>Menu item</span><select value={itemId} onChange={(event) => setItemId(event.target.value)}>{items.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
        <label><span>Option type</span><select value={type} onChange={(event) => setType(event.target.value)}><option value="variant">Variant</option><option value="addon">Add-on</option></select></label>
        <label><span>Option name</span><input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Extra cheese" required /></label>
        <label><span>Additional price (₹)</span><input type="number" min="0" step="1" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="0" required /></label>
        <button type="submit" className="button button-primary"><Plus size={16} /> Add option</button>
        {message && <p className="form-feedback form-success">{message}</p>}
      </form>
      <div className="pricing-note"><span>ⓘ</span><p>Use only confirmed restaurant pricing. New options are saved locally and immediately available in the customer demo.</p></div>
      <section className="admin-panel item-list-panel">
        <div className="panel-heading"><div><p className="eyebrow">AVAILABLE CUSTOMIZATIONS</p><h2>{selectedItem?.name ?? 'Selected item'}</h2></div></div>
        {customizationOptions.length ? <div className="customization-table">
          {customizationOptions.map((option) => <div className="customization-row" key={option.id}><span>{option.type}</span><strong>{option.itemName} · {option.name}</strong><strong>{option.pricePaise ? `+${formatPrice(option.pricePaise)}` : 'Included'}</strong></div>)}
        </div> : <div className="simple-empty-note">No option prices have been entered yet. Add a confirmed variant or add-on above.</div>}
      </section>
    </div>
  )
}

export function TablesPage() {
  const tables = useDemoStore((state) => state.tables)
  const addTable = useDemoStore((state) => state.addTable)
  const updateTable = useDemoStore((state) => state.updateTable)
  const deleteTable = useDemoStore((state) => state.deleteTable)
  const toggleTable = useDemoStore((state) => state.toggleTable)
  const [capacity, setCapacity] = useState('4')
  const [notice, setNotice] = useState('')
  const [editingId, setEditingId] = useState('')
  const [draft, setDraft] = useState({ name: '', capacity: '4' })

  const submit = (event) => {
    event.preventDefault()
    const nextNumber = tables.reduce((max, table) => {
      const number = Number(table.id.replace(/^T/i, ''))
      return Number.isFinite(number) ? Math.max(max, number) : max
    }, 0) + 1
    const id = `T${String(nextNumber).padStart(2, '0')}`
    addTable({ id, name: `Table ${id.slice(1)}`, capacity: Number(capacity), active: true })
    setNotice(`${id} is ready to set up.`)
  }

  const saveTable = (event) => {
    event.preventDefault()
    const name = draft.name.trim()
    const capacityValue = Number(draft.capacity)
    if (!name || !Number.isInteger(capacityValue) || capacityValue < 1) return
    updateTable(editingId, { name, capacity: capacityValue })
    setEditingId('')
    setNotice(`${name} details updated.`)
  }

  const startEditing = (table) => {
    setEditingId(table.id)
    setDraft({ name: table.name, capacity: String(table.capacity) })
    setNotice('')
  }

  const removeTable = (table) => {
    if (!window.confirm(`Delete ${table.name}? Its QR link will stop working.`)) return
    deleteTable(table.id)
    if (editingId === table.id) setEditingId('')
    setNotice(`${table.name} deleted.`)
  }

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="TABLE MANAGEMENT" title="Tables" description="Create tables, update seating details, and manage the QR links guests use to order." action={<Link className="button button-outline" to="/admin/qr-codes"><QrCode size={16} /> View QR codes</Link>} />
      <form className="inline-create-form admin-panel table-create-form" onSubmit={submit}>
        <div><strong>Add a table</strong><small>New tables receive a unique QR menu link.</small></div>
        <label><span>Seats</span><select value={capacity} onChange={(event) => setCapacity(event.target.value)}><option value="2">2 seats</option><option value="4">4 seats</option><option value="6">6 seats</option><option value="8">8 seats</option></select></label>
        <button type="submit" className="button button-primary"><Plus size={16} /> Add table</button>
        {notice && <span className="form-feedback form-success">{notice}</span>}
      </form>
      <div className="table-management-grid">
        {tables.map((table) => <article className={`table-management-card${table.active ? '' : ' is-inactive'}`} key={table.id}>
          <div className="table-card-top"><span className="table-seat-icon">⌑</span><span className={`table-state${table.active ? ' state-active' : ''}`}><i />{table.active ? 'Active' : 'Inactive'}</span></div>
          {editingId === table.id ? (
            <form className="table-edit-form" onSubmit={saveTable}>
              <label><span>Table name</span><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} maxLength={40} required /></label>
              <label><span>Seats</span><select value={draft.capacity} onChange={(event) => setDraft({ ...draft, capacity: event.target.value })}>{[2, 4, 6, 8, 10, 12].map((seats) => <option value={seats} key={seats}>{seats} seats</option>)}</select></label>
              <div className="table-edit-actions">
                <button type="submit" className="button button-primary button-small"><Save size={14} /> Save</button>
                <button type="button" className="button button-outline button-small" onClick={() => setEditingId('')}><X size={14} /> Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <h2>{table.name}</h2><p>Table ID · {table.id}</p><small>Seats up to {table.capacity}</small>
              <div className="table-card-actions">
                <Link to="/admin/qr-codes">QR code <ArrowRight size={14} /></Link>
                <button type="button" className="text-button" onClick={() => startEditing(table)}><Edit3 size={14} /> Edit</button>
              </div>
              <div className="table-card-actions table-card-secondary-actions">
                <button type="button" className="text-button" onClick={() => toggleTable(table.id)}>{table.active ? 'Pause ordering' : 'Activate ordering'}</button>
                <button type="button" className="text-button text-danger" onClick={() => removeTable(table)}><Trash2 size={14} /> Delete</button>
              </div>
            </>
          )}
        </article>)}
      </div>
    </div>
  )
}

export function QRCodesPage() {
  const tables = useDemoStore((state) => state.tables)
  const [codes, setCodes] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const generateCodes = async () => {
      try {
        const entries = await Promise.all(tables.map(async (table) => {
          const menuUrl = `${window.location.origin}/table/${table.qrToken}`
          const dataUrl = await QRCode.toDataURL(menuUrl, {
            width: 220,
            margin: 1,
            color: { dark: '#073F33', light: '#FFFFFF' },
          })
          return [table.id, { dataUrl, menuUrl }]
        }))
        if (active) {
          setCodes(Object.fromEntries(entries))
          setError('')
        }
      } catch (qrError) {
        if (active) setError(`Could not create QR codes: ${qrError.message}`)
      }
    }
    generateCodes()
    return () => { active = false }
  }, [tables])

  return (
    <div className="workspace-page">
      <PageHeading eyebrow="SCAN TO ORDER" title="Table QR codes" description="Each code opens the customer menu for its table on this same app." action={<button className="button button-outline print-button" type="button" onClick={() => window.print()}><Printer size={16} /> Print codes</button>} />
      <div className="qr-info-banner"><QrCode size={19} /><p><strong>One unique QR link per table.</strong> Guests scan the code to open the menu for that table. QR table orders appear in Table orders in this admin workspace.</p></div>
      {error && <p className="form-feedback form-error">{error}</p>}
      <div className="qr-code-grid">
        {tables.map((table) => (
          <article className="qr-code-card" key={table.id}>
            <div className="qr-code-image">
              {codes[table.id] ? <img src={codes[table.id].dataUrl} alt={`QR code for ${table.name}`} /> : <span className="qr-code-loading">Preparing QR…</span>}
            </div>
            <p className="eyebrow">STOCKNEST RESTAURANT · TABLE {table.id}</p>
            <h2>{table.name}</h2>
            <p>Scan to browse and order</p>
            <Link to={`/table/${table.qrToken}`} className="qr-menu-link">Preview ordering <ArrowRight size={14} /></Link>
            {codes[table.id] && (
              <div className="qr-card-actions">
                <a className="button button-outline button-small" href={codes[table.id].dataUrl} download={`stocknest-${table.id}-qr.png`}><Download size={14} /> Download</a>
                <button className="button button-outline button-small" type="button" onClick={() => window.print()}><Printer size={14} /> Print</button>
              </div>
            )}
            {codes[table.id] && <a className="qr-url" href={codes[table.id].menuUrl}>{new URL(codes[table.id].menuUrl).host}/table/…{table.qrToken.slice(-6)}</a>}
          </article>
        ))}
      </div>
    </div>
  )
}
