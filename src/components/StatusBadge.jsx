import { titleCase } from '../utils/format.js'

const statusLabels = {
  accepted: 'Accepted',
  ready: 'Ready to Collect',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" />
      {statusLabels[status] ?? titleCase(status)}
    </span>
  )
}
