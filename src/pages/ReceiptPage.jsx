import { ArrowLeft, Download, Printer } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'
import { useDemoStore } from '../store/useDemoStore.js'
import { downloadReceiptPdf, getReceiptDetails } from '../utils/receipt.js'
import { formatPrice } from '../utils/format.js'

function formatReceiptDate(value) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value))
}

export default function ReceiptPage() {
  const { orderId, tableToken } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const receiptElement = useRef(null)
  const autoDownloadStarted = useRef(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  const [downloadMessage, setDownloadMessage] = useState('')
  const order = useDemoStore((state) => state.orders.find((entry) => entry.id === orderId))
  const restaurantName = useDemoStore((state) => state.restaurantName)
  const restaurantTagline = useDemoStore((state) => state.restaurantTagline)
  const restaurantAddress = useDemoStore((state) => state.restaurantAddress)
  const restaurantContact = useDemoStore((state) => state.restaurantContact)
  const table = useDemoStore((state) => state.tables.find((entry) => entry.qrToken === tableToken))
  const isAdminReceipt = location.pathname.startsWith('/admin/')
  const isValidReceipt = order && (
    isAdminReceipt
      || (table && order.source === 'qr' && order.tableId === table.id)
  )
  const receipt = useMemo(() => (
    isValidReceipt
      ? getReceiptDetails(order, {
        name: restaurantName,
        tagline: restaurantTagline,
        address: restaurantAddress,
        contact: restaurantContact,
      })
      : null
  ), [isValidReceipt, order, restaurantName, restaurantTagline, restaurantAddress, restaurantContact])

  const handleDownload = async () => {
    if (!receiptElement.current || !receipt) return
    setDownloadError('')
    setDownloadMessage('')
    setIsDownloading(true)
    try {
      await downloadReceiptPdf(receiptElement.current, receipt.receiptNumber)
      setDownloadMessage('Receipt PDF downloaded.')
    } catch (error) {
      console.error('Unable to generate receipt PDF', error)
      setDownloadError('The PDF could not be generated. Please try again or use Print receipt.')
    } finally {
      setIsDownloading(false)
    }
  }

  useEffect(() => {
    if (searchParams.get('download') !== '1' || !receipt || autoDownloadStarted.current) return
    autoDownloadStarted.current = true
    navigate(location.pathname, { replace: true })
    void handleDownload()
  }, [searchParams, receipt, location.pathname, navigate])

  if (!isValidReceipt || !receipt) {
    return (
      <main className="receipt-page">
        <section className="receipt-unavailable">
          <h1>Receipt not available</h1>
          <p>We could not find this order receipt.</p>
          <Link className="button button-outline" to={isAdminReceipt ? '/admin/orders' : `/table/${tableToken ?? ''}`}>
            <ArrowLeft size={16} /> Go back
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className={`receipt-page${isAdminReceipt ? ' receipt-admin-page' : ''}`}>
      <div className="receipt-toolbar">
        <Link className="back-link" to={isAdminReceipt ? '/admin/orders' : `/table/${tableToken}/track/${order.id}`}>
          <ArrowLeft size={16} /> Back to {isAdminReceipt ? 'orders' : 'order'}
        </Link>
        <div className="receipt-toolbar-actions">
          <button className="button button-outline button-small" type="button" onClick={() => window.print()}>
            <Printer size={15} /> Print receipt
          </button>
          <button className="button button-primary button-small" type="button" onClick={handleDownload} disabled={isDownloading}>
            <Download size={15} /> {isDownloading ? 'Preparing PDF…' : 'Download PDF'}
          </button>
        </div>
      </div>
      {downloadError && <p className="form-feedback form-error receipt-download-error" role="alert">{downloadError}</p>}
      {downloadMessage && <p className="form-feedback form-success receipt-download-error" role="status">{downloadMessage}</p>}

      <article className="receipt-paper" ref={receiptElement}>
        <header className="receipt-brand">
          <BrandLogo className="receipt-logo" />
          <h1>{receipt.restaurantName}</h1>
          {receipt.restaurantTagline && <p>{receipt.restaurantTagline}</p>}
          {receipt.address && <p>{receipt.address}</p>}
          {receipt.contact && <p>{receipt.contact}</p>}
        </header>

        <div className="receipt-heading">
          <span>ORDER RECEIPT</span>
          <strong>{receipt.receiptNumber}</strong>
        </div>

        <dl className="receipt-meta">
          <div><dt>Date</dt><dd>{formatReceiptDate(receipt.date)}</dd></div>
          <div><dt>Customer</dt><dd>{receipt.customerName}</dd></div>
          <div><dt>Table</dt><dd>{receipt.tableNumber}</dd></div>
        </dl>

        <div className="receipt-items">
          <div className="receipt-items-heading">
            <span>Item</span><span>Qty</span><span>Price</span><span>Amount</span>
          </div>
          {receipt.items.map((item, index) => (
            <div className="receipt-item-row" key={`${item.itemId}-${index}`}>
              <div className="receipt-item-name">
                <strong>{item.name}</strong>
                {(item.variant || item.addons?.length > 0) && (
                  <small>{[item.variant, ...(item.addons ?? []).map((addon) => addon.name)].filter(Boolean).join(' · ')}</small>
                )}
              </div>
              <span>{item.quantity}</span>
              <span>{formatPrice(item.unitPricePaise)}</span>
              <strong>{formatPrice(item.lineTotalPaise)}</strong>
            </div>
          ))}
        </div>

        <div className="receipt-totals">
          <div><span>Subtotal</span><strong>{formatPrice(receipt.subtotalPaise)}</strong></div>
          <div>
            <span>Tax{receipt.taxPaise ? '' : ' (not configured)'}</span>
            <strong>{formatPrice(receipt.taxPaise)}</strong>
          </div>
          <div className="receipt-grand-total"><span>Grand total</span><strong>{formatPrice(receipt.grandTotalPaise)}</strong></div>
        </div>

        <footer className="receipt-thanks">
          <strong>Thank you for visiting us!</strong>
          <span>Please visit again.</span>
        </footer>
      </article>
    </main>
  )
}
