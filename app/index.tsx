import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Modal, Pressable,
    StyleSheet,
    Text, TouchableOpacity,
    View,
} from 'react-native';
import { getSetting } from '../db/supabase';
import { useAppStore } from '../store/appStore';

export default function Home() {
    const [pinModalVisible, setPinModalVisible] = useState(false);
    const [pin, setPin] = useState('');
    const [pinError, setPinError] = useState(false);
    const { setOrderType } = useAppStore();
    const [restaurantName, setRestaurantName] = useState<string | null>(null);
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const init = async () => {
            const done = await AsyncStorage.getItem('onboarding_done');
            if (!done) {
                router.replace('/onboarding');
                return;
            }

            const name = await getSetting('restaurant_name');
            setRestaurantName(name ?? 'My Restaurant');
            setReady(true);
        };
        init();
    }, []);

    const handleOrderType = (type: 'dine_in' | 'takeout') => {
        setOrderType(type);
        router.push({
            pathname: '/customer/menu',
            params: { orderType: type },
        });
    };

    const handlePinInput = async (digit: string) => {
        const newPin = pin + digit;
        setPin(newPin);
        setPinError(false);
        if (newPin.length === 4) {
            const savedPin = await getSetting('cashier_pin') ?? '1234';
            if (newPin === savedPin) {
                setPinModalVisible(false);
                setPin('');
                AsyncStorage.setItem('app_mode', 'cashier');
                router.replace('/cashier/orders');
            } else {
                setPinError(true);
                setTimeout(() => setPin(''), 600);
            }
        }
    };

    const handlePinDelete = () => {
        setPin((p) => p.slice(0, -1));
        setPinError(false);
    };

    if (!ready) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#1a56db" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* Hidden cashier tap zone - top right corner */}
            <TouchableOpacity
                style={styles.secretBtn}
                onPress={() => {
                    setPinModalVisible(true);
                    setPin('');
                    setPinError(false);
                }}
            />

            {/* Branding */}
            <View style={styles.branding}>
                <Text style={styles.restaurantName}>{restaurantName}</Text>
                <Text style={styles.welcome}>Welcome! How would you like to enjoy your meal?</Text>
            </View>

            {/* Order type cards */}
            <View style={styles.cardRow}>
                <TouchableOpacity
                    style={[styles.card, styles.dineInCard]}
                    onPress={() => handleOrderType('dine_in')}>
                    <Image
                        source={require('../assets/icons/food.png')}
                        style={styles.cardImage}
                    />
                    <Text style={styles.cardTitle}>DINE IN</Text>
                    <Text style={styles.cardDesc}>Eat here at the restaurant</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.card, styles.takeoutCard]}
                    onPress={() => handleOrderType('takeout')}>
                    <Image
                        source={require('../assets/icons/take-out.png')}
                        style={styles.cardImage}
                    />
                    <Text style={styles.cardTitle}>TAKE OUT</Text>
                    <Text style={styles.cardDesc}>Pack and bring home</Text>
                </TouchableOpacity>
            </View>

            <Text style={styles.tapHint}>Tap a card to start ordering</Text>

            {/* Cashier PIN Modal */}
            <Modal visible={pinModalVisible} transparent animationType="fade">
                <Pressable
                    style={styles.modalOverlay}
                    onPress={() => setPinModalVisible(false)}
                >
                    <Pressable style={styles.pinCard} onPress={(e) => e.stopPropagation()}>
                        <Text style={styles.pinTitle}>Cashier Login</Text>
                        <Text style={styles.pinSubtitle}>Enter your 4-digit PIN</Text>

                        <View style={styles.pinDots}>
                            {[0, 1, 2, 3].map((i) => (
                                <View
                                    key={i}
                                    style={[
                                        styles.pinDot,
                                        i < pin.length && styles.pinDotFilled,
                                        pinError && styles.pinDotError,
                                    ]}
                                />
                            ))}
                        </View>

                        {pinError && (
                            <Text style={styles.pinErrorText}>Incorrect PIN. Try again.</Text>
                        )}

                        <View style={styles.numPad}>
                            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((key, index) => (
                                <TouchableOpacity
                                    key={index}
                                    style={[styles.numKey, key === '' && styles.numKeyEmpty]}
                                    onPress={() => {
                                        if (key === '⌫') handlePinDelete();
                                        else if (key !== '') handlePinInput(key);
                                    }}
                                    disabled={key === ''}
                                >
                                    <Text style={[
                                        styles.numKeyText,
                                        key === '⌫' && styles.numKeyDelete,
                                    ]}>
                                        {key}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <TouchableOpacity
                            style={styles.cancelBtn}
                            onPress={() => { setPinModalVisible(false); setPin(''); }}
                        >
                            <Text style={styles.cancelBtnText}>Cancel</Text>
                        </TouchableOpacity>
                    </Pressable>
                </Pressable>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1, backgroundColor: '#f5f5f5',
        alignItems: 'center', justifyContent: 'center', padding: 24,
    },
    cardImage: {
        width: 80, height: 80, marginBottom: 10,
        shadowColor: "#000", shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2, shadowRadius: 10,
    },
    secretBtn: {
        position: 'absolute', top: 40, right: 0,
        width: 70, height: 70,
    },
    branding: { alignItems: 'center', marginBottom: 48, gap: 10 },
    restaurantName: { fontSize: 36, fontWeight: '800', color: '#1a1a1a', textAlign: 'center' },
    welcome: { fontSize: 16, color: '#666', textAlign: 'center' },
    cardRow: { flexDirection: 'row', gap: 16, width: '100%' },
    card: { flex: 1, borderRadius: 20, padding: 28, alignItems: 'center', gap: 10 },
    dineInCard: { backgroundColor: '#1a56db' },
    takeoutCard: { backgroundColor: '#057a55' },
    cardEmoji: { fontSize: 52 },
    cardTitle: { fontSize: 22, fontWeight: '800', color: '#fff' },
    cardDesc: { fontSize: 13, color: 'rgba(255,255,255,0.8)', textAlign: 'center' },
    tapHint: { fontSize: 13, color: '#bbb', marginTop: 24 },
    modalOverlay: {
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center', justifyContent: 'center',
    },
    pinCard: {
        backgroundColor: '#fff', borderRadius: 20,
        padding: 28, width: 320, alignItems: 'center', gap: 12,
    },
    pinTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a1a' },
    pinSubtitle: { fontSize: 14, color: '#888' },
    pinDots: { flexDirection: 'row', gap: 16, marginVertical: 8 },
    pinDot: {
        width: 16, height: 16, borderRadius: 8,
        borderWidth: 2, borderColor: '#ddd', backgroundColor: 'transparent',
    },
    pinDotFilled: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
    pinDotError: { backgroundColor: '#e02424', borderColor: '#e02424' },
    pinErrorText: { fontSize: 13, color: '#e02424' },
    numPad: {
        flexDirection: 'row', flexWrap: 'wrap',
        width: 240, gap: 12, justifyContent: 'center', marginTop: 8,
    },
    numKey: {
        width: 64, height: 64, borderRadius: 32,
        backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center',
    },
    numKeyEmpty: { backgroundColor: 'transparent' },
    numKeyText: { fontSize: 22, fontWeight: '600', color: '#1a1a1a' },
    numKeyDelete: { fontSize: 18, color: '#888' },
    cancelBtn: { marginTop: 4 },
    cancelBtnText: { fontSize: 14, color: '#888' },
});