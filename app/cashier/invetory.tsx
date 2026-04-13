// app/cashier/inventory.tsx

import { format } from 'date-fns';
import { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    Modal,
    StyleSheet,
    Text, TextInput, TouchableOpacity,
    View,
} from 'react-native';
import {
    addInventoryItem,
    deleteInventoryItem,
    getInventoryItems,
    updateInventoryItem,
} from '../../db/database';
import { InventoryItem } from '../../types';

const UNITS = ['pcs', 'kg', 'g', 'L', 'mL', 'bag', 'box', 'bottle', 'pack', 'dozen'];

export default function Inventory() {
    const [items, setItems] = useState<InventoryItem[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

    const [name, setName] = useState('');
    const [quantity, setQuantity] = useState('');
    const [unit, setUnit] = useState('pcs');
    const [notes, setNotes] = useState('');

    useEffect(() => { loadItems(); }, []);

    const loadItems = () => setItems(getInventoryItems());

    const openAdd = () => {
        setEditingItem(null);
        setName(''); setQuantity(''); setUnit('pcs'); setNotes('');
        setModalVisible(true);
    };

    const openEdit = (item: InventoryItem) => {
        setEditingItem(item);
        setName(item.name);
        setQuantity(item.quantity.toString());
        setUnit(item.unit);
        setNotes(item.notes ?? '');
        setModalVisible(true);
    };

    const handleSave = () => {
        if (!name.trim()) return Alert.alert('Error', 'Name is required.');
        if (!quantity || isNaN(Number(quantity)))
            return Alert.alert('Error', 'Valid quantity is required.');

        if (editingItem) {
            updateInventoryItem({
                ...editingItem,
                name: name.trim(),
                quantity: parseFloat(quantity),
                unit,
                notes: notes.trim(),
            });
        } else {
            addInventoryItem({
                name: name.trim(),
                quantity: parseFloat(quantity),
                unit,
                notes: notes.trim(),
            });
        }
        setModalVisible(false);
        loadItems();
    };

    const handleDelete = (item: InventoryItem) => {
        Alert.alert('Delete Item', `Delete "${item.name}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive',
                onPress: () => { deleteInventoryItem(item.id); loadItems(); },
            },
        ]);
    };

    const getStockColor = (quantity: number) => {
        if (quantity <= 0) return '#e02424';
        if (quantity <= 5) return '#d97706';
        return '#057a55';
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Inventory</Text>
                <TouchableOpacity style={styles.addButton} onPress={openAdd}>
                    <Text style={styles.addButtonText}>+ Add Item</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>No inventory items yet.</Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <View style={styles.card}>
                        <View style={styles.cardLeft}>
                            <View style={[styles.stockDot, { backgroundColor: getStockColor(item.quantity) }]} />
                        </View>
                        <View style={styles.cardInfo}>
                            <Text style={styles.itemName}>{item.name}</Text>
                            {item.notes ? (
                                <Text style={styles.itemNotes}>{item.notes}</Text>
                            ) : null}
                            <Text style={styles.itemDate}>
                                Updated {format(new Date(item.last_updated), 'MMM d, yyyy')}
                            </Text>
                        </View>
                        <View style={styles.cardRight}>
                            <Text style={[styles.quantity, { color: getStockColor(item.quantity) }]}>
                                {item.quantity} {item.unit}
                            </Text>
                            <View style={styles.actions}>
                                <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
                                    <Text style={styles.editBtnText}>Edit</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                                    <Text style={styles.deleteBtnText}>Del</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </View>
                )}
            />

            {/* Modal */}
            <Modal visible={modalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>
                            {editingItem ? 'Edit Item' : 'New Inventory Item'}
                        </Text>

                        <Text style={styles.fieldLabel}>Item Name</Text>
                        <TextInput
                            style={styles.input}
                            value={name}
                            onChangeText={setName}
                            placeholder="e.g. Salt"
                            placeholderTextColor="#aaa"
                            autoFocus
                        />

                        <Text style={styles.fieldLabel}>Quantity</Text>
                        <TextInput
                            style={styles.input}
                            value={quantity}
                            onChangeText={setQuantity}
                            placeholder="e.g. 10"
                            placeholderTextColor="#aaa"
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
                                    <Text style={[styles.unitChipText, unit === u && styles.unitChipTextActive]}>
                                        {u}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Text style={styles.fieldLabel}>Notes (optional)</Text>
                        <TextInput
                            style={[styles.input, styles.notesInput]}
                            value={notes}
                            onChangeText={setNotes}
                            placeholder="e.g. 1 bag = 1 month supply"
                            placeholderTextColor="#aaa"
                            multiline
                        />

                        <View style={styles.modalButtons}>
                            {editingItem && (
                                <TouchableOpacity
                                    style={styles.modalDelete}
                                    onPress={() => {
                                        setModalVisible(false);
                                        handleDelete(editingItem);
                                    }}
                                >
                                    <Text style={styles.modalDeleteText}>Delete</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity
                                style={styles.modalCancel}
                                onPress={() => setModalVisible(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalSave} onPress={handleSave}>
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
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    header: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16, paddingTop: 56, paddingBottom: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
    },
    headerTitle: { fontSize: 22, fontWeight: '700', color: '#1a1a1a' },
    addButton: {
        backgroundColor: '#1a56db', borderRadius: 8,
        paddingHorizontal: 14, paddingVertical: 8,
    },
    addButtonText: { color: '#fff', fontWeight: '600', fontSize: 13 },
    list: { padding: 16, gap: 10 },
    empty: { alignItems: 'center', marginTop: 60 },
    emptyText: { color: '#aaa', fontSize: 14 },
    card: {
        backgroundColor: '#fff', borderRadius: 12,
        padding: 14, flexDirection: 'row',
        alignItems: 'center', gap: 12,
    },
    cardLeft: { justifyContent: 'center', alignItems: 'center' },
    stockDot: { width: 12, height: 12, borderRadius: 6 },
    cardInfo: { flex: 1 },
    itemName: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
    itemNotes: { fontSize: 12, color: '#888', marginTop: 2 },
    itemDate: { fontSize: 11, color: '#bbb', marginTop: 4 },
    cardRight: { alignItems: 'flex-end', gap: 6 },
    quantity: { fontSize: 15, fontWeight: '700' },
    actions: { flexDirection: 'row', gap: 6 },
    editBtn: {
        backgroundColor: '#e8f0fe', borderRadius: 6,
        paddingHorizontal: 10, paddingVertical: 5,
    },
    editBtnText: { color: '#1a56db', fontWeight: '500', fontSize: 12 },
    deleteBtn: {
        backgroundColor: '#fde8e8', borderRadius: 6,
        paddingHorizontal: 10, paddingVertical: 5,
    },
    deleteBtnText: { color: '#e02424', fontWeight: '500', fontSize: 12 },
    modalOverlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center', justifyContent: 'center',
    },
    modalCard: {
        backgroundColor: '#fff', borderRadius: 16,
        padding: 24, width: '90%', gap: 10,
    },
    modalTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a1a', marginBottom: 4 },
    fieldLabel: { fontSize: 13, fontWeight: '500', color: '#555' },
    input: {
        borderWidth: 1, borderColor: '#e0e0e0',
        borderRadius: 8, padding: 12,
        fontSize: 15, color: '#1a1a1a',
    },
    notesInput: { minHeight: 70, textAlignVertical: 'top' },
    unitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    unitChip: {
        paddingHorizontal: 12, paddingVertical: 6,
        borderRadius: 20, backgroundColor: '#f0f0f0',
        borderWidth: 1, borderColor: '#e0e0e0',
    },
    unitChipActive: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
    unitChipText: { fontSize: 13, color: '#666' },
    unitChipTextActive: { color: '#fff', fontWeight: '500' },
    modalButtons: {
        flexDirection: 'row', gap: 8,
        justifyContent: 'flex-end', marginTop: 4,
    },
    modalCancel: {
        paddingHorizontal: 16, paddingVertical: 10,
        borderRadius: 8, backgroundColor: '#f0f0f0',
    },
    modalCancelText: { color: '#666', fontWeight: '500' },
    modalSave: {
        paddingHorizontal: 16, paddingVertical: 10,
        borderRadius: 8, backgroundColor: '#1a56db',
    },
    modalSaveText: { color: '#fff', fontWeight: '600' },
    modalDelete: {
        paddingHorizontal: 16, paddingVertical: 10,
        borderRadius: 8, backgroundColor: '#fde8e8', marginRight: 'auto',
    },
    modalDeleteText: { color: '#e02424', fontWeight: '500' },
});