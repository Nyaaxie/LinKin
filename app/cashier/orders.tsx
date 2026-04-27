// app/cashier/orders.tsx
import { useFocusEffect } from '@react-navigation/native';
import { format } from 'date-fns';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { useCallback, useRef, useState } from 'react';
import {
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import { deleteOrder, getOrders, supabase, updateOrderStatus } from '../../db/supabase';
import { Order } from '../../types';

type FilterStatus = 'all' | 'pending' | 'preparing' | 'done';

const STATUS_CONFIG: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    pending: { bg: '#fef9ec', text: '#b45309', dot: '#f59e0b', label: 'Pending' },
    preparing: { bg: '#eff6ff', text: '#1d4ed8', dot: '#3b82f6', label: 'Preparing' },
    done: { bg: '#f0fdf4', text: '#15803d', dot: '#22c55e', label: 'Done' },
};

const QUICK_AMOUNTS = [20, 50, 100, 200, 500, 1000];

export default function Orders() {
    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;
    const isTablet = width >= 768;
    const numColumns = isTablet || isLandscape ? 2 : 1;

    // Orders and filter state
    const [orders, setOrders] = useState<Order[]>([]);
    const [filter, setFilter] = useState<FilterStatus>('all');
    // Cash payment modal state
    const [paymentModalVisible, setPaymentModalVisible] = useState(false);
    const [pendingOrder, setPendingOrder] = useState<Order | null>(null);
    const [cashGiven, setCashGiven] = useState('');
    const inputRef = useRef<TextInput>(null);
    // "Mark Done" confirm modal
    const [doneModalVisible, setDoneModalVisible] = useState(false);
    const [doneOrder, setDoneOrder] = useState<Order | null>(null);

    // GCash "Decline Order" confirm modal
    const [declineModalVisible, setDeclineModalVisible] = useState(false);
    const [declineOrder, setDeclineOrder] = useState<Order | null>(null);

    // GCash "Start Preparing" confirm modal
    const [gcashPrepareModalVisible, setGcashPrepareModalVisible] = useState(false);
    const [gcashPrepareOrder, setGcashPrepareOrder] = useState<Order | null>(null);

    useFocusEffect(
        useCallback(() => {
            isFirstLoad.current = true;
            loadOrders();

            // Realtime subscription — fires instantly when any order changes
            const channel = supabase
                .channel('orders-changes')
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'orders' },
                    () => { loadOrders(); }
                )
                .subscribe();

            return () => { supabase.removeChannel(channel); };
        }, [])
    );

    const prevPendingCount = useRef(0);
    const isFirstLoad = useRef(true);

    const loadOrders = async () => {
        const fresh = await getOrders();
        setOrders(fresh);

        const pendingCount = fresh.filter((o) => o.status === 'pending').length;

        if (isFirstLoad.current) {
            isFirstLoad.current = false;
            prevPendingCount.current = pendingCount;
            return;
        }

        if (pendingCount > prevPendingCount.current) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            try {
                const { sound } = await Audio.Sound.createAsync(
                    require('../../assets/sounds/new_order.mp3')
                );
                await sound.playAsync();
                sound.setOnPlaybackStatusUpdate((status) => {
                    if (status.isLoaded && status.didJustFinish) sound.unloadAsync();
                });
            } catch (_) { }
        }

        prevPendingCount.current = pendingCount;
    };

    const filtered = filter === 'all'
        ? orders
        : orders.filter((o) => o.status === filter);

    const handleUpdateStatus = (order: Order, newStatus: string) => {
        if (newStatus === 'preparing' && order.payment_method !== 'gcash') {
            setPendingOrder(order);
            setCashGiven('');
            setPaymentModalVisible(true);
            setTimeout(() => inputRef.current?.focus(), 300);
            return;
        }
        if (newStatus === 'preparing' && order.payment_method === 'gcash') {
            setGcashPrepareOrder(order);
            setGcashPrepareModalVisible(true);
            return;
        }
        if (newStatus === 'done') {
            setDoneOrder(order);
            setDoneModalVisible(true);
            return;
        }
    };

    const handleConfirmGcashPrepare = async () => {
        if (!gcashPrepareOrder) return;
        await updateOrderStatus(gcashPrepareOrder.id, 'preparing');
        await loadOrders();
        setGcashPrepareModalVisible(false);
        setGcashPrepareOrder(null);
    };

    const handleConfirmDone = async () => {
        if (!doneOrder) return;
        await updateOrderStatus(doneOrder.id, 'done');
        await loadOrders();
        setDoneModalVisible(false);
        setDoneOrder(null);
    };

    const handleDecline = (order: Order) => {
        setDeclineOrder(order);
        setDeclineModalVisible(true);
    };

    const handleConfirmDecline = async () => {
        if (!declineOrder) return;
        await deleteOrder(declineOrder.id);
        await loadOrders();
        setDeclineModalVisible(false);
        setDeclineOrder(null);
    };

    const handleConfirmPayment = async () => {
        if (!pendingOrder) return;
        const given = parseFloat(cashGiven);
        if (isNaN(given) || given < pendingOrder.total) {
            Alert.alert('Insufficient Amount', `Cash given is less than the total of ₱${pendingOrder.total.toFixed(2)}.`);
            return;
        }
        await updateOrderStatus(pendingOrder.id, 'preparing');
        await loadOrders();
        setPaymentModalVisible(false);
        setPendingOrder(null);
        setCashGiven('');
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

    const parsedCash = parseFloat(cashGiven);
    const isValidCash = !isNaN(parsedCash) && parsedCash >= (pendingOrder?.total ?? 0);
    const change = isValidCash && pendingOrder ? parsedCash - pendingOrder.total : null;

    const renderOrder = ({ item: order }: { item: Order }) => {
        const nextStatus = getNextStatus(order.status);
        const nextLabel = getNextLabel(order.status);
        const cfg = STATUS_CONFIG[order.status];

        return (
            <View style={[styles.orderCard, numColumns > 1 && styles.orderCardHalf]}>
                <View style={[styles.cardAccent, { backgroundColor: cfg.dot }]} />
                <View style={styles.orderHeader}>
                    <View style={styles.queueBadge}>
                        <Text style={styles.queueLabel}>NO.</Text>
                        <Text style={styles.queueNum}>{order.queue_number}</Text>
                    </View>
                    <View style={styles.orderMeta}>
                        <View style={styles.metaTopRow}>
                            <Text style={styles.orderTime}>{format(new Date(order.created_at), 'h:mm a')}</Text>
                            <View style={[styles.statusPill, { backgroundColor: cfg.bg }]}>
                                <View style={[styles.statusDot, { backgroundColor: cfg.dot }]} />
                                <Text style={[styles.statusText, { color: cfg.text }]}>{cfg.label}</Text>
                            </View>
                        </View>
                        <View style={styles.metaTagRow}>
                            <View style={styles.tag}>
                                <Text style={styles.tagText}>{order.order_type === 'dine_in' ? 'Dine In' : ' Take Out'}</Text>
                            </View>
                            <View style={styles.tag}>
                                <Text style={styles.tagText}>{order.payment_method === 'gcash' ? ' GCash' : ' Counter'}</Text>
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
                            <Text style={styles.lineItemName} numberOfLines={1}>{item.name}</Text>
                            <Text style={styles.lineItemPrice}>₱{(item.price * item.quantity).toFixed(2)}</Text>
                        </View>
                    ))}
                </View>
                <View style={styles.orderFooter}>
                    <View>
                        <Text style={styles.totalLabel}>TOTAL</Text>
                        <Text style={styles.totalValue}>₱{order.total.toFixed(2)}</Text>
                    </View>
                    <View style={styles.footerActions}>
                        {order.status !== 'done' && (
                            <TouchableOpacity style={styles.declineBtn} onPress={() => handleDecline(order)}>
                                <Text style={styles.declineBtnText}>Decline</Text>
                            </TouchableOpacity>
                        )}
                        {nextStatus && nextLabel && (
                            <TouchableOpacity
                                style={[styles.actionBtn, { backgroundColor: nextStatus === 'done' ? '#16a34a' : '#1a56db' }]}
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
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerLabel}>TODAY</Text>
                    <Text style={styles.headerTitle}>Orders</Text>
                </View>
                <Text style={styles.headerDate}>{format(new Date(), 'MMM d, yyyy')}</Text>
            </View>

            <View style={styles.summaryRow}>
                {(['all', 'pending', 'preparing', 'done'] as FilterStatus[]).map((key) => {
                    const isActive = filter === key;
                    const cfg =
                        key === 'all' ? { color: '#1a56db', bg: '#eff6ff' }
                            : key === 'pending' ? { color: '#b45309', bg: '#fef9ec' }
                                : key === 'preparing' ? { color: '#1d4ed8', bg: '#eff6ff' }
                                    : { color: '#15803d', bg: '#f0fdf4' };
                    return (
                        <TouchableOpacity
                            key={key}
                            style={[styles.summaryPill, isActive && { backgroundColor: cfg.bg, borderColor: cfg.color }]}
                            onPress={() => setFilter(key)}
                        >
                            <Text style={[styles.summaryPillNum, isActive && { color: cfg.color }]}>{counts[key]}</Text>
                            <Text style={[styles.summaryPillLabel, isActive && { color: cfg.color }]}>
                                {key.charAt(0).toUpperCase() + key.slice(1)}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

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
                        <Text style={styles.emptyHint}>Orders from the customer kiosk will appear here.</Text>
                    </View>
                }
                renderItem={renderOrder}
            />

            {/* ── GCash Start Preparing Modal ── */}
            <Modal visible={gcashPrepareModalVisible} transparent animationType="fade" onRequestClose={() => setGcashPrepareModalVisible(false)}>
                <View style={styles.overlay}>
                    <View style={styles.sheet}>
                        <View style={[styles.iconCircle, { backgroundColor: '#eff6ff' }]}>
                            <Text style={[styles.iconGlyph, { color: '#1a56db' }]}> <Image
                                source={require('../../assets/icons/gcash.png')}
                                style={{ width: 28, height: 28 }}
                                resizeMode="contain"
                            /></Text>
                        </View>
                        <Text style={styles.modalTitle}>GCash Payment Received?</Text>
                        <Text style={styles.modalBody}>
                            Confirm that order{' '}
                            <Text style={{ fontWeight: '700', color: '#1a56db' }}>#{gcashPrepareOrder?.queue_number}</Text>
                            {' '}has been paid via GCash before preparing.
                        </Text>
                        <View style={styles.gcashInfoRow}>
                            <Text style={styles.gcashInfoLabel}>Amount</Text>
                            <Text style={styles.gcashInfoValue}>₱{gcashPrepareOrder?.total.toFixed(2)}</Text>
                        </View>
                        <View style={styles.modalDivider} />
                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.ghostBtn} onPress={() => { setGcashPrepareModalVisible(false); setGcashPrepareOrder(null); }}>
                                <Text style={styles.ghostBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.solidBtn, { backgroundColor: '#1a56db' }]} onPress={handleConfirmGcashPrepare}>
                                <Text style={styles.solidBtnText}>Payment Confirmed</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ── Decline Modal ── */}
            <Modal visible={declineModalVisible} transparent animationType="fade" onRequestClose={() => setDeclineModalVisible(false)}>
                <View style={styles.overlay}>
                    <View style={styles.sheet}>
                        <View style={[styles.iconCircle, { backgroundColor: '#fff1f2' }]}>
                            <Text style={[styles.iconGlyph, { color: '#e11d48' }]}>✕</Text>
                        </View>
                        <Text style={styles.modalTitle}>Decline Order?</Text>
                        <Text style={styles.modalBody}>
                            Order <Text style={{ fontWeight: '700', color: '#e11d48' }}>#{declineOrder?.queue_number}</Text> will be cancelled and removed.
                        </Text>
                        <View style={styles.modalDivider} />
                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.ghostBtn} onPress={() => { setDeclineModalVisible(false); setDeclineOrder(null); }}>
                                <Text style={styles.ghostBtnText}>Keep</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.solidBtn, { backgroundColor: '#e11d48' }]} onPress={handleConfirmDecline}>
                                <Text style={styles.solidBtnText}>Decline</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ── Mark Done Modal ── */}
            <Modal visible={doneModalVisible} transparent animationType="fade" onRequestClose={() => setDoneModalVisible(false)}>
                <View style={styles.overlay}>
                    <View style={styles.sheet}>
                        <View style={[styles.iconCircle, { backgroundColor: '#f0fdf4' }]}>
                            <Text style={[styles.iconGlyph, { color: '#16a34a' }]}>✓</Text>
                        </View>
                        <Text style={styles.modalTitle}>Mark as Done?</Text>
                        <Text style={styles.modalBody}>
                            Order <Text style={{ fontWeight: '700', color: '#16a34a' }}>#{doneOrder?.queue_number}</Text> will be marked as completed.
                        </Text>
                        <View style={styles.modalDivider} />
                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.ghostBtn} onPress={() => { setDoneModalVisible(false); setDoneOrder(null); }}>
                                <Text style={styles.ghostBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.solidBtn, { backgroundColor: '#16a34a' }]} onPress={handleConfirmDone}>
                                <Text style={styles.solidBtnText}>Mark Done</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ── Cash Payment Modal ── */}
            <Modal visible={paymentModalVisible} transparent animationType="fade" onRequestClose={() => setPaymentModalVisible(false)}>
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.overlay}>
                    <View style={[styles.sheet, { alignItems: 'stretch', paddingHorizontal: 20 }]}>
                        <View style={styles.payHeader}>
                            <View>
                                <Text style={styles.modalTitle}>Cash Payment</Text>
                                <Text style={styles.paySubLabel}>Order #{pendingOrder?.queue_number}</Text>
                            </View>
                            <TouchableOpacity style={styles.closeBtn} onPress={() => setPaymentModalVisible(false)}>
                                <Text style={styles.closeBtnText}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.payTotalRow}>
                            <Text style={styles.payTotalLabel}>Order Total</Text>
                            <Text style={styles.payTotalValue}>₱{pendingOrder?.total.toFixed(2)}</Text>
                        </View>

                        <Text style={styles.inputLabel}>Cash Received (₱)</Text>
                        <TextInput
                            ref={inputRef}
                            style={styles.cashInput}
                            value={cashGiven}
                            onChangeText={setCashGiven}
                            keyboardType="decimal-pad"
                            placeholder="0.00"
                            placeholderTextColor="#d1d5db"
                            returnKeyType="done"
                            onSubmitEditing={handleConfirmPayment}
                        />

                        <View style={styles.quickRow}>
                            {QUICK_AMOUNTS.map((amt) => {
                                const active = cashGiven === String(amt);
                                return (
                                    <TouchableOpacity
                                        key={amt}
                                        style={[styles.quickBtn, active && styles.quickBtnActive]}
                                        onPress={() => setCashGiven(String(amt))}
                                    >
                                        <Text style={[styles.quickBtnText, active && styles.quickBtnTextActive]}>₱{amt}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>

                        <View style={[
                            styles.changeBox,
                            change !== null ? styles.changeGreen
                                : (!isNaN(parsedCash) && parsedCash > 0 ? styles.changeRed : styles.changeIdle),
                        ]}>
                            {change !== null ? (
                                <>
                                    <Text style={[styles.changeLabel, { color: '#16a34a' }]}>{change === 0 ? 'Exact Amount' : 'Sukli / Change'}</Text>
                                    <Text style={[styles.changeAmt, { color: '#16a34a' }]}>₱{change.toFixed(2)}</Text>
                                </>
                            ) : !isNaN(parsedCash) && parsedCash > 0 ? (
                                <>
                                    <Text style={[styles.changeLabel, { color: '#e11d48' }]}>Insufficient</Text>
                                    <Text style={[styles.changeAmt, { color: '#e11d48' }]}>Short ₱{(pendingOrder!.total - parsedCash).toFixed(2)}</Text>
                                </>
                            ) : (
                                <Text style={styles.changeHint}>Enter the amount received</Text>
                            )}
                        </View>

                        <View style={styles.modalActions}>
                            <TouchableOpacity style={styles.ghostBtn} onPress={() => setPaymentModalVisible(false)}>
                                <Text style={styles.ghostBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.solidBtn, { backgroundColor: '#1a56db' }, !isValidCash && { opacity: 0.35 }]}
                                onPress={handleConfirmPayment}
                                disabled={!isValidCash}
                            >
                                <Text style={styles.solidBtnText}>Confirm & Prepare</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fb' },

    header: {
        flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    },
    headerLabel: { fontSize: 11, fontWeight: '700', color: '#1a56db', letterSpacing: 1.5, marginBottom: 2 },
    headerTitle: { fontSize: 26, fontWeight: '800', color: '#111' },
    headerDate: { fontSize: 13, color: '#999', fontWeight: '500' },

    summaryRow: {
        flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
        gap: 8, paddingHorizontal: 16, paddingVertical: 10,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    },
    summaryPill: {
        flex: 1, paddingVertical: 8, borderRadius: 12,
        backgroundColor: '#f5f5f5', alignItems: 'center',
        borderWidth: 1.5, borderColor: 'transparent',
    },
    summaryPillNum: { fontSize: 18, fontWeight: '800', color: '#333' },
    summaryPillLabel: { fontSize: 10, fontWeight: '600', color: '#999', marginTop: 1 },

    list: { padding: 16, gap: 12 },
    columnWrapper: { gap: 12 },

    orderCard: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#f0f0f0' },
    orderCardHalf: { flex: 1 },
    cardAccent: { height: 4, width: '100%' },

    orderHeader: { flexDirection: 'row', alignItems: 'flex-start', padding: 14, gap: 12 },
    queueBadge: {
        backgroundColor: '#1a56db', borderRadius: 12,
        paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', minWidth: 52,
    },
    queueLabel: { fontSize: 9, fontWeight: '700', color: 'rgba(255,255,255,0.7)', letterSpacing: 1 },
    queueNum: { fontSize: 22, fontWeight: '800', color: '#fff' },

    orderMeta: { flex: 1, gap: 6 },
    metaTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    orderTime: { fontSize: 13, color: '#999', fontWeight: '500' },
    statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusText: { fontSize: 12, fontWeight: '700' },
    metaTagRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
    tag: { backgroundColor: '#f5f5f5', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    tagText: { fontSize: 11, color: '#666', fontWeight: '500' },

    divider: { height: 1, backgroundColor: '#f5f5f5', marginHorizontal: 14 },
    itemsBlock: { padding: 14, gap: 8 },
    lineItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    qtyPill: { backgroundColor: '#eff6ff', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, minWidth: 32, alignItems: 'center' },
    qtyText: { fontSize: 12, fontWeight: '700', color: '#1a56db' },
    lineItemName: { flex: 1, fontSize: 14, color: '#222', fontWeight: '500' },
    lineItemPrice: { fontSize: 13, color: '#666', fontWeight: '600' },

    orderFooter: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        padding: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f5f5f5', backgroundColor: '#fafafa',
    },
    totalLabel: { fontSize: 10, fontWeight: '700', color: '#aaa', letterSpacing: 1 },
    totalValue: { fontSize: 18, fontWeight: '800', color: '#111' },
    footerActions: { flexDirection: 'row', gap: 8 },
    declineBtn: {
        backgroundColor: '#fff1f2', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 9,
        borderWidth: 1, borderColor: '#fecdd3',
    },
    declineBtnText: { color: '#e11d48', fontWeight: '700', fontSize: 13 },
    actionBtn: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 9 },
    actionBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },

    empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
    emptyEmoji: { fontSize: 48, marginBottom: 4 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
    emptyHint: { fontSize: 14, color: '#aaa', textAlign: 'center', paddingHorizontal: 32 },

    // ── Shared modal primitives ──────────────────────────────
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    sheet: {
        backgroundColor: '#fff',
        borderRadius: 20,
        paddingTop: 28,
        paddingBottom: 24,
        paddingHorizontal: 24,
        width: '100%',
        maxWidth: 400,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOpacity: 0.07,
        shadowRadius: 20,
        elevation: 10,
    },
    iconCircle: {
        width: 52, height: 52, borderRadius: 26,
        alignItems: 'center', justifyContent: 'center', marginBottom: 14,
    },
    iconGlyph: { fontSize: 20, fontWeight: '800' },

    modalTitle: { fontSize: 16, fontWeight: '700', color: '#111', marginBottom: 6, textAlign: 'center' },
    modalBody: { fontSize: 13, color: '#6b7280', textAlign: 'center', lineHeight: 20 },
    modalDivider: { height: 1, backgroundColor: '#f3f4f6', width: '100%', marginVertical: 18 },
    modalActions: { flexDirection: 'row', gap: 10, width: '100%' },

    ghostBtn: {
        flex: 1, paddingVertical: 13, borderRadius: 11,
        backgroundColor: '#f3f4f6', alignItems: 'center',
    },
    ghostBtnText: { fontSize: 14, fontWeight: '600', color: '#374151' },
    solidBtn: { flex: 2, paddingVertical: 13, borderRadius: 11, alignItems: 'center' },
    solidBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },

    // ── Cash payment specifics ───────────────────────────────
    payHeader: {
        flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'flex-start', width: '100%', marginBottom: 16,
    },
    paySubLabel: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
    closeBtn: {
        width: 28, height: 28, borderRadius: 14,
        backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center',
    },
    closeBtnText: { fontSize: 12, color: '#6b7280', fontWeight: '700' },

    payTotalRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: '#f8f9fb', borderRadius: 11,
        paddingHorizontal: 14, paddingVertical: 11, marginBottom: 16, width: '100%',
    },
    payTotalLabel: { fontSize: 12, color: '#9ca3af', fontWeight: '500' },
    payTotalValue: { fontSize: 20, fontWeight: '800', color: '#111' },

    inputLabel: { fontSize: 11, fontWeight: '600', color: '#9ca3af', letterSpacing: 0.4, marginBottom: 7, alignSelf: 'flex-start' },
    cashInput: {
        width: '100%',
        borderWidth: 1.5, borderColor: '#e5e7eb', borderRadius: 11,
        paddingHorizontal: 14, paddingVertical: 13,
        fontSize: 26, fontWeight: '700', color: '#111',
        textAlign: 'right', marginBottom: 12, backgroundColor: '#fafafa',
    },

    quickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 14, width: '100%' },
    quickBtn: {
        paddingHorizontal: 13, paddingVertical: 7, borderRadius: 8,
        backgroundColor: '#f3f4f6', borderWidth: 1.5, borderColor: 'transparent',
    },
    quickBtnActive: { backgroundColor: '#eff6ff', borderColor: '#1a56db' },
    quickBtnText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
    quickBtnTextActive: { color: '#1a56db' },

    changeBox: { width: '100%', borderRadius: 11, paddingHorizontal: 14, paddingVertical: 13, alignItems: 'center', marginBottom: 16 },
    changeIdle: { backgroundColor: '#f8f9fb' },
    changeGreen: { backgroundColor: '#f0fdf4' },
    changeRed: { backgroundColor: '#fff1f2' },
    changeLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.6, marginBottom: 3 },
    changeAmt: { fontSize: 26, fontWeight: '800' },
    changeHint: { fontSize: 13, color: '#d1d5db' },

    // ── GCash prepare modal specifics ───────────────────────
    gcashInfoRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: '#eff6ff', borderRadius: 11,
        paddingHorizontal: 14, paddingVertical: 11,
        marginTop: 14, width: '100%',
    },
    gcashInfoLabel: { fontSize: 12, color: '#6b7280', fontWeight: '500' },
    gcashInfoValue: { fontSize: 18, fontWeight: '800', color: '#1a56db' },
});