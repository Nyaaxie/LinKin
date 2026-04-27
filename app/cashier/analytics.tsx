// app/cashier/analytics.tsx

import { useFocusEffect } from '@react-navigation/native';
import { format, subDays } from 'date-fns';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Animated,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
    useWindowDimensions,
} from 'react-native';
import { getDailySummary, getPaymentBreakdown, getTopItems, getWeeklySales } from '../../db/supabase';

type DaySummary = { total_sales: number; total_orders: number; average_order: number };
type TopItem = { name: string; quantity: number; revenue: number };
type WeekDay = { date: string; total: number };
type PaymentBreak = { method: string; count: number; total: number };

// ─── Animated bar (weekly chart) ────────────────────────────────────────────
function AnimatedBar({
    heightPct,
    isActive,
    label,
    value,
    isToday,
}: {
    heightPct: number;
    isActive: boolean;
    label: string;
    value: number;
    isToday: boolean;
}) {
    const anim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.spring(anim, {
            toValue: heightPct,
            useNativeDriver: false,
            damping: 14,
            stiffness: 120,
        }).start();
    }, [heightPct]);

    const barColor = isActive || isToday ? '#1a56db' : '#c7d7f5';

    return (
        <View style={styles.barCol}>
            <Text style={styles.barValue}>
                {value > 0
                    ? value >= 1000
                        ? `₱${(value / 1000).toFixed(1)}k`
                        : `₱${value}`
                    : ''}
            </Text>
            <View style={styles.barTrack}>
                <Animated.View
                    style={[
                        styles.barFill,
                        {
                            backgroundColor: barColor,
                            height: anim.interpolate({
                                inputRange: [0, 1],
                                outputRange: ['0%', '100%'],
                            }),
                        },
                    ]}
                />
            </View>
            <Text style={[styles.barLabel, isToday && styles.barLabelToday]}>
                {label}
            </Text>
        </View>
    );
}

// ─── Animated progress bar ───────────────────────────────────────────────────
function AnimatedProgressBar({
    pct,
    color,
    height = 5,
    borderRadius = 3,
}: {
    pct: number;
    color: string;
    height?: number;
    borderRadius?: number;
}) {
    const anim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(anim, {
            toValue: pct,
            duration: 600,
            useNativeDriver: false,
        }).start();
    }, [pct]);

    return (
        <View style={[styles.progressTrack, { height, borderRadius }]}>
            <Animated.View
                style={[
                    styles.progressFill,
                    {
                        backgroundColor: color,
                        borderRadius,
                        width: anim.interpolate({
                            inputRange: [0, 100],
                            outputRange: ['0%', '100%'],
                        }),
                    },
                ]}
            />
        </View>
    );
}

