// app/cashier/inventory.tsx

import { format } from 'date-fns';
import { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions
} from 'react-native';
import { addInventoryItem, deleteInventoryItem, getInventoryItems, updateInventoryItem } from '../../db/supabase';
import { InventoryItem } from '../../types';

const UNITS = ['pcs', 'kg', 'g', 'L', 'mL', 'bag', 'box', 'bottle', 'pack', 'dozen'];

type StockLevel = 'out' | 'low' | 'ok';

const getStockLevel = (qty: number): StockLevel => {
    if (qty <= 0) return 'out';
    if (qty <= 5) return 'low';
    return 'ok';
};

const STOCK_CONFIG: Record<StockLevel, { color: string; bg: string; label: string; dot: string }> = {
    out: { color: '#dc2626', bg: '#fef2f2', label: 'Out of Stock', dot: '#ef4444' },
    low: { color: '#b45309', bg: '#fefce8', label: 'Low Stock', dot: '#f59e0b' },
    ok: { color: '#15803d', bg: '#f0fdf4', label: 'In Stock', dot: '#22c55e' },
};

export default function Inventory() {
    const { width, height } = useWindowDimensions();
    const isTablet = width >= 768;
    const isLandscape = width > height;
    const numColumns = isTablet ? 2 : isLandscape ? 2 : 1;

    const [items, setItems] = useState<InventoryItem[]>([]);
    const [filter, setFilter] = useState<StockLevel | 'all'>('all');
    const [modalVisible, setModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
    const [name, setName] = useState('');
    const [quantity, setQuantity] = useState('');
    const [unit, setUnit] = useState('pcs');
    const [notes, setNotes] = useState('');

    useEffect(() => { loadItems(); }, []);

    const loadItems = async () => setItems(await getInventoryItems());

    const openAdd = () => {
        setEditingItem(null); setName(''); setQuantity(''); setUnit('pcs'); setNotes('');
        setModalVisible(true);
    };

    const openEdit = (item: InventoryItem) => {
        setEditingItem(item); setName(item.name);
        setQuantity(item.quantity.toString()); setUnit(item.unit); setNotes(item.notes ?? '');
        setModalVisible(true);
    };

    const handleSave = async () => {
        if (!name.trim()) return Alert.alert('Error', 'Name is required.');
        if (!quantity || isNaN(Number(quantity))) return Alert.alert('Error', 'Valid quantity is required.');
        const data = { name: name.trim(), quantity: parseFloat(quantity), unit, notes: notes.trim() };
        if (editingItem) {
            await updateInventoryItem({ ...editingItem, ...data });
        } else {
            await addInventoryItem(data);
        }
        setModalVisible(false);
        loadItems();
    };

    const handleDelete = (item: InventoryItem) => {
        Alert.alert('Delete Item', `Delete "${item.name}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive', onPress: async () => {
                    await deleteInventoryItem(item.id);
                    loadItems();
                }
            },
        ]);
    };

    const filtered = filter === 'all'
        ? items
        : items.filter((i) => getStockLevel(i.quantity) === filter);

    const counts = {
        all: items.length,
        ok: items.filter((i) => getStockLevel(i.quantity) === 'ok').length,
        low: items.filter((i) => getStockLevel(i.quantity) === 'low').length,
        out: items.filter((i) => getStockLevel(i.quantity) === 'out').length,
    };

    const renderItem = ({ item }: { item: InventoryItem }) => {
        const level = getStockLevel(item.quantity);
        const cfg = STOCK_CONFIG[level];

        return (
            <View style={[styles.card, numColumns > 1 && styles.cardHalf]}>
                <View style={[styles.cardBar, { backgroundColor: cfg.dot }]} />
                <View style={styles.cardContent}>
                    <View style={styles.cardTop}>
                        <View style={styles.cardInfo}>
                            <Text style={styles.itemName}>{item.name}</Text>
                            {item.notes ? (
                                <Text style={styles.itemNotes} numberOfLines={1}>{item.notes}</Text>
                            ) : null}
                            <Text style={styles.itemDate}>
                                Updated {format(new Date(item.last_updated), 'MMM d, yyyy')}
                            </Text>
                        </View>
                        <View style={styles.cardRight}>
                            <Text style={[styles.quantity, { color: cfg.color }]}>
                                {item.quantity}
                            </Text>
                            <Text style={[styles.unit, { color: cfg.color }]}>{item.unit}</Text>
                        </View>
                    </View>

                    <View style={styles.cardBottom}>
                        <View style={[styles.stockBadge, { backgroundColor: cfg.bg }]}>
                            <View style={[styles.stockDot, { backgroundColor: cfg.dot }]} />
                            <Text style={[styles.stockLabel, { color: cfg.color }]}>
                                {cfg.label}
                            </Text>
                        </View>
                        <View style={styles.cardActions}>
                            <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
                                <Text style={styles.editBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                                <Text style={styles.deleteBtnText}>Del</Text>
                            </TouchableOpacity>
                        </View>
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
                    <Text style={styles.headerLabel}>STOCK LEVELS</Text>
                    <Text style={styles.headerTitle}>Inventory</Text>
                </View>
                <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
                    <Text style={styles.addBtnText}>+ Add Item</Text>
                </TouchableOpacity>
            </View>

            {/* Filter pills */}
            <View style={styles.filterRow}>
                {[
                    { key: 'all', label: 'All', count: counts.all, color: '#1a56db', bg: '#eff6ff' },
                    { key: 'ok', label: 'In Stock', count: counts.ok, color: '#15803d', bg: '#f0fdf4' },
                    { key: 'low', label: 'Low', count: counts.low, color: '#b45309', bg: '#fefce8' },
                    { key: 'out', label: 'Out', count: counts.out, color: '#dc2626', bg: '#fef2f2' },
                ].map((f) => (
                    <TouchableOpacity
                        key={f.key}
                        style={[
                            styles.filterPill,
                            filter === f.key && { backgroundColor: f.bg, borderColor: f.color },
                        ]}
                        onPress={() => setFilter(f.key as any)}
                    >
                        <Text style={[
                            styles.filterPillCount,
                            filter === f.key && { color: f.color },
                        ]}>
                            {f.count}
                        </Text>
                        <Text style={[
                            styles.filterPillLabel,
                            filter === f.key && { color: f.color },
                        ]}>
                            {f.label}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* List */}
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
                        <Text style={styles.emptyEmoji}>📦</Text>
                        <Text style={styles.emptyTitle}>
                            {filter === 'all' ? 'No inventory items yet' : `No ${filter} items`}
                        </Text>
                        <Text style={styles.emptyHint}>
                            {filter === 'all'
                                ? 'Tap "+ Add Item" to track your stock'
                                : 'All clear in this category'}
                        </Text>
                    </View>
                }
                renderItem={renderItem}
            />

            {/* Modal */}
            <Modal visible={modalVisible} transparent animationType="fade">
                <View style={styles.overlay}>
                    <View style={[styles.modalCard, isTablet && { width: 480 }]}>
                        <Text style={styles.modalTitle}>
                            {editingItem ? 'Edit Item' : 'New Inventory Item'}
                        </Text>

                        <Text style={styles.fieldLabel}>Item Name</Text>
                        <TextInput
                            style={styles.input}
                            value={name} onChangeText={setName}
                            placeholder="e.g. Rock Salt" placeholderTextColor="#bbb"
                            autoFocus
                        />

                        <Text style={styles.fieldLabel}>Quantity</Text>
                        <TextInput
                            style={styles.input}
                            value={quantity} onChangeText={setQuantity}
                            placeholder="e.g. 10" placeholderTextColor="#bbb"
                            keyboardType="decimal-pad"
                        />

                        <Text style={styles.fieldLabel}>Unit</Text>
                        <View style={styles.unitRow}>
                            {UNITS.map((u) => (
                                <TouchableOpacity
                                    key={u}
                                    style={[styles.unitChip, unit === u && styles.unitChipActive]}
                                    onPress={() => setUnit(u)}
                                >
                                    <Text style={[styles.unitText, unit === u && styles.unitTextActive]}>
                                        {u}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={styles.fieldLabel}>Notes (optional)</Text>
                        <TextInput
                            style={[styles.input, styles.notesInput]}
                            value={notes} onChangeText={setNotes}
                            placeholder="e.g. 1 bag = 1 month supply"
                            placeholderTextColor="#bbb"
                            multiline
                        />

                        <View style={styles.modalBtns}>
                            {editingItem && (
                                <TouchableOpacity
                                    style={styles.modalDeleteBtn}
                                    onPress={() => { setModalVisible(false); handleDelete(editingItem); }}
                                >
                                    <Text style={styles.modalDeleteText}>Delete</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setModalVisible(false)}>
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSave}>
                                <Text style={styles.modalSaveText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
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
    addBtn: {
        backgroundColor: '#1a56db', borderRadius: 10,
        paddingHorizontal: 16, paddingVertical: 10,
    },
    addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

    filterRow: {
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
    filterPill: {
        flex: 1,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: '#f5f5f5',
        alignItems: 'center',
        borderWidth: 1.5,
        borderColor: 'transparent',
    },
    filterPillCount: { fontSize: 18, fontWeight: '800', color: '#333' },
    filterPillLabel: { fontSize: 10, fontWeight: '600', color: '#999', marginTop: 1 },

    list: { padding: 16, gap: 12, paddingBottom: 32 },
    columnWrapper: { gap: 12 },

    card: {
        backgroundColor: '#fff', borderRadius: 16,
        flexDirection: 'row', overflow: 'hidden',
        borderWidth: 1, borderColor: '#f0f0f0',
    },
    cardHalf: { flex: 1 },
    cardBar: { width: 5 },
    cardContent: { flex: 1, padding: 14, gap: 10 },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
    cardInfo: { flex: 1, gap: 3 },
    itemName: { fontSize: 16, fontWeight: '700', color: '#111' },
    itemNotes: { fontSize: 12, color: '#888' },
    itemDate: { fontSize: 11, color: '#bbb', marginTop: 2 },
    cardRight: { alignItems: 'flex-end' },
    quantity: { fontSize: 28, fontWeight: '800', lineHeight: 32 },
    unit: { fontSize: 12, fontWeight: '600', marginTop: 2 },
    cardBottom: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
    },
    stockBadge: {
        flexDirection: 'row', alignItems: 'center',
        gap: 5, paddingHorizontal: 10, paddingVertical: 5,
        borderRadius: 20,
    },
    stockDot: { width: 6, height: 6, borderRadius: 3 },
    stockLabel: { fontSize: 12, fontWeight: '700' },
    cardActions: { flexDirection: 'row', gap: 6 },
    editBtn: {
        backgroundColor: '#eff6ff', borderRadius: 8,
        paddingHorizontal: 12, paddingVertical: 6,
    },
    editBtnText: { color: '#1d4ed8', fontWeight: '700', fontSize: 12 },
    deleteBtn: {
        backgroundColor: '#fef2f2', borderRadius: 8,
        paddingHorizontal: 12, paddingVertical: 6,
    },
    deleteBtnText: { color: '#dc2626', fontWeight: '700', fontSize: 12 },

    empty: { alignItems: 'center', paddingTop: 64, gap: 8 },
    emptyEmoji: { fontSize: 48, marginBottom: 4 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
    emptyHint: { fontSize: 13, color: '#aaa', textAlign: 'center', paddingHorizontal: 32 },

    overlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center', justifyContent: 'center',
    },
    modalCard: {
        backgroundColor: '#fff', borderRadius: 20,
        padding: 24, width: '92%', gap: 12,
    },
    modalTitle: { fontSize: 20, fontWeight: '800', color: '#111', marginBottom: 4 },
    fieldLabel: { fontSize: 13, fontWeight: '700', color: '#555' },
    input: {
        borderWidth: 1.5, borderColor: '#e5e7eb',
        borderRadius: 12, padding: 14,
        fontSize: 15, color: '#111', backgroundColor: '#fafafa',
    },
    notesInput: { minHeight: 80, textAlignVertical: 'top' },
    unitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    unitChip: {
        paddingHorizontal: 14, paddingVertical: 8,
        borderRadius: 10, backgroundColor: '#f5f5f5',
        borderWidth: 1.5, borderColor: 'transparent',
    },
    unitChipActive: { backgroundColor: '#eff6ff', borderColor: '#1a56db' },
    unitText: { fontSize: 13, fontWeight: '600', color: '#666' },
    unitTextActive: { color: '#1a56db' },
    modalBtns: {
        flexDirection: 'row', gap: 8,
        justifyContent: 'flex-end', marginTop: 4,
    },
    modalCancelBtn: {
        paddingHorizontal: 18, paddingVertical: 12,
        borderRadius: 10, backgroundColor: '#f5f5f5',
    },
    modalCancelText: { color: '#555', fontWeight: '700', fontSize: 14 },
    modalSaveBtn: {
        paddingHorizontal: 18, paddingVertical: 12,
        borderRadius: 10, backgroundColor: '#1a56db',
    },
    modalSaveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
    modalDeleteBtn: {
        paddingHorizontal: 18, paddingVertical: 12,
        borderRadius: 10, backgroundColor: '#fef2f2',
        marginRight: 'auto',
    },
    modalDeleteText: { color: '#dc2626', fontWeight: '700', fontSize: 14 },
});