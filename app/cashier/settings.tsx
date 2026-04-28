import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { getSetting, setSetting, supabase } from '../../db/supabase';
import { saveImagePermanently } from '../../utils/imageStorage';
export default function Settings() {
    const [restaurantName, setRestaurantName] = useState('');
    const [gcashNumber, setGcashNumber] = useState('');
    const [gcashQr, setGcashQr] = useState<string | null>(null);
    const [cashierIp, setCashierIp] = useState('');
    const [currentPin, setCurrentPin] = useState('');
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const load = async () => {
            setRestaurantName(await getSetting('restaurant_name') ?? '');
            setGcashNumber(await getSetting('gcash_number') ?? '');
            setGcashQr(await getSetting('gcash_qr') ?? null);
            setCashierIp(await getSetting('cashier_ip') ?? '');
            setLoading(false);
        };
        load();
    }, []);

    const handlePickQr = async () => {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission Required', 'Please allow photo library access to upload a QR code.');
            return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });
        if (!result.canceled && result.assets[0]) {
            try {
                setSaving(true);
                const publicUrl = await saveImagePermanently(result.assets[0].uri);
                setGcashQr(publicUrl);
                setSaving(false);
            } catch {
                setSaving(false);
                Alert.alert('Error', 'Failed to upload QR code. Please try again.');
            }
        }
    };

    const handleRemoveQr = () => {
        Alert.alert('Remove QR', 'Remove the GCash QR code?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Remove', style: 'destructive', onPress: () => setGcashQr(null) },
        ]);
    };

    const handleSave = async () => {
        if (!restaurantName.trim()) { Alert.alert('Error', 'Restaurant name is required.'); return; }
        setSaving(true);
        await setSetting('restaurant_name', restaurantName.trim());
        await setSetting('gcash_number', gcashNumber.trim());
        await setSetting('gcash_qr', gcashQr ?? '');
        await setSetting('cashier_ip', cashierIp.trim());
        setSaving(false);
        Alert.alert('Saved', 'Settings updated successfully.');
    };

    const handleChangePin = async () => {
        const savedPin = await getSetting('cashier_pin') ?? '1234';
        if (currentPin !== savedPin) { Alert.alert('Error', 'Current PIN is incorrect.'); return; }
        if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) { Alert.alert('Error', 'New PIN must be exactly 4 digits.'); return; }
        if (newPin !== confirmPin) { Alert.alert('Error', 'PINs do not match.'); return; }
        await setSetting('cashier_pin', newPin);
        setCurrentPin(''); setNewPin(''); setConfirmPin('');
        Alert.alert('Success', 'PIN changed successfully.');
    };;

    const handleLogout = () => {
        Alert.alert('Exit', 'Return to customer screen?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Exit',
                onPress: () => {
                    AsyncStorage.removeItem('app_mode');
                    router.replace('/');
                },
            },
        ]);
    };

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color="#1a56db" />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            <Text style={styles.header}>Settings</Text>

            {/* Branding */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Branding</Text>
                <Text style={styles.label}>Restaurant Name</Text>
                <TextInput
                    style={styles.input}
                    value={restaurantName}
                    onChangeText={setRestaurantName}
                    placeholder="e.g. Jollibee Katipunan"
                    placeholderTextColor="#aaa"
                />
            </View>

            {/* Payment */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Payment</Text>

                <Text style={styles.label}>GCash Number</Text>
                <TextInput
                    style={styles.input}
                    value={gcashNumber}
                    onChangeText={setGcashNumber}
                    placeholder="e.g. 09171234567"
                    placeholderTextColor="#aaa"
                    keyboardType="phone-pad"
                />

                <Text style={[styles.label, { marginTop: 8 }]}>GCash QR Code</Text>
                <Text style={styles.hint}>
                    This QR will be shown to customers when they choose GCash payment.
                </Text>

                {gcashQr ? (
                    <View style={styles.qrPreviewContainer}>
                        <Image
                            source={{ uri: gcashQr }}
                            style={styles.qrPreview}
                            resizeMode="contain"
                        />
                        <View style={styles.qrActions}>
                            <TouchableOpacity style={styles.qrReplaceBtn} onPress={handlePickQr}>
                                <Text style={styles.qrReplaceBtnText}>Replace QR</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.qrRemoveBtn} onPress={handleRemoveQr}>
                                <Text style={styles.qrRemoveBtnText}>Remove</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                ) : (
                    <TouchableOpacity style={styles.qrUploadBtn} onPress={handlePickQr}>
                        <Text style={styles.qrUploadIcon}><Image
                            source={require('../../assets/icons/image-.png')}
                            style={{ width: 32, height: 32 }}
                            resizeMode="contain"
                        /></Text>
                        <Text style={styles.qrUploadTitle}>Upload QR Code</Text>
                        <Text style={styles.qrUploadHint}>Tap to choose from your photo library</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Network */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Network</Text>
                <Text style={styles.label}>Cashier Device IP Address</Text>
                <Text style={styles.hint}>
                    Find this in WiFi settings. The customer device uses this to connect.
                </Text>
                <TextInput
                    style={styles.input}
                    value={cashierIp}
                    onChangeText={setCashierIp}
                    placeholder="e.g. 192.168.1.100"
                    placeholderTextColor="#aaa"
                    keyboardType="decimal-pad"
                />
            </View>

            <TouchableOpacity
                style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={saving}
            >
                {saving
                    ? <ActivityIndicator color="#fff" />
                    : <Text style={styles.saveButtonText}>Save Settings</Text>
                }
            </TouchableOpacity>

            {/* Change PIN */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Security</Text>
                <Text style={styles.label}>Current PIN</Text>
                <TextInput
                    style={styles.input}
                    value={currentPin}
                    onChangeText={setCurrentPin}
                    placeholder="Enter current PIN"
                    placeholderTextColor="#aaa"
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                />
                <Text style={styles.label}>New PIN</Text>
                <TextInput
                    style={styles.input}
                    value={newPin}
                    onChangeText={setNewPin}
                    placeholder="Enter new 4-digit PIN"
                    placeholderTextColor="#aaa"
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                />
                <Text style={styles.label}>Confirm New PIN</Text>
                <TextInput
                    style={styles.input}
                    value={confirmPin}
                    onChangeText={setConfirmPin}
                    placeholder="Confirm new PIN"
                    placeholderTextColor="#aaa"
                    keyboardType="number-pad"
                    secureTextEntry
                    maxLength={4}
                />
                <TouchableOpacity style={styles.pinButton} onPress={handleChangePin}>
                    <Text style={styles.pinButtonText}>Change PIN</Text>
                </TouchableOpacity>
            </View>

            {/* Logout */}
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                <Text style={styles.logoutBtnText}>Exit to Customer Screen</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const handleLogout = () => {
    Alert.alert('Sign Out', 'Sign out of your restaurant account?', [
        { text: 'Cancel', style: 'cancel' },
        {
            text: 'Sign Out',
            style: 'destructive',
            onPress: async () => {
                await supabase.auth.signOut();
                router.replace('/auth/login');
            },
        },
    ]);
};

const styles = StyleSheet.create({
    centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    content: { padding: 24, paddingBottom: 48 },
    header: { fontSize: 28, fontWeight: '700', color: '#1a1a1a', marginBottom: 24, marginTop: 32 },
    section: {
        backgroundColor: '#fff', borderRadius: 12,
        padding: 16, marginBottom: 16, gap: 8,
    },
    sectionTitle: {
        fontSize: 13, fontWeight: '600', color: '#1a56db',
        textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4,
    },
    label: { fontSize: 14, fontWeight: '500', color: '#1a1a1a' },
    hint: { fontSize: 12, color: '#888', lineHeight: 18 },
    input: {
        borderWidth: 1, borderColor: '#e0e0e0',
        borderRadius: 8, padding: 12,
        fontSize: 15, color: '#1a1a1a', backgroundColor: '#fafafa',
    },

    // ── QR Upload ─────────────────────────────────
    qrUploadBtn: {
        borderWidth: 2,
        borderColor: '#d1d5db',
        borderStyle: 'dashed',
        borderRadius: 14,
        paddingVertical: 28,
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#fafafa',
        marginTop: 4,
    },
    qrUploadIcon: { fontSize: 30, marginBottom: 2 },
    qrUploadTitle: { fontSize: 14, fontWeight: '700', color: '#374151' },
    qrUploadHint: { fontSize: 12, color: '#9ca3af' },

    qrPreviewContainer: {
        alignItems: 'center',
        gap: 12,
        marginTop: 4,
    },
    qrPreview: {
        width: 180,
        height: 180,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        backgroundColor: '#f9fafb',
    },
    qrActions: { flexDirection: 'row', gap: 10 },
    qrReplaceBtn: {
        paddingHorizontal: 18, paddingVertical: 9,
        borderRadius: 9, backgroundColor: '#eff6ff',
        borderWidth: 1, borderColor: '#bfdbfe',
    },
    qrReplaceBtnText: { fontSize: 13, fontWeight: '700', color: '#1a56db' },
    qrRemoveBtn: {
        paddingHorizontal: 18, paddingVertical: 9,
        borderRadius: 9, backgroundColor: '#fef2f2',
        borderWidth: 1, borderColor: '#fecaca',
    },
    qrRemoveBtnText: { fontSize: 13, fontWeight: '700', color: '#dc2626' },

    // ── Buttons ───────────────────────────────────
    saveButton: {
        backgroundColor: '#1a56db', borderRadius: 12,
        padding: 16, alignItems: 'center', marginBottom: 16,
    },
    saveButtonDisabled: { opacity: 0.6 },
    saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
    pinButton: {
        backgroundColor: '#1a56db', borderRadius: 8,
        padding: 12, alignItems: 'center', marginTop: 4,
    },
    pinButtonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
    logoutBtn: {
        borderWidth: 1.5, borderColor: '#e02424',
        borderRadius: 12, padding: 14,
        alignItems: 'center', marginTop: 4,
    },
    logoutBtnText: { color: '#e02424', fontWeight: '600', fontSize: 15 },
});