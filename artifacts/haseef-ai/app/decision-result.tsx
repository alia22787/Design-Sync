import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

function StatCard2({ label, value, sub, color }: { label: string; value: string; sub?: string; color: string }) {
  return (
    <View style={s2.card}>
      <Text style={[s2.value, { color }]}>{value}</Text>
      {sub && <Text style={s2.sub}>{sub}</Text>}
      <Text style={s2.label}>{label}</Text>
    </View>
  );
}

const s2 = StyleSheet.create({
  card: { flex: 1, backgroundColor: '#1A2840', borderRadius: 14, padding: 14, margin: 4, alignItems: 'center', gap: 2 },
  value: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  sub: { fontSize: 11, color: '#8B9BB4' },
  label: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'center' },
});

export default function DecisionResultScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { currentDecision, currentAnalysis } = useAppContext();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  if (!currentAnalysis) {
    return (
      <View style={[styles.root, { justifyContent: 'center', alignItems: 'center' }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: '#00C853', fontSize: 16 }}>عودة</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const riskColor = currentAnalysis.riskLevel === 'high' ? '#FF4444' : currentAnalysis.riskLevel === 'medium' ? '#FF8C42' : '#00C853';
  const riskLabel = currentAnalysis.riskLevel === 'high' ? 'مخاطرة مرتفعة' : currentAnalysis.riskLevel === 'medium' ? 'مخاطرة متوسطة' : 'مخاطرة منخفضة';

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-forward" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>نتيجة التحليل</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Risk + AI Summary */}
        <View style={styles.summaryCard}>
          <View style={[styles.riskBadge, { backgroundColor: riskColor + '20', borderColor: riskColor + '40' }]}>
            <Ionicons name="shield-outline" size={14} color={riskColor} />
            <Text style={[styles.riskText, { color: riskColor }]}>{riskLabel}</Text>
          </View>
          {typeof currentAnalysis.confidenceScore === 'number' && (
            <View style={styles.confidenceBadge}>
              <Ionicons name="analytics-outline" size={13} color="#4A90E2" />
              <Text style={styles.confidenceText}>دقة التحليل %{Math.round(currentAnalysis.confidenceScore)}</Text>
            </View>
          )}
          <View style={styles.aiRow}>
            <View style={styles.aiIcon}>
              <Ionicons name="sparkles" size={16} color="#00C853" />
            </View>
            <Text style={styles.aiLabel}>ملخص الذكاء الاصطناعي</Text>
          </View>
          <Text style={styles.aiSummary}>{currentAnalysis.aiSummary}</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard2
            label="التدفق الشهري"
            value={`${Math.round(currentAnalysis.monthlyFlow).toLocaleString()}`}
            sub="ر.س"
            color={currentAnalysis.monthlyFlow >= 0 ? '#4A90E2' : '#FF4444'}
          />
          <StatCard2
            label="معدل الادخار"
            value={`%${Math.abs(currentAnalysis.savingsRate)}`}
            sub={currentAnalysis.savingsRate < 0 ? 'انخفاض' : 'ارتفاع'}
            color={currentAnalysis.savingsRate >= 0 ? '#00C853' : '#FF4444'}
          />
        </View>
        <View style={styles.statsRow}>
          <StatCard2
            label="تحقيق الهدف"
            value={`${Math.min(currentAnalysis.goalAchievementMonths, 99)}+`}
            sub="شهر"
            color="#FF8C42"
          />
          <StatCard2
            label="نسبة الدين"
            value={`%${currentAnalysis.debtRatio}`}
            color={currentAnalysis.debtRatio > 40 ? '#FF4444' : currentAnalysis.debtRatio > 25 ? '#FF8C42' : '#00C853'}
          />
        </View>

        {/* Positives */}
        <Text style={styles.sectionTitle}>الإيجابيات</Text>
        {currentAnalysis.positives.map((p, i) => (
          <View key={i} style={styles.listRow}>
            <Text style={styles.listText}>{p}</Text>
            <Ionicons name="checkmark-circle" size={18} color="#00C853" />
          </View>
        ))}

        {/* Risks */}
        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>المخاطر</Text>
        {currentAnalysis.risks.map((r, i) => (
          <View key={i} style={styles.listRow}>
            <Text style={styles.listText}>{r}</Text>
            <Ionicons name="warning-outline" size={18} color="#FF8C42" />
          </View>
        ))}

        {/* Recommendations */}
        <Text style={[styles.sectionTitle, { marginTop: 20 }]}>توصيات حصيف</Text>
        {currentAnalysis.recommendations.map((rec, i) => (
          <View key={i} style={styles.recRow}>
            <Ionicons name="chevron-back" size={16} color="#8B9BB4" />
            <View style={styles.recIconBox}>
              <Ionicons name={rec.icon as any} size={16} color="#4A90E2" />
            </View>
            <Text style={styles.recText}>{rec.text}</Text>
          </View>
        ))}
      </ScrollView>

      {/* Bottom CTA */}
      <View style={[styles.bottomBar, { paddingBottom: bottomPad + 8 }]}>
        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={async () => {
            await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/simulation');
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="analytics-outline" size={20} color="#000" />
          <Text style={styles.ctaBtnText}>عرض المحاكاة</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20,
    paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#1E3050',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  content: { padding: 16 },
  summaryCard: { backgroundColor: '#152038', borderRadius: 18, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: '#1E3050' },
  riskBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end',
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1, marginBottom: 14,
  },
  riskText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  confidenceBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end',
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, borderWidth: 1,
    backgroundColor: '#4A90E220', borderColor: '#4A90E240', marginBottom: 14,
  },
  confidenceText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: '#4A90E2' },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10, justifyContent: 'flex-end' },
  aiIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center' },
  aiLabel: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_500Medium' },
  aiSummary: { fontSize: 14, color: '#FFFFFF', fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 22 },
  statsRow: { flexDirection: 'row', marginBottom: 0 },
  sectionTitle: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 12, marginTop: 4 },
  listRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'flex-end',
    backgroundColor: '#152038', borderRadius: 12, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: '#1E3050',
  },
  listText: { flex: 1, color: '#FFFFFF', fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'right' },
  recRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'flex-end',
    backgroundColor: '#152038', borderRadius: 12, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: '#1E3050',
  },
  recIconBox: { width: 30, height: 30, borderRadius: 8, backgroundColor: '#4A90E220', alignItems: 'center', justifyContent: 'center' },
  recText: { flex: 1, color: '#FFFFFF', fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'right' },
  bottomBar: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: '#0B1426', borderTopWidth: 1, borderTopColor: '#1E3050' },
  ctaBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
});
