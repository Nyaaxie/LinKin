import { Category, MenuItem, Order } from '../types';
import { supabase } from './supabase';

const getRestaurantId = async (): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    return user.id;
};

// ─── Menu ─────────────────────────────────────────────

export const fetchMenu = async (): Promise<{
    categories: Category[];
    items: MenuItem[];
}> => {
    const restaurant_id = await getRestaurantId();
    const [{ data: categories }, { data: items }] = await Promise.all([
        supabase.from('categories').select('*')
            .eq('restaurant_id', restaurant_id)
            .order('sort_order', { ascending: true }),
        supabase.from('menu_items').select('*')
            .eq('restaurant_id', restaurant_id)
            .eq('is_available', true)
            .order('name', { ascending: true }),
    ]);
    return {
        categories: categories ?? [],
        items: (items ?? []).map((i) => ({ ...i, sizes: i.sizes ?? null })),
    };
};

// ─── Orders ───────────────────────────────────────────

export const submitOrder = async (order: Order): Promise<{ success: boolean; queue_number: number }> => {
    const restaurant_id = await getRestaurantId();

    const { error: orderError } = await supabase.from('orders').insert({
        id: order.id,
        queue_number: order.queue_number,
        status: order.status,
        payment_method: order.payment_method,
        order_type: order.order_type,
        total: order.total,
        created_at: order.created_at,
        restaurant_id,
    });

    if (orderError) throw new Error(orderError.message);

    const { error: itemsError } = await supabase.from('order_items').insert(
        order.items.map((item) => ({
            id: item.id,
            order_id: item.order_id,
            menu_item_id: item.menu_item_id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            restaurant_id,
        }))
    );

    if (itemsError) throw new Error(itemsError.message);
    return { success: true, queue_number: order.queue_number };
};

// ─── Queue ────────────────────────────────────────────

export const fetchTodayOrders = async (): Promise<Order[]> => {
    const restaurant_id = await getRestaurantId();
    const today = new Date().toISOString().split('T')[0];
    const { data: orders } = await supabase
        .from('orders')
        .select('*')
        .eq('restaurant_id', restaurant_id)
        .gte('created_at', `${today}T00:00:00`)
        .lte('created_at', `${today}T23:59:59`)
        .order('created_at', { ascending: false });

    if (!orders) return [];

    const withItems = await Promise.all(
        orders.map(async (order) => {
            const { data: items } = await supabase
                .from('order_items')
                .select('*')
                .eq('order_id', order.id);
            return { ...order, items: items ?? [] };
        })
    );
    return withItems;
};

// ─── Next queue number ────────────────────────────────

export const fetchNextQueueNumber = async (): Promise<number> => {
    const restaurant_id = await getRestaurantId();
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
        .from('orders')
        .select('queue_number')
        .eq('restaurant_id', restaurant_id)
        .gte('created_at', `${today}T00:00:00`)
        .order('queue_number', { ascending: false })
        .limit(1);
    return (data?.[0]?.queue_number ?? 0) + 1;
};

// ─── Settings ─────────────────────────────────────────

export const fetchSetting = async (key: string): Promise<string | null> => {
    const restaurant_id = await getRestaurantId();
    const { data } = await supabase
        .from('settings')
        .select('value')
        .eq('key', key)
        .eq('restaurant_id', restaurant_id)
        .single();
    return data?.value ?? null;
};