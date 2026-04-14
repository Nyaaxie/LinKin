import { create } from 'zustand';
import { AppMode, MenuItem, OrderType } from '../types';

export type CartItem = MenuItem & { quantity: number };

type AppStore = {
    mode: AppMode;
    setMode: (mode: AppMode) => void;

    orderType: OrderType;
    setOrderType: (type: OrderType) => void;

    cart: CartItem[];
    addToCart: (item: MenuItem) => void;
    removeFromCart: (id: string) => void;
    clearCart: () => void;
    getCartTotal: () => number;
    getCartCount: () => number;
};

export const useAppStore = create<AppStore>((set, get) => ({
    mode: null,
    setMode: (mode) => set({ mode }),

    orderType: 'dine_in',
    setOrderType: (type) => set({ orderType: type }),

    cart: [],
    addToCart: (item) =>
        set((state) => {
            const existing = state.cart.find((c) => c.id === item.id);
            if (existing) {
                return {
                    cart: state.cart.map((c) =>
                        c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
                    ),
                };
            }
            return { cart: [...state.cart, { ...item, quantity: 1 }] };
        }),
    removeFromCart: (id) =>
        set((state) => ({
            cart: state.cart
                .map((c) => (c.id === id ? { ...c, quantity: c.quantity - 1 } : c))
                .filter((c) => c.quantity > 0),
        })),
    clearCart: () => set({ cart: [] }),
    getCartTotal: () =>
        get().cart.reduce((sum, c) => sum + c.price * c.quantity, 0),
    getCartCount: () =>
        get().cart.reduce((sum, c) => sum + c.quantity, 0),
}));