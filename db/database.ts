import * as SQLite from 'expo-sqlite';
import uuid from 'react-native-uuid';
import { Category, InventoryItem, MenuItem, Order, OrderItem } from '../types';

const DB_NAME = 'restaurant_pos.db';
let db: SQLite.SQLiteDatabase;

export const getDb = () => {
    if (!db) db = SQLite.openDatabaseSync(DB_NAME);
    return db;
};

export const initDatabase = () => {
    const db = getDb();

    db.execSync(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      image_path TEXT,
      is_available INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      queue_number INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      payment_method TEXT NOT NULL,
      order_type TEXT DEFAULT 'dine_in',
      total REAL NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      menu_item_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit TEXT NOT NULL,
      notes TEXT,
      last_updated TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

    // Safe migration: add order_type if not exists
    try {
        db.execSync(`ALTER TABLE orders ADD COLUMN order_type TEXT DEFAULT 'dine_in';`);
    } catch (_) { }

    // Default settings
    db.runSync(`INSERT OR IGNORE INTO settings (key, value) VALUES ('restaurant_name', 'My Restaurant')`);
    db.runSync(`INSERT OR IGNORE INTO settings (key, value) VALUES ('cashier_pin', '1234')`);
};

// ─── Settings ─────────────────────────────────────────

export const getSetting = (key: string): string | null => {
    const db = getDb();
    const result = db.getFirstSync<{ value: string }>(
        `SELECT value FROM settings WHERE key = ?`, [key]
    );
    return result?.value ?? null;
};

export const setSetting = (key: string, value: string): void => {
    const db = getDb();
    db.runSync(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`, [key, value]);
};

export const getAllSettings = (): Record<string, string> => {
    const db = getDb();
    const rows = db.getAllSync<{ key: string; value: string }>(`SELECT key, value FROM settings`);
    return Object.fromEntries(rows.map((r) => [r.key, r.value]));
};

// ─── Categories ───────────────────────────────────────

export const getCategories = (): Category[] => {
    const db = getDb();
    return db.getAllSync<Category>(`SELECT * FROM categories ORDER BY sort_order ASC`);
};

export const addCategory = (name: string): void => {
    const db = getDb();
    const id = uuid.v4() as string;
    const sort_order = db.getFirstSync<{ count: number }>(
        `SELECT COUNT(*) as count FROM categories`
    )?.count ?? 0;
    db.runSync(`INSERT INTO categories (id, name, sort_order) VALUES (?, ?, ?)`, [id, name, sort_order]);
};

export const updateCategory = (id: string, name: string): void => {
    const db = getDb();
    db.runSync(`UPDATE categories SET name = ? WHERE id = ?`, [name, id]);
};

export const deleteCategory = (id: string): void => {
    const db = getDb();
    db.runSync(`DELETE FROM menu_items WHERE category_id = ?`, [id]);
    db.runSync(`DELETE FROM categories WHERE id = ?`, [id]);
};

// ─── Menu Items ────────────────────────────────────────

export const getMenuItems = (category_id?: string): MenuItem[] => {
    const db = getDb();
    let rows: any[];
    if (category_id) {
        rows = db.getAllSync<any>(
            `SELECT * FROM menu_items WHERE category_id = ? ORDER BY name ASC`, [category_id]
        );
    } else {
        rows = db.getAllSync<any>(`SELECT * FROM menu_items ORDER BY name ASC`);
    }
    return rows.map((r) => ({ ...r, is_available: r.is_available === 1 }));
};

export const addMenuItem = (item: Omit<MenuItem, 'id'>): void => {
    const db = getDb();
    const id = uuid.v4() as string;
    db.runSync(
        `INSERT INTO menu_items (id, category_id, name, price, image_path, is_available)
     VALUES (?, ?, ?, ?, ?, ?)`,
        [id, item.category_id, item.name, item.price, item.image_path ?? null, item.is_available ? 1 : 0]
    );
};

export const updateMenuItem = (item: MenuItem): void => {
    const db = getDb();
    db.runSync(
        `UPDATE menu_items SET category_id=?, name=?, price=?, image_path=?, is_available=? WHERE id=?`,
        [item.category_id, item.name, item.price, item.image_path ?? null, item.is_available ? 1 : 0, item.id]
    );
};

export const deleteMenuItem = (id: string): void => {
    const db = getDb();
    db.runSync(`DELETE FROM menu_items WHERE id = ?`, [id]);
};

export const toggleMenuItemAvailability = (id: string, current: boolean): void => {
    const db = getDb();
    db.runSync(`UPDATE menu_items SET is_available = ? WHERE id = ?`, [current ? 0 : 1, id]);
};

// ─── Orders ───────────────────────────────────────────

export const getOrders = (date?: string): Order[] => {
    const db = getDb();
    const target = date ?? new Date().toISOString().split('T')[0];
    const rows = db.getAllSync<Omit<Order, 'items'>>(
        `SELECT * FROM orders WHERE date(created_at) = ? ORDER BY created_at DESC`, [target]
    );
    return rows.map((order) => ({
        ...order,
        items: db.getAllSync<OrderItem>(
            `SELECT * FROM order_items WHERE order_id = ?`, [order.id]
        ),
    }));
};

export const saveOrder = (order: Order): void => {
    const db = getDb();
    db.runSync(
        `INSERT OR REPLACE INTO orders
     (id, queue_number, status, payment_method, order_type, total, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [order.id, order.queue_number, order.status,
        order.payment_method, order.order_type, order.total, order.created_at]
    );
    for (const item of order.items) {
        db.runSync(
            `INSERT OR REPLACE INTO order_items
       (id, order_id, menu_item_id, name, price, quantity)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [item.id, item.order_id, item.menu_item_id, item.name, item.price, item.quantity]
        );
    }
};

export const updateOrderStatus = (id: string, status: string): void => {
    const db = getDb();
    db.runSync(`UPDATE orders SET status = ? WHERE id = ?`, [status, id]);
};

export const deleteOrder = (id: string): void => {
    const db = getDb();
    db.runSync(`DELETE FROM order_items WHERE order_id = ?`, [id]);
    db.runSync(`DELETE FROM orders WHERE id = ?`, [id]);
};

export const getNextQueueNumber = (): number => {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    const result = db.getFirstSync<{ max_queue: number }>(
        `SELECT MAX(queue_number) as max_queue FROM orders WHERE date(created_at) = ?`, [today]
    );
    return (result?.max_queue ?? 0) + 1;
};

// ─── Analytics ────────────────────────────────────────

export const getDailySummary = (date?: string): {
    total_sales: number; total_orders: number; average_order: number;
} => {
    const db = getDb();
    const target = date ?? new Date().toISOString().split('T')[0];
    const result = db.getFirstSync<{ total_sales: number; total_orders: number }>(
        `SELECT COALESCE(SUM(total), 0) as total_sales, COUNT(*) as total_orders
     FROM orders WHERE date(created_at) = ? AND status = 'done'`,
        [target]
    );
    const total_sales = result?.total_sales ?? 0;
    const total_orders = result?.total_orders ?? 0;
    return {
        total_sales,
        total_orders,
        average_order: total_orders > 0 ? total_sales / total_orders : 0,
    };
};

export const getTopItems = (date?: string): {
    name: string; quantity: number; revenue: number;
}[] => {
    const db = getDb();
    const target = date ?? new Date().toISOString().split('T')[0];
    return db.getAllSync(
        `SELECT oi.name, SUM(oi.quantity) as quantity, SUM(oi.price * oi.quantity) as revenue
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE date(o.created_at) = ? AND o.status = 'done'
     GROUP BY oi.name
     ORDER BY quantity DESC
     LIMIT 10`,
        [target]
    );
};

export const getWeeklySales = (): { date: string; total: number; }[] => {
    const db = getDb();
    return db.getAllSync(
        `SELECT date(created_at) as date, COALESCE(SUM(total), 0) as total
     FROM orders
     WHERE date(created_at) >= date('now', '-6 days') AND status = 'done'
     GROUP BY date(created_at)
     ORDER BY date ASC`
    );
};

export const getPaymentBreakdown = (date?: string): {
    method: string; count: number; total: number;
}[] => {
    const db = getDb();
    const target = date ?? new Date().toISOString().split('T')[0];
    return db.getAllSync(
        `SELECT payment_method as method, COUNT(*) as count, SUM(total) as total
     FROM orders
     WHERE date(created_at) = ? AND status = 'done'
     GROUP BY payment_method`,
        [target]
    );
};

// ─── Inventory ────────────────────────────────────────

export const getInventoryItems = (): InventoryItem[] => {
    const db = getDb();
    return db.getAllSync<InventoryItem>(`SELECT * FROM inventory ORDER BY name ASC`);
};

export const addInventoryItem = (item: Omit<InventoryItem, 'id' | 'last_updated'>): void => {
    const db = getDb();
    const id = uuid.v4() as string;
    const last_updated = new Date().toISOString();
    db.runSync(
        `INSERT INTO inventory (id, name, quantity, unit, notes, last_updated) VALUES (?, ?, ?, ?, ?, ?)`,
        [id, item.name, item.quantity, item.unit, item.notes ?? null, last_updated]
    );
};

export const updateInventoryItem = (item: InventoryItem): void => {
    const db = getDb();
    const last_updated = new Date().toISOString();
    db.runSync(
        `UPDATE inventory SET name=?, quantity=?, unit=?, notes=?, last_updated=? WHERE id=?`,
        [item.name, item.quantity, item.unit, item.notes ?? null, last_updated, item.id]
    );
};

export const deleteInventoryItem = (id: string): void => {
    const db = getDb();
    db.runSync(`DELETE FROM inventory WHERE id = ?`, [id]);
};