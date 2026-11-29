export default function BrandLogo({ className = '' }) {
  return (
    <img
      className={`stocknest-logo${className ? ` ${className}` : ''}`}
      src="/icons/stocknest-apple-touch-icon.png"
      alt="StockNest Restaurant"
    />
  )
}
