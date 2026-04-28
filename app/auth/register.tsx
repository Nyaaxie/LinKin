import { router } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator, Alert, KeyboardAvoidingView,
    Platform, ScrollView, StyleSheet, Text, TextInput,
    TouchableOpacity, View,
} from 'react-native';
import { supabase } from '../../db/supabase';

export default function Register() {
    const [restaurantName, setRestaurantName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!restaurantName.trim()) { Alert.alert('Error', 'Restaurant name is required.'); return; }
        if (!email.trim()) { Alert.alert('Error', 'Email is required.'); return; }
        if (password.length < 6) { Alert.alert('Error', 'Password must be at least 6 characters.'); return; }
        if (password !== confirmPassword) { Alert.alert('Error', 'Passwords do not match.'); return; }

        setLoading(true);

        const { data, error } = await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: {
                data: { restaurant_name: restaurantName.trim() },
            },
        });

        if (error) {
            setLoading(false);
            Alert.alert('Registration Failed', error.message);
            return;
        }

        // Save default settings for this restaurant
        if (data.user) {
            await supabase.from('settings').insert([
                { key: 'restaurant_name', value: restaurantName.trim(), restaurant_id: data.user.id },
                { key: 'cashier_pin', value: '1234', restaurant_id: data.user.id },
            ]);
        }

        setLoading(false);
        Alert.alert(
            'Account Created!',
            'You can now sign in with your email and password.',
            [{ text: 'Sign In', onPress: () => router.replace('/auth/login') }]
        );
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
                <View style={styles.card}>
                    <Text style={styles.appName}>LinKin POS</Text>
                    <Text style={styles.title}>Create account</Text>
                    <Text style={styles.subtitle}>Set up your restaurant on LinKin</Text>

                    <Text style={styles.label}>Restaurant Name</Text>
                    <TextInput
                        style={styles.input}
                        value={restaurantName}
                        onChangeText={setRestaurantName}
                        placeholder="e.g. Mama's Coffee Shop"
                        placeholderTextColor="#aaa"
                    />

                    <Text style={styles.label}>Email</Text>
                    <TextInput
                        style={styles.input}
                        value={email}
                        onChangeText={setEmail}
                        placeholder="you@restaurant.com"
                        placeholderTextColor="#aaa"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                    />

                    <Text style={styles.label}>Password</Text>
                    <TextInput
                        style={styles.input}
                        value={password}
                        onChangeText={setPassword}
                        placeholder="At least 6 characters"
                        placeholderTextColor="#aaa"
                        secureTextEntry
                    />

                    <Text style={styles.label}>Confirm Password</Text>
                    <TextInput
                        style={styles.input}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        placeholder="Repeat your password"
                        placeholderTextColor="#aaa"
                        secureTextEntry
                    />

                    <TouchableOpacity
                        style={[styles.registerBtn, loading && { opacity: 0.6 }]}
                        onPress={handleRegister}
                        disabled={loading}
                    >
                        {loading
                            ? <ActivityIndicator color="#fff" />
                            : <Text style={styles.registerBtnText}>Create Account</Text>
                        }
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.loginLink}
                        onPress={() => router.replace('/auth/login')}
                    >
                        <Text style={styles.loginLinkText}>
                            Already have an account? <Text style={styles.loginLinkAccent}>Sign in</Text>
                        </Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    scroll: { padding: 24, justifyContent: 'center', flexGrow: 1 },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 28, gap: 12 },
    appName: { fontSize: 14, fontWeight: '700', color: '#1a56db', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 },
    title: { fontSize: 26, fontWeight: '800', color: '#111' },
    subtitle: { fontSize: 14, color: '#888', marginBottom: 8 },
    label: { fontSize: 13, fontWeight: '600', color: '#555' },
    input: {
        borderWidth: 1.5, borderColor: '#e5e7eb', borderRadius: 11,
        padding: 14, fontSize: 15, color: '#111', backgroundColor: '#fafafa',
    },
    registerBtn: {
        backgroundColor: '#1a56db', borderRadius: 12,
        padding: 16, alignItems: 'center', marginTop: 8,
    },
    registerBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    loginLink: { alignItems: 'center', paddingTop: 8 },
    loginLinkText: { fontSize: 14, color: '#888' },
    loginLinkAccent: { color: '#1a56db', fontWeight: '700' },
});