import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { categories as seedCategories, menuItems as seedMenuItems } from '../mock-data/menuData.js'
import {
  initialDashboardStats,
  initialOrders,
  initialTables,
  staffMembers as seedStaffMembers,
} from '../mock-data/orderData.js'

const counterByStatus = {
  pending: 'pendingOrders',
  preparing: 'preparingOrders',
  ready: 'readyOrders',
  completed: 'completedOrders',
}

export const useDemoStore = create(
  persist(
    (set, get) => ({
      role: 'Admin',
      restaurantName: 'Royal Taste',
      restaurantTagline: 'Good food, good mood.',
      lastTableId: 'T05',
      categories: seedCategories,
      menuItems: seedMenuItems,
      orders: initialOrders,
      tables: initialTables,
      serviceRequests: [],
      staff: seedStaffMembers,
      stats: initialDashboardStats,
      popularCounts: {
        'paneer-butter-masala': 18,
        'chicken-burger': 14,
        'margherita-pizza': 11,
        'veg-biryani': 8,
      },
      profile: {
        name: 'Aarav Sharma',
        email: 'aarav@royaltaste.demo',
        phone: '+91 98765 43210',
      },
      setRole: (role) => set({ role }),
      setLastTableId: (lastTableId) => set({ lastTableId }),
      addOrder: ({ tableId, lines }) => {
        let createdOrder
        set((state) => {
          const totalPaise = lines.reduce(
            (total, line) => total + line.unitPricePaise * line.quantity,
            0,
          )
          const orderNumber = String(
            Math.max(1056, ...state.orders.map((order) => Number(order.orderNumber) || 0)) + 1,
          )
          createdOrder = {
            id: `order-${Date.now()}`,
            orderNumber,
            tableId,
            items: lines.map((line) => ({
              itemId: line.itemId,
              name: line.name,
              quantity: line.quantity,
              unitPricePaise: line.unitPricePaise,
              variant: line.variant ?? '',
              addons: line.addons ?? [],
              instructions: line.instructions ?? '',
            })),
            totalPaise,
            status: 'pending',
            paymentStatus: 'unpaid',
            createdAt: new Date().toISOString(),
          }
          const popularCounts = { ...state.popularCounts }
          for (const line of lines) {
            popularCounts[line.itemId] = (popularCounts[line.itemId] ?? 0) + line.quantity
          }
          return {
            orders: [createdOrder, ...state.orders],
            lastTableId: tableId,
            stats: {
              ...state.stats,
              totalOrders: state.stats.totalOrders + 1,
              pendingOrders: state.stats.pendingOrders + 1,
            },
            popularCounts,
          }
        })
        return createdOrder
      },
      updateOrderStatus: (orderId, status) =>
        set((state) => {
          const order = state.orders.find((entry) => entry.id === orderId)
          if (!order || order.status === status) return state
          const stats = { ...state.stats }
          const previousCounter = counterByStatus[order.status]
          const nextCounter = counterByStatus[status]
          if (previousCounter) stats[previousCounter] = Math.max(0, stats[previousCounter] - 1)
          if (nextCounter) stats[nextCounter] += 1
          if (status === 'completed' && order.status !== 'completed') {
            stats.revenuePaise += order.totalPaise
          } else if (order.status === 'completed' && status !== 'completed') {
            stats.revenuePaise = Math.max(0, stats.revenuePaise - order.totalPaise)
          }
          return {
            stats,
            orders: state.orders.map((entry) =>
              entry.id === orderId
                ? { ...entry, status, updatedAt: new Date().toISOString() }
                : entry,
            ),
          }
        }),
      updateOrderPayment: (orderId, paymentStatus) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId ? { ...order, paymentStatus } : order,
          ),
        })),
      addServiceRequest: ({ tableId, type, note = '' }) => {
        const request = {
          id: `request-${Date.now()}`,
          tableId,
          type,
          note,
          status: 'open',
          createdAt: new Date().toISOString(),
        }
        set((state) => ({ serviceRequests: [request, ...state.serviceRequests] }))
        return request
      },
      resolveServiceRequest: (requestId) =>
        set((state) => ({
          serviceRequests: state.serviceRequests.map((request) =>
            request.id === requestId ? { ...request, status: 'resolved' } : request,
          ),
        })),
      addMenuItem: (item) =>
        set((state) => ({
          menuItems: [
            {
              ...item,
              id: item.id || `item-${Date.now()}`,
              available: true,
              popularCount: 0,
              featured: false,
              variants: [],
              addons: [],
            },
            ...state.menuItems,
          ],
        })),
      toggleMenuItem: (itemId) =>
        set((state) => ({
          menuItems: state.menuItems.map((item) =>
            item.id === itemId ? { ...item, available: !item.available } : item,
          ),
        })),
      addCategory: (name) =>
        set((state) => {
          if (state.categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
            return state
          }
          return {
            categories: [
              ...state.categories,
              { id: `category-${Date.now()}`, name },
            ],
          }
        }),
      addCustomization: ({ itemId, type, name, pricePaise }) =>
        set((state) => ({
          menuItems: state.menuItems.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  [type === 'variant' ? 'variants' : 'addons']: [
                    ...item[type === 'variant' ? 'variants' : 'addons'],
                    { id: `${type}-${Date.now()}`, name, pricePaise },
                  ],
                }
              : item,
          ),
        })),
      addTable: (table) =>
        set((state) => ({
          tables: [...state.tables, { ...table, id: table.id || `T${String(state.tables.length + 1).padStart(2, '0')}` }],
        })),
      toggleTable: (tableId) =>
        set((state) => ({
          tables: state.tables.map((table) =>
            table.id === tableId ? { ...table, active: !table.active } : table,
          ),
        })),
      updateRestaurant: ({ restaurantName, restaurantTagline }) =>
        set({ restaurantName, restaurantTagline }),
      updateProfile: (profile) => set({ profile }),
      addStaffMember: (staffMember) =>
        set((state) => ({
          staff: [{ ...staffMember, id: `staff-${Date.now()}` }, ...state.staff],
        })),
    }),
    {
      name: 'royal-taste-demo-v1',
      version: 1,
    },
  ),
)
