import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { setSetting, supabase } from '../db/supabase';

const { width } = Dimensions.get('window');

type Step = 'welcome' | 'name' | 'tour';

const TOUR_SLIDES = [
    {
        emoji: '🖥️',
        title: 'Self-Service Terminal',
        desc: 'Enables customers to seamlessly toggle between Dine-in and Take-out. Features an intuitive digital menu for streamlined order placement and integrated payment selection.',
        color: '#057a55',
    },
    {
        emoji: '🧾',
        title: 'Centralized POS Terminal',
        desc: 'Monitor incoming orders in real-time with an automated workflow. Manage order lifecycles from Processing to Fulfillment with administrative override capabilities.',
        color: '#1a56db',
    },
    {
        emoji: '🍱',
        title: 'Catalog Management',
        desc: 'Organize dynamic product categories and inventories. Manage real-time item availability and pricing to ensure a synchronized menu across all customer touchpoints.',
        color: '#7c3aed',
    },
    {
        emoji: '📦',
        title: 'Stock Control & Logistics',
        desc: 'Advanced inventory oversight with automated status indicators. Monitor stock levels through visual priority alerts to optimize procurement and prevent outages.',
        color: '#b45309',
    },
    {
        emoji: '📊',
        title: 'Business Intelligence',
        desc: 'Generate comprehensive reports on gross revenue, product performance, and payment distribution. Gain actionable insights through data-driven historical analysis.',
        color: '#0369a1',
    },
    {
        emoji: '🔐',
        title: 'Authentication & Security',
        desc: 'Secure administrative access via encrypted PIN authentication. Features customizable security protocols to protect sensitive terminal settings and financial data.',
        color: '#be185d',
    },
];

