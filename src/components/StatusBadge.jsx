import { titleCase } from '../utils/format.js'

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" />
      {titleCase(status)}
    </span>
  )
}
