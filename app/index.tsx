// app/index.tsx

import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ModeSelect() {
    const selectMode = async (mode: 'cashier' | 'customer') => {
        await AsyncStorage.setItem('app_mode', mode);
        router.replace(`/${mode}`);
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Restaurant POS</Text>
            <Text style={styles.subtitle}>Select device mode to continue</Text>

            <View style={styles.buttonRow}>
                <TouchableOpacity
                    style={[styles.card, styles.cashierCard]}
                    onPress={() => selectMode('cashier')}
                >
                    <Text style={styles.cardIcon}>🧾</Text>
                    <Text style={styles.cardTitle}>Cashier</Text>
                    <Text style={styles.cardDesc}>Admin & order management</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.card, styles.customerCard]}
                    onPress={() => selectMode('customer')}
                >
                    <Text style={styles.cardIcon}>🛒</Text>
                    <Text style={styles.cardTitle}>Customer</Text>
                    <Text style={styles.cardDesc}>Self-service ordering</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
    title: {
        fontSize: 32,
        fontWeight: '700',
        color: '#1a1a1a',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: '#666',
        marginBottom: 48,
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 16,
    },
    card: {
        flex: 1,
        borderRadius: 16,
        padding: 24,
        alignItems: 'center',
        gap: 8,
    },
    cashierCard: {
        backgroundColor: '#1a56db',
    },
    customerCard: {
        backgroundColor: '#057a55',
    },
    cardIcon: {
        fontSize: 40,
    },
    cardTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
    },
    cardDesc: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.8)',
        textAlign: 'center',
    },
});