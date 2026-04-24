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
    Text,
    TextInput,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import {
    addCategory, addMenuItem, deleteCategory, deleteMenuItem,
    getCategories, getMenuItems, toggleMenuItemAvailability,
    updateCategory, updateMenuItem,
} from '../../db/database';
import { Category, MenuItem } from '../../types';

export default function Menu() {
    const { width, height } = useWindowDimensions();
    const isTablet = width >= 768;
    const isLandscape = width > height;
    const numColumns = isTablet ? 3 : isLandscape ? 2 : 1;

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
    useEffect(() => { if (selectedCategory) loadItems(selectedCategory.id); }, [selectedCategory]);

    const loadCategories = () => {
        const cats = getCategories();
        setCategories(cats);
        if (cats.length > 0 && !selectedCategory) setSelectedCategory(cats[0]);
    };

    const loadItems = (id: string) => setItems(getMenuItems(id));

    // ─── Image ────────────────────────────────────────

    const handleImagePick = () => {
        Alert.alert('Add Image', 'Choose a source', [
            { text: 'Camera', onPress: takePhoto },
            { text: 'Photo Library', onPress: pickImage },
            { text: 'Remove Image', style: 'destructive', onPress: () => setItemImage(null) },
            { text: 'Cancel', style: 'cancel' },
        ]);
    };

    const pickImage = async () => {
        const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!granted) return Alert.alert('Permission needed', 'Allow access to photo library.');
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true, aspect: [1, 1], quality: 0.7,
        });
        if (!result.canceled) setItemImage(result.assets[0].uri);
    };

    const takePhoto = async () => {
        const { granted } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) return Alert.alert('Permission needed', 'Allow access to camera.');
        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true, aspect: [1, 1], quality: 0.7,
        });
        if (!result.canceled) setItemImage(result.assets[0].uri);
    };

    // ─── Category ─────────────────────────────────────

    const openAddCategory = () => { setEditingCat(null); setCatName(''); setCatModalVisible(true); };
    const openEditCategory = (cat: Category) => { setEditingCat(cat); setCatName(cat.name); setCatModalVisible(true); };

    const handleSaveCategory = () => {
        if (!catName.trim()) return Alert.alert('Error', 'Category name is required.');
        editingCat ? updateCategory(editingCat.id, catName.trim()) : addCategory(catName.trim());
        setCatModalVisible(false);
        loadCategories();
    };

    const handleDeleteCategory = (cat: Category) => {
        Alert.alert('Delete Category', `Delete "${cat.name}" and all its items?`, [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete', style: 'destructive',
                onPress: () => { deleteCategory(cat.id); setSelectedCategory(null); loadCategories(); },
            },
        ]);
    };

    // ─── Items ────────────────────────────────────────

    const openAddItem = () => {
        setEditingItem(null); setItemName(''); setItemPrice(''); setItemImage(null);
        setItemModalVisible(true);
    };

    const openEditItem = (item: MenuItem) => {
        setEditingItem(item); setItemName(item.name);
        setItemPrice(item.price.toString()); setItemImage(item.image_path ?? null);
        setItemModalVisible(true);
    };

    const handleSaveItem = () => {
        if (!itemName.trim()) return Alert.alert('Error', 'Item name is required.');
        if (!itemPrice || isNaN(Number(itemPrice))) return Alert.alert('Error', 'Valid price is required.');
        if (!selectedCategory) return;
        if (editingItem) {
            updateMenuItem({ ...editingItem, name: itemName.trim(), price: parseFloat(itemPrice), image_path: itemImage ?? undefined });
        } else {
            addMenuItem({ category_id: selectedCategory.id, name: itemName.trim(), price: parseFloat(itemPrice), image_path: itemImage ?? undefined, is_available: true });
        }
        setItemModalVisible(false);
        loadItems(selectedCategory.id);
    };

    const handleDeleteItem = (item: MenuItem) => {
        Alert.alert('Delete Item', `Delete "${item.name}"?`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => { deleteMenuItem(item.id); loadItems(selectedCategory!.id); } },
        ]);
    };

    const handleToggle = (item: MenuItem) => {
        toggleMenuItemAvailability(item.id, item.is_available);
        loadItems(selectedCategory!.id);
    };

    const renderItem = ({ item }: { item: MenuItem }) => (
        <View style={styles.itemCard}>
            {item.image_path ? (
                <Image source={{ uri: item.image_path }} style={styles.itemImage} />
            ) : (
                <View style={styles.itemImagePlaceholder}>
                    <Image
                        style={{ width: 40, height: 40, opacity: 0.5 }}
                        source={require('../../assets/icons/image-.png')}
                    />
                </View>
            )}
            <View style={styles.itemBody}>
                <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                    <Text style={styles.itemPrice}>₱{item.price.toFixed(2)}</Text>
                    <View style={[styles.availBadge, { backgroundColor: item.is_available ? '#f0fdf4' : '#fef2f2' }]}>
                        <View style={[styles.availDot, { backgroundColor: item.is_available ? '#22c55e' : '#ef4444' }]} />
                        <Text style={[styles.availText, { color: item.is_available ? '#15803d' : '#dc2626' }]}>
                            {item.is_available ? 'Available' : 'Unavailable'}
                        </Text>
                    </View>
                </View>
                <View style={styles.itemActions}>
                    <Switch
                        value={item.is_available}
                        onValueChange={() => handleToggle(item)}
                        trackColor={{ false: '#fca5a5', true: '#86efac' }}
                        thumbColor={item.is_available ? '#16a34a' : '#dc2626'}
                    />
                    <TouchableOpacity style={styles.editBtn} onPress={() => openEditItem(item)}>
                        <Text style={styles.editBtnText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteItem(item)}>
                        <Text style={styles.deleteBtnText}>Del</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerLabel}>MANAGEMENT</Text>
                    <Text style={styles.headerTitle}>Menu</Text>
                </View>
                <TouchableOpacity style={styles.addCatBtn} onPress={openAddCategory}>
                    <Text style={styles.addCatBtnText}>+ Category</Text>
                </TouchableOpacity>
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
                        onPress={() => setSelectedCategory(cat)}
                        onLongPress={() => openEditCategory(cat)}
                    >
                        <Text style={[styles.catTabText, selectedCategory?.id === cat.id && styles.catTabTextActive]}>
                            {cat.name}
                        </Text>
                    </TouchableOpacity>
                ))}
                {categories.length === 0 && (
                    <Text style={styles.catHint}>Tap "+ Category" to get started</Text>
                )}
            </ScrollView>

            {/* Items */}
            <FlatList
                key={numColumns}
                data={items}
                keyExtractor={(item) => item.id}
                numColumns={numColumns}
                contentContainerStyle={styles.list}
                columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.empty}>
                        <Text style={styles.emptyEmoji}>🍽️</Text>
                        <Text style={styles.emptyTitle}>
                            {selectedCategory ? 'No items yet' : 'Select a category'}
                        </Text>
                        <Text style={styles.emptyHint}>
                            {selectedCategory
                                ? 'Tap the button below to add your first item'
                                : 'Long press a category tab to edit it'}
                        </Text>
                    </View>
                }
                ListFooterComponent={
                    selectedCategory ? (
                        <TouchableOpacity style={styles.addItemBtn} onPress={openAddItem}>
                            <Text style={styles.addItemBtnText}>+ Add Item to {selectedCategory.name}</Text>
                        </TouchableOpacity>
                    ) : null
                }
                renderItem={renderItem}
            />

            {/* Category Modal */}
            <Modal visible={catModalVisible} transparent animationType="fade">
                <View style={styles.overlay}>
                    <View style={styles.modalCard}>
                        <Text style={styles.modalTitle}>
                            {editingCat ? 'Edit Category' : 'New Category'}
                        </Text>
                        <TextInput
                            style={styles.input}
                            value={catName}
                            onChangeText={setCatName}
                            placeholder="Category name"
                            placeholderTextColor="#bbb"
                            autoFocus
                        />
                        <View style={styles.modalBtns}>
                            {editingCat && (
                                <TouchableOpacity style={styles.modalDeleteBtn} onPress={() => { setCatModalVisible(false); handleDeleteCategory(editingCat); }}>
                                    <Text style={styles.modalDeleteText}>Delete</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setCatModalVisible(false)}>
                                <Text style={styles.modalCancelText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveCategory}>
                                <Text style={styles.modalSaveText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* Item Modal */}
            <Modal visible={itemModalVisible} transparent animationType="slide">
                <View style={styles.overlay}>
                    <View style={[styles.itemModalCard, isTablet && { width: 480 }]}>
                        <ScrollView contentContainerStyle={styles.itemModalScroll} showsVerticalScrollIndicator={false}>
                            <Text style={styles.modalTitle}>
                                {editingItem ? 'Edit Item' : 'New Menu Item'}
                            </Text>

                            {/* Image */}
                            <TouchableOpacity style={styles.imagePicker} onPress={handleImagePick}>
                                {itemImage ? (
                                    <Image source={{ uri: itemImage }} style={styles.imagePreview} />
                                ) : (
                                    <View style={styles.imagePlaceholder}>
                                        <Text style={styles.imagePlaceholderIcon}><Image
                                            source={require('../../assets/icons/image-.png')}
                                            style={{ width: 35, height: 35 }}
                                            resizeMode="contain"
                                        /></Text>
                                        <Text style={styles.imagePlaceholderText}>Tap to add photo</Text>
                                    </View>
                                )}
                                <View style={styles.imageOverlay}>
                                    <Text style={styles.imageOverlayText}>
                                        {itemImage ? '✏️ Change' : '+ Add Photo'}
                                    </Text>
                                </View>
                            </TouchableOpacity>

                            <Text style={styles.fieldLabel}>Item Name</Text>
                            <TextInput
                                style={styles.input}
                                value={itemName}
                                onChangeText={setItemName}
                                placeholder="e.g. Chicken Adobo"
                                placeholderTextColor="#bbb"
                            />

                            <Text style={styles.fieldLabel}>Price (₱)</Text>
                            <TextInput
                                style={styles.input}
                                value={itemPrice}
                                onChangeText={setItemPrice}
                                placeholder="e.g. 99.00"
                                placeholderTextColor="#bbb"
                                keyboardType="decimal-pad"
                            />

                            <View style={styles.modalBtns}>
                                <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setItemModalVisible(false)}>
                                    <Text style={styles.modalCancelText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveItem}>
                                    <Text style={styles.modalSaveText}>Save Item</Text>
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
    addCatBtn: {
        backgroundColor: '#1a56db', borderRadius: 10,
        paddingHorizontal: 16, paddingVertical: 10,
    },
    addCatBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

    catScroll: {
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
        maxHeight: 56,
    },
    catContent: {
        paddingHorizontal: 16, paddingVertical: 10, gap: 8,
        alignItems: 'center',
    },
    catTab: {
        paddingHorizontal: 18, paddingVertical: 8,
        borderRadius: 10, backgroundColor: '#f5f5f5',
    },
    catTabActive: { backgroundColor: '#1a56db' },
    catTabText: { fontSize: 14, fontWeight: '600', color: '#666' },
    catTabTextActive: { color: '#fff' },
    catHint: { fontSize: 13, color: '#bbb', fontStyle: 'italic' },

    list: { padding: 16, gap: 12, paddingBottom: 32 },
    columnWrapper: { gap: 12 },

    itemCard: {
        flex: 1,
        backgroundColor: '#fff', borderRadius: 16,
        overflow: 'hidden',
        borderWidth: 1, borderColor: '#f0f0f0',
        flexDirection: 'row', alignItems: 'center',
    },
    itemImage: { marginLeft: 20, width: 90, height: 90, borderRadius: 12 },
    itemImagePlaceholder: {
        marginRight: 12,
        marginLeft: 20,
        width: 90,
        height: 90,
        backgroundColor: '#f0f4ff',
        borderWidth: 2,
        borderColor: '#c7d7f8',
        borderStyle: 'dashed',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        overflow: 'hidden',
    },
    itemImageEmoji: { fontSize: 32 },
    itemBody: {
        flex: 1, padding: 12,
        flexDirection: 'row', alignItems: 'center', gap: 8,
    },
    itemInfo: { flex: 1, gap: 4 },
    itemName: { fontSize: 15, fontWeight: '700', color: '#111' },
    itemPrice: { fontSize: 14, fontWeight: '800', color: '#1a56db' },
    availBadge: {
        flexDirection: 'row', alignItems: 'center',
        gap: 5, alignSelf: 'flex-start',
        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20,
    },
    availDot: { width: 6, height: 6, borderRadius: 3 },
    availText: { fontSize: 11, fontWeight: '700' },
    itemActions: { alignItems: 'center', gap: 8 },
    editBtn: {
        backgroundColor: '#eff6ff', borderRadius: 8,
        paddingHorizontal: 12, paddingVertical: 7,
    },
    editBtnText: { color: '#1d4ed8', fontWeight: '700', fontSize: 12 },
    deleteBtn: {
        backgroundColor: '#fef2f2', borderRadius: 8,
        paddingHorizontal: 12, paddingVertical: 7,
    },
    deleteBtnText: { color: '#dc2626', fontWeight: '700', fontSize: 12 },

    empty: { alignItems: 'center', paddingTop: 64, gap: 8 },
    emptyEmoji: { fontSize: 48, marginBottom: 4 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
    emptyHint: { fontSize: 13, color: '#aaa', textAlign: 'center', paddingHorizontal: 32 },

    addItemBtn: {
        margin: 4, borderRadius: 14,
        borderWidth: 2, borderColor: '#1a56db',
        borderStyle: 'dashed', padding: 16,
        alignItems: 'center', backgroundColor: '#eff6ff',
    },
    addItemBtnText: { color: '#1a56db', fontWeight: '700', fontSize: 15 },

    overlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center', justifyContent: 'center',
    },
    modalCard: {
        backgroundColor: '#fff', borderRadius: 20,
        padding: 24, width: '88%', gap: 14,
    },
    itemModalCard: {
        backgroundColor: '#fff', borderRadius: 20,
        width: '92%', maxHeight: '88%', overflow: 'hidden',
    },
    itemModalScroll: { padding: 24, gap: 12 },
    modalTitle: { fontSize: 20, fontWeight: '800', color: '#111', marginBottom: 4 },

    imagePicker: {
        alignSelf: 'center', position: 'relative', marginBottom: 4,
    },
    imagePreview: {
        width: 140, height: 140, borderRadius: 16,
    },
    imagePlaceholder: {
        width: 140, height: 140, borderRadius: 16,
        backgroundColor: '#f0f4ff',
        borderWidth: 2, borderColor: '#c7d7f8',
        borderStyle: 'dashed',
        alignItems: 'center', justifyContent: 'center', gap: 6,
    },
    imagePlaceholderIcon: { fontSize: 36 },
    imagePlaceholderText: { fontSize: 12, color: '#888' },
    imageOverlay: {
        position: 'absolute', bottom: 0, left: 0, right: 0,
        backgroundColor: 'rgba(0,0,0,0.55)',
        borderBottomLeftRadius: 16, borderBottomRightRadius: 16,
        paddingVertical: 6, alignItems: 'center',
    },
    imageOverlayText: { color: '#fff', fontSize: 12, fontWeight: '700' },

    fieldLabel: { fontSize: 13, fontWeight: '700', color: '#555' },
    input: {
        borderWidth: 1.5, borderColor: '#e5e7eb',
        borderRadius: 12, padding: 14,
        fontSize: 15, color: '#111', backgroundColor: '#fafafa',
    },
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