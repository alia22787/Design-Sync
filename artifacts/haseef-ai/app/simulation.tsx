import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Line, Text as SvgText, Circle as SvgCircle } from 'react-native-svg';
import { useAppContext } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const CHART_W = 300;
const CHART_H = 130;
const MONTHS = 12;

function buildPath(monthlySavings: number, startSavings: number, maxY: number): string {
  const pts = Array.from({ length: MONTHS + 1 }, (_, i) => {
    const x = (i / MONTHS) * CHART_W;
    const y = startSavings + Math.max(0, monthlySavings) * i;
    return { x, y };
  });
  const normed = pts.map(p => ({
    x: p.x,
    y: CHART_H - Math.min((p.y / maxY) * CHART_H * 0.85, CHART_H * 0.95),
  }));
  return normed.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
}

function SimpleChart({ currentSavings, deferredSavings }: { currentSavings: number; deferredSavings: number }) {
  const maxY = Math.max(currentSavings * MONTHS * 0.5 + 5000, deferredSavings * MONTHS * 0.5 + 5000, 10000);
  const start = 5000;
  const pathA = buildPath(currentSavings, start, maxY);
  const pathB = buildPath(deferredSavings, start, maxY);
  const axisYLabels = [0, maxY * 0.5, maxY].map(v => Math.round(v / 1000) + 'K');

  return (
    <Svg width={CHART_W + 30} height={CHART_H + 30}>
      {/* Axis lines */}
      <Line x1={0} y1={CHART_H} x2={CHART_W} y2={CHART_H} stroke="#1E3050" strokeWidth={1} />
      <Line x1={0} y1={0} x2={0} y2={CHART_H} stroke="#1E3050" strokeWidth={1} />
      {/* Grid lines */}
      {[0.25, 0.5, 0.75].map((t, i) => (
        <Line key={i} x1={0} y1={CHART_H * t} x2={CHART_W} y2={CHART_H * t} stroke="#1E3050" strokeWidth={0.5} strokeDasharray="4,4" />
      ))}
      {/* Current (blue) */}
      <Path d={pathA} stroke="#4A90E2" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {/* Deferred (green) */}
      <Path d={pathB} stroke="#00C853" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {/* End dots */}
      <SvgCircle cx={CHART_W} cy={CHART_H - (currentSavings * MONTHS / maxY) * CHART_H * 0.85} r={4} fill="#4A90E2" />
      <SvgCircle cx={CHART_W} cy={CHART_H - (deferredSavings * MONTHS / maxY) * CHART_H * 0.85} r={4} fill="#00C853" />
      {/* X axis labels */}
      <SvgText x={0} y={CHART_H + 16} fontSize={10} fill="#4A6080">الآن</SvgText>
      <SvgText x={CHART_W / 2 - 10} y={CHART_H + 16} fontSize={10} fill="#4A6080">6 أشهر</SvgText>
      <SvgText x={CHART_W - 30} y={CHART_H + 16} fontSize={10} fill="#4A6080">سنة</SvgText>
    </Svg>
  );
}

