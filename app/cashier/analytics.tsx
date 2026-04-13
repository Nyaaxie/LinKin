// app/cashier/analytics.tsx

import { useFocusEffect } from '@react-navigation/native';
import { format, subDays } from 'date-fns';
import { useCallback, useState } from 'react';
import {
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import {
    getDailySummary,
    getPaymentBreakdown,
    getTopItems,
    getWeeklySales,
} from '../../db/database';

type DaySummary = { total_sales: number; total_orders: number; average_order: number };
type TopItem = { name: string; quantity: number; revenue: number };
type WeekDay = { date: string; total: number };
type PaymentBreak = { method: string; count: number; total: number };

export default function Analytics() {
    const [selectedDate, setSelectedDate] = useState(
        new Date().toISOString().split('T')[0]
    );
    const [summary, setSummary] = useState<DaySummary>({
        total_sales: 0, total_orders: 0, average_order: 0,
    });
    const [topItems, setTopItems] = useState<TopItem[]>([]);
    const [weeklySales, setWeeklySales] = useState<WeekDay[]>([]);
    const [payments, setPayments] = useState<PaymentBreak[]>([]);

    useFocusEffect(
        useCallback(() => { loadData(selectedDate); }, [selectedDate])
    );

    const loadData = (date: string) => {
        setSummary(getDailySummary(date));
        setTopItems(getTopItems(date));
        setWeeklySales(getWeeklySales());
        setPayments(getPaymentBreakdown(date));
    };

    // Last 7 days for date selector
    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = subDays(new Date(), i);
        return d.toISOString().split('T')[0];
    }).reverse();

    const maxWeeklyTotal = Math.max(...weeklySales.map((d) => d.total), 1);
    const maxItemQty = Math.max(...topItems.map((i) => i.quantity), 1);

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Analytics</Text>
            </View>

            {/* Date selector */}
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.dateScroll}
                contentContainerStyle={styles.dateContent}
            >
                {last7Days.map((date) => (
                    <TouchableOpacity
                        key={date}
                        style={[styles.dateTab, selectedDate === date && styles.dateTabActive]}
                        onPress={() => setSelectedDate(date)}
                    >
                        <Text style={[styles.dateTabDay, selectedDate === date && styles.dateTabTextActive]}>
                            {format(new Date(date + 'T12:00:00'), 'EEE')}
                        </Text>
                        <Text style={[styles.dateTabNum, selectedDate === date && styles.dateTabTextActive]}>
                            {format(new Date(date + 'T12:00:00'), 'd')}
                        </Text>
                    </TouchableOpacity>
                ))}
            </ScrollView>

            {/* Summary cards */}
            <View style={styles.summaryGrid}>
                <View style={[styles.summaryCard, styles.summaryCardMain]}>
                    <Text style={styles.summaryCardLabel}>Total Sales</Text>
                    <Text style={styles.summaryCardValueLarge}>
                        ₱{summary.total_sales.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </Text>
                </View>
                <View style={styles.summaryRow}>
                    <View style={[styles.summaryCard, styles.summaryCardHalf]}>
                        <Text style={styles.summaryCardLabel}>Orders</Text>
                        <Text style={styles.summaryCardValue}>{summary.total_orders}</Text>
                    </View>
                    <View style={[styles.summaryCard, styles.summaryCardHalf]}>
                        <Text style={styles.summaryCardLabel}>Avg. Order</Text>
                        <Text style={styles.summaryCardValue}>
                            ₱{summary.average_order.toFixed(0)}
                        </Text>
                    </View>
                </View>
            </View>

            {/* Payment breakdown */}
            {payments.length > 0 && (
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Payment Methods</Text>
                    <View style={styles.paymentRow}>
                        {payments.map((p) => (
                            <View key={p.method} style={styles.paymentCard}>
                                <Text style={styles.paymentIcon}>
                                    {p.method === 'gcash' ? '💚' : '💵'}
                                </Text>
                                <Text style={styles.paymentMethod}>
                                    {p.method === 'gcash' ? 'GCash' : 'Counter'}
                                </Text>
                                <Text style={styles.paymentCount}>{p.count} orders</Text>
                                <Text style={styles.paymentTotal}>
                                    ₱{p.total.toFixed(2)}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            )}

            {/* Weekly bar chart */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Last 7 Days</Text>
                <View style={styles.chartCard}>
                    <View style={styles.barChart}>
                        {last7Days.map((date) => {
                            const day = weeklySales.find((d) => d.date === date);
                            const total = day?.total ?? 0;
                            const heightPct = total / maxWeeklyTotal;
                            const isToday = date === new Date().toISOString().split('T')[0];
                            return (
                                <View key={date} style={styles.barCol}>
                                    <Text style={styles.barValue}>
                                        {total > 0 ? `₱${total >= 1000 ? (total / 1000).toFixed(1) + 'k' : total.toFixed(0)}` : ''}
                                    </Text>
                                    <View style={styles.barTrack}>
                                        <View
                                            style={[
                                                styles.barFill,
                                                {
                                                    height: `${Math.max(heightPct * 100, total > 0 ? 4 : 0)}%`,
                                                    backgroundColor: isToday ? '#1a56db' : '#93c5fd',
                                                },
                                            ]}
                                        />
                                    </View>
                                    <Text style={[styles.barLabel, isToday && styles.barLabelToday]}>
                                        {format(new Date(date + 'T12:00:00'), 'EEE')}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                </View>
            </View>

            {/* Top items */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Top Items</Text>
                {topItems.length === 0 ? (
                    <View style={styles.emptyCard}>
                        <Text style={styles.emptyText}>No sales data for this day.</Text>
                    </View>
                ) : (
                    <View style={styles.chartCard}>
                        {topItems.map((item, index) => {
                            const barWidth = (item.quantity / maxItemQty) * 100;
                            return (
                                <View key={item.name} style={styles.itemRow}>
                                    <Text style={styles.itemRank}>#{index + 1}</Text>
                                    <View style={styles.itemBarWrap}>
                                        <View style={styles.itemLabelRow}>
                                            <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                                            <Text style={styles.itemRevenue}>₱{item.revenue.toFixed(2)}</Text>
                                        </View>
                                        <View style={styles.itemTrack}>
                                            <View style={[styles.itemBar, { width: `${barWidth}%` }]} />
                                        </View>
                                        <Text style={styles.itemQty}>{item.quantity} sold</Text>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                )}
            </View>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    content: { paddingBottom: 48 },
    header: {
        paddingHorizontal: 16, paddingTop: 56, paddingBottom: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
    },
    headerTitle: { fontSize: 22, fontWeight: '700', color: '#1a1a1a' },
    dateScroll: {
        backgroundColor: '#fff',
        borderBottomWidth: 1, borderBottomColor: '#eee',
        maxHeight: 70,
    },
    dateContent: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
    dateTab: {
        alignItems: 'center', paddingHorizontal: 14,
        paddingVertical: 6, borderRadius: 10,
        backgroundColor: '#f0f0f0', minWidth: 48,
    },
    dateTabActive: { backgroundColor: '#1a56db' },
    dateTabDay: { fontSize: 11, color: '#888', fontWeight: '500' },
    dateTabNum: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
    dateTabTextActive: { color: '#fff' },
    summaryGrid: { padding: 16, gap: 10 },
    summaryCard: {
        backgroundColor: '#fff', borderRadius: 12,
        padding: 16, borderWidth: 1, borderColor: '#eee',
    },
    summaryCardMain: { backgroundColor: '#1a56db' },
    summaryRow: { flexDirection: 'row', gap: 10 },
    summaryCardHalf: { flex: 1 },
    summaryCardLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
    summaryCardValueLarge: { fontSize: 28, fontWeight: '700', color: '#fff' },
    summaryCardValue: { fontSize: 22, fontWeight: '700', color: '#1a1a1a' },
    paymentRow: { flexDirection: 'row', gap: 10 },
    paymentCard: {
        flex: 1, backgroundColor: '#fff', borderRadius: 12,
        padding: 14, alignItems: 'center', gap: 4,
        borderWidth: 1, borderColor: '#eee',
    },
    paymentIcon: { fontSize: 24 },
    paymentMethod: { fontSize: 13, fontWeight: '600', color: '#1a1a1a' },
    paymentCount: { fontSize: 12, color: '#888' },
    paymentTotal: { fontSize: 14, fontWeight: '700', color: '#1a56db' },
    section: { paddingHorizontal: 16, marginBottom: 16 },
    sectionTitle: {
        fontSize: 16, fontWeight: '700',
        color: '#1a1a1a', marginBottom: 10,
    },
    chartCard: {
        backgroundColor: '#fff', borderRadius: 12,
        padding: 16, borderWidth: 1, borderColor: '#eee',
    },
    barChart: {
        flexDirection: 'row', alignItems: 'flex-end',
        height: 140, gap: 6,
    },
    barCol: { flex: 1, alignItems: 'center', height: '100%', justifyContent: 'flex-end' },
    barValue: { fontSize: 9, color: '#888', marginBottom: 2, textAlign: 'center' },
    barTrack: {
        width: '100%', flex: 1,
        justifyContent: 'flex-end',
    },
    barFill: { width: '100%', borderRadius: 4, minHeight: 0 },
    barLabel: { fontSize: 10, color: '#888', marginTop: 4 },
    barLabelToday: { color: '#1a56db', fontWeight: '700' },
    emptyCard: {
        backgroundColor: '#fff', borderRadius: 12,
        padding: 24, alignItems: 'center',
        borderWidth: 1, borderColor: '#eee',
    },
    emptyText: { color: '#aaa', fontSize: 14 },
    itemRow: {
        flexDirection: 'row', alignItems: 'center',
        gap: 10, marginBottom: 14,
    },
    itemRank: { fontSize: 13, fontWeight: '700', color: '#bbb', minWidth: 24 },
    itemBarWrap: { flex: 1, gap: 4 },
    itemLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
    itemName: { fontSize: 13, fontWeight: '600', color: '#1a1a1a', flex: 1 },
    itemRevenue: { fontSize: 13, color: '#888' },
    itemTrack: {
        height: 8, backgroundColor: '#f0f0f0',
        borderRadius: 4, overflow: 'hidden',
    },
    itemBar: { height: '100%', backgroundColor: '#1a56db', borderRadius: 4 },
    itemQty: { fontSize: 11, color: '#aaa' },
});