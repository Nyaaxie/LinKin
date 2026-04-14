import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text, TextInput, TouchableOpacity,
    View,
} from 'react-native';
import { getSetting, setSetting } from '../../db/database';

export default function Settings() {
    const [restaurantName, setRestaurantName] = useState('');
    const [gcashNumber, setGcashNumber] = useState('');
    const [cashierIp, setCashierIp] = useState('');
    const [currentPin, setCurrentPin] = useState('');
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setRestaurantName(getSetting('restaurant_name') ?? '');
        setGcashNumber(getSetting('gcash_number') ?? '');
        setCashierIp(getSetting('cashier_ip') ?? '');
        setLoading(false);
    }, []);

    const handleSave = () => {
        if (!restaurantName.trim()) {
            Alert.alert('Error', 'Restaurant name is required.');
            return;
        }
        setSaving(true);
        setSetting('restaurant_name', restaurantName.trim());
        setSetting('gcash_number', gcashNumber.trim());
        setSetting('cashier_ip', cashierIp.trim());
        setSaving(false);
        Alert.alert('Saved', 'Settings updated successfully.');
    };

    const handleChangePin = () => {
        const savedPin = getSetting('cashier_pin') ?? '1234';
        if (currentPin !== savedPin) {
            Alert.alert('Error', 'Current PIN is incorrect.');
            return;
        }
        if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
            Alert.alert('Error', 'New PIN must be exactly 4 digits.');
            return;
        }
        if (newPin !== confirmPin) {
            Alert.alert('Error', 'PINs do not match.');
            return;
        }
        setSetting('cashier_pin', newPin);
        setCurrentPin(''); setNewPin(''); setConfirmPin('');
        Alert.alert('Success', 'PIN changed successfully.');
    };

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