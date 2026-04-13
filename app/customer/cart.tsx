// app/customer/cart.tsx

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert, ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { getSetting } from '../../db/database';
import { useAppStore } from '../../store/appStore';

type PaymentMethod = 'gcash' | 'counter';

export default function Cart() {
    const { cart, addToCart, removeFromCart, clearCart, getCartTotal, getCartCount } = useAppStore();
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('counter');
    const [gcashNumber, setGcashNumber] = useState('');
    const [restaurantName, setRestaurantName] = useState('My Restaurant');

    useEffect(() => {
        setGcashNumber(getSetting('gcash_number') ?? '');
        setRestaurantName(getSetting('restaurant_name') ?? 'My Restaurant');
    }, []);

    const cartTotal = getCartTotal();
    const cartCount = getCartCount();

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
                <Text style={styles.emptyIcon}>🛒</Text>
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
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Your Cart</Text>
                <TouchableOpacity onPress={() => {
                    Alert.alert('Clear Cart', 'Remove all items?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Clear', style: 'destructive', onPress: clearCart },
                    ]);
                }}>
                    <Text style={styles.clearText}>Clear</Text>
                </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {/* Cart items */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Order Summary</Text>
                    <View style={styles.itemsCard}>
                        {cart.map((item, index) => (
                            <View
                                key={item.id}
                                style={[
                                    styles.cartItem,
                                    index < cart.length - 1 && styles.cartItemBorder,
                                ]}
                            >
                                <View style={styles.cartItemInfo}>
                                    <Text style={styles.cartItemName}>{item.name}</Text>
                                    <Text style={styles.cartItemPrice}>
                                        ₱{(item.price * item.quantity).toFixed(2)}
                                    </Text>
                                </View>
                                <View style={styles.qtyControl}>
                                    <TouchableOpacity
                                        style={styles.qtyBtn}
                                        onPress={() => removeFromCart(item.id)}
                                    >
                                        <Text style={styles.qtyBtnText}>−</Text>
                                    </TouchableOpacity>
                                    <Text style={styles.qtyNum}>{item.quantity}</Text>
                                    <TouchableOpacity
                                        style={styles.qtyBtn}
                                        onPress={() => addToCart(item)}
                                    >
                                        <Text style={styles.qtyBtnText}>+</Text>
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.unitPrice}>₱{item.price.toFixed(2)} each</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Payment method */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Payment Method</Text>
                    <View style={styles.paymentRow}>
                        <TouchableOpacity
                            style={[
                                styles.paymentCard,
                                paymentMethod === 'counter' && styles.paymentCardActive,
                            ]}
                            onPress={() => setPaymentMethod('counter')}
                        >
                            <Text style={styles.paymentIcon}>💵</Text>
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
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.paymentCard,
                                paymentMethod === 'gcash' && styles.paymentCardActive,
                            ]}
                            onPress={() => setPaymentMethod('gcash')}
                        >
                            <Text style={styles.paymentIcon}>💚</Text>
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
                        </TouchableOpacity>
                    </View>
                </View>

                {/* GCash instructions */}
                {paymentMethod === 'gcash' && gcashNumber && (
                    <View style={styles.gcashNote}>
                        <Text style={styles.gcashNoteTitle}>💚 GCash Instructions</Text>
                        <Text style={styles.gcashNoteText}>
                            Send payment to <Text style={styles.gcashNumber}>{gcashNumber}</Text> then
                            show your receipt to the cashier for confirmation.
                        </Text>
                    </View>
                )}

                {/* Order total */}
                <View style={styles.totalCard}>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Items ({cartCount})</Text>
                        <Text style={styles.totalValue}>₱{cartTotal.toFixed(2)}</Text>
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
                <TouchableOpacity style={styles.orderBtn} onPress={handlePlaceOrder}>
                    <Text style={styles.orderBtnText}>
                        Place Order · ₱{cartTotal.toFixed(2)}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    emptyContainer: {
        flex: 1, alignItems: 'center',
        justifyContent: 'center', padding: 32, gap: 10,
    },
    emptyIcon: { fontSize: 56 },
    emptyTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a1a' },
    emptySubtitle: { fontSize: 14, color: '#888', textAlign: 'center' },
    browseBtn: {
        backgroundColor: '#057a55', borderRadius: 12,
        paddingHorizontal: 24, paddingVertical: 12, marginTop: 8,
    },
    browseBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
    header: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 56, paddingBottom: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
    },
    headerTitle: { fontSize: 22, fontWeight: '700', color: '#1a1a1a' },
    clearText: { fontSize: 14, color: '#e02424', fontWeight: '500' },
    content: { padding: 16, gap: 16, paddingBottom: 32 },
    section: { gap: 8 },
    sectionTitle: { fontSize: 14, fontWeight: '600', color: '#555' },
    itemsCard: {
        backgroundColor: '#fff', borderRadius: 12,
        borderWidth: 1, borderColor: '#eee', overflow: 'hidden',
    },
    cartItem: { padding: 14, gap: 6 },
    cartItemBorder: {
        borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    },
    cartItemInfo: {
        flexDirection: 'row',
        justifyContent: 'space-between', alignItems: 'center',
    },
    cartItemName: { fontSize: 15, fontWeight: '600', color: '#1a1a1a', flex: 1 },
    cartItemPrice: { fontSize: 15, fontWeight: '700', color: '#057a55' },
    qtyControl: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
    },
    qtyBtn: {
        width: 32, height: 32, borderRadius: 8,
        backgroundColor: '#f0faf5',
        alignItems: 'center', justifyContent: 'center',
    },
    qtyBtnText: { fontSize: 18, fontWeight: '700', color: '#057a55' },
    qtyNum: { fontSize: 16, fontWeight: '700', color: '#1a1a1a', minWidth: 20, textAlign: 'center' },
    unitPrice: { fontSize: 12, color: '#aaa' },
    paymentRow: { flexDirection: 'row', gap: 10 },
    paymentCard: {
        flex: 1, backgroundColor: '#fff', borderRadius: 12,
        padding: 14, alignItems: 'center', gap: 4,
        borderWidth: 2, borderColor: '#eee',
    },
    paymentCardActive: { borderColor: '#057a55', backgroundColor: '#f0faf5' },
    paymentIcon: { fontSize: 28 },
    paymentLabel: { fontSize: 13, fontWeight: '600', color: '#1a1a1a' },
    paymentLabelActive: { color: '#057a55' },
    paymentDesc: { fontSize: 11, color: '#aaa', textAlign: 'center' },
    paymentDescActive: { color: '#057a55' },
    gcashNote: {
        backgroundColor: '#f0faf5', borderRadius: 12,
        padding: 14, gap: 6,
        borderWidth: 1, borderColor: '#6ee7b7',
    },
    gcashNoteTitle: { fontSize: 14, fontWeight: '600', color: '#057a55' },
    gcashNoteText: { fontSize: 13, color: '#555', lineHeight: 20 },
    gcashNumber: { fontWeight: '700', color: '#057a55' },
    totalCard: {
        backgroundColor: '#fff', borderRadius: 12,
        padding: 16, gap: 10,
        borderWidth: 1, borderColor: '#eee',
    },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
    totalLabel: { fontSize: 14, color: '#888' },
    totalValue: { fontSize: 14, color: '#1a1a1a', fontWeight: '500' },
    totalDivider: { height: 1, backgroundColor: '#f0f0f0' },
    grandTotalLabel: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
    grandTotalValue: { fontSize: 18, fontWeight: '700', color: '#057a55' },
    footer: {
        padding: 16, backgroundColor: '#fff',
        borderTopWidth: 1, borderTopColor: '#eee',
    },
    orderBtn: {
        backgroundColor: '#057a55', borderRadius: 14,
        padding: 16, alignItems: 'center',
    },
    orderBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});