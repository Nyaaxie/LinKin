// app/cashier/orders.tsx

import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { useCallback, useState } from 'react';
import {
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import { deleteOrder, getOrders, updateOrderStatus } from '../../db/database';
import { Order } from '../../types';

type FilterStatus = 'all' | 'pending' | 'preparing' | 'done';

const STATUS_CONFIG: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    pending: { bg: '#fef9ec', text: '#b45309', dot: '#f59e0b', label: 'Pending' },
    preparing: { bg: '#eff6ff', text: '#1d4ed8', dot: '#3b82f6', label: 'Preparing' },
    done: { bg: '#f0fdf4', text: '#15803d', dot: '#22c55e', label: 'Done' },
};

export default function Orders() {
    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;
    const isTablet = width >= 768;
    const numColumns = isTablet || isLandscape ? 2 : 1;

    const [orders, setOrders] = useState<Order[]>([]);
    const [filter, setFilter] = useState<FilterStatus>('all');

    useFocusEffect(
        useCallback(() => {
            loadOrders();
            const interval = setInterval(loadOrders, 3000);
            return () => clearInterval(interval);
        }, [])
    );

    const loadOrders = () => setOrders(getOrders());

    const filtered = filter === 'all'
        ? orders
        : orders.filter((o) => o.status === filter);

    const handleUpdateStatus = (order: Order, newStatus: string) => {
        Alert.alert(
            'Update Status',
            `Mark order #${order.queue_number} as "${newStatus}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm',
                    onPress: () => { updateOrderStatus(order.id, newStatus); loadOrders(); },
                },
            ]
        );
    };

    const handleDecline = (order: Order) => {
        Alert.alert(
            'Decline Order',
            `Cancel and remove order #${order.queue_number}?`,
            [
                { text: 'No', style: 'cancel' },
                {
                    text: 'Decline', style: 'destructive',
                    onPress: () => { deleteOrder(order.id); loadOrders(); },
                },
            ]
        );
    };

    const getNextStatus = (current: string) => {
        if (current === 'pending') return 'preparing';
        if (current === 'preparing') return 'done';
        return null;
    };

    const getNextLabel = (current: string) => {
        if (current === 'pending') return 'Start Preparing';
        if (current === 'preparing') return '✓ Mark Done';
        return null;
    };

    const counts = {
        all: orders.length,
        pending: orders.filter((o) => o.status === 'pending').length,
        preparing: orders.filter((o) => o.status === 'preparing').length,
        done: orders.filter((o) => o.status === 'done').length,
    };

    const renderOrder = ({ item: order }: { item: Order }) => {
        const nextStatus = getNextStatus(order.status);
        const nextLabel = getNextLabel(order.status);
        const cfg = STATUS_CONFIG[order.status];

        return (
            <View style={[
                styles.orderCard,
                numColumns > 1 && styles.orderCardHalf,
            ]}>
                <View style={[styles.cardAccent, { backgroundColor: cfg.dot }]} />

                <View style={styles.orderHeader}>
                    <View style={styles.queueBadge}>
                        <Text style={styles.queueLabel}>NO.</Text>
                        <Text style={styles.queueNum}>{order.queue_number}</Text>
                    </View>

                    <View style={styles.orderMeta}>
                        <View style={styles.metaTopRow}>
                            <Text style={styles.orderTime}>
                                {format(new Date(order.created_at), 'h:mm a')}
                            </Text>
                            <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
                                <View style={[styles.statusDot, { backgroundColor: cfg.dot }]} />
                                <Text style={[styles.statusText, { color: cfg.text }]}>
                                    {cfg.label}
                                </Text>
                            </View>
                        </View>
                        <View style={styles.metaTagRow}>
                            <View style={styles.tag}>
                                <Text style={styles.tagText}>
                                    {order.order_type === 'dine_in' ? '🍽 Dine In' : '🥡 Take Out'}
                                </Text>
                            </View>
                            <View style={styles.tag}>
                                <Text style={styles.tagText}>
                                    {order.payment_method === 'gcash' ? '📱 GCash' : '🧾 Counter'}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.itemsBlock}>
                    {order.items.map((item) => (
                        <View key={item.id} style={styles.lineItem}>
                            <View style={styles.qtyPill}>
                                <Text style={styles.qtyText}>×{item.quantity}</Text>
                            </View>
                            <Text style={styles.lineItemName} numberOfLines={1}>
                                {item.name}
                            </Text>
                            <Text style={styles.lineItemPrice}>
                                ₱{(item.price * item.quantity).toFixed(2)}
                            </Text>
                        </View>
                    ))}
                </View>

                <View style={styles.orderFooter}>
                    <View>
                        <Text style={styles.totalLabel}>TOTAL</Text>
                        <Text style={styles.totalValue}>
                            ₱{order.total.toFixed(2)}
                        </Text>
                    </View>
                    <View style={styles.footerActions}>
                        {order.status !== 'done' && (
                            <TouchableOpacity
                                style={styles.declineBtn}
                                onPress={() => handleDecline(order)}
                            >
                                <Text style={styles.declineBtnText}>Decline</Text>
                            </TouchableOpacity>
                        )}
                        {nextStatus && nextLabel && (
                            <TouchableOpacity
                                style={[
                                    styles.actionBtn,
                                    { backgroundColor: nextStatus === 'done' ? '#15803d' : '#1a56db' },
                                ]}
                                onPress={() => handleUpdateStatus(order, nextStatus)}
                            >
                                <Text style={styles.actionBtnText}>{nextLabel}</Text>
                            </TouchableOpacity>
                        )}
                    </View>
                </View>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerLabel}>TODAY</Text>
                    <Text style={styles.headerTitle}>Orders</Text>
                </View>
                <Text style={styles.headerDate}>{format(new Date(), 'MMM d, yyyy')}</Text>
            </View>

            {/* Summary pills — now a plain View, centered, no scroll */}
            <View style={styles.summaryRow}>
                {(['all', 'pending', 'preparing', 'done'] as FilterStatus[]).map((key) => {
                    const isActive = filter === key;
                    const cfg =
                        key === 'all'
                            ? { color: '#1a56db', bg: '#eff6ff' }
                            : key === 'pending'
                                ? { color: '#b45309', bg: '#fef9ec' }
                                : key === 'preparing'
                                    ? { color: '#1d4ed8', bg: '#eff6ff' }
                                    : { color: '#15803d', bg: '#f0fdf4' };
                    return (
                        <TouchableOpacity
                            key={key}
                            style={[
                                styles.summaryPill,
                                isActive && { backgroundColor: cfg.bg, borderColor: cfg.color },
                            ]}
                            onPress={() => setFilter(key)}
                        >
                            <Text style={[styles.summaryPillNum, isActive && { color: cfg.color }]}>
                                {counts[key]}
                            </Text>
                            <Text style={[styles.summaryPillLabel, isActive && { color: cfg.color }]}>
                                {key.charAt(0).toUpperCase() + key.slice(1)}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            {/* Orders list */}
            <FlatList
                key={numColumns}
                data={filtered}
                keyExtractor={(item) => item.id}
                numColumns={numColumns}
                contentContainerStyle={styles.list}
                columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyEmoji}>🧾</Text>
                        <Text style={styles.emptyTitle}>No orders yet</Text>
                        <Text style={styles.emptyHint}>
                            Orders from the customer kiosk will appear here.
                        </Text>
                    </View>
                }
                renderItem={renderOrder}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fb' },

    header: {
        flexDirection: 'row', alignItems: 'flex-end',
        justifyContent: 'space-between',
        paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    },
    headerLabel: {
        fontSize: 11, fontWeight: '700', color: '#1a56db',
        letterSpacing: 1.5, marginBottom: 2,
    },
    headerTitle: { fontSize: 26, fontWeight: '800', color: '#111' },
    headerDate: { fontSize: 13, color: '#999', fontWeight: '500' },

    // ── Pill row ──────────────────────────────────────────────
    summaryRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    summaryPill: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: '#f5f5f5',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    summaryPillNum: { fontSize: 18, fontWeight: '800', color: '#333' },
    summaryPillLabel: { fontSize: 10, fontWeight: '600', color: '#999', marginTop: 1 },

    list: { padding: 16, gap: 12 },
    columnWrapper: { gap: 12 },

    orderCard: {
        backgroundColor: '#fff', borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1, borderColor: '#f0f0f0',
    },
    orderCardHalf: { flex: 1 },
    cardAccent: { height: 4, width: '100%' },

    orderHeader: {
        flexDirection: 'row', alignItems: 'flex-start',
        padding: 14, gap: 12,
    },
    queueBadge: {
        backgroundColor: '#1a56db', borderRadius: 12,
        paddingHorizontal: 12, paddingVertical: 8,
        alignItems: 'center', minWidth: 52,
    },
    queueLabel: {
        fontSize: 9, fontWeight: '700',
        color: 'rgba(255,255,255,0.7)', letterSpacing: 1,
    },
    queueNum: { fontSize: 22, fontWeight: '800', color: '#fff' },

    orderMeta: { flex: 1, gap: 6 },
    metaTopRow: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
    },
    orderTime: { fontSize: 13, color: '#999', fontWeight: '500' },
    statusPill: {
        flexDirection: 'row', alignItems: 'center',
        gap: 5, paddingHorizontal: 10, paddingVertical: 4,
        borderRadius: 20,
    },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 12, fontWeight: '700' },
    metaTagRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
    tag: {
        backgroundColor: '#f5f5f5', borderRadius: 6,
        paddingHorizontal: 8, paddingVertical: 3,
    },
    tagText: { fontSize: 11, color: '#666', fontWeight: '500' },

    divider: { height: 1, backgroundColor: '#f5f5f5', marginHorizontal: 14 },

    itemsBlock: { padding: 14, gap: 8 },
    lineItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    qtyPill: {
        backgroundColor: '#eff6ff', borderRadius: 6,
        paddingHorizontal: 8, paddingVertical: 3, minWidth: 32,
        alignItems: 'center',
    },
    qtyText: { fontSize: 12, fontWeight: '700', color: '#1a56db' },
    lineItemName: { flex: 1, fontSize: 14, color: '#222', fontWeight: '500' },
    lineItemPrice: { fontSize: 13, color: '#666', fontWeight: '600' },

    orderFooter: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
        padding: 14, paddingTop: 10,
        borderTopWidth: 1, borderTopColor: '#f5f5f5',
        backgroundColor: '#fafafa',
    },
    totalLabel: { fontSize: 10, fontWeight: '700', color: '#aaa', letterSpacing: 1 },
    totalValue: { fontSize: 18, fontWeight: '800', color: '#111' },
    footerActions: { flexDirection: 'row', gap: 8 },
    declineBtn: {
        backgroundColor: '#fef2f2', borderRadius: 10,
        paddingHorizontal: 14, paddingVertical: 9,
        borderWidth: 1, borderColor: '#fee2e2',
    },
    declineBtnText: { color: '#dc2626', fontWeight: '700', fontSize: 13 },
    actionBtn: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 9 },
    actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

    empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
    emptyEmoji: { fontSize: 48, marginBottom: 4 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
    emptyHint: { fontSize: 14, color: '#aaa', textAlign: 'center', paddingHorizontal: 32 },
});