const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()

export const initialOrders = [
  {
    id: 'order-1056',
    orderNumber: '1056',
    tableId: 'T05',
    items: [
      {
        itemId: 'paneer-butter-masala',
        name: 'Paneer Butter Masala',
        quantity: 2,
        unitPricePaise: 24900,
        variant: '',
        addons: [],
        instructions: '',
      },
    ],
    totalPaise: 49800,
    status: 'ready',
    paymentStatus: 'unpaid',
    createdAt: hoursAgo(0.2),
  },
  {
    id: 'order-1055',
    orderNumber: '1055',
    tableId: 'T03',
    items: [
      {
        itemId: 'chicken-burger',
        name: 'Chicken Burger',
        quantity: 1,
        unitPricePaise: 19900,
        variant: '',
        addons: [],
        instructions: '',
      },
    ],
    totalPaise: 19900,
    status: 'preparing',
    paymentStatus: 'unpaid',
    createdAt: hoursAgo(0.35),
  },
  {
    id: 'order-1054',
    orderNumber: '1054',
    tableId: 'T07',
    items: [
      {
        itemId: 'margherita-pizza',
        name: 'Margherita Pizza',
        quantity: 1,
        unitPricePaise: 29900,
        variant: '',
        addons: [],
        instructions: '',
      },
    ],
    totalPaise: 29900,
    status: 'preparing',
    paymentStatus: 'unpaid',
    createdAt: hoursAgo(0.5),
  },
  {
    id: 'order-1053',
    orderNumber: '1053',
    tableId: 'T02',
    items: [
      {
        itemId: 'veg-biryani',
        name: 'Veg Biryani',
        quantity: 1,
        unitPricePaise: 24900,
        variant: '',
        addons: [],
        instructions: '',
      },
    ],
    totalPaise: 24900,
    status: 'completed',
    paymentStatus: 'paid',
    createdAt: hoursAgo(1.2),
  },
  {
    id: 'order-1052',
    orderNumber: '1052',
    tableId: 'T01',
    items: [
      {
        itemId: 'paneer-butter-masala',
        name: 'Paneer Butter Masala',
        quantity: 1,
        unitPricePaise: 24900,
        variant: '',
        addons: [],
        instructions: '',
      },
    ],
    totalPaise: 24900,
    status: 'completed',
    paymentStatus: 'paid',
    createdAt: hoursAgo(1.8),
  },
]

export const initialTables = Array.from({ length: 10 }, (_, index) => ({
  id: `T${String(index + 1).padStart(2, '0')}`,
  name: `Table ${String(index + 1).padStart(2, '0')}`,
  capacity: index < 4 ? 2 : 4,
  active: index < 8,
}))

export const initialDashboardStats = {
  revenuePaise: 1245000,
  totalOrders: 48,
  pendingOrders: 2,
  preparingOrders: 12,
  readyOrders: 8,
  completedOrders: 26,
}

export const staffMembers = [
  { id: 'staff-1', name: 'Aarav Sharma', role: 'Admin', email: 'aarav@royaltaste.demo' },
  { id: 'staff-2', name: 'Priya Menon', role: 'Kitchen', email: 'priya@royaltaste.demo' },
  { id: 'staff-3', name: 'Kabir Rao', role: 'Reception', email: 'kabir@royaltaste.demo' },
  { id: 'staff-4', name: 'Meera Joshi', role: 'Waiter', email: 'meera@royaltaste.demo' },
]
