// app/cashier/settings.tsx

import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { getSetting, setSetting } from '../../db/database';

export default function Settings() {
    const [restaurantName, setRestaurantName] = useState('');
    const [gcashNumber, setGcashNumber] = useState('');
    const [cashierIp, setCashierIp] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setRestaurantName(getSetting('restaurant_name') ?? '');
        setGcashNumber(getSetting('gcash_number') ?? '');
        setCashierIp(getSetting('cashier_ip') ?? '');
        setLoading(false);
    }, []);

    const handleSave = async () => {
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

            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Network</Text>
                <Text style={styles.label}>Cashier Device IP Address</Text>
                <Text style={styles.hint}>
                    Find this in your phone's WiFi settings. The customer device uses
                    this to connect. Keep it static on your router.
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
                {saving ? (
                    <ActivityIndicator color="#fff" />
                ) : (
                    <Text style={styles.saveButtonText}>Save Settings</Text>
                )}
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    centered: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    content: {
        padding: 24,
        paddingBottom: 48,
    },
    header: {
        fontSize: 28,
        fontWeight: '700',
        color: '#1a1a1a',
        marginBottom: 24,
    },
    section: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        gap: 8,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#1a56db',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 4,
    },
    label: {
        fontSize: 14,
        fontWeight: '500',
        color: '#1a1a1a',
    },
    hint: {
        fontSize: 12,
        color: '#888',
        lineHeight: 18,
    },
    input: {
        borderWidth: 1,
        borderColor: '#e0e0e0',
        borderRadius: 8,
        padding: 12,
        fontSize: 15,
        color: '#1a1a1a',
        backgroundColor: '#fafafa',
    },
    saveButton: {
        backgroundColor: '#1a56db',
        borderRadius: 12,
        padding: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    saveButtonDisabled: {
        opacity: 0.6,
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});