import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppContext, StoredDecision } from '@/context/AppContext';

const DECISION_TYPES = [
  { type: 'car', name: 'شراء سيارة', subtitle: 'تقييم الجدوى والتمويل', icon: 'car-outline', color: '#FF8C42' },
  { type: 'house', name: 'قرض عقاري', subtitle: 'تخطيط السكن والاستثمار', icon: 'home-outline', color: '#4A90E2' },
  { type: 'personal', name: 'قرض شخصي', subtitle: 'دراسة الالتزامات الشهرية', icon: 'card-outline', color: '#9B59B6' },
  { type: 'device', name: 'شراء جهاز', subtitle: 'مقارنة الكاش والتقسيط', icon: 'phone-portrait-outline', color: '#5A7A8A' },
  { type: 'travel', name: 'سفر', subtitle: 'ميزانية الرحلة والادخار', icon: 'airplane-outline', color: '#1ABC9C' },
  { type: 'investment', name: 'استثمار', subtitle: 'تحليل المخاطر والعوائد', icon: 'trending-up-outline', color: '#00C853' },
  { type: 'other', name: 'قرار آخر', subtitle: 'تخصيص قرار مالي جديد', icon: 'add-circle-outline', color: '#8B9BB4' },
];

const RISK_LABELS: Record<string, string> = { low: 'منخفضة', medium: 'متوسطة', high: 'مرتفعة' };
const RISK_COLORS: Record<string, string> = { low: '#00C853', medium: '#FF8C42', high: '#FF4444' };