export default function Onboarding() {
    const [step, setStep] = useState<Step>('welcome');
    const [restaurantName, setRestaurantName] = useState('');
    const [nameError, setNameError] = useState('');
    const [tourIndex, setTourIndex] = useState(0);

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(40)).current;
    const tourScrollRef = useRef<ScrollView>(null);

    useEffect(() => {
        animateIn();
    }, [step]);

    const animateIn = () => {
        fadeAnim.setValue(0);
        slideAnim.setValue(40);
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1, duration: 400,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0, duration: 400,
                useNativeDriver: true,
            }),
        ]).start();
    };

    const goToName = () => {
        setStep('name');
    };

    const handleSaveName = async () => {
        if (!restaurantName.trim()) { setNameError('Please enter your branding name.'); return; }
        if (restaurantName.trim().length < 2) { setNameError('Name must be at least 2 characters.'); return; }
        setNameError('');
        await setSetting('restaurant_name', restaurantName.trim());
        setStep('tour');
        setTourIndex(0);
    };

    const handleTourNext = () => {
        if (tourIndex < TOUR_SLIDES.length - 1) {
            const next = tourIndex + 1;
            setTourIndex(next);
            tourScrollRef.current?.scrollTo({ x: next * width, animated: true });
        } else {
            handleFinish();
        }
    };

    const handleTourPrev = () => {
        if (tourIndex > 0) {
            const prev = tourIndex - 1;
            setTourIndex(prev);
            tourScrollRef.current?.scrollTo({ x: prev * width, animated: true });
        }
    };

    const handleFinish = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        await AsyncStorage.setItem(`onboarding_done_${user?.id}`, 'true');
        router.replace('/');
    };


    // ─── Welcome step ─────────────────────────────────

    if (step === 'welcome') {
        return (
            <View style={styles.container}>
                <Animated.View
                    style={[
                        styles.centered,
                        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
                    ]}
                >
                    <Text style={styles.welcomeEmoji}>👋</Text>
                    <Text style={styles.welcomeTitle}>Welcome to</Text>
                    <Text style={styles.welcomeAppName}>LinKin</Text>
                    <Text style={styles.welcomeDesc}>
                        A simple, offline point-of-sale system for your restaurant.
                        Let's get you set up in just a few steps.
                    </Text>
                    <TouchableOpacity style={styles.primaryBtn} onPress={goToName}>
                        <Text style={styles.primaryBtnText}>Get Started →</Text>
                    </TouchableOpacity>
                </Animated.View>
            </View>
        );
    }

    // ─── Name step ────────────────────────────────────

    if (step === 'name') {
        return (
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <Animated.View
                    style={[
                        styles.centered,
                        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
                    ]}
                >
                    <Text style={styles.stepEmoji}>🏪</Text>
                    <Text style={styles.stepTitle}>Name your restaurant</Text>
                    <Text style={styles.stepDesc}>
                        This will appear on the customer ordering screen and receipts.
                        You can change it later in Settings.
                    </Text>

                    <View style={styles.inputWrapper}>
                        <TextInput
                            style={[styles.nameInput, nameError ? styles.nameInputError : null]}
                            value={restaurantName}
                            onChangeText={(t) => {
                                setRestaurantName(t);
                                setNameError('');
                            }}
                            placeholder="e.g. Mama's Kitchen"
                            placeholderTextColor="#bbb"
                            autoFocus
                            maxLength={40}
                            returnKeyType="done"
                            onSubmitEditing={handleSaveName}
                        />
                        {nameError ? (
                            <Text style={styles.errorText}>{nameError}</Text>
                        ) : null}
                        <Text style={styles.charCount}>
                            {restaurantName.length}/40
                        </Text>
                    </View>

                    {restaurantName.trim().length > 0 && (
                        <View style={styles.previewBadge}>
                            <Text style={styles.previewLabel}>Preview</Text>
                            <Text style={styles.previewText}>
                                Welcome to {restaurantName.trim()}!
                            </Text>
                        </View>
                    )}

                    <TouchableOpacity
                        style={[
                            styles.primaryBtn,
                            !restaurantName.trim() && styles.primaryBtnDisabled,
                        ]}
                        onPress={handleSaveName}
                        disabled={!restaurantName.trim()}
                    >
                        <Text style={styles.primaryBtnText}>Continue →</Text>
                    </TouchableOpacity>

                    <TouchableOpacity onPress={goToName} style={styles.backBtn}>
                        <Text style={styles.backBtnText}>← Back</Text>
                    </TouchableOpacity>
                </Animated.View>
            </KeyboardAvoidingView>
        );
    }

    // ─── Tour step ────────────────────────────────────

    const slide = TOUR_SLIDES[tourIndex];

    return (
        <View style={[styles.container, styles.tourContainer]}>
            {/* Progress dots */}
            <View style={styles.progressRow}>
                {TOUR_SLIDES.map((_, i) => (
                    <TouchableOpacity
                        key={i}
                        onPress={() => {
                            setTourIndex(i);
                            tourScrollRef.current?.scrollTo({ x: i * width, animated: true });
                        }}
                    >
                        <View style={[
                            styles.dot,
                            i === tourIndex && styles.dotActive,
                            i < tourIndex && styles.dotDone,
                        ]} />
                    </TouchableOpacity>
                ))}
            </View>

            {/* Slide content */}
            <ScrollView
                ref={tourScrollRef}
                horizontal
                pagingEnabled
                scrollEnabled={false}
                showsHorizontalScrollIndicator={false}
                style={styles.tourScroll}
            >
                {TOUR_SLIDES.map((s, i) => (
                    <View key={i} style={styles.tourSlide}>
                        <View style={[styles.tourEmojiBox, { backgroundColor: s.color + '18' }]}>
                            <Text style={styles.tourEmoji}>{s.emoji}</Text>
                        </View>
                        <Text style={[styles.tourTitle, { color: s.color }]}>{s.title}</Text>
                        <Text style={styles.tourDesc}>{s.desc}</Text>
                    </View>
                ))}
            </ScrollView>

            {/* Navigation */}
            <View style={styles.tourNav}>
                <TouchableOpacity
                    style={[styles.navBtn, tourIndex === 0 && styles.navBtnHidden]}
                    onPress={handleTourPrev}
                    disabled={tourIndex === 0}
                >
                    <Text style={styles.navBtnText}>← Back</Text>
                </TouchableOpacity>

                <Text style={styles.slideCount}>
                    {tourIndex + 1} / {TOUR_SLIDES.length}
                </Text>

                <TouchableOpacity
                    style={[
                        styles.navBtn,
                        styles.navBtnPrimary,
                        { backgroundColor: slide.color },
                    ]}
                    onPress={handleTourNext}
                >
                    <Text style={styles.navBtnPrimaryText}>
                        {tourIndex === TOUR_SLIDES.length - 1 ? "Let's Go! 🚀" : 'Next →'}
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Skip */}
            {tourIndex < TOUR_SLIDES.length - 1 && (
                <TouchableOpacity style={styles.skipBtn} onPress={handleFinish}>
                    <Text style={styles.skipBtnText}>Skip tour</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1, backgroundColor: '#f5f5f5',
    },
    centered: {
        flex: 1, alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32, gap: 16,
    },

    // ─── Welcome ──────────────────────────────────
    welcomeEmoji: { fontSize: 64, marginBottom: 8 },
    welcomeTitle: {
        fontSize: 28, fontWeight: '400',
        color: '#888', textAlign: 'center',
    },
    welcomeAppName: {
        fontSize: 36, fontWeight: '800',
        color: '#1a1a1a', textAlign: 'center',
        marginTop: -8,
    },
    welcomeDesc: {
        fontSize: 15, color: '#888',
        textAlign: 'center', lineHeight: 22,
        marginTop: 4,
    },

    // ─── Step shared ──────────────────────────────
    stepEmoji: { fontSize: 56, marginBottom: 4 },
    stepTitle: {
        fontSize: 26, fontWeight: '800',
        color: '#1a1a1a', textAlign: 'center',
    },
    stepDesc: {
        fontSize: 14, color: '#888',
        textAlign: 'center', lineHeight: 21,
    },

    // ─── Name input ───────────────────────────────
    inputWrapper: { width: '100%', gap: 6 },
    nameInput: {
        backgroundColor: '#fff',
        borderWidth: 2, borderColor: '#e0e0e0',
        borderRadius: 14, paddingHorizontal: 18,
        paddingVertical: 14, fontSize: 18,
        color: '#1a1a1a', textAlign: 'center',
        fontWeight: '600',
    },
    nameInputError: { borderColor: '#e02424' },
    errorText: { fontSize: 13, color: '#e02424', textAlign: 'center' },
    charCount: { fontSize: 12, color: '#bbb', textAlign: 'right' },

    previewBadge: {
        backgroundColor: '#057a55',
        borderRadius: 12, paddingHorizontal: 20,
        paddingVertical: 12, alignItems: 'center', gap: 2,
        width: '100%',
    },
    previewLabel: {
        fontSize: 11, color: 'rgba(255,255,255,0.7)',
        fontWeight: '500', textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    previewText: {
        fontSize: 18, color: '#fff',
        fontWeight: '700', textAlign: 'center',
    },

    // ─── Buttons ──────────────────────────────────
    primaryBtn: {
        backgroundColor: '#1a56db', borderRadius: 14,
        paddingVertical: 16, paddingHorizontal: 48,
        width: '100%', alignItems: 'center',
        marginTop: 8,
    },
    primaryBtnDisabled: { backgroundColor: '#b0c4f5' },
    primaryBtnText: {
        color: '#fff', fontSize: 17,
        fontWeight: '700',
    },
    backBtn: { marginTop: 4 },
    backBtnText: { fontSize: 14, color: '#888' },

    // ─── Tour ─────────────────────────────────────
    tourContainer: { paddingTop: 60 },
    progressRow: {
        flexDirection: 'row', justifyContent: 'center',
        gap: 8, paddingVertical: 16,
    },
    dot: {
        width: 8, height: 8, borderRadius: 4,
        backgroundColor: '#ddd',
    },
    dotActive: {
        backgroundColor: '#1a56db',
        width: 24, borderRadius: 4,
    },
    dotDone: { backgroundColor: '#93c5fd' },

    tourScroll: { flex: 1 },
    tourSlide: {
        width, flex: 1,
        alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: 32, gap: 20,
    },
    tourEmojiBox: {
        width: 120, height: 120,
        borderRadius: 32,
        alignItems: 'center', justifyContent: 'center',
    },
    tourEmoji: { fontSize: 56 },
    tourTitle: {
        fontSize: 26, fontWeight: '800',
        textAlign: 'center',
    },
    tourDesc: {
        fontSize: 15, color: '#555',
        textAlign: 'center', lineHeight: 23,
    },

    tourNav: {
        flexDirection: 'row', alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24, paddingBottom: 16,
    },
    navBtn: {
        paddingHorizontal: 20, paddingVertical: 12,
        borderRadius: 12, backgroundColor: '#f0f0f0',
    },
    navBtnHidden: { opacity: 0 },
    navBtnText: { fontSize: 14, fontWeight: '600', color: '#555' },
    navBtnPrimary: { backgroundColor: '#1a56db' },
    navBtnPrimaryText: { fontSize: 14, fontWeight: '700', color: '#fff' },

    slideCount: { fontSize: 13, color: '#aaa' },
    skipBtn: {
        alignItems: 'center', paddingBottom: 24,
    },
    skipBtnText: { fontSize: 13, color: '#aaa' },
});