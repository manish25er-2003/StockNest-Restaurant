import { KeyRound, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BrandLogo from '../../components/BrandLogo.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'

export default function LoginPage() {
  const navigate = useNavigate()
  const [role, setRole] = useState('Admin')
  const setActiveRole = useDemoStore((state) => state.setRole)

  const enterDemo = (event) => {
    event.preventDefault()
    setActiveRole(role)
    navigate('/admin/dashboard')
  }

  return (
    <main className="login-page">
      <div className="login-showcase">
        <div className="login-brand"><BrandLogo className="login-brand-logo" /><span><strong>STOCKNEST</strong><small>Restaurant suite</small></span></div>
        <div className="login-showcase-copy">
          <span className="hero-kicker"><Sparkles size={14} /> YOUR RESTAURANT, IN HARMONY</span>
          <h1>Good service begins behind the scenes.</h1>
          <p>Keep every table, order and team member moving together.</p>
        </div>
        <div className="login-showcase-note"><span>“</span><p>A beautiful meal is a team effort.</p></div>
      </div>
      <section className="login-form-panel">
        <div className="login-mobile-brand"><BrandLogo className="login-mobile-logo" /><span>StockNest Restaurant</span></div>
        <div className="login-form-card">
          <span className="login-form-icon"><KeyRound size={20} /></span>
          <p className="eyebrow">WELCOME BACK</p>
          <h2>Enter the workspace</h2>
          <p className="login-description">This frontend demo uses a role switcher only. No account or authentication is required.</p>
          <form onSubmit={enterDemo}>
            <label htmlFor="demo-role">Choose a demo role</label>
            <select id="demo-role" value={role} onChange={(event) => setRole(event.target.value)}>
              {['Admin', 'Kitchen', 'Reception', 'Waiter'].map((option) => <option key={option}>{option}</option>)}
            </select>
            <button className="button button-primary button-full" type="submit">Continue to dashboard <span>→</span></button>
          </form>
          <p className="login-demo-footnote">All changes remain in this browser.</p>
        </div>
      </section>
    </main>
  )
}
