export function getReceiptDetails(order, restaurant = {}) {
  const items = order.items.map((item) => ({
    ...item,
    lineTotalPaise: item.unitPricePaise * item.quantity,
  }))
  const subtotalPaise = items.reduce((total, item) => total + item.lineTotalPaise, 0)
  const grandTotalPaise = Number.isFinite(order.totalPaise) ? order.totalPaise : subtotalPaise
  const taxPaise = Number.isFinite(order.taxPaise)
    ? order.taxPaise
    : Math.max(0, grandTotalPaise - subtotalPaise)

  return {
    receiptNumber: order.receiptNumber || `ORD-${order.orderNumber}`,
    restaurantName: restaurant.name || '',
    restaurantTagline: restaurant.tagline || '',
    address: restaurant.address || '',
    contact: restaurant.contact || '',
    orderNumber: order.orderNumber,
    date: order.createdAt,
    customerName: order.customerName || 'Guest',
    tableNumber: order.tableId,
    items,
    subtotalPaise,
    taxPaise,
    grandTotalPaise,
  }
}

export async function downloadReceiptPdf(element, receiptNumber) {
  const { default: html2pdf } = await import('html2pdf.js')
  const filename = `${String(receiptNumber).replace(/[^a-zA-Z0-9-]/g, '')}-receipt.pdf`

  const blob = await html2pdf()
    .set({
      margin: [10, 10, 10, 10],
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
    })
    .from(element)
    .outputPdf('blob')
    .thenExternal((pdfBlob) => pdfBlob)

  const url = URL.createObjectURL(blob)
  const downloadLink = document.createElement('a')
  downloadLink.href = url
  downloadLink.download = filename
  downloadLink.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return { filename, size: blob.size, type: blob.type }
}
