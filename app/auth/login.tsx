import { router } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator, Alert, KeyboardAvoidingView,
    Platform, StyleSheet, Text, TextInput,
    TouchableOpacity, View,
} from 'react-native';
import { supabase } from '../../db/supabase';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email.trim() || !password.trim()) {
            Alert.alert('Error', 'Please enter your email and password.');
            return;
        }
        setLoading(true);
        const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
        });
        setLoading(false);
        if (error) {
            Alert.alert('Login Failed', error.message);
            return;
        }
        router.replace('/');
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
            <View style={styles.card}>
                <Text style={styles.appName}>LinKin POS</Text>
                <Text style={styles.title}>Welcome back</Text>
                <Text style={styles.subtitle}>Sign in to your restaurant account</Text>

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
                    placeholder="Your password"
                    placeholderTextColor="#aaa"
                    secureTextEntry
                />

                <TouchableOpacity
                    style={[styles.loginBtn, loading && { opacity: 0.6 }]}
                    onPress={handleLogin}
                    disabled={loading}
                >
                    {loading
                        ? <ActivityIndicator color="#fff" />
                        : <Text style={styles.loginBtnText}>Sign In</Text>
                    }
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.registerLink}
                    onPress={() => router.push('/auth/register')}
                >
                    <Text style={styles.registerLinkText}>
                        Don't have an account? <Text style={styles.registerLinkAccent}>Sign up</Text>
                    </Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5', justifyContent: 'center', padding: 24 },
    card: { backgroundColor: '#fff', borderRadius: 20, padding: 28, gap: 12 },
    appName: { fontSize: 14, fontWeight: '700', color: '#1a56db', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 },
    title: { fontSize: 26, fontWeight: '800', color: '#111' },
    subtitle: { fontSize: 14, color: '#888', marginBottom: 8 },
    label: { fontSize: 13, fontWeight: '600', color: '#555' },
    input: {
        borderWidth: 1.5, borderColor: '#e5e7eb', borderRadius: 11,
        padding: 14, fontSize: 15, color: '#111', backgroundColor: '#fafafa',
    },
    loginBtn: {
        backgroundColor: '#1a56db', borderRadius: 12,
        padding: 16, alignItems: 'center', marginTop: 8,
    },
    loginBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    registerLink: { alignItems: 'center', paddingTop: 8 },
    registerLinkText: { fontSize: 14, color: '#888' },
    registerLinkAccent: { color: '#1a56db', fontWeight: '700' },
});