function RecentDecisionCard({ item, onPress, onDelete }: {
  item: StoredDecision; onPress: () => void; onDelete: () => void;
}) {
  const riskColor = RISK_COLORS[item.analysis.riskLevel] ?? '#8B9BB4';
  const date = item.createdAt.toLocaleDateString('ar-SA', { day: '2-digit', month: 'short' });
  return (
    <TouchableOpacity style={rd.card} onPress={onPress} activeOpacity={0.85}>
      <TouchableOpacity style={rd.deleteBtn} onPress={onDelete} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
        <Ionicons name="trash-outline" size={14} color="#FF4444" />
      </TouchableOpacity>
      <View style={rd.top}>
        <Text style={rd.amount}>{item.decision.amount.toLocaleString()} ر.س</Text>
        <View style={{ flex: 1 }} />
        <View style={[rd.riskBadge, { backgroundColor: riskColor + '20' }]}>
          <Text style={[rd.riskText, { color: riskColor }]}>{RISK_LABELS[item.analysis.riskLevel]}</Text>
        </View>
      </View>
      <Text style={rd.title} numberOfLines={1}>{item.decision.title || item.decision.typeName}</Text>
      <View style={rd.bottom}>
        <Text style={rd.date}>{date}</Text>
        <Text style={rd.flow} numberOfLines={1}>
          تدفق: {Math.round(item.analysis.monthlyFlow).toLocaleString()} ر.س/شهر
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const rd = StyleSheet.create({
  card: {
    width: 170, backgroundColor: '#152038', borderRadius: 16, padding: 14,
    marginLeft: 12, borderWidth: 1, borderColor: '#1E3050',
  },
  deleteBtn: { position: 'absolute', top: 10, left: 10, zIndex: 2, padding: 4 },
  top: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  amount: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  riskBadge: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  riskText: { fontSize: 11, fontFamily: 'Inter_600SemiBold' },
  title: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginBottom: 8 },
  bottom: { flexDirection: 'row', justifyContent: 'space-between' },
  date: { fontSize: 11, color: '#4A6080' },
  flow: { fontSize: 11, color: '#4A6080', flex: 1, textAlign: 'right' },
});

function DecisionTypeCard({ type, name, subtitle, icon, color, onPress }: {
  type: string; name: string; subtitle: string; icon: string; color: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.typeCard} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.typeIconBox, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon as any} size={26} color={color} />
      </View>
      <Text style={styles.typeName}>{name}</Text>
      <Text style={styles.typeSub}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

export default function DecisionsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { decisions, deleteDecision, setCurrentDecision, setCurrentAnalysis } = useAppContext();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  const handleDelete = (id: string, title: string) => {
    if (Platform.OS === 'web') {
      // Alert.alert with buttons is a no-op on web — use the browser confirm dialog
      if (typeof window !== 'undefined' && window.confirm(`هل تريد حذف قرار "${title}"؟`)) {
        deleteDecision(id).catch(() => {
          if (typeof window !== 'undefined') window.alert('خطأ: تعذّر حذف القرار');
        });
      }
      return;
    }
    Alert.alert('حذف القرار', `هل تريد حذف قرار "${title}"؟`, [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف', style: 'destructive',
        onPress: async () => {
          try { await deleteDecision(id); }
          catch { Alert.alert('خطأ', 'تعذّر حذف القرار'); }
        },
      },
    ]);
  };

  const handleReopen = (item: StoredDecision) => {
    setCurrentDecision(item.decision);
    setCurrentAnalysis(item.analysis);
    router.push('/decision-result');
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <View />
        <View>
          <Text style={styles.headerTitle}>حلل قراراً جديد؟</Text>
          <Text style={styles.headerSub}>اختر نوع القرار المالي الذي تفكر فيه</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Recent decisions */}
        {decisions.length > 0 && (
          <View style={styles.recentSection}>
            <Text style={styles.sectionTitle}>قراراتك السابقة</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recentScroll}>
              {decisions.map(item => (
                <RecentDecisionCard
                  key={item.id}
                  item={item}
                  onPress={() => handleReopen(item)}
                  onDelete={() => handleDelete(item.id, item.decision.title || item.decision.typeName)}
                />
              ))}
              <View style={{ width: 12 }} />
            </ScrollView>
          </View>
        )}

        {/* Type grid */}
        <Text style={[styles.sectionTitle, { marginHorizontal: 12, marginBottom: 4 }]}>اختر نوع القرار</Text>
        <View style={styles.grid}>
          {DECISION_TYPES.map((d, idx) => {
            if (idx % 2 !== 0) return null;
            const next = DECISION_TYPES[idx + 1];
            return (
              <View key={d.type} style={styles.row}>
                <DecisionTypeCard
                  {...d}
                  onPress={async () => {
                    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({ pathname: '/decision-form', params: { type: d.type, typeName: d.name } });
                  }}
                />
                {next ? (
                  <DecisionTypeCard
                    {...next}
                    onPress={async () => {
                      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push({ pathname: '/decision-form', params: { type: next.type, typeName: next.name } });
                    }}
                  />
                ) : (
                  <View style={{ flex: 1, margin: 6 }} />
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: bottomPad + 8 }]}>
        <TouchableOpacity
          style={styles.ctaBtn}
          activeOpacity={0.85}
          onPress={() => router.push({ pathname: '/decision-form', params: { type: 'other', typeName: 'قرار آخر' } })}
        >
          <Ionicons name="sparkles" size={18} color="#000" />
          <Text style={styles.ctaBtnText}>تحليل القرار ذكياً</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#1E3050' },
  headerTitle: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginTop: 8 },
  headerSub: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  scrollContent: { paddingTop: 16 },
  recentSection: { marginBottom: 20 },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 12, paddingHorizontal: 16 },
  recentScroll: { paddingRight: 16 },
  grid: { padding: 6 },
  row: { flexDirection: 'row' },
  typeCard: {
    flex: 1, backgroundColor: '#152038', borderRadius: 18, padding: 18, margin: 6,
    alignItems: 'flex-end', gap: 8, borderWidth: 1, borderColor: '#1E3050',
  },
  typeIconBox: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  typeName: { fontSize: 15, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  typeSub: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right' },
  bottomBar: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: '#0B1426', borderTopWidth: 1, borderTopColor: '#1E3050' },
  ctaBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
});
