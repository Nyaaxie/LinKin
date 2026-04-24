// app/customer/menu.tsx

import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Animated,
    FlatList,
    Image,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';
import { getCategories, getMenuItems, getSetting } from '../../db/database';
import { useAppStore } from '../../store/appStore';
import { Category, MenuItem } from '../../types';

// ─── Design tokens ────────────────────────────────────────────────────────────
const GREEN = '#065f46';
const GREEN2 = '#059669';
const GREEN3 = '#d1fae5';
const WHITE = '#ffffff';
const CREAM = '#f8f7f3';
const CARD = '#ffffff';
const BORDER = '#e8e8e4';
const TEXT1 = '#141412';
const TEXT2 = '#6b6b60';
const TEXT3 = '#a8a89d';

// ─── Qty button with spring ───────────────────────────────────────────────────
function QtyButton({
    label,
    onPress,
    color,
    bg,
}: {
    label: string;
    onPress: () => void;
    color: string;
    bg: string;
}) {
    const scale = useRef(new Animated.Value(1)).current;
    const tap = () => {
        Animated.sequence([
            Animated.spring(scale, { toValue: 0.82, useNativeDriver: true, speed: 60 }),
            Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30 }),
        ]).start();
        onPress();
    };
    return (
        <TouchableOpacity onPress={tap} activeOpacity={1}>
            <Animated.View
                style={[
                    QS.qtyBtn,
                    { backgroundColor: bg, transform: [{ scale }] },
                ]}
            >
                <Text style={[QS.qtyBtnText, { color }]}>{label}</Text>
            </Animated.View>
        </TouchableOpacity>
    );
}

