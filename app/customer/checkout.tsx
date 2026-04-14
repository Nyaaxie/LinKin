import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import uuid from 'react-native-uuid';
import { getNextQueueNumber, saveOrder } from '../../db/database';
import { useAppStore } from '../../store/appStore';
import { Order, OrderItem } from '../../types';

export default function Checkout() {
    const { paymentMethod } = useLocalSearchParams<{ paymentMethod: string }>();
    const { cart, clearCart, getCartTotal, orderType } = useAppStore();
    const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
    const [queueNumber, setQueueNumber] = useState<number | null>(null);

    useEffect(() => { processOrder(); }, []);

    const processOrder = async () => {
        try {
            await new Promise((res) => setTimeout(res, 1200));

            const orderId = uuid.v4() as string;
            const queue = getNextQueueNumber();
            const total = getCartTotal();
            const now = new Date().toISOString();

            const items: OrderItem[] = cart.map((c) => ({
                id: uuid.v4() as string,
                order_id: orderId,
                menu_item_id: c.id,
                name: c.name,
                price: c.price,
                quantity: c.quantity,
            }));

            const order: Order = {
                id: orderId,
                queue_number: queue,
                status: 'pending',
                payment_method: (paymentMethod as 'gcash' | 'counter') ?? 'counter',
                order_type: orderType,
                total,
                created_at: now,
                items,
            };

            saveOrder(order);
            setQueueNumber(queue);
            clearCart();
            setStatus('success');
        } catch (e) {
            setStatus('error');
        }
    };

    if (status === 'processing') {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color="#057a55" />
                <Text style={styles.processingText}>Placing your order...</Text>
            </View>
        );
    }

    if (status === 'error') {
        return (
            <View style={styles.centered}>
                <Text style={styles.errorIcon}>❌</Text>
                <Text style={styles.errorTitle}>Something went wrong</Text>
                <Text style={styles.errorSubtitle}>Please try again or call the cashier.</Text>
                <TouchableOpacity
                    style={styles.retryBtn}
                    onPress={() => router.replace('/customer/cart')}
                >
                    <Text style={styles.retryBtnText}>Go Back</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.successContainer}>
            <View style={styles.successCard}>
                <Text style={styles.successIcon}>✅</Text>
                <Text style={styles.successTitle}>Order Placed!</Text>
                <Text style={styles.orderTypeLabel}>
                    {orderType === 'takeout' ? '🥡 Take Out' : '🍽️ Dine In'}
                </Text>
                <Text style={styles.successSubtitle}>Your queue number is</Text>

                <View style={styles.queueBox}>
                    <Text style={styles.queueNumber}>{queueNumber}</Text>
                </View>

                <Text style={styles.queueHint}>
                    Please wait for your number to be called.
                </Text>

                {paymentMethod === 'gcash' && (
                    <View style={styles.gcashReminder}>
                        <Text style={styles.gcashReminderText}>
                            💚 Don't forget to show your GCash receipt to the cashier.
                        </Text>
                    </View>
                )}

                <TouchableOpacity
                    style={styles.trackBtn}
                    onPress={() => router.replace({
                        pathname: '/customer/queue',
                        params: { queueNumber: queueNumber?.toString() },
                    })}
                >
                    <Text style={styles.trackBtnText}>Track My Order</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.newOrderBtn}
                    onPress={() => router.replace('/')}
                >
                    <Text style={styles.newOrderBtnText}>Place Another Order</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    centered: {
        flex: 1, alignItems: 'center',
        justifyContent: 'center', gap: 16,
        backgroundColor: '#f5f5f5',
    },
    processingText: { fontSize: 16, color: '#555' },
    errorIcon: { fontSize: 48 },
    errorTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a1a' },
    errorSubtitle: { fontSize: 14, color: '#888', textAlign: 'center' },
    retryBtn: {
        backgroundColor: '#057a55', borderRadius: 12,
        paddingHorizontal: 24, paddingVertical: 12,
    },
    retryBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
    successContainer: {
        flex: 1, backgroundColor: '#f5f5f5',
        alignItems: 'center', justifyContent: 'center', padding: 24,
    },
    successCard: {
        backgroundColor: '#fff', borderRadius: 20,
        padding: 32, width: '100%',
        alignItems: 'center', gap: 12,
        borderWidth: 1, borderColor: '#eee',
    },
    successIcon: { fontSize: 52 },
    successTitle: { fontSize: 26, fontWeight: '700', color: '#1a1a1a' },
    orderTypeLabel: { fontSize: 14, fontWeight: '600', color: '#057a55' },
    successSubtitle: { fontSize: 15, color: '#888' },
    queueBox: {
        backgroundColor: '#057a55', borderRadius: 20,
        width: 120, height: 120,
        alignItems: 'center', justifyContent: 'center',
        marginVertical: 8,
    },
    queueNumber: { fontSize: 52, fontWeight: '800', color: '#fff' },
    queueHint: { fontSize: 13, color: '#aaa', textAlign: 'center' },
    gcashReminder: {
        backgroundColor: '#f0faf5', borderRadius: 10,
        padding: 12, width: '100%',
        borderWidth: 1, borderColor: '#6ee7b7',
    },
    gcashReminderText: { fontSize: 13, color: '#057a55', textAlign: 'center' },
    trackBtn: {
        backgroundColor: '#057a55', borderRadius: 12,
        paddingVertical: 14, width: '100%',
        alignItems: 'center', marginTop: 4,
    },
    trackBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
    newOrderBtn: {
        borderWidth: 1.5, borderColor: '#057a55',
        borderRadius: 12, paddingVertical: 14,
        width: '100%', alignItems: 'center',
    },
    newOrderBtnText: { color: '#057a55', fontWeight: '600', fontSize: 15 },
});