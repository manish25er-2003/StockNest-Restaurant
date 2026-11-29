import { useOutletContext, useParams } from 'react-router-dom'
import MenuPage from './MenuPage.jsx'

export default function TableOrderPage() {
  const { tableToken } = useParams()
  const { table } = useOutletContext()

  return <MenuPage tableIdOverride={table.id} tableToken={tableToken} />
}
