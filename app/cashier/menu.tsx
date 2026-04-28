import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
    FlatList, Image, Modal, ScrollView, StyleSheet,
    Switch, Text, TextInput, TouchableOpacity, View,
    useWindowDimensions,
} from 'react-native';
import {
    addCategory, addMenuItem, deleteCategory, deleteMenuItem,
    getCategories, getMenuItems, toggleMenuItemAvailability,
    updateCategory, updateMenuItem,
} from '../../db/supabase';
import { Category, ItemSize, MenuItem } from '../../types';
import { deleteImage, saveImagePermanently } from '../../utils/imageStorage';

type ErrorModalState = { visible: boolean; message: string };
type ConfirmModalState = {
    visible: boolean; title: string; body: string;
    confirmLabel: string; confirmColor: string; onConfirm: () => void;
};

const EMPTY_ERROR: ErrorModalState = { visible: false, message: '' };
const EMPTY_CONFIRM: ConfirmModalState = {
    visible: false, title: '', body: '',
    confirmLabel: 'Confirm', confirmColor: '#e11d48', onConfirm: () => { },
};

const DEFAULT_SIZES: ItemSize[] = [
    { label: 'Small', price: 0 },
    { label: 'Medium', price: 0 },
    { label: 'Large', price: 0 },
];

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
    const [sizesEnabled, setSizesEnabled] = useState(false);
    const [sizes, setSizes] = useState<ItemSize[]>(DEFAULT_SIZES);

    const [errorModal, setErrorModal] = useState<ErrorModalState>(EMPTY_ERROR);
    const [confirmModal, setConfirmModal] = useState<ConfirmModalState>(EMPTY_CONFIRM);
    const [imageSourceModal, setImageSourceModal] = useState(false);

    const showError = (message: string) => setErrorModal({ visible: true, message });
    const showConfirm = (opts: Omit<ConfirmModalState, 'visible'>) =>
        setConfirmModal({ visible: true, ...opts });

    useEffect(() => { loadCategories(); }, []);
    useEffect(() => { if (selectedCategory) loadItems(selectedCategory.id); }, [selectedCategory]);

    const loadCategories = async () => {
        const cats = await getCategories();
        setCategories(cats);
        if (cats.length > 0 && !selectedCategory) setSelectedCategory(cats[0]);
    };

    const loadItems = async (id: string) => setItems(await getMenuItems(id));

    const handleImagePick = () => setImageSourceModal(true);

    const pickImage = async () => {
        setImageSourceModal(false);
        const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!granted) { showError('Please allow access to your photo library in Settings.'); return; }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true, aspect: [1, 1], quality: 0.7,
        });
        if (!result.canceled) {
            try {
                const permanentUri = await saveImagePermanently(result.assets[0].uri);
                setItemImage(permanentUri);
            } catch { showError('Failed to save image. Please try again.'); }
        }
    };

    const takePhoto = async () => {
        setImageSourceModal(false);
        const { granted } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) { showError('Please allow camera access in Settings.'); return; }
        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true, aspect: [1, 1], quality: 0.7,
        });
        if (!result.canceled) {
            try {
                const permanentUri = await saveImagePermanently(result.assets[0].uri);
                setItemImage(permanentUri);
            } catch { showError('Failed to save image. Please try again.'); }
        }
    };

    const handleRemoveImage = () => {
        if (itemImage) deleteImage(itemImage);
        setItemImage(null);
        setImageSourceModal(false);
    };

    const openAddCategory = () => { setEditingCat(null); setCatName(''); setCatModalVisible(true); };
    const openEditCategory = (cat: Category) => { setEditingCat(cat); setCatName(cat.name); setCatModalVisible(true); };

    const handleSaveCategory = async () => {
        if (!catName.trim()) { showError('Category name is required.'); return; }
        editingCat ? await updateCategory(editingCat.id, catName.trim()) : await addCategory(catName.trim());
        setCatModalVisible(false);
        loadCategories();
    };

    const handleDeleteCategory = (cat: Category) => {
        showConfirm({
            title: 'Delete Category',
            body: `"${cat.name}" and all its items will be permanently removed.`,
            confirmLabel: 'Delete', confirmColor: '#e11d48',
            onConfirm: async () => {
                const categoryItems = await getMenuItems(cat.id);
                categoryItems.forEach((item) => { if (item.image_path) deleteImage(item.image_path); });
                await deleteCategory(cat.id);
                setSelectedCategory(null);
                loadCategories();
            },
        });
    };

    const openAddItem = () => {
        setEditingItem(null); setItemName(''); setItemPrice(''); setItemImage(null);
        setSizesEnabled(false); setSizes(DEFAULT_SIZES);
        setItemModalVisible(true);
    };

    const openEditItem = (item: MenuItem) => {
        setEditingItem(item); setItemName(item.name);
        setItemPrice(item.price.toString()); setItemImage(item.image_path ?? null);
        if (item.sizes && item.sizes.length > 0) {
            setSizesEnabled(true);
            setSizes(item.sizes);
        } else {
            setSizesEnabled(false);
            setSizes(DEFAULT_SIZES);
        }
        setItemModalVisible(true);
    };

    const handleSaveItem = async () => {
        if (!itemName.trim()) { showError('Item name is required.'); return; }
        if (!sizesEnabled && (!itemPrice || isNaN(Number(itemPrice)))) {
            showError('A valid price is required.'); return;
        }
        if (sizesEnabled) {
            const invalid = sizes.some((s) => !s.label.trim() || isNaN(s.price) || s.price <= 0);
            if (invalid) { showError('All sizes need a name and a price greater than 0.'); return; }
        }
        if (!selectedCategory) return;

        const finalSizes = sizesEnabled ? sizes : null;
        const basePrice = sizesEnabled
            ? Math.min(...sizes.map((s) => s.price))
            : parseFloat(itemPrice);

        if (editingItem) {
            if (editingItem.image_path && editingItem.image_path !== itemImage) deleteImage(editingItem.image_path);
            await updateMenuItem({
                ...editingItem,
                name: itemName.trim(),
                price: basePrice,
                image_path: itemImage ?? undefined,
                sizes: finalSizes,
            });
        } else {
            await addMenuItem({
                category_id: selectedCategory.id,
                name: itemName.trim(),
                price: basePrice,
                image_path: itemImage ?? undefined,
                is_available: true,
                sizes: finalSizes,
            });
        }
        setItemModalVisible(false);
        loadItems(selectedCategory.id);
    };

    const handleDeleteItem = (item: MenuItem) => {
        showConfirm({
            title: 'Delete Item',
            body: `"${item.name}" will be permanently removed from the menu.`,
            confirmLabel: 'Delete', confirmColor: '#e11d48',
            onConfirm: async () => {
                if (item.image_path) deleteImage(item.image_path);
                await deleteMenuItem(item.id);
                loadItems(selectedCategory!.id);
            },
        });
    };

    const handleToggle = async (item: MenuItem) => {
        await toggleMenuItemAvailability(item.id, item.is_available);
        loadItems(selectedCategory!.id);
    };

    const renderItem = ({ item }: { item: MenuItem }) => (
        <View style={styles.itemCard}>
            {item.image_path ? (
                <Image source={{ uri: item.image_path }} style={styles.itemImage} />
            ) : (
                <View style={styles.itemImagePlaceholder}>
                    <Image style={{ width: 40, height: 40, opacity: 0.4 }} source={require('../../assets/icons/image-.png')} />
                </View>
            )}
            <View style={styles.itemBody}>
                <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
                    {item.sizes && item.sizes.length > 0 ? (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 2 }}>
                            {item.sizes.map((s, i) => (
                                <View key={i} style={styles.sizeBadge}>
                                    <Text style={styles.sizeBadgeText}>{s.label} ₱{s.price}</Text>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <Text style={styles.itemPrice}>₱{item.price.toFixed(2)}</Text>
                    )}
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
                        <Text style={styles.deleteBtnText}>Delete</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerLabel}>MANAGEMENT</Text>
                    <Text style={styles.headerTitle}>Menu</Text>
                </View>
                <TouchableOpacity style={styles.addCatBtn} onPress={openAddCategory}>
                    <Text style={styles.addCatBtnText}>+ Category</Text>
                </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll} contentContainerStyle={styles.catContent}>
                {categories.map((cat) => (
                    <TouchableOpacity
                        key={cat.id}
                        style={[styles.catTab, selectedCategory?.id === cat.id && styles.catTabActive]}
                        onPress={() => setSelectedCategory(cat)}
                        onLongPress={() => openEditCategory(cat)}
                    >
                        <Text style={[styles.catTabText, selectedCategory?.id === cat.id && styles.catTabTextActive]}>{cat.name}</Text>
                    </TouchableOpacity>
                ))}
                {categories.length === 0 && <Text style={styles.catHint}>Tap "+ Category" to get started</Text>}
            </ScrollView>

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
                        <Text style={styles.emptyTitle}>{selectedCategory ? 'No items yet' : 'Select a category'}</Text>
                        <Text style={styles.emptyHint}>
                            {selectedCategory ? 'Tap the button below to add your first item' : 'Long press a category tab to edit it'}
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

            {/* ── Category Modal ── */}
            <Modal visible={catModalVisible} transparent animationType="fade">
                <View style={styles.overlay}>
                    <View style={styles.sheet}>
                        <Text style={styles.sheetTitle}>{editingCat ? 'Edit Category' : 'New Category'}</Text>
                        <TextInput
                            style={styles.input} value={catName} onChangeText={setCatName}
                            placeholder="Category name" placeholderTextColor="#c7c7c7" autoFocus
                        />
                        <View style={styles.sheetDivider} />
                        <View style={styles.sheetActions}>
                            {editingCat && (
                                <TouchableOpacity
                                    style={[styles.solidBtn, { backgroundColor: '#e11d48', flex: 1 }]}
                                    onPress={() => { setCatModalVisible(false); handleDeleteCategory(editingCat); }}
                                >
                                    <Text style={styles.solidBtnText}>Delete</Text>
                                </TouchableOpacity>
                            )}
                            <TouchableOpacity style={styles.ghostBtn} onPress={() => setCatModalVisible(false)}>
                                <Text style={styles.ghostBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.solidBtn, { backgroundColor: '#1a56db' }]} onPress={handleSaveCategory}>
                                <Text style={styles.solidBtnText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>

            {/* ── Item Modal ── */}
            <Modal visible={itemModalVisible} transparent animationType="slide">
                <View style={styles.overlay}>
                    <View style={[styles.itemModalCard, isTablet && { width: 480 }]}>
                        <ScrollView contentContainerStyle={styles.itemModalScroll} showsVerticalScrollIndicator={false}>
                            <Text style={styles.sheetTitle}>{editingItem ? 'Edit Item' : 'New Menu Item'}</Text>

                            {/* Image picker */}
                            <TouchableOpacity style={styles.imagePicker} onPress={handleImagePick}>
                                {itemImage ? (
                                    <Image source={{ uri: itemImage }} style={styles.imagePreview} />
                                ) : (
                                    <View style={styles.imagePlaceholder}>
                                        <Image source={require('../../assets/icons/image-.png')} style={{ width: 35, height: 35, opacity: 0.5 }} resizeMode="contain" />
                                        <Text style={styles.imagePlaceholderText}>Tap to add photo</Text>
                                    </View>
                                )}
                                <View style={styles.imageOverlay}>
                                    <Text style={styles.imageOverlayText}>{itemImage ? '✏️ Change' : '+ Add Photo'}</Text>
                                </View>
                            </TouchableOpacity>

                            {/* Item name */}
                            <Text style={styles.fieldLabel}>Item Name</Text>
                            <TextInput
                                style={styles.input} value={itemName} onChangeText={setItemName}
                                placeholder="e.g. Chicken Adobo" placeholderTextColor="#c7c7c7"
                            />

                            {/* Sizes toggle */}
                            <View style={styles.sizeToggleRow}>
                                <View>
                                    <Text style={styles.fieldLabel}>Sizes (Optional)</Text>
                                    <Text style={styles.sizeToggleHint}>Enable if item has size variants</Text>
                                </View>
                                <Switch
                                    value={sizesEnabled}
                                    onValueChange={(val) => { setSizesEnabled(val); if (!val) setSizes(DEFAULT_SIZES); }}
                                    trackColor={{ false: '#e5e7eb', true: '#86efac' }}
                                    thumbColor={sizesEnabled ? '#16a34a' : '#d1d5db'}
                                />
                            </View>

                            {/* Size rows */}
                            {sizesEnabled && (
                                <View style={{ gap: 10 }}>
                                    {sizes.map((size, index) => (
                                        <View key={index} style={styles.sizeRow}>
                                            <TextInput
                                                style={[styles.input, { flex: 1 }]}
                                                value={size.label}
                                                onChangeText={(text) => {
                                                    const updated = [...sizes];
                                                    updated[index] = { ...updated[index], label: text };
                                                    setSizes(updated);
                                                }}
                                                placeholder="Size name"
                                                placeholderTextColor="#c7c7c7"
                                            />
                                            <TextInput
                                                style={[styles.input, { flex: 1 }]}
                                                value={size.price > 0 ? size.price.toString() : ''}
                                                onChangeText={(text) => {
                                                    const updated = [...sizes];
                                                    updated[index] = { ...updated[index], price: parseFloat(text) || 0 };
                                                    setSizes(updated);
                                                }}
                                                placeholder="₱ Price"
                                                placeholderTextColor="#c7c7c7"
                                                keyboardType="decimal-pad"
                                            />
                                            {sizes.length > 1 && (
                                                <TouchableOpacity
                                                    onPress={() => setSizes(sizes.filter((_, i) => i !== index))}
                                                    style={styles.sizeRemoveBtn}
                                                >
                                                    <Text style={styles.sizeRemoveBtnText}>✕</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    ))}
                                    <TouchableOpacity
                                        style={styles.addSizeBtn}
                                        onPress={() => setSizes([...sizes, { label: '', price: 0 }])}
                                    >
                                        <Text style={styles.addSizeBtnText}>+ Add Size</Text>
                                    </TouchableOpacity>
                                </View>
                            )}

                            {/* Base price — only when sizes disabled */}
                            {!sizesEnabled && (
                                <>
                                    <Text style={styles.fieldLabel}>Price (₱)</Text>
                                    <TextInput
                                        style={styles.input} value={itemPrice} onChangeText={setItemPrice}
                                        placeholder="e.g. 99.00" placeholderTextColor="#c7c7c7" keyboardType="decimal-pad"
                                    />
                                </>
                            )}

                            <View style={styles.sheetDivider} />
                            <View style={styles.sheetActions}>
                                {editingItem && (
                                    <TouchableOpacity
                                        style={[styles.solidBtn, { backgroundColor: '#e11d48', flex: 1 }]}
                                        onPress={() => { setItemModalVisible(false); handleDeleteItem(editingItem); }}
                                    >
                                        <Text style={styles.solidBtnText}>Delete</Text>
                                    </TouchableOpacity>
                                )}
                                <TouchableOpacity style={styles.ghostBtn} onPress={() => setItemModalVisible(false)}>
                                    <Text style={styles.ghostBtnText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.solidBtn, { backgroundColor: '#1a56db' }]} onPress={handleSaveItem}>
                                    <Text style={styles.solidBtnText}>Save Item</Text>
                                </TouchableOpacity>
                            </View>
                        </ScrollView>
                    </View>
                </View>
            </Modal>

            {/* ── Image Source Modal ── */}
            <Modal visible={imageSourceModal} transparent animationType="fade" onRequestClose={() => setImageSourceModal(false)}>
                <View style={styles.overlay}>
                    <View style={styles.sheet}>
                        <View style={[styles.iconCircle, { backgroundColor: '#eff6ff' }]}>
                            <Text style={{ fontSize: 22 }}>🖼️</Text>
                        </View>
                        <Text style={styles.sheetTitle}>Add Photo</Text>
                        <Text style={styles.sheetBody}>Choose how to add an image for this item.</Text>
                        <View style={styles.sheetDivider} />
                        <TouchableOpacity style={[styles.fullBtn, { backgroundColor: '#1a56db', marginBottom: 8 }]} onPress={takePhoto}>
                            <Text style={styles.solidBtnText}>📷  Take Photo</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.fullBtn, { backgroundColor: '#1a56db', marginBottom: 8 }]} onPress={pickImage}>
                            <Text style={styles.solidBtnText}>🖼  Choose from Library</Text>
                        </TouchableOpacity>
                        {itemImage && (
                            <TouchableOpacity style={[styles.fullBtn, { backgroundColor: '#e11d48', marginBottom: 8 }]} onPress={handleRemoveImage}>
                                <Text style={styles.solidBtnText}>🗑  Remove Image</Text>
                            </TouchableOpacity>
                        )}
                        <TouchableOpacity style={[styles.fullBtn, { backgroundColor: '#f3f4f6' }]} onPress={() => setImageSourceModal(false)}>
                            <Text style={styles.ghostBtnText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* ── Error Modal ── */}
            <Modal visible={errorModal.visible} transparent animationType="fade" onRequestClose={() => setErrorModal(EMPTY_ERROR)}>
                <View style={styles.overlay}>
                    <View style={styles.sheet}>
                        <View style={[styles.iconCircle, { backgroundColor: '#fff1f2' }]}>
                            <Text style={[styles.iconGlyph, { color: '#e11d48' }]}>!</Text>
                        </View>
                        <Text style={styles.sheetTitle}>Oops</Text>
                        <Text style={styles.sheetBody}>{errorModal.message}</Text>
                        <View style={styles.sheetDivider} />
                        <TouchableOpacity style={[styles.fullBtn, { backgroundColor: '#e11d48' }]} onPress={() => setErrorModal(EMPTY_ERROR)}>
                            <Text style={styles.solidBtnText}>Got it</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* ── Confirm Modal ── */}
            <Modal visible={confirmModal.visible} transparent animationType="fade" onRequestClose={() => setConfirmModal(EMPTY_CONFIRM)}>
                <View style={styles.overlay}>
                    <View style={styles.sheet}>
                        <View style={[styles.iconCircle, { backgroundColor: '#fff1f2' }]}>
                            <Text style={[styles.iconGlyph, { color: '#e11d48' }]}>🗑</Text>
                        </View>
                        <Text style={styles.sheetTitle}>{confirmModal.title}</Text>
                        <Text style={styles.sheetBody}>{confirmModal.body}</Text>
                        <View style={styles.sheetDivider} />
                        <View style={styles.sheetActions}>
                            <TouchableOpacity style={styles.ghostBtn} onPress={() => setConfirmModal(EMPTY_CONFIRM)}>
                                <Text style={styles.ghostBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.solidBtn, { backgroundColor: confirmModal.confirmColor }]}
                                onPress={() => { confirmModal.onConfirm(); setConfirmModal(EMPTY_CONFIRM); }}
                            >
                                <Text style={styles.solidBtnText}>{confirmModal.confirmLabel}</Text>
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
        flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between',
        paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
        backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0',
    },
    headerLabel: { fontSize: 11, fontWeight: '700', color: '#1a56db', letterSpacing: 1.5, marginBottom: 2 },
    headerTitle: { fontSize: 26, fontWeight: '800', color: '#111' },
    addCatBtn: { backgroundColor: '#1a56db', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10 },
    addCatBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
    catScroll: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0', maxHeight: 56 },
    catContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, alignItems: 'center' },
    catTab: { paddingHorizontal: 18, paddingVertical: 8, borderRadius: 10, backgroundColor: '#f5f5f5' },
    catTabActive: { backgroundColor: '#1a56db' },
    catTabText: { fontSize: 14, fontWeight: '600', color: '#666' },
    catTabTextActive: { color: '#fff' },
    catHint: { fontSize: 13, color: '#bbb', fontStyle: 'italic' },
    list: { padding: 16, gap: 12, paddingBottom: 32 },
    columnWrapper: { gap: 12 },
    itemCard: {
        flex: 1, backgroundColor: '#fff', borderRadius: 16,
        overflow: 'hidden', borderWidth: 1, borderColor: '#f0f0f0',
        flexDirection: 'row', alignItems: 'center',
    },
    itemImage: { marginLeft: 20, width: 90, height: 90, borderRadius: 12 },
    itemImagePlaceholder: {
        marginRight: 12, marginLeft: 20, width: 90, height: 90,
        backgroundColor: '#f0f4ff', borderWidth: 2, borderColor: '#c7d7f8',
        borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center',
        borderRadius: 12, overflow: 'hidden',
    },
    itemBody: { flex: 1, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
    itemInfo: { flex: 1, gap: 4 },
    itemName: { fontSize: 15, fontWeight: '700', color: '#111' },
    itemPrice: { fontSize: 14, fontWeight: '800', color: '#1a56db' },
    sizeBadge: { backgroundColor: '#eff6ff', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    sizeBadgeText: { fontSize: 11, fontWeight: '600', color: '#1a56db' },
    availBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
    availDot: { width: 6, height: 6, borderRadius: 3 },
    availText: { fontSize: 11, fontWeight: '700' },
    itemActions: { alignItems: 'center', gap: 8 },
    editBtn: { backgroundColor: '#eff6ff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
    editBtnText: { color: '#1d4ed8', fontWeight: '700', fontSize: 12 },
    deleteBtn: { backgroundColor: '#fff1f2', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1, borderColor: '#fecdd3' },
    deleteBtnText: { color: '#e11d48', fontWeight: '700', fontSize: 12 },
    empty: { alignItems: 'center', paddingTop: 64, gap: 8 },
    emptyEmoji: { fontSize: 48, marginBottom: 4 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: '#333' },
    emptyHint: { fontSize: 13, color: '#aaa', textAlign: 'center', paddingHorizontal: 32 },
    addItemBtn: { margin: 4, borderRadius: 14, borderWidth: 2, borderColor: '#1a56db', borderStyle: 'dashed', padding: 16, alignItems: 'center', backgroundColor: '#eff6ff' },
    addItemBtnText: { color: '#1a56db', fontWeight: '700', fontSize: 15 },
    overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center', padding: 24 },
    sheet: { backgroundColor: '#fff', borderRadius: 20, paddingTop: 28, paddingBottom: 24, paddingHorizontal: 24, width: '100%', maxWidth: 400, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 20, elevation: 10 },
    iconCircle: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
    iconGlyph: { fontSize: 22, fontWeight: '800' },
    sheetTitle: { fontSize: 16, fontWeight: '700', color: '#111', marginBottom: 6, textAlign: 'center' },
    sheetBody: { fontSize: 13, color: '#6b7280', textAlign: 'center', lineHeight: 20 },
    sheetDivider: { height: 1, backgroundColor: '#f3f4f6', width: '100%', marginVertical: 18 },
    sheetActions: { flexDirection: 'row', gap: 8, width: '100%' },
    ghostBtn: { flex: 1, paddingVertical: 13, borderRadius: 11, backgroundColor: '#f3f4f6', alignItems: 'center' },
    ghostBtnText: { fontSize: 14, fontWeight: '600', color: '#374151' },
    solidBtn: { flex: 2, paddingVertical: 13, borderRadius: 11, alignItems: 'center' },
    solidBtnText: { fontSize: 14, fontWeight: '700', color: '#fff', textAlign: 'center' },
    fullBtn: { width: '100%', paddingVertical: 13, borderRadius: 11, alignItems: 'center' },
    itemModalCard: { backgroundColor: '#fff', borderRadius: 20, width: '92%', maxHeight: '88%', overflow: 'hidden' },
    itemModalScroll: { padding: 24, gap: 12 },
    imagePicker: { alignSelf: 'center', position: 'relative', marginBottom: 4 },
    imagePreview: { width: 140, height: 140, borderRadius: 16 },
    imagePlaceholder: { width: 140, height: 140, borderRadius: 16, backgroundColor: '#f0f4ff', borderWidth: 2, borderColor: '#c7d7f8', borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: 6 },
    imagePlaceholderText: { fontSize: 12, color: '#888' },
    imageOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.5)', borderBottomLeftRadius: 16, borderBottomRightRadius: 16, paddingVertical: 6, alignItems: 'center' },
    imageOverlayText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    fieldLabel: { fontSize: 13, fontWeight: '700', color: '#555' },
    input: { width: '100%', borderWidth: 1.5, borderColor: '#e5e7eb', borderRadius: 11, padding: 14, fontSize: 15, color: '#111', backgroundColor: '#fafafa' },
    sizeToggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' },
    sizeToggleHint: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
    sizeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    sizeRemoveBtn: { padding: 8, backgroundColor: '#fef2f2', borderRadius: 8 },
    sizeRemoveBtnText: { color: '#e11d48', fontWeight: '700' },
    addSizeBtn: { borderWidth: 1.5, borderColor: '#1a56db', borderStyle: 'dashed', borderRadius: 10, padding: 10, alignItems: 'center' },
    addSizeBtnText: { color: '#1a56db', fontWeight: '700' },
});