const QS = StyleSheet.create({
    qtyBtn: {
        width: 32, height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    qtyBtnText: { fontSize: 20, fontWeight: '800', lineHeight: 22 },
});

// ─── Menu item card ───────────────────────────────────────────────────────────
function ItemCard({
    item,
    qty,
    cardWidth,
    onAdd,
    onRemove,
}: {
    item: MenuItem;
    qty: number;
    cardWidth: number;
    onAdd: () => void;
    onRemove: () => void;
}) {
    const fadeIn = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(fadeIn, { toValue: 1, duration: 280, delay: 60, useNativeDriver: true }).start();
    }, []);

    return (
        <Animated.View style={[S.itemCard, { width: cardWidth, opacity: fadeIn }]}>
            {/* Photo */}
            <View style={[S.itemPhotoWrap, { height: cardWidth * 0.72 }]}>
                {item.image_path ? (
                    <Image
                        source={{ uri: item.image_path }}
                        style={S.itemPhoto}
                        resizeMode="cover"
                    />
                ) : (
                    <View style={[S.itemPhotoPlaceholder, { height: cardWidth * 0.72 }]}>
                        <Text style={S.itemPhotoEmoji}>🍽️</Text>
                    </View>
                )}
                {/* Qty badge overlay when in cart */}
                {qty > 0 && (
                    <View style={S.cartBadgeOverlay}>
                        <Text style={S.cartBadgeOverlayText}>{qty}</Text>
                    </View>
                )}
            </View>

            {/* Info */}
            <View style={S.itemInfo}>
                <Text style={S.itemName} numberOfLines={2}>{item.name}</Text>
                <Text style={S.itemPrice}>₱{item.price.toFixed(2)}</Text>
            </View>

            {/* Action */}
            <View style={S.itemAction}>
                {qty === 0 ? (
                    <TouchableOpacity style={S.addBtn} onPress={onAdd} activeOpacity={0.85}>
                        <Text style={S.addBtnText}>Add  +</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={S.qtyControl}>
                        <QtyButton label="−" onPress={onRemove} color={GREEN} bg={GREEN3} />
                        <Text style={S.qtyNum}>{qty}</Text>
                        <QtyButton label="+" onPress={onAdd} color={WHITE} bg={GREEN2} />
                    </View>
                )}
            </View>
        </Animated.View>
    );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function CustomerMenu() {
    const { orderType } = useLocalSearchParams<{ orderType: string }>();
    const { width, height } = useWindowDimensions();
    const isTablet = width >= 768;
    const isLandscape = width > height;

    // Column count
    const numCols = isTablet ? (isLandscape ? 4 : 3) : isLandscape ? 3 : 2;
    const GAP = 12;
    const SIDE = isTablet ? 20 : 14;
    const cardWidth = (width - SIDE * 2 - GAP * (numCols - 1)) / numCols;

    const [categories, setCategories] = useState<Category[]>([]);
    const [items, setItems] = useState<MenuItem[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
    const [search, setSearch] = useState('');
    const [restaurantName, setRestaurantName] = useState('My Restaurant');
    const [searchFocused, setSearchFocused] = useState(false);

    const { addToCart, removeFromCart, cart, getCartTotal, getCartCount, setOrderType } = useAppStore();

    const cartSlide = useRef(new Animated.Value(80)).current;
    const cartCount = getCartCount();
    const cartTotal = getCartTotal();

    useEffect(() => {
        if (orderType) setOrderType(orderType as 'dine_in' | 'takeout');
    }, [orderType]);

    // Cart bar animation
    useEffect(() => {
        Animated.spring(cartSlide, {
            toValue: cartCount > 0 ? 0 : 100,
            useNativeDriver: true,
            damping: 16,
            stiffness: 140,
        }).start();
    }, [cartCount]);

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

    const renderItem = ({ item }: { item: MenuItem }) => (
        <ItemCard
            item={item}
            qty={getItemQty(item.id)}
            cardWidth={cardWidth}
            onAdd={() => addToCart(item)}
            onRemove={() => removeFromCart(item.id)}
        />
    );

    const isTakeout = orderType === 'takeout';

    return (
        <View style={S.root}>
            <StatusBar barStyle="light-content" backgroundColor={GREEN} />

            {/* ── Header ── */}
            <View style={S.header}>
                <View style={S.headerTop}>
                    <View style={S.headerLeft}>
                        <Text style={S.headerGreeting}>Welcome to</Text>
                        <Text style={S.headerRestaurant} numberOfLines={1}>
                            {restaurantName}
                        </Text>
                    </View>
                    <View style={[S.orderTypePill, isTakeout && S.orderTypePillAlt]}>
                        <Text style={S.orderTypePillText}>
                            {isTakeout ? 'Take Out' : 'Dine In'}
                        </Text>
                    </View>
                </View>

                {/* Search bar */}
                <View style={[S.searchBar, searchFocused && S.searchBarFocused]}>
                    <Text style={S.searchIcon}>🔍</Text>
                    <TextInput
                        style={S.searchInput}
                        value={search}
                        onChangeText={handleSearch}
                        placeholder="Search dishes…"
                        placeholderTextColor="rgba(255,255,255,0.5)"
                        onFocus={() => setSearchFocused(true)}
                        onBlur={() => setSearchFocused(false)}
                        returnKeyType="search"
                    />
                    {search.length > 0 && (
                        <TouchableOpacity onPress={() => handleSearch('')} style={S.searchClear}>
                            <Text style={S.searchClearText}>✕</Text>
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* ── Category tabs ── */}
            <View style={S.catBar}>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={S.catContent}
                >
                    {categories.map((cat) => {
                        const active = selectedCategory?.id === cat.id;
                        return (
                            <TouchableOpacity
                                key={cat.id}
                                style={[S.catTab, active && S.catTabActive]}
                                onPress={() => handleCategorySelect(cat)}
                                activeOpacity={0.8}
                            >
                                <Text style={[S.catTabText, active && S.catTabTextActive]}>
                                    {cat.name}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            {/* ── Count label ── */}
            {items.length > 0 && (
                <View style={S.countRow}>
                    <Text style={S.countText}>
                        {search
                            ? `${items.length} result${items.length !== 1 ? 's' : ''} for "${search}"`
                            : `${items.length} item${items.length !== 1 ? 's' : ''} available`}
                    </Text>
                </View>
            )}

            {/* ── Menu grid ── */}
            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                numColumns={numCols}
                key={`cols-${numCols}`}
                contentContainerStyle={[S.grid, { padding: SIDE, gap: GAP, paddingBottom: 120 }]}
                columnWrapperStyle={numCols > 1 ? { gap: GAP } : undefined}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={S.empty}>
                        <Text style={S.emptyEmoji}><Image
                            source={require('../../assets/icons/nothing.png')}
                            style={{ width: 45, height: 45 }}
                            resizeMode="contain"
                        /></Text>
                        <Text style={S.emptyTitle}>Nothing here yet</Text>
                        <Text style={S.emptyText}>
                            {search
                                ? `No dishes matching "${search}"`
                                : 'No items available in this category.'}
                        </Text>
                    </View>
                }
                renderItem={renderItem}
            />

            {/* ── Floating cart bar ── */}
            <Animated.View
                style={[
                    S.cartBar,
                    { transform: [{ translateY: cartSlide }] },
                    isTablet && { left: 40, right: 40, bottom: 28 },
                ]}
                pointerEvents={cartCount > 0 ? 'auto' : 'none'}
            >
                <TouchableOpacity
                    style={S.cartBarInner}
                    onPress={() => router.push('/customer/cart')}
                    activeOpacity={0.9}
                >
                    <View style={S.cartCountBadge}>
                        <Text style={S.cartCountText}>{cartCount}</Text>
                    </View>
                    <Text style={S.cartBarLabel}>View Cart</Text>
                    <Text style={S.cartBarTotal}>₱{cartTotal.toFixed(2)}</Text>
                    <Text style={S.cartArrow}>→</Text>
                </TouchableOpacity>
            </Animated.View>
        </View>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
    root: { flex: 1, backgroundColor: CREAM },

    // Header
    header: {
        backgroundColor: GREEN,
        paddingTop: Platform.OS === 'ios' ? 54 : 40,
        paddingHorizontal: 18,
        paddingBottom: 18,
        gap: 14,
    },
    headerTop: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 10,
    },
    headerLeft: { flex: 1, gap: 2 },
    headerGreeting: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.6)',
        fontWeight: '500',
        letterSpacing: 0.3,
    },
    headerRestaurant: {
        fontSize: 24,
        fontWeight: '800',
        color: WHITE,
        letterSpacing: -0.4,
    },
    orderTypePill: {
        marginTop: 4,
        backgroundColor: 'rgba(255,255,255,0.14)',
        borderRadius: 20,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.22)',
    },
    orderTypePillAlt: {
        backgroundColor: 'rgba(251,191,36,0.18)',
        borderColor: 'rgba(251,191,36,0.35)',
    },
    orderTypePillText: { fontSize: 12, color: WHITE, fontWeight: '700' },

    // Search
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.13)',
        borderRadius: 12,
        paddingHorizontal: 12,
        gap: 8,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.18)',
    },
    searchBarFocused: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderColor: 'rgba(255,255,255,0.5)',
    },
    searchIcon: { fontSize: 14 },
    searchInput: {
        flex: 1,
        paddingVertical: 11,
        fontSize: 14,
        color: WHITE,
        fontWeight: '500',
    },
    searchClear: { padding: 4 },
    searchClearText: { color: 'rgba(255,255,255,0.6)', fontSize: 13, fontWeight: '700' },

    // Category tabs
    catBar: {
        backgroundColor: WHITE,
        borderBottomWidth: 1,
        borderBottomColor: BORDER,
    },
    catContent: {
        paddingHorizontal: 14,
        paddingVertical: 10,
        gap: 8,
    },
    catTab: {
        paddingHorizontal: 18,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: CREAM,
        borderWidth: 1,
        borderColor: BORDER,
    },
    catTabActive: {
        backgroundColor: GREEN,
        borderColor: GREEN,
    },
    catTabText: { fontSize: 13, fontWeight: '600', color: TEXT2 },
    catTabTextActive: { color: WHITE },

    // Count
    countRow: {
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 2,
    },
    countText: { fontSize: 12, color: TEXT3, fontWeight: '500' },

    // Grid
    grid: { gap: 12 },

    // Item card
    itemCard: {
        backgroundColor: CARD,
        borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: BORDER,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.07,
        shadowRadius: 8,
        elevation: 3,
    },
    itemPhotoWrap: {
        position: 'relative',
        backgroundColor: '#f0f7f4',
        overflow: 'hidden',
    },
    itemPhoto: { width: '100%', height: '100%' },
    itemPhotoPlaceholder: {
        width: '100%',
        backgroundColor: '#ecfdf5',
        alignItems: 'center',
        justifyContent: 'center',
    },
    itemPhotoEmoji: { fontSize: 36 },

    // Cart badge on photo
    cartBadgeOverlay: {
        position: 'absolute',
        top: 8,
        right: 8,
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: GREEN2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: WHITE,
    },
    cartBadgeOverlayText: {
        fontSize: 11,
        fontWeight: '800',
        color: WHITE,
    },

    // Item info
    itemInfo: {
        paddingHorizontal: 10,
        paddingTop: 10,
        paddingBottom: 6,
        gap: 3,
    },
    itemName: {
        fontSize: 13,
        fontWeight: '700',
        color: TEXT1,
        lineHeight: 18,
    },
    itemPrice: {
        fontSize: 15,
        fontWeight: '800',
        color: GREEN,
        letterSpacing: -0.2,
    },

    // Action
    itemAction: {
        paddingHorizontal: 10,
        paddingBottom: 10,
    },
    addBtn: {
        backgroundColor: GREEN,
        borderRadius: 10,
        paddingVertical: 9,
        alignItems: 'center',
    },
    addBtnText: { color: WHITE, fontWeight: '800', fontSize: 13, letterSpacing: 0.2 },
    qtyControl: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 4,
        paddingVertical: 4,
        backgroundColor: GREEN3,
        borderRadius: 10,
    },
    qtyNum: {
        fontSize: 15,
        fontWeight: '800',
        color: TEXT1,
        minWidth: 24,
        textAlign: 'center',
    },

    // Empty
    empty: { alignItems: 'center', marginTop: 80, gap: 8, paddingHorizontal: 32 },
    emptyEmoji: { fontSize: 52, marginBottom: 4 },
    emptyTitle: { fontSize: 17, fontWeight: '800', color: TEXT1 },
    emptyText: { color: TEXT3, fontSize: 13, textAlign: 'center', lineHeight: 20 },

    // Cart bar
    cartBar: {
        position: 'absolute',
        bottom: 20,
        left: 16,
        right: 16,
        borderRadius: 16,
        overflow: 'hidden',
        shadowColor: GREEN,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 12,
    },
    cartBarInner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: GREEN,
        paddingVertical: 15,
        paddingHorizontal: 18,
        gap: 12,
    },
    cartCountBadge: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: 'rgba(255,255,255,0.18)',
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.4)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cartCountText: { fontSize: 13, fontWeight: '800', color: WHITE },
    cartBarLabel: { flex: 1, color: WHITE, fontWeight: '700', fontSize: 15 },
    cartBarTotal: { color: WHITE, fontWeight: '800', fontSize: 15 },
    cartArrow: { color: 'rgba(255,255,255,0.7)', fontSize: 16, fontWeight: '700' },
});