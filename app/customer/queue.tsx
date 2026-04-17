// app/customer/queue.tsx

import { format } from 'date-fns';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { getOrders } from '../../db/database';
import { Order } from '../../types';

const STATUS_CONFIG = {
    pending: {
        label: 'Order Received',
        desc: 'Your order is waiting to be prepared.',
        color: '#d97706',
        bg: '#fef3c7',
        icon: '🕐',
    },
    preparing: {
        label: 'Being Prepared',
        desc: 'The kitchen is working on your order!',
        color: '#1a56db',
        bg: '#dbeafe',
        icon: '👨‍🍳',
    },
    done: {
        label: 'Ready to Serve!',
        desc: 'Your order is ready. Please collect at the counter.',
        color: '#057a55',
        bg: '#d1fae5',
        icon: '✅',
    },
};

const AUTO_REDIRECT_SECONDS = 10;

export default function Queue() {
    const { queueNumber } = useLocalSearchParams<{ queueNumber?: string }>();
    const [orders, setOrders] = useState<Order[]>([]);
    const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
    const [countdown, setCountdown] = useState<number | null>(null);
    const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useFocusEffect(
        useCallback(() => {
            loadOrders();
            pollRef.current = setInterval(loadOrders, 3000);
            return () => {
                if (pollRef.current) clearInterval(pollRef.current);
                if (countdownRef.current) clearInterval(countdownRef.current);
            };
        }, [queueNumber])
    );

    // Start countdown when order is done
    useEffect(() => {
        if (trackedOrder?.status === 'done' && countdown === null) {
            setCountdown(AUTO_REDIRECT_SECONDS);
        }
    }, [trackedOrder?.status]);

    // Tick countdown
    useEffect(() => {
        if (countdown === null) return;
        if (countdown <= 0) {
            goHome();
            return;
        }
        countdownRef.current = setInterval(() => {
            setCountdown((c) => (c !== null ? c - 1 : null));
        }, 1000);
        return () => {
            if (countdownRef.current) clearInterval(countdownRef.current);
        };
    }, [countdown]);

    const goHome = () => {
        if (pollRef.current) clearInterval(pollRef.current);
        if (countdownRef.current) clearInterval(countdownRef.current);
        router.replace('/');
    };

    const loadOrders = () => {
        const todayOrders = getOrders();
        setOrders(todayOrders);
        if (queueNumber) {
            const found = todayOrders.find(
                (o) => o.queue_number === parseInt(queueNumber)
            );
            setTrackedOrder(found ?? null);
        }
    };

    const pendingOrders = orders.filter((o) => o.status === 'pending');
    const preparingOrders = orders.filter((o) => o.status === 'preparing');

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Queue Status</Text>
                <Text style={styles.headerSub}>Updates every 3 seconds</Text>
            </View>

            {/* Tracked order */}
            {trackedOrder ? (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Your Order</Text>
                    <View style={[
                        styles.trackedCard,
                        { borderColor: STATUS_CONFIG[trackedOrder.status].color },
                    ]}>
                        <View style={[
                            styles.trackedHeader,
                            { backgroundColor: STATUS_CONFIG[trackedOrder.status].bg },
                        ]}>
                            <Text style={styles.trackedIcon}>
                                {STATUS_CONFIG[trackedOrder.status].icon}
                            </Text>
                            <View style={styles.trackedInfo}>
                                <Text style={[
                                    styles.trackedStatus,
                                    { color: STATUS_CONFIG[trackedOrder.status].color },
                                ]}>
                                    {STATUS_CONFIG[trackedOrder.status].label}
                                </Text>
                                <Text style={styles.trackedDesc}>
                                    {STATUS_CONFIG[trackedOrder.status].desc}
                                </Text>
                                {/* Countdown when done */}
                                {trackedOrder.status === 'done' && countdown !== null && (
                                    <Text style={styles.countdownText}>
                                        Returning to home in {countdown}s...
                                    </Text>
                                )}
                            </View>
                            <View style={[
                                styles.trackedQueue,
                                { backgroundColor: STATUS_CONFIG[trackedOrder.status].color },
                            ]}>
                                <Text style={styles.trackedQueueNum}>
                                    #{trackedOrder.queue_number}
                                </Text>
                            </View>
                        </View>

                        {/* Order items */}
                        <View style={styles.trackedItems}>
                            {trackedOrder.items.map((item) => (
                                <View key={item.id} style={styles.trackedItem}>
                                    <Text style={styles.trackedItemQty}>x{item.quantity}</Text>
                                    <Text style={styles.trackedItemName}>{item.name}</Text>
                                    <Text style={styles.trackedItemPrice}>
                                        ₱{(item.price * item.quantity).toFixed(2)}
                                    </Text>
                                </View>
                            ))}
                            <View style={styles.trackedTotal}>
                                <Text style={styles.trackedTotalLabel}>Total</Text>
                                <Text style={styles.trackedTotalValue}>
                                    ₱{trackedOrder.total.toFixed(2)}
                                </Text>
                            </View>
                        </View>

                        {/* Done actions */}
                        {trackedOrder.status === 'done' && (
                            <View style={styles.doneActions}>
                                <TouchableOpacity style={styles.newOrderBtn} onPress={goHome}>
                                    <Text style={styles.newOrderBtnText}>
                                        New Order ({countdown}s)
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            ) : queueNumber ? (
                <View style={styles.notFoundCard}>
                    <Text style={styles.notFoundText}>
                        Order #{queueNumber} not found. It may have been completed.
                    </Text>
                </View>
            ) : null}

            {/* Now preparing */}
            {preparingOrders.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Now Preparing</Text>
                    <View style={styles.nowServingCard}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={styles.nowServingRow}>
                                {preparingOrders.map((o) => (
                                    <View key={o.id} style={styles.nowServingBadge}>
                                        <Text style={styles.nowServingNum}>#{o.queue_number}</Text>
                                    </View>
                                ))}
                            </View>
                        </ScrollView>
                    </View>
                </View>
            )}

            {/* Waiting */}
            {pendingOrders.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Waiting</Text>
                    <View style={styles.waitingCard}>
                        {pendingOrders.map((o, index) => (
                            <View
                                key={o.id}
                                style={[
                                    styles.waitingRow,
                                    index < pendingOrders.length - 1 && styles.waitingRowBorder,
                                ]}
                            >
                                <View style={styles.waitingLeft}>
                                    <Text style={styles.waitingNum}>#{o.queue_number}</Text>
                                    <Text style={styles.waitingTime}>
                                        {format(new Date(o.created_at), 'h:mm a')}
                                    </Text>
                                </View>
                                <View style={styles.waitingRight}>
                                    <Text style={styles.waitingItems}>
                                        {o.items.length} item{o.items.length !== 1 ? 's' : ''}
                                    </Text>
                                    <View style={styles.waitingPayment}>
                                        <Text style={styles.waitingPaymentText}>
                                            {o.payment_method === 'gcash' ? ' GCash' : ' Counter'}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Empty state */}
            {orders.length === 0 && (
                <View style={styles.emptyCard}>
                    <Image style={styles.emptyIcon} source={require('../../assets/icons/shopping-bag.png')} />
                    <Text style={styles.emptyTitle}>No active orders</Text>
                    <Text style={styles.emptySubtitle}>Queue is clear right now.</Text>
                </View>
            )}

            {/* New order button - only show if not tracking a done order */}
            {trackedOrder?.status !== 'done' && (
                <TouchableOpacity style={styles.homeBtn} onPress={goHome}>
                    <Text style={styles.homeBtnText}>← Back to Home</Text>
                </TouchableOpacity>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    content: { paddingBottom: 48 },
    header: {
        paddingHorizontal: 16, paddingTop: 56, paddingBottom: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
    },
    headerTitle: { fontSize: 22, fontWeight: '700', color: '#1a1a1a' },
    headerSub: { fontSize: 12, color: '#aaa', marginTop: 2 },
    section: { padding: 16, gap: 8 },
    sectionTitle: { fontSize: 14, fontWeight: '600', color: '#555' },
    trackedCard: {
        backgroundColor: '#fff', borderRadius: 14,
        borderWidth: 2, overflow: 'hidden',
    },
    trackedHeader: {
        flexDirection: 'row', alignItems: 'center',
        padding: 14, gap: 12,
    },

    trackedIcon: { fontSize: 32 },
    trackedInfo: { flex: 1 },
    trackedStatus: { fontSize: 16, fontWeight: '700' },
    trackedDesc: { fontSize: 12, color: '#666', marginTop: 2 },
    countdownText: {
        fontSize: 12, color: '#057a55',
        fontWeight: '600', marginTop: 4,
    },
    trackedQueue: {
        borderRadius: 10, padding: 10,
        alignItems: 'center', justifyContent: 'center',
    },
    trackedQueueNum: { fontSize: 20, fontWeight: '800', color: '#fff' },
    trackedItems: { padding: 14, gap: 8 },
    trackedItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    trackedItemQty: { fontSize: 13, fontWeight: '700', color: '#888', minWidth: 28 },
    trackedItemName: { flex: 1, fontSize: 14, color: '#1a1a1a' },
    trackedItemPrice: { fontSize: 13, color: '#555', fontWeight: '500' },
    trackedTotal: {
        flexDirection: 'row', justifyContent: 'space-between',
        paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f0f0f0',
    },
    trackedTotalLabel: { fontSize: 14, fontWeight: '600', color: '#555' },
    trackedTotalValue: { fontSize: 15, fontWeight: '700', color: '#1a1a1a' },
    doneActions: {
        padding: 14,
        borderTopWidth: 1, borderTopColor: '#f0f0f0',
    },
    newOrderBtn: {
        backgroundColor: '#057a55', borderRadius: 12,
        padding: 14, alignItems: 'center',
    },
    newOrderBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
    notFoundCard: {
        margin: 16, backgroundColor: '#fff', borderRadius: 12,
        padding: 16, borderWidth: 1, borderColor: '#eee',
    },
    notFoundText: { fontSize: 14, color: '#888', textAlign: 'center' },
    nowServingCard: {
        backgroundColor: '#fff', borderRadius: 12,
        padding: 14, borderWidth: 1, borderColor: '#eee',
    },
    nowServingRow: { flexDirection: 'row', gap: 10 },
    nowServingBadge: {
        backgroundColor: '#1a56db', borderRadius: 10,
        paddingHorizontal: 18, paddingVertical: 12,
        alignItems: 'center', justifyContent: 'center',
    },
    nowServingNum: { fontSize: 22, fontWeight: '800', color: '#fff' },
    waitingCard: {
        backgroundColor: '#fff', borderRadius: 12,
        borderWidth: 1, borderColor: '#eee', overflow: 'hidden',
    },
    waitingRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'center', padding: 14,
    },
    waitingRowBorder: { borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
    waitingLeft: { gap: 4 },
    waitingNum: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
    waitingTime: { fontSize: 12, color: '#aaa' },
    waitingRight: { alignItems: 'flex-end', gap: 4 },
    waitingItems: { fontSize: 13, color: '#555' },
    waitingPayment: {
        backgroundColor: '#f5f5f5', borderRadius: 6,
        paddingHorizontal: 8, paddingVertical: 3,
    },
    waitingPaymentText: { fontSize: 11, color: '#555' },
    emptyCard: {
        margin: 16, backgroundColor: '#fff', borderRadius: 12,
        padding: 32, alignItems: 'center', gap: 8,
        borderWidth: 1, borderColor: '#eee',
    },
    emptyIcon: { width: 45, height: 45 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
    emptySubtitle: { fontSize: 14, color: '#aaa' },
    homeBtn: {
        margin: 16, backgroundColor: '#fff',
        borderRadius: 14, padding: 16, alignItems: 'center',
        borderWidth: 1, borderColor: '#ddd',
    },
    homeBtnText: { color: '#555', fontWeight: '600', fontSize: 15 },
});