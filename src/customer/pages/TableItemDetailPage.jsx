import { useParams } from 'react-router-dom'
import ItemDetailPage from './ItemDetailPage.jsx'
import { useDemoStore } from '../../store/useDemoStore.js'

export default function TableItemDetailPage() {
  const { tableToken } = useParams()
  const tableId = useDemoStore((state) => state.tables.find((table) => table.qrToken === tableToken)?.id)

  return <ItemDetailPage tableIdOverride={tableId} tableToken={tableToken} />
}
