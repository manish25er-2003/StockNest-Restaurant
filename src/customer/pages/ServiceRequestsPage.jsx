import { BellRing, Check, Clock3, ReceiptText, Sparkles, UserRound } from 'lucide-react'
import { useState } from 'react'
import PageHeading from '../../components/PageHeading.jsx'
import StatusBadge from '../../components/StatusBadge.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'
import { formatTime } from '../../utils/format.js'

export default function ServiceRequestsPage() {
  const [notice, setNotice] = useState('')
  const tableId = useDemoStore((state) => state.lastTableId)
  const serviceRequests = useDemoStore((state) => state.serviceRequests)
  const addServiceRequest = useDemoStore((state) => state.addServiceRequest)
  const requests = serviceRequests.filter((request) => request.tableId === tableId)

  const request = (type) => {
    addServiceRequest({ tableId, type })
    setNotice(type === 'waiter' ? 'A team member has been notified.' : 'The reception team has been notified.')
    window.setTimeout(() => setNotice(''), 3500)
  }

  return (
    <div className="customer-page service-page">
      <PageHeading eyebrow={`WE ARE HERE FOR YOU · TABLE ${tableId}`} title="How can we help?" description="A little service is always just a tap away." />
      <div className="service-cards">
        <button className="service-request-card" type="button" onClick={() => request('waiter')}>
          <span className="service-card-icon"><BellRing size={22} /></span>
          <span><strong>Call a waiter</strong><small>Need a hand? We are happy to help.</small></span>
          <span className="service-card-arrow">→</span>
        </button>
        <button className="service-request-card" type="button" onClick={() => request('bill')}>
          <span className="service-card-icon service-card-gold"><ReceiptText size={22} /></span>
          <span><strong>Request the bill</strong><small>Ask us to prepare your bill.</small></span>
          <span className="service-card-arrow">→</span>
        </button>
      </div>
      {notice && <div className="inline-success"><Check size={17} />{notice}</div>}
      <section className="service-history">
        <div className="section-title-row"><div><p className="eyebrow">YOUR TABLE</p><h2>Recent requests</h2></div><Sparkles size={18} className="muted-icon" /></div>
        {requests.length ? requests.map((entry) => (
          <article className="request-history-row" key={entry.id}>
            <span className="request-history-icon">{entry.type === 'waiter' ? <UserRound size={17} /> : <ReceiptText size={17} />}</span>
            <span><strong>{entry.type === 'waiter' ? 'Waiter requested' : 'Bill requested'}</strong><small><Clock3 size={13} /> {formatTime(entry.createdAt)}</small></span>
            <StatusBadge status={entry.status} />
          </article>
        )) : (
          <div className="service-empty"><span>✨</span><p>No requests right now. Enjoy your meal!</p></div>
        )}
      </section>
    </div>
  )
}