export default function SimulationScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, currentAnalysis, currentDecision } = useAppContext();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  const income = profile ? profile.salary + profile.extraIncome : 20000;
  const currentFlow = currentAnalysis ? currentAnalysis.monthlyFlow : income * 0.2;
  const deferredFlow = profile
    ? income - (profile.expenses + profile.commitments) - (currentDecision?.monthlyInstallment ?? 0) * 0.5
    : currentFlow * 1.5;

  const currentFutureSavings = Math.round(Math.max(currentFlow, 0) * MONTHS + (profile?.savings ?? 5000));
  const deferredFutureSavings = Math.round(Math.max(deferredFlow, 0) * MONTHS + (profile?.savings ?? 5000));
  const goalPct = currentAnalysis ? Math.min(94, Math.max(30, 100 - currentAnalysis.debtRatio)) : 62;
  const deferredGoalPct = Math.min(98, goalPct + 32);

  const riskCurrent = currentAnalysis?.riskLevel === 'high' ? 'عالٍ' : currentAnalysis?.riskLevel === 'medium' ? 'متوسط' : 'منخفض';
  const riskDeferred = 'منخفض جداً';

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-forward" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>محاكاة المستقبل</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 110 }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.headerSub}>قارن بين السيناريوهات لاتخاذ القرار الأمثل لمستقبلك المالي.</Text>

        {/* Scenario A */}
        <View style={styles.scenarioCard}>
          <View style={styles.scenarioHeader}>
            <View style={styles.scenarioBadge}>
              <Ionicons name="time-outline" size={14} color="#4A90E2" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.scenarioTag}>الخيار (أ)</Text>
              <Text style={styles.scenarioTitle}>الوضع الحالي</Text>
            </View>
          </View>
          <View style={styles.scenarioStats}>
            <View style={styles.scenarioStat}>
              <Text style={styles.scenarioStatLabel}>المدخرات المتوقعة</Text>
              <Text style={[styles.scenarioStatValue, { color: '#4A90E2' }]}>{currentFutureSavings.toLocaleString()} ر.س</Text>
            </View>
            <View style={styles.scenarioStat}>
              <Text style={styles.scenarioStatLabel}>مستوى المخاطرة</Text>
              <View style={styles.riskPill}>
                <Text style={styles.riskPillText}>{riskCurrent}</Text>
              </View>
            </View>
            <View style={styles.scenarioStat}>
              <Text style={styles.scenarioStatLabel}>تحقيق الهدف</Text>
              <Text style={[styles.scenarioStatValue, { color: '#4A90E2' }]}>{goalPct}%</Text>
            </View>
          </View>
        </View>

        {/* Scenario B */}
        <View style={[styles.scenarioCard, styles.scenarioCardB]}>
          <View style={styles.scenarioHeader}>
            <View style={[styles.scenarioBadge, { backgroundColor: '#00C85320' }]}>
              <Ionicons name="trending-up" size={14} color="#00C853" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.scenarioTag}>الخيار (ب)</Text>
              <Text style={styles.scenarioTitle}>قرار مؤجل</Text>
            </View>
          </View>
          <View style={styles.scenarioStats}>
            <View style={styles.scenarioStat}>
              <Text style={styles.scenarioStatLabel}>المدخرات المتوقعة</Text>
              <Text style={[styles.scenarioStatValue, { color: '#00C853' }]}>{deferredFutureSavings.toLocaleString()} ر.س</Text>
            </View>
            <View style={styles.scenarioStat}>
              <Text style={styles.scenarioStatLabel}>مستوى المخاطرة</Text>
              <View style={[styles.riskPill, { backgroundColor: '#00C85320' }]}>
                <Text style={[styles.riskPillText, { color: '#00C853' }]}>{riskDeferred}</Text>
              </View>
            </View>
            <View style={styles.scenarioStat}>
              <Text style={styles.scenarioStatLabel}>تحقيق الهدف</Text>
              <Text style={[styles.scenarioStatValue, { color: '#00C853' }]}>{deferredGoalPct}%</Text>
            </View>
          </View>
        </View>

        {/* Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>تحليل المسار الزمني</Text>
          <Text style={styles.chartSub}>توقعات المال والنمو للسنة القادمة</Text>
          <View style={styles.chartLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#00C853' }]} />
              <Text style={styles.legendText}>الخيار المؤجل</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#4A90E2' }]} />
              <Text style={styles.legendText}>الوضع الحالي</Text>
            </View>
          </View>
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <SimpleChart currentSavings={Math.max(currentFlow, 0)} deferredSavings={Math.max(deferredFlow, 0)} />
          </View>
        </View>

        {/* AI Recommendation */}
        <View style={styles.recCard}>
          <View style={styles.recHeader}>
            <View style={styles.recIconBox}>
              <Ionicons name="sparkles" size={18} color="#00C853" />
            </View>
            <Text style={styles.recTitle}>توصية حصيف الذكية</Text>
          </View>
          <Text style={styles.recText}>
            {deferredGoalPct > goalPct + 20
              ? `نوصي بالسيناريو الثاني الذي يظل المخاطر بنسبة 37% وبحالٍ أكثر استقراراً من الناحية المالية. التأجيل بضعة أشهر قد يوفر لك ${(deferredFutureSavings - currentFutureSavings).toLocaleString()} ريال إضافية.`
              : 'بناءً على وضعك المالي الحالي، كلا الخيارين مقبولان. اختر الخيار الذي يتوافق مع أولوياتك الشخصية وأهدافك طويلة المدى.'}
          </Text>
          <View style={styles.recBadgeRow}>
            <View style={styles.recBadge}>
              <Text style={styles.recBadgeText}>نمو +18%</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom actions */}
      <View style={[styles.bottomBar, { paddingBottom: bottomPad + 8 }]}>
        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={async () => {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            router.replace('/home');
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark-circle" size={20} color="#000" />
          <Text style={styles.ctaBtnText}>اعتمد هذا القرار</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pdfBtn} onPress={() => {}}>
          <Text style={styles.pdfBtnText}>تحميل التقرير كاملاً PDF</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20,
    paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#1E3050', justifyContent: 'space-between',
  },
  headerTitle: { fontSize: 20, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  content: { padding: 16 },
  headerSub: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginBottom: 20 },
  scenarioCard: {
    backgroundColor: '#152038', borderRadius: 18, padding: 18, marginBottom: 12,
    borderWidth: 1, borderColor: '#1E3050',
  },
  scenarioCardB: { borderColor: '#00C85330' },
  scenarioHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 16, justifyContent: 'flex-end' },
  scenarioBadge: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#4A90E220', alignItems: 'center', justifyContent: 'center' },
  scenarioTag: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right' },
  scenarioTitle: { fontSize: 18, color: '#FFFFFF', fontFamily: 'Inter_700Bold', textAlign: 'right' },
  scenarioStats: { gap: 12 },
  scenarioStat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scenarioStatLabel: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_400Regular' },
  scenarioStatValue: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  riskPill: { backgroundColor: '#FF444420', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  riskPillText: { fontSize: 13, color: '#FF8C42', fontFamily: 'Inter_600SemiBold' },
  chartCard: { backgroundColor: '#152038', borderRadius: 18, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: '#1E3050' },
  chartTitle: { fontSize: 17, color: '#FFFFFF', fontFamily: 'Inter_700Bold', textAlign: 'right', marginBottom: 4 },
  chartSub: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginBottom: 12 },
  chartLegend: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginBottom: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular' },
  recCard: { backgroundColor: '#152038', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: '#1E3050' },
  recHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, justifyContent: 'flex-end' },
  recIconBox: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center' },
  recTitle: { fontSize: 16, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
  recText: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 22 },
  recBadgeRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  recBadge: { backgroundColor: '#00C85320', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4 },
  recBadgeText: { color: '#00C853', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  bottomBar: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: '#0B1426', borderTopWidth: 1, borderTopColor: '#1E3050', gap: 10 },
  ctaBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
  pdfBtn: { alignItems: 'center', paddingVertical: 6 },
  pdfBtnText: { color: '#8B9BB4', fontSize: 13, fontFamily: 'Inter_400Regular' },
});
