import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import * as base64 from 'base64-js';
import 'react-native-url-polyfill/auto';
import uuid from 'react-native-uuid';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '../constants/config';
import { Category, MenuItem, Order } from '../types';

if (typeof global.atob === 'undefined') {
    global.atob = (str: string) => {
        const decodeArray = base64.toByteArray(str);
        return String.fromCharCode(...decodeArray);
    };
}


export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});

// ─── Settings ─────────────────────────────────────────

export const getSetting = async (key: string): Promise<string | null> => {
    const { data } = await supabase
        .from('settings')
        .select('value')
        .eq('key', key)
        .single();
    return data?.value ?? null;
};

export const setSetting = async (key: string, value: string): Promise<void> => {
    await supabase
        .from('settings')
        .upsert({ key, value });
};

// ─── Categories ───────────────────────────────────────

export const getCategories = async (): Promise<Category[]> => {
    const { data } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true });
    return data ?? [];
};

export const addCategory = async (name: string): Promise<void> => {
    const { count } = await supabase
        .from('categories')
        .select('*', { count: 'exact', head: true });
    await supabase.from('categories').insert({
        id: uuid.v4() as string,
        name,
        sort_order: count ?? 0,
    });
};

export const updateCategory = async (id: string, name: string): Promise<void> => {
    await supabase.from('categories').update({ name }).eq('id', id);
};

export const deleteCategory = async (id: string): Promise<void> => {
    await supabase.from('menu_items').delete().eq('category_id', id);
    await supabase.from('categories').delete().eq('id', id);
};

// ─── Menu Items ────────────────────────────────────────

export const getMenuItems = async (category_id?: string): Promise<MenuItem[]> => {
    let query = supabase.from('menu_items').select('*').order('name', { ascending: true });
    if (category_id) query = query.eq('category_id', category_id);
    const { data } = await query;
    return data ?? [];
};

export const addMenuItem = async (item: Omit<MenuItem, 'id'>): Promise<void> => {
    await supabase.from('menu_items').insert({
        id: uuid.v4() as string,
        ...item,
    });
};

export const updateMenuItem = async (item: MenuItem): Promise<void> => {
    await supabase.from('menu_items').update(item).eq('id', item.id);
};

export const deleteMenuItem = async (id: string): Promise<void> => {
    await supabase.from('menu_items').delete().eq('id', id);
};

export const toggleMenuItemAvailability = async (id: string, current: boolean): Promise<void> => {
    await supabase.from('menu_items').update({ is_available: !current }).eq('id', id);
};

// ─── Orders ───────────────────────────────────────────

export const getOrders = async (date?: string): Promise<Order[]> => {
    const target = date ?? new Date().toISOString().split('T')[0];
    const { data: orders } = await supabase
        .from('orders')
        .select('*')
        .gte('created_at', `${target}T00:00:00`)
        .lte('created_at', `${target}T23:59:59`)
        .order('created_at', { ascending: false });

    if (!orders) return [];

    const ordersWithItems = await Promise.all(
        orders.map(async (order) => {
            const { data: items } = await supabase
                .from('order_items')
                .select('*')
                .eq('order_id', order.id);
            return { ...order, items: items ?? [] };
        })
    );
    return ordersWithItems;
};

export const saveOrder = async (order: Order): Promise<void> => {
    await supabase.from('orders').upsert({
        id: order.id,
        queue_number: order.queue_number,
        status: order.status,
        payment_method: order.payment_method,
        order_type: order.order_type,
        total: order.total,
        created_at: order.created_at,
    });
    for (const item of order.items) {
        await supabase.from('order_items').upsert({
            id: item.id,
            order_id: item.order_id,
            menu_item_id: item.menu_item_id,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
        });
    }
};

export const updateOrderStatus = async (id: string, status: string): Promise<void> => {
    await supabase.from('orders').update({ status }).eq('id', id);
};