// ─── Main component ──────────────────────────────────────────────────────────
export default function Analytics() {
    const { width } = useWindowDimensions();

    // Responsive breakpoints
    const isTablet = width >= 768;
    const isLandscapePhone = width >= 568 && width < 768;
    const isWide = width >= 1024;

    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split('T')[0]
    );
    const [summary, setSummary] = useState<DaySummary>({
        total_sales: 0,
        total_orders: 0,
        average_order: 0,
    });
    const [topItems, setTopItems] = useState<TopItem[]>([]);
    const [weeklySales, setWeeklySales] = useState<WeekDay[]>([]);
    const [payments, setPayments] = useState<PaymentBreak[]>([]);

    // Fade-in on mount
    const fadeAnim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 380,
            useNativeDriver: true,
        }).start();
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadData(selectedDate);
        }, [selectedDate])
    );

    const loadData = async (date: string) => {
        setSummary(await getDailySummary(date));
        setTopItems(await getTopItems(date));
        setWeeklySales(await getWeeklySales());
        setPayments(await getPaymentBreakdown(date));
    };

    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = subDays(new Date(), i);
        return d.toISOString().split('T')[0];
    }).reverse();

    const maxWeeklyTotal = Math.max(...weeklySales.map((d) => d.total), 1);
    const maxItemQty = Math.max(...topItems.map((i) => i.quantity), 1);
    const payTotal = payments.reduce((s, p) => s + p.total, 0);
    const todayStr = new Date().toISOString().split('T')[0];

    // ── Responsive helpers ───────────────────────────────────────────────────
    const numItemCols = isWide ? 3 : isTablet || isLandscapePhone ? 2 : 1;

    // Chunk top items into rows
    const itemRows: TopItem[][] = [];
    for (let i = 0; i < topItems.length; i += numItemCols) {
        itemRows.push(topItems.slice(i, i + numItemCols));
    }

    return (
        <Animated.View style={[styles.root, { opacity: fadeAnim }]}>
            {/* ── Sticky header ── */}
            <View style={styles.topbar}>
                <Text style={styles.topbarTitle}>
                    Sales{' '}
                    <Text style={styles.topbarTitleAccent}>Analytics</Text>
                </Text>

                {/* Date strip */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.dateStripContent}
                    style={styles.dateStrip}
                >
                    {last7Days.map((date) => {
                        const d = new Date(date + 'T12:00:00');
                        const isActive = selectedDate === date;
                        return (
                            <TouchableOpacity
                                key={date}
                                style={[styles.datePill, isActive && styles.datePillActive]}
                                onPress={() => setSelectedDate(date)}
                                activeOpacity={0.75}
                            >
                                <Text
                                    style={[styles.dateDow, isActive && styles.datePillTextActive]}
                                >
                                    {format(d, 'EEE')}
                                </Text>
                                <Text
                                    style={[styles.dateDom, isActive && styles.datePillTextActive]}
                                >
                                    {format(d, 'd')}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            <ScrollView
                style={styles.scroll}
                contentContainerStyle={[
                    styles.scrollContent,
                    isTablet && styles.scrollContentTablet,
                ]}
                showsVerticalScrollIndicator={false}
            >
                {/* ── Wide layout: two-column wrapper ── */}
                {isTablet || isLandscapePhone ? (
                    <View style={styles.wideRow}>
                        {/* Left column */}
                        <View style={[styles.wideCol, isWide && { flex: 1.1 }]}>
                            {/* Metrics card */}
                            <MetricsCard summary={summary} />

                            {/* Payment methods */}
                            {payments.length > 0 && (
                                <PaymentsCard
                                    payments={payments}
                                    payTotal={payTotal}
                                />
                            )}
                        </View>

                        {/* Right column */}
                        <View style={[styles.wideCol, isWide && { flex: 1.6 }]}>
                            {/* Weekly bar chart */}
                            <WeeklyChartCard
                                last7Days={last7Days}
                                weeklySales={weeklySales}
                                maxWeeklyTotal={maxWeeklyTotal}
                                selectedDate={selectedDate}
                                todayStr={todayStr}
                            />

                            {/* Top items */}
                            <TopItemsCard
                                topItems={topItems}
                                itemRows={itemRows}
                                maxItemQty={maxItemQty}
                            />
                        </View>
                    </View>
                ) : (
                    /* ── Phone portrait: single column ── */
                    <>
                        <MetricsCard summary={summary} />
                        {payments.length > 0 && (
                            <PaymentsCard payments={payments} payTotal={payTotal} />
                        )}
                        <WeeklyChartCard
                            last7Days={last7Days}
                            weeklySales={weeklySales}
                            maxWeeklyTotal={maxWeeklyTotal}
                            selectedDate={selectedDate}
                            todayStr={todayStr}
                        />
                        <TopItemsCard
                            topItems={topItems}
                            itemRows={itemRows}
                            maxItemQty={maxItemQty}
                        />
                    </>
                )}
            </ScrollView>
        </Animated.View>
    );
}

// ─── Metrics card ────────────────────────────────────────────────────────────
function MetricsCard({ summary }: { summary: DaySummary }) {
    return (
        <View style={styles.card}>
            <View style={styles.metricsGrid}>
                <View style={[styles.metricCell, styles.metricCellMain]}>
                    <Text style={styles.metricLabel}>Total Sales</Text>
                    <Text style={styles.metricValueLarge}>
                        ₱
                        {summary.total_sales.toLocaleString('en-PH', {
                            minimumFractionDigits: 2,
                        })}
                    </Text>
                </View>
                <View style={styles.metricRow}>
                    <View style={[styles.metricCell, styles.metricCellHalf]}>
                        <Text style={[styles.metricLabel, styles.metricLabelDark]}>
                            Orders
                        </Text>
                        <Text style={styles.metricValue}>{summary.total_orders}</Text>
                        <Text style={styles.metricSub}>transactions</Text>
                    </View>
                    <View style={[styles.metricCell, styles.metricCellHalf, { borderLeftWidth: 1, borderLeftColor: '#eee' }]}>
                        <Text style={[styles.metricLabel, styles.metricLabelDark]}>
                            Avg. Order
                        </Text>
                        <Text style={styles.metricValue}>
                            ₱{summary.average_order.toLocaleString()}
                        </Text>
                        <Text style={styles.metricSub}>per order</Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

// ─── Payments card ───────────────────────────────────────────────────────────
function PaymentsCard({
    payments,
    payTotal,
}: {
    payments: PaymentBreak[];
    payTotal: number;
}) {
    return (
        <View style={styles.card}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTag}>Payment Methods</Text>
            </View>
            <View style={styles.paymentList}>
                {payments.map((p) => {
                    const pct = payTotal > 0 ? Math.round((p.total / payTotal) * 100) : 0;
                    const isGcash = p.method === 'gcash';
                    return (
                        <View key={p.method} style={styles.paymentItem}>
                            <View
                                style={[
                                    styles.paymentIconWrap,
                                    { backgroundColor: isGcash ? '#dcfce7' : '#dbeafe' },
                                ]}
                            >
                                <Text style={styles.paymentIconEmoji}>
                                    {isGcash ? (
                                        <Text style={styles.paymentIconEmoji}><Image
                                            source={require('../../assets/icons/gcash.png')}
                                            style={{ width: 32, height: 32 }}
                                            resizeMode="contain"
                                        /></Text>
                                    ) : (
                                        <Image
                                            source={require('../../assets/icons/money.png')}
                                            style={{ width: 32, height: 32 }}
                                            resizeMode="contain"
                                        />
                                    )}
                                </Text>
                            </View>
                            <View style={styles.paymentInfo}>
                                <View style={styles.paymentTopRow}>
                                    <Text style={styles.paymentName}>
                                        {isGcash ? 'GCash' : 'Counter / Cash'}
                                    </Text>
                                    <Text style={styles.paymentAmount}>
                                        ₱{p.total.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                                    </Text>
                                </View>
                                <Text style={styles.paymentCount}>
                                    {p.count} orders · {pct}%
                                </Text>
                                <AnimatedProgressBar
                                    pct={pct}
                                    color={isGcash ? '#10b981' : '#1a56db'}
                                    height={4}
                                    borderRadius={2}
                                />
                            </View>
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

// ─── Weekly chart card ───────────────────────────────────────────────────────
function WeeklyChartCard({
    last7Days,
    weeklySales,
    maxWeeklyTotal,
    selectedDate,
    todayStr,
}: {
    last7Days: string[];
    weeklySales: WeekDay[];
    maxWeeklyTotal: number;
    selectedDate: string;
    todayStr: string;
}) {
    return (
        <View style={styles.card}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTag}>7-Day Revenue</Text>
            </View>
            <View style={styles.barChart}>
                {last7Days.map((date) => {
                    const day = weeklySales.find((d) => d.date === date);
                    const total = day?.total ?? 0;
                    const heightPct = total / maxWeeklyTotal;
                    const isToday = date === todayStr;
                    const isActive = date === selectedDate;
                    return (
                        <AnimatedBar
                            key={date}
                            heightPct={Math.max(heightPct, total > 0 ? 0.03 : 0)}
                            isActive={isActive}
                            isToday={isToday}
                            label={format(new Date(date + 'T12:00:00'), 'EEE')}
                            value={total}
                        />
                    );
                })}
            </View>
        </View>
    );
}

// ─── Top items card ──────────────────────────────────────────────────────────
function TopItemsCard({
    topItems,
    itemRows,
    maxItemQty,
}: {
    topItems: TopItem[];
    itemRows: TopItem[][];
    maxItemQty: number;
}) {
    return (
        <View style={styles.card}>
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionTag}>Top Items</Text>
            </View>
            {topItems.length === 0 ? (
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No sales data for this day.</Text>
                </View>
            ) : (
                <View style={styles.itemsContainer}>
                    {itemRows.map((row, rowIdx) => (
                        <View key={rowIdx} style={styles.itemsRow}>
                            {row.map((item, colIdx) => {
                                const globalIdx = rowIdx * row.length + colIdx;
                                const barPct = (item.quantity / maxItemQty) * 100;
                                const rankColors = ['#f59e0b', '#94a3b8', '#cd7c2f'];
                                const rankColor = rankColors[globalIdx] ?? '#c7d7f5';
                                return (
                                    <View key={item.name} style={styles.itemCard}>
                                        <View style={styles.itemTopRow}>
                                            <View
                                                style={[
                                                    styles.itemRankBadge,
                                                    { backgroundColor: rankColor + '22' },
                                                ]}
                                            >
                                                <Text
                                                    style={[styles.itemRankText, { color: rankColor }]}
                                                >
                                                    #{globalIdx + 1}
                                                </Text>
                                            </View>
                                            <Text style={styles.itemRevenue}>
                                                ₱{item.revenue.toLocaleString()}
                                            </Text>
                                        </View>
                                        <Text style={styles.itemName} numberOfLines={1}>
                                            {item.name}
                                        </Text>
                                        <AnimatedProgressBar
                                            pct={barPct}
                                            color={globalIdx === 0 ? '#1a56db' : '#93c5fd'}
                                            height={5}
                                            borderRadius={3}
                                        />
                                        <Text style={styles.itemQty}>
                                            {item.quantity} sold
                                        </Text>
                                    </View>
                                );
                            })}
                            {/* Fill empty cells in last row */}
                            {row.length < itemRows[0].length &&
                                Array.from({ length: itemRows[0].length - row.length }).map(
                                    (_, k) => (
                                        <View key={`empty-${k}`} style={[styles.itemCard, { opacity: 0 }]} />
                                    )
                                )}
                        </View>
                    ))}
                </View>
            )}
        </View>
    );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#f1f4f9',
    },

    // ── Topbar
    topbar: {
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eaedf3',
        paddingTop: 52,
        paddingHorizontal: 16,
        paddingBottom: 12,
        gap: 10,
    },
    topbarTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: '#0f1117',
        letterSpacing: -0.5,
    },
    topbarTitleAccent: {
        color: '#1a56db',
    },

    // ── Date strip
    dateStrip: {
        maxHeight: 62,
    },
    dateStripContent: {
        gap: 6,
        paddingVertical: 2,
    },
    datePill: {
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 10,
        backgroundColor: '#f0f2f8',
        minWidth: 46,
    },
    datePillActive: {
        backgroundColor: '#1a56db',
    },
    dateDow: {
        fontSize: 10,
        fontWeight: '600',
        color: '#9ba3b8',
        textTransform: 'uppercase',
        letterSpacing: 0.4,
    },
    dateDom: {
        fontSize: 16,
        fontWeight: '700',
        color: '#0f1117',
    },
    datePillTextActive: {
        color: '#fff',
    },

    // ── Scroll
    scroll: {
        flex: 1,
    },
    scrollContent: {
        padding: 14,
        paddingBottom: 48,
        gap: 12,
    },
    scrollContentTablet: {
        padding: 20,
        paddingBottom: 48,
    },

    // ── Wide layout
    wideRow: {
        flexDirection: 'row',
        gap: 14,
        alignItems: 'flex-start',
    },
    wideCol: {
        flex: 1,
        gap: 14,
    },

    // ── Card
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#eaedf3',
        overflow: 'hidden',
    },

    // ── Section header
    sectionHeader: {
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 10,
    },
    sectionTag: {
        fontSize: 11,
        fontWeight: '700',
        color: '#9ba3b8',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
    },

    // ── Metrics
    metricsGrid: {
        overflow: 'hidden',
    },
    metricCell: {
        padding: 16,
    },
    metricCellMain: {
        backgroundColor: '#1a56db',
    },
    metricRow: {
        flexDirection: 'row',
    },
    metricCellHalf: {
        flex: 1,
        padding: 14,
    },
    metricLabel: {
        fontSize: 11,
        fontWeight: '600',
        color: 'rgba(255,255,255,0.75)',
        textTransform: 'uppercase',
        letterSpacing: 0.6,
        marginBottom: 4,
    },
    metricLabelDark: {
        color: '#9ba3b8',
    },
    metricValueLarge: {
        fontSize: 28,
        fontWeight: '800',
        color: '#fff',
        letterSpacing: -0.5,
    },
    metricValue: {
        fontSize: 22,
        fontWeight: '700',
        color: '#0f1117',
        letterSpacing: -0.3,
    },
    metricSub: {
        fontSize: 11,
        color: '#9ba3b8',
        marginTop: 2,
    },

    // ── Payments
    paymentList: {
        paddingHorizontal: 14,
        paddingBottom: 14,
        gap: 10,
    },
    paymentItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: '#f8f9fb',
        borderRadius: 12,
        padding: 12,
        borderWidth: 1,
        borderColor: '#eaedf3',
    },
    paymentIconWrap: {
        width: 38,
        height: 38,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    paymentIconEmoji: {
        fontSize: 18,
    },
    paymentInfo: {
        flex: 1,
        gap: 3,
    },
    paymentTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    paymentName: {
        fontSize: 13,
        fontWeight: '700',
        color: '#0f1117',
    },
    paymentAmount: {
        fontSize: 13,
        fontWeight: '700',
        color: '#1a56db',
    },
    paymentCount: {
        fontSize: 11,
        color: '#9ba3b8',
    },

    // ── Progress bar
    progressTrack: {
        backgroundColor: '#f0f2f8',
        overflow: 'hidden',
    },
    progressFill: {},

    // ── Bar chart
    barChart: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        height: 150,
        paddingHorizontal: 14,
        paddingBottom: 14,
        gap: 5,
    },
    barCol: {
        flex: 1,
        alignItems: 'center',
        height: '100%',
        justifyContent: 'flex-end',
    },
    barValue: {
        fontSize: 9,
        color: '#9ba3b8',
        marginBottom: 3,
        textAlign: 'center',
    },
    barTrack: {
        width: '100%',
        flex: 1,
        justifyContent: 'flex-end',
        borderRadius: 5,
        overflow: 'hidden',
        backgroundColor: '#f1f4f9',
    },
    barFill: {
        width: '100%',
        borderRadius: 5,
    },
    barLabel: {
        fontSize: 10,
        color: '#9ba3b8',
        fontWeight: '500',
        marginTop: 5,
    },
    barLabelToday: {
        color: '#1a56db',
        fontWeight: '800',
    },

    // ── Top items
    itemsContainer: {
        paddingHorizontal: 14,
        paddingBottom: 14,
        gap: 10,
    },
    itemsRow: {
        flexDirection: 'row',
        gap: 10,
    },
    itemCard: {
        flex: 1,
        backgroundColor: '#f8f9fb',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#eaedf3',
        padding: 12,
        gap: 6,
    },
    itemTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    itemRankBadge: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 20,
    },
    itemRankText: {
        fontSize: 11,
        fontWeight: '700',
    },
    itemRevenue: {
        fontSize: 12,
        fontWeight: '700',
        color: '#5a6075',
    },
    itemName: {
        fontSize: 13,
        fontWeight: '700',
        color: '#0f1117',
    },
    itemQty: {
        fontSize: 11,
        color: '#9ba3b8',
    },

    // ── Empty state
    emptyState: {
        paddingVertical: 32,
        alignItems: 'center',
    },
    emptyText: {
        fontSize: 14,
        color: '#9ba3b8',
    },
});