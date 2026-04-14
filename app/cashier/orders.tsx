import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { useCallback, useState } from 'react';
import {
    Alert,
    FlatList,
    ScrollView,
    StyleSheet,
    Text, TouchableOpacity,
    View,
} from 'react-native';
import { deleteOrder, getOrders, updateOrderStatus } from '../../db/database';
import { Order } from '../../types';

type FilterStatus = 'all' | 'pending' | 'preparing' | 'done';

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
    pending: { bg: '#fef3c7', text: '#d97706' },
    preparing: { bg: '#dbeafe', text: '#1a56db' },
    done: { bg: '#d1fae5', text: '#057a55' },
};

export default function Orders() {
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
            `Cancel and delete order #${order.queue_number}?`,
            [
                { text: 'No', style: 'cancel' },
                {
                    text: 'Decline',
                    style: 'destructive',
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

    const getNextStatusLabel = (current: string) => {
        if (current === 'pending') return 'Start Preparing';
        if (current === 'preparing') return 'Mark as Done';
        return null;
    };

    const counts = {
        all: orders.length,
        pending: orders.filter((o) => o.status === 'pending').length,
        preparing: orders.filter((o) => o.status === 'preparing').length,
        done: orders.filter((o) => o.status === 'done').length,
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Orders</Text>
                <Text style={styles.headerDate}>{format(new Date(), 'MMM d, yyyy')}</Text>
            </View>

            {/* Summary bar */}
            <View style={styles.summaryBar}>
                {(['pending', 'preparing', 'done', 'all'] as FilterStatus[]).map((key, i) => (
                    <View key={key} style={{ flex: 1, flexDirection: 'row' }}>
                        {i > 0 && <View style={styles.summaryDivider} />}
                        <View style={styles.summaryItem}>
                            <Text style={styles.summaryNum}>{counts[key]}</Text>
                            <Text style={styles.summaryLabel}>
                                {key.charAt(0).toUpperCase() + key.slice(1)}
                            </Text>
                        </View>
                    </View>
                ))}
            </View>

            {/* Filter tabs */}
            <ScrollView
                horizontal showsHorizontalScrollIndicator={false}
                style={styles.filterScroll}
                contentContainerStyle={styles.filterContent}
            >
                {(['all', 'pending', 'preparing', 'done'] as FilterStatus[]).map((f) => (
                    <TouchableOpacity
                        key={f}
                        style={[styles.filterTab, filter === f && styles.filterTabActive]}
                        onPress={() => setFilter(f)}
                    >
                        <Text style={[styles.filterTabText, filter === f && styles.filterTabTextActive]}>
                            {f.charAt(0).toUpperCase() + f.slice(1)} ({counts[f]})
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Orders list */}
            <FlatList
                data={filtered}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>No orders yet today.</Text>
                    </View>
                }
                renderItem={({ item: order }) => {
                    const nextStatus = getNextStatus(order.status);
                    const nextLabel = getNextStatusLabel(order.status);
                    const statusStyle = STATUS_COLORS[order.status];

                    return (
                        <View style={styles.orderCard}>
                            {/* Order header */}
                            <View style={styles.orderHeader}>
                                <View style={styles.queueBadge}>
                                    <Text style={styles.queueNum}>#{order.queue_number}</Text>
                                </View>
                                <View style={styles.orderMeta}>
                                    <View style={styles.orderMetaRow}>
                                        <Text style={styles.orderTime}>
                                            {format(new Date(order.created_at), 'h:mm a')}
                                        </Text>
                                        <View style={styles.orderTypeBadge}>
                                            <Text style={styles.orderTypeText}>
                                                {order.order_type === 'dine_in' ? '🍽️ Dine In' : '🥡 Take Out'}
                                            </Text>
                                        </View>
                                    </View>
                                    <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                                        <Text style={[styles.statusText, { color: statusStyle.text }]}>
                                            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                        </Text>
                                    </View>
                                </View>
                                <View style={styles.paymentBadge}>
                                    <Text style={styles.paymentText}>
                                        {order.payment_method === 'gcash' ? '💚 GCash' : '💵 Counter'}
                                    </Text>
                                </View>
                            </View>

                            {/* Order items */}
                            <View style={styles.orderItems}>
                                {order.items.map((item) => (
                                    <View key={item.id} style={styles.orderItem}>
                                        <Text style={styles.orderItemQty}>x{item.quantity}</Text>
                                        <Text style={styles.orderItemName}>{item.name}</Text>
                                        <Text style={styles.orderItemPrice}>
                                            ₱{(item.price * item.quantity).toFixed(2)}
                                        </Text>
                                    </View>
                                ))}
                            </View>

                            {/* Footer */}
                            <View style={styles.orderFooter}>
                                <Text style={styles.orderTotal}>Total: ₱{order.total.toFixed(2)}</Text>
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
                                                nextStatus === 'done' && styles.actionBtnDone,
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
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    header: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 56, paddingBottom: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
    },
    headerTitle: { fontSize: 22, fontWeight: '700', color: '#1a1a1a' },
    headerDate: { fontSize: 14, color: '#888' },
    summaryBar: {
        flexDirection: 'row', backgroundColor: '#fff',
        paddingVertical: 12, paddingHorizontal: 16,
        borderBottomWidth: 1, borderBottomColor: '#eee',
    },
    summaryItem: { flex: 1, alignItems: 'center' },
    summaryNum: { fontSize: 20, fontWeight: '700', color: '#1a1a1a' },
    summaryLabel: { fontSize: 11, color: '#888', marginTop: 2 },
    summaryDivider: { width: 1, backgroundColor: '#eee' },
    filterScroll: {
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
        maxHeight: 52,
    },
    filterContent: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
    filterTab: {
        paddingHorizontal: 16, paddingVertical: 6,
        borderRadius: 20, backgroundColor: '#f0f0f0',
    },
    filterTabActive: { backgroundColor: '#1a56db' },
    filterTabText: { fontSize: 13, fontWeight: '500', color: '#666' },
    filterTabTextActive: { color: '#fff' },
    list: { padding: 16, gap: 12 },
    empty: { alignItems: 'center', marginTop: 60 },
    emptyText: { color: '#aaa', fontSize: 14 },
    orderCard: {
        backgroundColor: '#fff', borderRadius: 12,
        overflow: 'hidden', borderWidth: 1, borderColor: '#eee',
    },
    orderHeader: {
        flexDirection: 'row', alignItems: 'center',
        padding: 12, gap: 10,
        borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    },
    queueBadge: {
        backgroundColor: '#1a56db', borderRadius: 8,
        width: 44, height: 44,
        alignItems: 'center', justifyContent: 'center',
    },
    queueNum: { color: '#fff', fontWeight: '700', fontSize: 16 },
    orderMeta: { flex: 1, gap: 4 },
    orderMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    orderTime: { fontSize: 13, color: '#888' },
    orderTypeBadge: {
        backgroundColor: '#f5f5f5', borderRadius: 6,
        paddingHorizontal: 8, paddingVertical: 2,
    },
    orderTypeText: { fontSize: 11, color: '#555' },
    statusBadge: {
        alignSelf: 'flex-start',
        paddingHorizontal: 10, paddingVertical: 3,
        borderRadius: 20,
    },
    statusText: { fontSize: 12, fontWeight: '600' },
    paymentBadge: {
        backgroundColor: '#f5f5f5', borderRadius: 8,
        paddingHorizontal: 10, paddingVertical: 6,
    },
    paymentText: { fontSize: 12, color: '#555', fontWeight: '500' },
    orderItems: { padding: 12, gap: 6 },
    orderItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    orderItemQty: { fontSize: 13, fontWeight: '700', color: '#1a56db', minWidth: 28 },
    orderItemName: { flex: 1, fontSize: 14, color: '#1a1a1a' },
    orderItemPrice: { fontSize: 13, color: '#555', fontWeight: '500' },
    orderFooter: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
        padding: 12,
        borderTopWidth: 1, borderTopColor: '#f0f0f0',
        backgroundColor: '#fafafa',
    },
    orderTotal: { fontSize: 15, fontWeight: '700', color: '#1a1a1a' },
    footerActions: { flexDirection: 'row', gap: 8 },
    declineBtn: {
        backgroundColor: '#fde8e8', borderRadius: 8,
        paddingHorizontal: 14, paddingVertical: 8,
    },
    declineBtnText: { color: '#e02424', fontWeight: '600', fontSize: 13 },
    actionBtn: {
        backgroundColor: '#1a56db', borderRadius: 8,
        paddingHorizontal: 16, paddingVertical: 8,
    },
    actionBtnDone: { backgroundColor: '#057a55' },
    actionBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
});