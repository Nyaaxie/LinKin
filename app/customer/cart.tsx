// app/customer/cart.tsx

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    Modal,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { getSetting } from '../../db/database';
import { useAppStore } from '../../store/appStore';

type PaymentMethod = 'gcash' | 'counter';

export default function Cart() {
    const { cart, addToCart, removeFromCart, clearCart, getCartTotal, getCartCount } = useAppStore();
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('counter');
    const [gcashNumber, setGcashNumber] = useState('');
    const [gcashQr, setGcashQr] = useState<string | null>(null);
    const [restaurantName, setRestaurantName] = useState('My Restaurant');
    const [gcashModalVisible, setGcashModalVisible] = useState(false);

    useEffect(() => {
        setGcashNumber(getSetting('gcash_number') ?? '');
        setGcashQr(getSetting('gcash_qr') || null);
        setRestaurantName(getSetting('restaurant_name') ?? 'My Restaurant');
    }, []);

    const cartTotal = getCartTotal();
    const cartCount = getCartCount();

    const handleSelectGcash = () => {
        setPaymentMethod('gcash');
        setGcashModalVisible(true);
    };

    const handlePlaceOrder = () => {
        if (cart.length === 0) {
            Alert.alert('Empty Cart', 'Please add items before placing an order.');
            return;
        }
        Alert.alert(
            'Confirm Order',
            `Place order for ₱${cartTotal.toFixed(2)} via ${paymentMethod === 'gcash' ? 'GCash' : 'Counter Payment'}?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm',
                    onPress: () => router.push({
                        pathname: '/customer/checkout',
                        params: { paymentMethod },
                    }),
                },
            ]
        );
    };

    if (cart.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <Image source={require('../../assets/icons/shopping-cart.png')} style={styles.emptyIcon} />
                <Text style={styles.emptyTitle}>Your cart is empty</Text>
                <Text style={styles.emptySubtitle}>Add items from the menu to get started.</Text>
                <TouchableOpacity
                    style={styles.browseBtn}
                    onPress={() => router.push('/customer/menu')}
                >
                    <Text style={styles.browseBtnText}>Browse Menu</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor="#fff" />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity
                    onPress={() => router.back()}
                    style={styles.backBtn}
                    activeOpacity={0.7}
                >
                    <Text style={styles.backIcon}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Your Cart</Text>
                <TouchableOpacity
                    onPress={() => {
                        Alert.alert('Clear Cart', 'Remove all items?', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Clear', style: 'destructive', onPress: clearCart },
                        ]);
                    }}
                    style={styles.clearBtn}
                >
                    <Text style={styles.clearText}>Clear all</Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* ── Order Summary ── */}
                <Text style={styles.sectionLabel}>Order Summary</Text>
                <View style={styles.card}>
                    {cart.map((item, index) => (
                        <View
                            key={item.id}
                            style={[
                                styles.cartItem,
                                index < cart.length - 1 && styles.cartItemBorder,
                            ]}
                        >
                            {item.image_path ? (
                                <Image
                                    source={{ uri: item.image_path }}
                                    style={styles.itemThumb}
                                    resizeMode="cover"
                                />
                            ) : (
                                <View style={styles.itemThumbPlaceholder}>
                                    <Text style={styles.itemThumbEmoji}>🍽️</Text>
                                </View>
                            )}

                            <View style={styles.itemMeta}>
                                <Text style={styles.cartItemName} numberOfLines={2}>
                                    {item.name}
                                </Text>
                                <Text style={styles.unitPrice}>₱{item.price.toFixed(2)} each</Text>
                            </View>

                            <View style={styles.itemRight}>
                                <Text style={styles.cartItemPrice}>
                                    ₱{(item.price * item.quantity).toFixed(2)}
                                </Text>
                                <View style={styles.qtyControl}>
                                    <TouchableOpacity
                                        style={styles.qtyBtn}
                                        onPress={() => removeFromCart(item.id)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.qtyBtnText}>−</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.qtyNum}>{item.quantity}</Text>
                                    <TouchableOpacity
                                        style={styles.qtyBtn}
                                        onPress={() => addToCart(item)}
                                        activeOpacity={0.7}
                                    >
                                        <Text style={styles.qtyBtnText}>+</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>
                    ))}
                </View>

                {/* ── Payment Method ── */}
                <Text style={styles.sectionLabel}>Payment Method</Text>
                <View style={styles.paymentRow}>
                    <TouchableOpacity
                        style={[
                            styles.paymentCard,
                            paymentMethod === 'counter' && styles.paymentCardActive,
                        ]}
                        onPress={() => setPaymentMethod('counter')}
                        activeOpacity={0.8}
                    >
                        <Image
                            source={require('../../assets/icons/money.png')}
                            style={styles.cardImage}
                        />
                        <Text style={[
                            styles.paymentLabel,
                            paymentMethod === 'counter' && styles.paymentLabelActive,
                        ]}>
                            Pay at Counter
                        </Text>
                        <Text style={[
                            styles.paymentDesc,
                            paymentMethod === 'counter' && styles.paymentDescActive,
                        ]}>
                            Cash or card
                        </Text>
                        {paymentMethod === 'counter' && (
                            <View style={styles.selectedDot} />
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            styles.paymentCard,
                            paymentMethod === 'gcash' && styles.paymentCardActive,
                        ]}
                        onPress={handleSelectGcash}
                        activeOpacity={0.8}
                    >
                        <Image
                            source={require('../../assets/icons/gcash.png')}
                            style={styles.cardImage}
                        />
                        <Text style={[
                            styles.paymentLabel,
                            paymentMethod === 'gcash' && styles.paymentLabelActive,
                        ]}>
                            GCash
                        </Text>
                        <Text style={[
                            styles.paymentDesc,
                            paymentMethod === 'gcash' && styles.paymentDescActive,
                        ]}>
                            {gcashNumber || 'Scan QR at counter'}
                        </Text>
                        {paymentMethod === 'gcash' && (
                            <View style={styles.selectedDot} />
                        )}
                    </TouchableOpacity>
                </View>

                {/* GCash selected hint */}
                {paymentMethod === 'gcash' && (
                    <TouchableOpacity
                        style={styles.gcashNote}
                        onPress={() => setGcashModalVisible(true)}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.gcashNoteText}>
                            📱 Tap here to view the GCash QR and payment details.
                        </Text>
                    </TouchableOpacity>
                )}

                {/* ── Order Total ── */}
                <View style={styles.totalCard}>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Subtotal ({cartCount} items)</Text>
                        <Text style={styles.totalValue}>₱{cartTotal.toFixed(2)}</Text>
                    </View>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Service fee</Text>
                        <Text style={[styles.totalValue, { color: '#6b7280' }]}>₱0.00</Text>
                    </View>
                    <View style={styles.totalDivider} />
                    <View style={styles.totalRow}>
                        <Text style={styles.grandTotalLabel}>Total</Text>
                        <Text style={styles.grandTotalValue}>₱{cartTotal.toFixed(2)}</Text>
                    </View>
                </View>
            </ScrollView>

            {/* Place order button */}
            <View style={styles.footer}>
                <View style={styles.footerInner}>
                    <View>
                        <Text style={styles.footerLabel}>{cartCount} item{cartCount !== 1 ? 's' : ''}</Text>
                        <Text style={styles.footerTotal}>₱{cartTotal.toFixed(2)}</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.orderBtn}
                        onPress={handlePlaceOrder}
                        activeOpacity={0.9}
                    >
                        <Text style={styles.orderBtnText}>Place Order →</Text>
                    </TouchableOpacity>
                </View>
            </View>

            {/* ── GCash QR Modal ─────────────────────────────────── */}
            <Modal
                visible={gcashModalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setGcashModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>

                        {/* Handle bar */}
                        <View style={styles.modalHandle} />

                        {/* Header */}
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalTitle}>GCash Payment</Text>
                                <Text style={styles.modalSub}>Scan the QR code to send payment</Text>
                            </View>
                            <TouchableOpacity
                                style={styles.modalClose}
                                onPress={() => setGcashModalVisible(false)}
                            >
                                <Text style={styles.modalCloseText}>✕</Text>
                            </TouchableOpacity>
                        </View>

                        <View style={styles.modalDivider} />

                        {/* Amount row */}
                        <View style={styles.amountRow}>
                            <Text style={styles.amountLabel}>Amount to Send</Text>
                            <Text style={styles.amountValue}>₱{cartTotal.toFixed(2)}</Text>
                        </View>

                        {/* QR Image */}
                        {gcashQr ? (
                            <View style={styles.qrContainer}>
                                <Image
                                    source={{ uri: gcashQr }}
                                    style={styles.qrImage}
                                    resizeMode="contain"
                                />
                            </View>
                        ) : (
                            <View style={styles.qrPlaceholder}>
                                <Text style={styles.qrPlaceholderEmoji}><Image
                                    source={require('../../assets/icons/image-.png')}
                                    style={{ width: 40, height: 40 }}
                                    resizeMode="contain"
                                /></Text>
                                <Text style={styles.qrPlaceholderText}>No QR code uploaded yet</Text>
                                <Text style={styles.qrPlaceholderHint}>Ask the cashier to set it up in Settings</Text>
                            </View>
                        )}

                        {/* GCash number */}
                        {gcashNumber ? (
                            <View style={styles.numberRow}>
                                <Text style={styles.numberLabel}>Or send to number</Text>
                                <Text style={styles.numberValue}>{gcashNumber}</Text>
                            </View>
                        ) : null}

                        {/* Instructions */}
                        <View style={styles.instructionsBox}>
                            <Text style={styles.instructionsTitle}>How to pay</Text>
                            <Text style={styles.instructionsText}>
                                1. Open your GCash app and tap <Text style={styles.bold}>Send Money</Text> or <Text style={styles.bold}>Scan QR</Text>.{'\n'}
                                2. Scan the QR above or enter the number manually.{'\n'}
                                3. Enter the exact amount: <Text style={styles.bold}>₱{cartTotal.toFixed(2)}</Text>.{'\n'}
                                4. Show your receipt to the cashier to confirm payment.
                            </Text>
                        </View>

                        {/* Done button */}
                        <TouchableOpacity
                            style={styles.doneBtn}
                            onPress={() => setGcashModalVisible(false)}
                        >
                            <Text style={styles.doneBtnText}>Got it, I'll pay now</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f3f4f6' },

    // ─── Empty ────────────────────────────────────
    emptyContainer: {
        flex: 1, alignItems: 'center', justifyContent: 'center',
        padding: 32, gap: 10, backgroundColor: '#fff',
    },
    emptyIcon: { width: 72, height: 72, marginBottom: 8 },
    emptyTitle: { fontSize: 20, fontWeight: '800', color: '#111827' },
    emptySubtitle: { fontSize: 14, color: '#9ca3af', textAlign: 'center' },
    browseBtn: {
        backgroundColor: '#046c4e', borderRadius: 14,
        paddingHorizontal: 28, paddingVertical: 13, marginTop: 12,
    },
    browseBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

    // ─── Header ───────────────────────────────────
    header: {
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 16, paddingTop: 54, paddingBottom: 14,
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#e5e7eb', gap: 10,
    },
    backBtn: {
        width: 36, height: 36, borderRadius: 10,
        backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center',
    },
    backIcon: { fontSize: 18, color: '#374151', fontWeight: '700' },
    headerTitle: { flex: 1, fontSize: 20, fontWeight: '800', color: '#111827' },
    clearBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#fef2f2' },
    clearText: { fontSize: 13, color: '#dc2626', fontWeight: '600' },

    // ─── Content ──────────────────────────────────
    content: { padding: 16, gap: 10, paddingBottom: 36 },
    sectionLabel: {
        fontSize: 12, fontWeight: '700', color: '#9ca3af',
        textTransform: 'uppercase', letterSpacing: 0.8,
        marginTop: 6, marginBottom: 2,
    },
    card: {
        backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
    },

    // ─── Cart item ────────────────────────────────
    cartItem: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
    cartItemBorder: { borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
    itemThumb: { width: 62, height: 62, borderRadius: 10, backgroundColor: '#f3f4f6' },
    itemThumbPlaceholder: {
        width: 62, height: 62, borderRadius: 10,
        backgroundColor: '#ecfdf5', alignItems: 'center', justifyContent: 'center',
    },
    itemThumbEmoji: { fontSize: 26 },
    itemMeta: { flex: 1, gap: 3 },
    cartItemName: { fontSize: 14, fontWeight: '700', color: '#111827', lineHeight: 19 },
    unitPrice: { fontSize: 12, color: '#9ca3af' },
    itemRight: { alignItems: 'flex-end', gap: 8 },
    cartItemPrice: { fontSize: 15, fontWeight: '800', color: '#046c4e' },
    qtyControl: {
        flexDirection: 'row', alignItems: 'center',
        backgroundColor: '#f3f4f6', borderRadius: 10, overflow: 'hidden',
    },
    qtyBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: '#ecfdf5' },
    qtyBtnText: { fontSize: 17, fontWeight: '800', color: '#046c4e' },
    qtyNum: { fontSize: 14, fontWeight: '800', color: '#111827', minWidth: 26, textAlign: 'center' },

    // ─── Payment ──────────────────────────────────
    paymentRow: { flexDirection: 'row', gap: 10 },
    paymentCard: {
        flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 14,
        alignItems: 'center', gap: 4, borderWidth: 2, borderColor: '#e5e7eb',
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
    },
    paymentCardActive: { borderColor: '#046c4e', backgroundColor: '#f0fdf4' },
    cardImage: { width: '100%', resizeMode: 'contain', height: 35, marginBottom: 6 },
    paymentLabel: { fontSize: 13, fontWeight: '700', color: '#374151' },
    paymentLabelActive: { color: '#046c4e' },
    paymentDesc: { fontSize: 11, color: '#9ca3af', textAlign: 'center' },
    paymentDescActive: { color: '#065f46' },
    selectedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#046c4e', marginTop: 4 },

    // ─── GCash note ───────────────────────────────
    gcashNote: {
        backgroundColor: '#f0fdf4', borderRadius: 14, padding: 14,
        borderWidth: 1, borderColor: '#a7f3d0',
    },
    gcashNoteText: { fontSize: 13, color: '#374151', lineHeight: 20, textAlign: 'center' },

    // ─── Total card ───────────────────────────────
    totalCard: {
        backgroundColor: '#fff', borderRadius: 16, padding: 16, gap: 10,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
    },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    totalLabel: { fontSize: 14, color: '#6b7280' },
    totalValue: { fontSize: 14, color: '#374151', fontWeight: '600' },
    totalDivider: { height: 1, backgroundColor: '#f3f4f6' },
    grandTotalLabel: { fontSize: 16, fontWeight: '800', color: '#111827' },
    grandTotalValue: { fontSize: 20, fontWeight: '800', color: '#046c4e' },

    // ─── Footer ───────────────────────────────────
    footer: {
        backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb',
        paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28,
    },
    footerInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    footerLabel: { fontSize: 12, color: '#9ca3af', fontWeight: '500' },
    footerTotal: { fontSize: 20, fontWeight: '800', color: '#111827' },
    orderBtn: {
        backgroundColor: '#046c4e', borderRadius: 14,
        paddingVertical: 14, paddingHorizontal: 26,
        shadowColor: '#046c4e', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
    },
    orderBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },

    // ─── GCash Modal ──────────────────────────────
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.45)',
        justifyContent: 'flex-end',
    },
    modalCard: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 20,
        paddingBottom: 36,
    },
    modalHandle: {
        width: 40, height: 4, borderRadius: 2,
        backgroundColor: '#e5e7eb', alignSelf: 'center', marginBottom: 16,
    },
    modalHeader: {
        flexDirection: 'row', alignItems: 'flex-start',
        justifyContent: 'space-between', marginBottom: 16,
    },
    modalTitle: { fontSize: 18, fontWeight: '800', color: '#111827' },
    modalSub: { fontSize: 13, color: '#9ca3af', marginTop: 2 },
    modalClose: {
        width: 32, height: 32, borderRadius: 16,
        backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center',
    },
    modalCloseText: { fontSize: 14, color: '#6b7280', fontWeight: '700' },
    modalDivider: { height: 1, backgroundColor: '#f3f4f6', marginBottom: 16 },

    amountRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: '#f0fdf4', borderRadius: 12,
        paddingHorizontal: 16, paddingVertical: 12, marginBottom: 16,
    },
    amountLabel: { fontSize: 13, color: '#6b7280', fontWeight: '600' },
    amountValue: { fontSize: 22, fontWeight: '900', color: '#046c4e' },

    qrContainer: {
        alignItems: 'center',
        marginBottom: 16,
    },
    qrImage: {
        width: 200, height: 200,
        borderRadius: 16,
        borderWidth: 1, borderColor: '#e5e7eb',
        backgroundColor: '#f9fafb',
    },
    qrPlaceholder: {
        alignItems: 'center', paddingVertical: 28,
        backgroundColor: '#f9fafb', borderRadius: 16,
        borderWidth: 1, borderColor: '#e5e7eb',
        gap: 6, marginBottom: 16,
    },
    qrPlaceholderEmoji: { fontSize: 32 },
    qrPlaceholderText: { fontSize: 14, fontWeight: '700', color: '#374151' },
    qrPlaceholderHint: { fontSize: 12, color: '#9ca3af' },

    numberRow: {
        alignItems: 'center', marginBottom: 16, gap: 2,
    },
    numberLabel: { fontSize: 12, color: '#9ca3af', fontWeight: '500' },
    numberValue: { fontSize: 18, fontWeight: '800', color: '#111827', letterSpacing: 1 },

    instructionsBox: {
        backgroundColor: '#f8fafc', borderRadius: 12,
        padding: 14, marginBottom: 20,
        borderWidth: 1, borderColor: '#e5e7eb',
    },
    instructionsTitle: { fontSize: 12, fontWeight: '700', color: '#6b7280', marginBottom: 8, letterSpacing: 0.5 },
    instructionsText: { fontSize: 13, color: '#374151', lineHeight: 22 },
    bold: { fontWeight: '700', color: '#111827' },

    doneBtn: {
        backgroundColor: '#046c4e', borderRadius: 14,
        paddingVertical: 15, alignItems: 'center',
    },
    doneBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});