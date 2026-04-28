export type AppMode = 'cashier' | 'customer' | null;
export type OrderType = 'dine_in' | 'takeout';

export type Category = {
    id: string;
    name: string;
    sort_order: number;
};

export type ItemSize = {
    label: string;
    price: number;
};

export type MenuItem = {
    id: string;
    category_id: string;
    name: string;
    price: number;
    image_path?: string;
    is_available: boolean;
    sizes?: ItemSize[] | null;
};

export type OrderStatus = 'pending' | 'preparing' | 'done';
export type PaymentMethod = 'gcash' | 'counter';

export type OrderItem = {
    id: string;
    order_id: string;
    menu_item_id: string;
    name: string;
    price: number;
    quantity: number;
};

export type Order = {
    id: string;
    queue_number: number;
    status: OrderStatus;
    payment_method: PaymentMethod;
    order_type: OrderType;
    total: number;
    created_at: string;
    items: OrderItem[];
};

export type InventoryItem = {
    id: string;
    name: string;
    quantity: number;
    unit: string;
    notes?: string;
    last_updated: string;
};

export type Settings = {
    restaurant_name: string;
    gcash_number?: string;
    cashier_ip?: string;
};