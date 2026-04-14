// app/cashier/menu.tsx

import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    Image,
    Modal,
    ScrollView,
    StyleSheet,
    Switch,
    Text, TextInput, TouchableOpacity,
    View,
} from 'react-native';
import {
    addCategory,
    addMenuItem,
    deleteCategory,
    deleteMenuItem,
    getCategories,
    getMenuItems,
    toggleMenuItemAvailability,
    updateCategory,
    updateMenuItem,
} from '../../db/database';
import { Category, MenuItem } from '../../types';

export default function Menu() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
    const [items, setItems] = useState<MenuItem[]>([]);

    const [catModalVisible, setCatModalVisible] = useState(false);
    const [catName, setCatName] = useState('');
    const [editingCat, setEditingCat] = useState<Category | null>(null);

    const [itemModalVisible, setItemModalVisible] = useState(false);
    const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
    const [itemName, setItemName] = useState('');
    const [itemPrice, setItemPrice] = useState('');
    const [itemImage, setItemImage] = useState<string | null>(null);

    useEffect(() => { loadCategories(); }, []);

    useEffect(() => {
        if (selectedCategory) loadItems(selectedCategory.id);
    }, [selectedCategory]);

    const loadCategories = () => {
        const cats = getCategories();
        setCategories(cats);
        if (cats.length > 0 && !selectedCategory) setSelectedCategory(cats[0]);
    };

    const loadItems = (categoryId: string) => {
        setItems(getMenuItems(categoryId));
    };

    const pickImage = async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Permission needed', 'Please allow access to your photo library.');
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
        });
        if (!result.canceled) {
            setItemImage(result.assets[0].uri);
        }
    };

    const takePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Permission needed', 'Please allow access to your camera.');
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.7,
        });
        if (!result.canceled) {
            setItemImage(result.assets[0].uri);
        }
    };

    const handleImagePick = () => {
        Alert.alert('Add Image', 'Choose a source', [
            { text: 'Camera', onPress: takePhoto },
            { text: 'Photo Library', onPress: pickImage },
            { text: 'Remove Image', style: 'destructive', onPress: () => setItemImage(null) },
            { text: 'Cancel', style: 'cancel' },
        ]);
    };

    // ─── Category actions ──────────────────────

    const openAddCategory = () => {
        setEditingCat(null);
        setCatName('');
        setCatModalVisible(true);
    };

    const openEditCategory = (cat: Category) => {
        setEditingCat(cat);
        setCatName(cat.name);
        setCatModalVisible(true);
    };

    const handleSaveCategory = () => {
        if (!catName.trim()) return Alert.alert('Error', 'Category name is required.');
        if (editingCat) {
            updateCategory(editingCat.id, catName.trim());
        } else {
            addCategory(catName.trim());
        }
        setCatModalVisible(false);
        loadCategories();
    };

    const handleDeleteCategory = (cat: Category) => {
        Alert.alert(
            'Delete Category',
            `Delete "${cat.name}" and all its items?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete', style: 'destructive',
                    onPress: () => {
                        deleteCategory(cat.id);
                        setSelectedCategory(null);
                        loadCategories();
                    },
                },
            ]
        );
    };

    // ─── Item actions ──────────────────────────

    const openAddItem = () => {
        setEditingItem(null);
        setItemName('');
        setItemPrice('');
        setItemImage(null);
        setItemModalVisible(true);
    };

    const openEditItem = (item: MenuItem) => {
        setEditingItem(item);
        setItemName(item.name);
        setItemPrice(item.price.toString());
        setItemImage(item.image_path ?? null);
        setItemModalVisible(true);
    };

    const handleSaveItem = () => {
        if (!itemName.trim()) return Alert.alert('Error', 'Item name is required.');
        if (!itemPrice || isNaN(Number(itemPrice)))
            return Alert.alert('Error', 'Valid price is required.');
        if (!selectedCategory) return;

        if (editingItem) {
            updateMenuItem({
                ...editingItem,
                name: itemName.trim(),
                price: parseFloat(itemPrice),
                image_path: itemImage ?? undefined,
            });
        } else {
            addMenuItem({
                category_id: selectedCategory.id,
                name: itemName.trim(),
                price: parseFloat(itemPrice),
                image_path: itemImage ?? undefined,
                is_available: true,
            });
        }
        setItemModalVisible(false);
        loadItems(selectedCategory.id);
    };

    const handleDeleteItem = (item: MenuItem) => {
        Alert.alert('Delete Item', `Delete "${item.name}"?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive',
                onPress: () => {
                    deleteMenuItem(item.id);
                    loadItems(selectedCategory!.id);
                },
            },
        ]);
    };

    const handleToggleAvailability = (item: MenuItem) => {
        toggleMenuItemAvailability(item.id, item.is_available);
        loadItems(selectedCategory!.id);
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Menu Management</Text>
                <TouchableOpacity style={styles.addButton} onPress={openAddCategory}>
                    <Text style={styles.addButtonText}>+ Category</Text>
                </TouchableOpacity>
            </View>

            {/* Category tabs */}
            <ScrollView
                horizontal showsHorizontalScrollIndicator={false}
                style={styles.catScroll}
            >
                {categories.map((cat) => (
                    <TouchableOpacity
                        key={cat.id}
                        style={[styles.catTab, selectedCategory?.id === cat.id && styles.catTabActive]}
                        onPress={() => setSelectedCategory(cat)}
                        onLongPress={() => openEditCategory(cat)}
                    >
                        <Text style={[
                            styles.catTabText,
                            selectedCategory?.id === cat.id && styles.catTabTextActive,
                        ]}>
                            {cat.name}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Items list */}
            <FlatList
                data={items}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.itemList}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyText}>
                            {selectedCategory
                                ? 'No items yet. Add one below.'
                                : 'Select or create a category first.'}
                        </Text>
                    </View>
                }
                ListFooterComponent={
                    selectedCategory ? (
                        <TouchableOpacity style={styles.addItemButton} onPress={openAddItem}>
                            <Text style={styles.addItemButtonText}>+ Add Item</Text>
                        </TouchableOpacity>
                    ) : null
                }
                renderItem={({ item }) => (
                    <View style={styles.itemCard}>
                        {/* Item image */}
                        {item.image_path ? (
                            <Image source={{ uri: item.image_path }} style={styles.itemImage} />
                        ) : (
                            <View style={styles.itemImagePlaceholder}>
                                <Text style={styles.itemImageEmoji}>🍽️</Text>
                            </View>
                        )}
                        <View style={styles.itemInfo}>
                            <Text style={styles.itemName}>{item.name}</Text>
                            <Text style={styles.itemPrice}>₱{item.price.toFixed(2)}</Text>
                        </View>
                        <View style={styles.itemActions}>
                            <Switch
                                value={item.is_available}
                                onValueChange={() => handleToggleAvailability(item)}
                                trackColor={{ false: '#ddd', true: '#1a56db' }}
                                thumbColor="#fff"
                            />
                            <TouchableOpacity
                                onPress={() => openEditItem(item)}
                                style={styles.editBtn}
                            >
                                <Text style={styles.editBtnText}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => handleDeleteItem(item)}
                                style={styles.deleteBtn}
                            >
                                <Text style={styles.deleteBtnText}>Del</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            />

            {/* Category Modal */}
            <Modal visible={catModalVisible} transparent animationType="fade">
                <View style={styles.modalOverlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>
                            {editingCat ? 'Edit Category' : 'New Category'}
                        </Text>
                        <TextInput
                            style={styles.modalInput}
                            value={catName}
                            onChangeText={setCatName}
                            placeholder="Category name"
                            placeholderTextColor="#aaa"
                            autoFocus
                        />
                        <View style={styles.modalButtons}>
                            {editingCat && (
                                <TouchableOpacity
                                    style={styles.modalDelete}
                                    onPress={() => {
                                        setCatModalVisible(false);
                                        handleDeleteCategory(editingCat);
                                    }}
                                >
                                    <Text style={styles.modalDeleteText}>Delete</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity
                                style={styles.modalCancel}
                                onPress={() => setCatModalVisible(false)}
                            >
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalSave} onPress={handleSaveCategory}>
                                <Text style={styles.modalSaveText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Item Modal */}
            <Modal visible={itemModalVisible} transparent animationType="slide">
                <View style={styles.modalOverlay}>
                    <View style={styles.itemModalCard}>
                        <ScrollView contentContainerStyle={styles.itemModalScroll}>
                            <Text style={styles.modalTitle}>
                                {editingItem ? 'Edit Item' : 'New Item'}
                            </Text>

                            {/* Image picker */}
                            <TouchableOpacity
                                style={styles.imagePicker}
                                onPress={handleImagePick}
                            >
                                {itemImage ? (
                                    <Image
                                        source={{ uri: itemImage }}
                                        style={styles.imagePreview}
                                    />
                                ) : (
                                    <View style={styles.imagePlaceholder}>
                                        <Text style={styles.imagePlaceholderIcon}>📷</Text>
                                        <Text style={styles.imagePlaceholderText}>
                                            Tap to add photo
                                        </Text>
                                    </View>
                                )}
                                <View style={styles.imageEditBadge}>
                                    <Text style={styles.imageEditBadgeText}>
                                        {itemImage ? 'Change' : 'Add Photo'}
                                    </Text>
                                </View>
                            </TouchableOpacity>

                            <Text style={styles.fieldLabel}>Item Name</Text>
                            <TextInput
                                style={styles.modalInput}
                                value={itemName}
                                onChangeText={setItemName}
                                placeholder="e.g. Chicken Adobo"
                                placeholderTextColor="#aaa"
                            />

                            <Text style={styles.fieldLabel}>Price (₱)</Text>
                            <TextInput
                                style={styles.modalInput}
                                value={itemPrice}
                                onChangeText={setItemPrice}
                                placeholder="e.g. 99.00"
                                placeholderTextColor="#aaa"
                                keyboardType="decimal-pad"
                            />

                            <View style={styles.modalButtons}>
                                <TouchableOpacity
                                    style={styles.modalCancel}
                                    onPress={() => setItemModalVisible(false)}
                                >
                                    <Text style={styles.modalCancelText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.modalSave}
                                    onPress={handleSaveItem}
                                >
                                    <Text style={styles.modalSaveText}>Save</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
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
    catScroll: {
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
        maxHeight: 56, paddingVertical: 8, paddingHorizontal: 12,
    },
    catTab: {
        paddingHorizontal: 16, paddingVertical: 8,
        borderRadius: 20, marginRight: 8, backgroundColor: '#f0f0f0',
    },
    catTabActive: { backgroundColor: '#1a56db' },
    catTabText: { fontSize: 13, fontWeight: '500', color: '#666' },
    catTabTextActive: { color: '#fff' },
    itemList: { padding: 16, gap: 10 },
    itemCard: {
        backgroundColor: '#fff', borderRadius: 12,
        flexDirection: 'row', alignItems: 'center',
        overflow: 'hidden', borderWidth: 1, borderColor: '#eee',
    },
    itemImage: { width: '15%', height: '100%', resizeMode: 'cover' },
    itemImagePlaceholder: {
        width: 72, height: 72,
        backgroundColor: '#f0f4ff',
        alignItems: 'center', justifyContent: 'center',
    },
    itemImageEmoji: { fontSize: 28 },
    itemInfo: { flex: 1, padding: 12 },
    itemName: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
    itemPrice: { fontSize: 14, color: '#1a56db', marginTop: 2 },
    itemActions: {
        flexDirection: 'row', alignItems: 'center',
        gap: 8, paddingRight: 12,
    },
    editBtn: {
        backgroundColor: '#e8f0fe', borderRadius: 6,
        paddingHorizontal: 10, paddingVertical: 6,
    },
    editBtnText: { color: '#1a56db', fontWeight: '500', fontSize: 13 },
    deleteBtn: {
        backgroundColor: '#fde8e8', borderRadius: 6,
        paddingHorizontal: 10, paddingVertical: 6,
    },
    deleteBtnText: { color: '#e02424', fontWeight: '500', fontSize: 13 },
    empty: { alignItems: 'center', marginTop: 60 },
    emptyText: { color: '#aaa', fontSize: 14 },
    addItemButton: {
        backgroundColor: '#fff', borderRadius: 12,
        borderWidth: 1.5, borderColor: '#1a56db',
        borderStyle: 'dashed', padding: 14,
        alignItems: 'center', marginTop: 4,
    },
    addItemButtonText: { color: '#1a56db', fontWeight: '600', fontSize: 14 },
    modalOverlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center', justifyContent: 'center',
    },
    modalCard: {
        backgroundColor: '#fff', borderRadius: 16,
        padding: 24, width: '85%', gap: 12,
    },
    itemModalCard: {
        backgroundColor: '#fff', borderRadius: 16,
        width: '90%', maxHeight: '85%',
        overflow: 'hidden',
    },
    itemModalScroll: { padding: 24, gap: 10 },
    modalTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a1a', marginBottom: 4 },
    imagePicker: {
        alignSelf: 'center', marginBottom: 8, position: 'relative',
    },
    imagePreview: {
        width: 130, height: 130, borderRadius: 12,
        backgroundColor: '#f0f0f0',
    },
    imagePlaceholder: {
        width: 130, height: 130, borderRadius: 12,
        backgroundColor: '#f0f4ff',
        borderWidth: 2, borderColor: '#c7d7f8',
        borderStyle: 'dashed',
        alignItems: 'center', justifyContent: 'center', gap: 6,
    },
    imagePlaceholderIcon: { fontSize: 32 },
    imagePlaceholderText: { fontSize: 12, color: '#888' },
    imageEditBadge: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: 'rgba(0,0,0,0.55)',
        borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
        paddingVertical: 5, alignItems: 'center',
    },
    imageEditBadgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
    fieldLabel: { fontSize: 13, fontWeight: '500', color: '#555' },
    modalInput: {
        borderWidth: 1, borderColor: '#e0e0e0',
        borderRadius: 8, padding: 12,
        fontSize: 15, color: '#1a1a1a',
    },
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