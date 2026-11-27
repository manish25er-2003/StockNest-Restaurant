import { ArrowRight, BadgeCheck, Search, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import FoodImage from '../../components/FoodImage.jsx'
import { categories } from '../../mock-data/menuData.js'
import { useCartStore } from '../../store/useCartStore.js'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatPrice } from '../../utils/format.js'

function FoodCard({ item, tableId, onAdd }) {
  return (
    <article className="food-card">
      <Link className="food-card-image-link" to={`/menu/${tableId}/item/${item.id}`}>
        <FoodImage item={item} />
        {item.featured && <span className="food-card-ribbon"><Sparkles size={12} /> Guest favourite</span>}
        <span className={`veg-indicator${item.vegetarian ? '' : ' is-non-veg'}`} aria-label={item.vegetarian ? 'Vegetarian' : 'Non-vegetarian'} />
      </Link>
      <div className="food-card-content">
        <Link className="food-card-name" to={`/menu/${tableId}/item/${item.id}`}>{item.name}</Link>
        <p>{item.description}</p>
        <div className="food-card-footer">
          <strong>{formatPrice(item.pricePaise)}</strong>
          <button type="button" className="button button-small button-outline" onClick={() => onAdd(item)}>
            Add <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>
    </article>
  )
}

export default function MenuPage() {
  const { tableId = 'T05' } = useParams()
  const menuItems = useDemoStore((state) => state.menuItems)
  const restaurantName = useDemoStore((state) => state.restaurantName)
  const addToCart = useCartStore((state) => state.addItem)
  const [activeCategory, setActiveCategory] = useState('all')
  const [search, setSearch] = useState('')

  const filteredItems = menuItems.filter((item) => {
    const categoryMatches = activeCategory === 'all' || item.categoryId === activeCategory
    const searchMatches = `${item.name} ${item.description}`.toLowerCase().includes(search.toLowerCase())
    return categoryMatches && searchMatches && item.available
  })
  const featuredItems = menuItems.filter((item) => item.featured && item.available)
  const activeCategoryName = categories.find((category) => category.id === activeCategory)?.name

  return (
    <div className="customer-page">
      <section className="customer-hero">
        <div className="customer-hero-copy">
          <span className="hero-kicker"><Sparkles size={14} /> GOOD FOOD, GOOD MOOD</span>
          <h1>Welcome to <em>{restaurantName}</em></h1>
          <p>Discover something delicious, made fresh just for you.</p>
          <div className="hero-table-note"><BadgeCheck size={16} /> Dining at <strong>Table {tableId}</strong></div>
        </div>
        <div className="hero-decoration" aria-hidden="true">
          <span className="hero-decoration-ring" />
          <span className="hero-decoration-plate">🍽️</span>
          <span className="hero-decoration-spark">✦</span>
        </div>
        <div className="hero-gold-label">Made fresh<br /><strong>with love</strong></div>
      </section>

      <div className="menu-topline">
        <div>
          <p className="eyebrow">A TASTE OF SOMETHING LOVELY</p>
          <h2>Explore our menu</h2>
        </div>
        <label className="menu-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search dishes..."
            aria-label="Search dishes"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>

      <div className="category-scroller" role="tablist" aria-label="Food categories">
        <button
          type="button"
          role="tab"
          aria-selected={activeCategory === 'all'}
          className={`category-chip${activeCategory === 'all' ? ' is-selected' : ''}`}
          onClick={() => setActiveCategory('all')}
        >
          All dishes
        </button>
        {categories.map((category) => (
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === category.id}
            className={`category-chip${activeCategory === category.id ? ' is-selected' : ''}`}
            key={category.id}
            onClick={() => setActiveCategory(category.id)}
          >
            {category.name}
          </button>
        ))}
      </div>

      {activeCategory === 'all' && !search && featuredItems.length > 0 && (
        <section className="featured-section">
          <div className="section-title-row">
            <div>
              <p className="eyebrow">LOVED BY OUR GUESTS</p>
              <h2>House favourites</h2>
            </div>
            <span className="gold-caption"><Sparkles size={14} /> A little extra special</span>
          </div>
          <div className="food-grid">
            {featuredItems.map((item) => (
              <FoodCard key={item.id} item={item} tableId={tableId} onAdd={addToCart} />
            ))}
          </div>
        </section>
      )}

      <section className="all-menu-section">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">{activeCategoryName ? 'FRESH FROM THE KITCHEN' : 'PICK YOUR PLEASURE'}</p>
            <h2>{activeCategoryName || 'The full menu'}</h2>
          </div>
          <span className="item-count">{filteredItems.length} {filteredItems.length === 1 ? 'dish' : 'dishes'}</span>
        </div>
        {filteredItems.length ? (
          <div className="food-grid">
            {filteredItems.map((item) => (
              <FoodCard key={item.id} item={item} tableId={tableId} onAdd={addToCart} />
            ))}
          </div>
        ) : (
          <div className="empty-menu-state">
            <span>🍴</span>
            <h3>{search ? 'No dishes found' : 'More delicious things are on the way'}</h3>
            <p>
              {search
                ? 'Try another dish name or explore a different category.'
                : 'We are adding this category as soon as the final menu and prices are confirmed.'}
            </p>
            {search && <button className="text-button" type="button" onClick={() => setSearch('')}>Clear search <ArrowRight size={15} /></button>}
          </div>
        )}
      </section>
      <div className="menu-footnote">All dishes are prepared fresh. Please let our team know about any allergies.</div>
    </div>
  )
}
