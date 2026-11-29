export const initialTableQrTokens = {
  T01: 'sn-94c1a8f3d71b4e2c9f6a0d85b3e71240',
  T02: 'sn-2e6f0b9a41c7d835a3f19e60c5b2847d',
  T03: 'sn-b7813e49c2a650df8b194a76e03c5d2f',
  T04: 'sn-3d5a91c7e4f2086b1a63d9c5e70f842b',
  T05: 'sn-a42d7f0c9b315e68d2a4f7016c8e539b',
  T06: 'sn-67c4e1b9a03f825d4e6b1c7a9d2f5083',
  T07: 'sn-c9084b2d7a1e635f0c9d4b8a2e7153f6',
  T08: 'sn-1b7e5d03c9a642f80d3e61b7a95c284f',
  T09: 'sn-f2a8c6d1407b39e5a1d8f46c2b9057e3',
  T10: 'sn-5e3a9c1d7f284b60a4d2e8c1f63b9057',
}

export const tableOrderStatuses = [
  { value: 'pending', label: 'Pending', action: 'Accept order' },
  { value: 'accepted', label: 'Accepted', action: 'Start preparing' },
  { value: 'preparing', label: 'Preparing', action: 'Mark ready to collect' },
  { value: 'ready', label: 'Ready to Collect', action: 'Mark completed' },
  { value: 'completed', label: 'Completed', action: '' },
]

export const nextTableOrderStatus = {
  pending: 'accepted',
  accepted: 'preparing',
  preparing: 'ready',
  ready: 'completed',
}

export function createTableQrToken() {
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Secure random number generation is unavailable in this browser.')
  }

  const bytes = new Uint8Array(20)
  globalThis.crypto.getRandomValues(bytes)
  return `sn-${Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')}`
}

export function createUniqueTableQrToken(tables) {
  const existingTokens = new Set(tables.map((table) => table.qrToken))
  let token

  do {
    token = createTableQrToken()
  } while (existingTokens.has(token))

  return token
}
