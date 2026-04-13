// constants/config.ts

export const SERVER_PORT = 8080;
export const WS_PORT = 8081;

// Customer device uses this to find the cashier
// Cashier device should have a static IP on your router
export const CASHIER_IP = '192.168.1.100'; // ← change this to your cashier device's local IP

export const DB_NAME = 'restaurant_pos.db';