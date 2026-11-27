import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const useCartStore = create(
  persist(
    (set) => ({
      lines: [],
      addItem: (item, { variant = '', addons = [], quantity = 1, instructions = '' } = {}) => {
        const variantPrice = item.variants?.find((option) => option.name === variant)?.pricePaise ?? 0
        const addonPrice = addons.reduce((total, addon) => total + addon.pricePaise, 0)
        const unitPricePaise = item.pricePaise + variantPrice + addonPrice
        const lineId = [
          item.id,
          variant || 'standard',
          ...addons.map((addon) => addon.id).sort(),
        ].join(':')
        set((state) => {
          const existing = state.lines.find((line) => line.lineId === lineId)
          if (existing) {
            return {
              lines: state.lines.map((line) =>
                line.lineId === lineId
                  ? { ...line, quantity: line.quantity + quantity, instructions }
                  : line,
              ),
            }
          }
          return {
            lines: [
              ...state.lines,
              {
                lineId,
                itemId: item.id,
                name: item.name,
                quantity,
                unitPricePaise,
                variant,
                addons,
                instructions,
              },
            ],
          }
        })
      },
      setQuantity: (lineId, quantity) =>
        set((state) => ({
          lines:
            quantity > 0
              ? state.lines.map((line) =>
                  line.lineId === lineId ? { ...line, quantity } : line,
                )
              : state.lines.filter((line) => line.lineId !== lineId),
        })),
      removeItem: (lineId) =>
        set((state) => ({
          lines: state.lines.filter((line) => line.lineId !== lineId),
        })),
      clearCart: () => set({ lines: [] }),
    }),
    { name: 'royal-taste-cart-v1' },
  ),
)