export const deleteOrder = async (id: string): Promise<void> => {
    await supabase.from('order_items').delete().eq('order_id', id);
    await supabase.from('orders').delete().eq('id', id);
};

export const getNextQueueNumber = async (): Promise<number> => {
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
        .from('orders')
        .select('queue_number')
        .gte('created_at', `${today}T00:00:00`)
        .order('queue_number', { ascending: false })
        .limit(1);
    return (data?.[0]?.queue_number ?? 0) + 1;
};

// ─── Analytics ────────────────────────────────────────

export const getDailySummary = async (date?: string) => {
    const target = date ?? new Date().toISOString().split('T')[0];
    const { data } = await supabase
        .from('orders')
        .select('total')
        .eq('status', 'done')
        .gte('created_at', `${target}T00:00:00`)
        .lte('created_at', `${target}T23:59:59`);

    const total_sales = data?.reduce((sum, o) => sum + o.total, 0) ?? 0;
    const total_orders = data?.length ?? 0;
    return {
        total_sales,
        total_orders,
        average_order: total_orders > 0 ? total_sales / total_orders : 0,
    };
};

export const getTopItems = async (date?: string) => {
    const target = date ?? new Date().toISOString().split('T')[0];
    const { data: orders } = await supabase
        .from('orders')
        .select('id')
        .eq('status', 'done')
        .gte('created_at', `${target}T00:00:00`)
        .lte('created_at', `${target}T23:59:59`);

    if (!orders?.length) return [];
    const orderIds = orders.map((o) => o.id);
    const { data: items } = await supabase
        .from('order_items')
        .select('name, price, quantity')
        .in('order_id', orderIds);

    const grouped: Record<string, { name: string; quantity: number; revenue: number }> = {};
    for (const item of items ?? []) {
        if (!grouped[item.name]) grouped[item.name] = { name: item.name, quantity: 0, revenue: 0 };
        grouped[item.name].quantity += item.quantity;
        grouped[item.name].revenue += item.price * item.quantity;
    }
    return Object.values(grouped).sort((a, b) => b.quantity - a.quantity).slice(0, 10);
};

export const getWeeklySales = async () => {
    const { data } = await supabase
        .from('orders')
        .select('created_at, total')
        .eq('status', 'done')
        .gte('created_at', new Date(Date.now() - 6 * 86400000).toISOString());

    const grouped: Record<string, number> = {};
    for (const o of data ?? []) {
        const date = o.created_at.split('T')[0];
        grouped[date] = (grouped[date] ?? 0) + o.total;
    }
    return Object.entries(grouped).map(([date, total]) => ({ date, total })).sort((a, b) => a.date.localeCompare(b.date));
};

export const getPaymentBreakdown = async (date?: string) => {
    const target = date ?? new Date().toISOString().split('T')[0];
    const { data } = await supabase
        .from('orders')
        .select('payment_method, total')
        .eq('status', 'done')
        .gte('created_at', `${target}T00:00:00`)
        .lte('created_at', `${target}T23:59:59`);

    const grouped: Record<string, { method: string; count: number; total: number }> = {};
    for (const o of data ?? []) {
        if (!grouped[o.payment_method]) grouped[o.payment_method] = { method: o.payment_method, count: 0, total: 0 };
        grouped[o.payment_method].count++;
        grouped[o.payment_method].total += o.total;
    }
    return Object.values(grouped);
};

// ─── Inventory ────────────────────────────────────────

export const getInventoryItems = async () => {
    const { data } = await supabase.from('inventory').select('*').order('name');
    return data ?? [];
};

export const addInventoryItem = async (item: any) => {
    await supabase.from('inventory').insert({
        id: uuid.v4() as string,
        ...item,
        last_updated: new Date().toISOString(),
    });
};

export const updateInventoryItem = async (item: any) => {
    await supabase.from('inventory').update({ ...item, last_updated: new Date().toISOString() }).eq('id', item.id);
};

export const deleteInventoryItem = async (id: string) => {
    await supabase.from('inventory').delete().eq('id', id);
};