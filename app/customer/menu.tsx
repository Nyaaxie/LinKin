import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    FlatList,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { getCategories, getMenuItems, getSetting } from '../../db/database';
import { useAppStore } from '../../store/appStore';
import { Category, MenuItem } from '../../types';

export default function CustomerMenu() {
    const { orderType } = useLocalSearchParams<{ orderType: string }>();
    const [categories, setCategories] = useState<Category[]>([]);
    const [items, setItems] = useState<MenuItem[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
    const [search, setSearch] = useState('');
    const [restaurantName, setRestaurantName] = useState('My Restaurant');

    const { addToCart, removeFromCart, cart, getCartTotal, getCartCount, setOrderType } = useAppStore();

    useEffect(() => {
        if (orderType) setOrderType(orderType as 'dine_in' | 'takeout');
    }, [orderType]);

    useFocusEffect(
        useCallback(() => {
            const cats = getCategories();
            setCategories(cats);
            if (cats.length > 0) {
                setSelectedCategory(cats[0]);
                setItems(getMenuItems(cats[0].id).filter((i) => i.is_available));
            }
            setRestaurantName(getSetting('restaurant_name') ?? 'My Restaurant');
        }, [])
    );

    const handleCategorySelect = (cat: Category) => {
        setSelectedCategory(cat);
        setSearch('');
        setItems(getMenuItems(cat.id).filter((i) => i.is_available));
    };

    const handleSearch = (text: string) => {
        setSearch(text);
        if (!text.trim()) {
            if (selectedCategory) {
                setItems(getMenuItems(selectedCategory.id).filter((i) => i.is_available));
            }
            return;
        }
        const all = getMenuItems().filter((i) => i.is_available);
        setItems(all.filter((i) => i.name.toLowerCase().includes(text.toLowerCase())));
    };

    const getItemQty = (id: string) => cart.find((c) => c.id === id)?.quantity ?? 0;
    const cartCount = getCartCount();
    const cartTotal = getCartTotal();

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <Text style={styles.restaurantName}>{restaurantName}</Text>
                    <View style={styles.orderTypePill}>
                        <Text style={styles.orderTypePillText}>
                            {orderType === 'takeout' ? '🥡 Take Out' : '🍽️ Dine In'}
                        </Text>
                    </View>
                </View>
                <Text style={styles.headerSub}>What would you like to order?</Text>
                <TextInput
                    style={styles.searchInput}
                    value={search}
                    onChangeText={handleSearch}
                    placeholder="Search menu..."
                    placeholderTextColor="#aaa"
                />
            </View>

            {/* Category tabs */}
            <ScrollView
                horizontal showsHorizontalScrollIndicator={false}
                style={styles.catScroll}
                contentContainerStyle={styles.catContent}
            >
                {categories.map((cat) => (
                    <TouchableOpacity
                        key={cat.id}
                        style={[styles.catTab, selectedCategory?.id === cat.id && styles.catTabActive]}
                        onPress={() => handleCategorySelect(cat)}
                    >
                        <Text style={[styles.catTabText, selectedCategory?.id === cat.id && styles.catTabTextActive]}>
                            {cat.name}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Menu grid */}
            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                numColumns={2}
                contentContainerStyle={styles.grid}
                columnWrapperStyle={styles.gridRow}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>No items available.</Text>
                    </View>
                }
                renderItem={({ item }) => {
                    const qty = getItemQty(item.id);
                    return (
                        <View style={styles.itemCard}>
                            {/* Conditional Image Rendering */}
                            {item.image_path ? (
                                <Image
                                    source={{ uri: item.image_path }}
                                    style={styles.itemImage}
                                />
                            ) : (
                                <View style={styles.itemImagePlaceholder}>
                                    <Text style={styles.itemImageEmoji}>🍽️</Text>
                                </View>
                            )}

                            <View style={styles.itemInfo}>
                                <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                                <Text style={styles.itemPrice}>₱{item.price.toFixed(2)}</Text>
                            </View>

                            <View style={styles.itemActions}>
                                {qty === 0 ? (
                                    <TouchableOpacity style={styles.addBtn} onPress={() => addToCart(item)}>
                                        <Text style={styles.addBtnText}>Add</Text>
                                    </TouchableOpacity>
                                ) : (
                                    <View style={styles.qtyControl}>
                                        <TouchableOpacity style={styles.qtyBtn} onPress={() => removeFromCart(item.id)}>
                                            <Text style={styles.qtyBtnText}>−</Text>
                                        </TouchableOpacity>
                                        <Text style={styles.qtyNum}>{qty}</Text>
                                        <TouchableOpacity style={styles.qtyBtn} onPress={() => addToCart(item)}>
                                            <Text style={styles.qtyBtnText}>+</Text>
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        </View>
                    );
                }}
            />

            {/* Cart floating bar */}
            {cartCount > 0 && (
                <TouchableOpacity
                    style={styles.cartBar}
                    onPress={() => router.push('/customer/cart')}
                >
                    <View style={styles.cartBadge}>
                        <Text style={styles.cartBadgeText}>{cartCount}</Text>
                    </View>
                    <Text style={styles.cartBarText}>View Cart</Text>
                    <Text style={styles.cartBarTotal}>₱{cartTotal.toFixed(2)}</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    header: {
        backgroundColor: '#057a55',
        paddingTop: 56, paddingBottom: 16,
        paddingHorizontal: 16, gap: 6,
    },
    headerTop: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
    },
    restaurantName: { fontSize: 22, fontWeight: '700', color: '#fff', flex: 1 },
    orderTypePill: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4,
    },
    orderTypePillText: { fontSize: 12, color: '#fff', fontWeight: '600' },
    headerSub: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
    searchInput: {
        backgroundColor: '#fff', borderRadius: 10,
        paddingHorizontal: 14, paddingVertical: 10,
        fontSize: 14, color: '#1a1a1a', marginTop: 4,
    },
    catScroll: {
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
        maxHeight: 52,
    },
    catContent: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
    catTab: {
        paddingHorizontal: 16, paddingVertical: 6,
        borderRadius: 20, backgroundColor: '#f0f0f0',
    },
    catTabActive: { backgroundColor: '#057a55' },
    catTabText: { fontSize: 13, fontWeight: '500', color: '#666' },
    catTabTextActive: { color: '#fff' },
    grid: { padding: 12, gap: 10, paddingBottom: 100 },
    gridRow: { gap: 10 },
    itemCard: {
        flex: 1, backgroundColor: '#fff',
        borderRadius: 12, overflow: 'hidden',
        borderWidth: 1, borderColor: '#eee',
    },
    itemImagePlaceholder: {
        height: 90, backgroundColor: '#f0faf5',
        alignItems: 'center', justifyContent: 'center',
    },
    itemImage: { width: '100%', height: '75%', },
    itemImageEmoji: { fontSize: 36 },
    itemInfo: { padding: 10, gap: 4 },
    itemName: { fontSize: 13, fontWeight: '600', color: '#1a1a1a', lineHeight: 18 },
    itemPrice: { fontSize: 14, fontWeight: '700', color: '#057a55' },
    itemActions: { paddingHorizontal: 10, paddingBottom: 10 },
    addBtn: {
        backgroundColor: '#057a55', borderRadius: 8,
        paddingVertical: 8, alignItems: 'center',
    },
    addBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
    qtyControl: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#f0faf5', borderRadius: 8, paddingHorizontal: 4,
    },
    qtyBtn: { padding: 8 },
    qtyBtnText: { fontSize: 18, fontWeight: '700', color: '#057a55' },
    qtyNum: { fontSize: 15, fontWeight: '700', color: '#1a1a1a', minWidth: 24, textAlign: 'center' },
    empty: { alignItems: 'center', marginTop: 60 },
    emptyText: { color: '#aaa', fontSize: 14 },
    cartBar: {
        position: 'absolute', bottom: 16, left: 16, right: 16,
        backgroundColor: '#057a55', borderRadius: 14,
        flexDirection: 'row', alignItems: 'center',
        padding: 14, gap: 10, elevation: 6,
    },
    cartBadge: {
        backgroundColor: '#fff', borderRadius: 20,
        width: 26, height: 26,
        alignItems: 'center', justifyContent: 'center',
    },
    cartBadgeText: { fontSize: 13, fontWeight: '700', color: '#057a55' },
    cartBarText: { flex: 1, color: '#fff', fontWeight: '600', fontSize: 15 },
    cartBarTotal: { color: '#fff', fontWeight: '700', fontSize: 15 },
});