import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Line, Text as SvgText, Circle as SvgCircle } from 'react-native-svg';
import { useAppContext } from '@/context/AppContext';
import { getSimulation, SimulationResult, Scenario } from '@/services/ai.service';
import * as Haptics from 'expo-haptics';

const CHART_W = 300;
const CHART_H = 130;
const MONTHS = 12;

const SCENARIO_COLORS: Record<string, string> = {
  best: '#00C853',
  expected: '#4A90E2',
  worst: '#FF8C42',
};
const SCENARIO_ICONS: Record<string, string> = {
  best: 'trending-up',
  expected: 'analytics-outline',
  worst: 'trending-down',
};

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

function ScenarioChart({ scenarios, startSavings }: { scenarios: Scenario[]; startSavings: number }) {
  const maxY = Math.max(
    ...scenarios.map(s => startSavings + Math.max(0, s.monthlySavings) * MONTHS),
    10000,
  ) * 1.15;

  return (
    <Svg width={CHART_W + 30} height={CHART_H + 30}>
      <Line x1={0} y1={CHART_H} x2={CHART_W} y2={CHART_H} stroke="#1E3050" strokeWidth={1} />
      <Line x1={0} y1={0} x2={0} y2={CHART_H} stroke="#1E3050" strokeWidth={1} />
      {[0.25, 0.5, 0.75].map((t, i) => (
        <Line key={i} x1={0} y1={CHART_H * t} x2={CHART_W} y2={CHART_H * t} stroke="#1E3050" strokeWidth={0.5} strokeDasharray="4,4" />
      ))}
      {scenarios.map(s => (
        <Path
          key={s.type}
          d={buildPath(s.monthlySavings, startSavings, maxY)}
          stroke={SCENARIO_COLORS[s.type] ?? '#4A90E2'}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
        />
      ))}
      {scenarios.map(s => {
        const endY = startSavings + Math.max(0, s.monthlySavings) * MONTHS;
        return (
          <SvgCircle
            key={s.type}
            cx={CHART_W}
            cy={CHART_H - Math.min((endY / maxY) * CHART_H * 0.85, CHART_H * 0.95)}
            r={4}
            fill={SCENARIO_COLORS[s.type] ?? '#4A90E2'}
          />
        );
      })}
      <SvgText x={0} y={CHART_H + 16} fontSize={10} fill="#4A6080">الآن</SvgText>
      <SvgText x={CHART_W / 2 - 10} y={CHART_H + 16} fontSize={10} fill="#4A6080">6 أشهر</SvgText>
      <SvgText x={CHART_W - 30} y={CHART_H + 16} fontSize={10} fill="#4A6080">سنة</SvgText>
    </Svg>
  );
}

const TAGS = ['(أ)', '(ب)', '(ج)'];

export default function SimulationScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, currentAnalysis, currentDecision } = useAppContext();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sim, setSim] = useState<SimulationResult | null>(null);

  const loadSimulation = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getSimulation(profile, currentDecision, currentAnalysis);
      if (!result?.scenarios?.length) throw new Error('نتيجة غير صالحة');
      setSim(result);
    } catch {
      setError('تعذر إنشاء السيناريوهات. تحقق من اتصالك وحاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSimulation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startSavings = profile?.savings ?? 5000;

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

        {loading && (
          <View style={styles.loadingCard}>
            <ActivityIndicator color="#00C853" size="large" />
            <Text style={styles.loadingText}>حصيف يحلل السيناريوهات المستقبلية...</Text>
          </View>
        )}

        {!loading && error && (
          <View style={styles.errorCard}>
            <Ionicons name="cloud-offline-outline" size={28} color="#FF8C42" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={loadSimulation} activeOpacity={0.8}>
              <Ionicons name="refresh" size={16} color="#00C853" />
              <Text style={styles.retryText}>إعادة المحاولة</Text>
            </TouchableOpacity>
          </View>
        )}

        {!loading && sim && (
          <>
            {/* Scenario cards */}
            {sim.scenarios.map((s, i) => {
              const color = SCENARIO_COLORS[s.type] ?? '#4A90E2';
              const isRecommended = sim.recommendedScenario === s.type;
              return (
                <View
                  key={s.type}
                  style={[styles.scenarioCard, isRecommended && { borderColor: color + '50' }]}
                >
                  <View style={styles.scenarioHeader}>
                    <View style={[styles.scenarioBadge, { backgroundColor: color + '20' }]}>
                      <Ionicons name={(SCENARIO_ICONS[s.type] ?? 'analytics-outline') as any} size={14} color={color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.scenarioTag}>الخيار {TAGS[i] ?? ''} — احتمال {s.probability}%</Text>
                      <Text style={styles.scenarioTitle}>{s.label}</Text>
                    </View>
                    {isRecommended && (
                      <View style={[styles.recommendedPill, { backgroundColor: color + '20' }]}>
                        <Text style={[styles.recommendedPillText, { color }]}>موصى به</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.scenarioDesc}>{s.description}</Text>
                  <View style={styles.scenarioStats}>
                    <View style={styles.scenarioStat}>
                      <Text style={styles.scenarioStatLabel}>الادخار الشهري</Text>
                      <Text style={[styles.scenarioStatValue, { color }]}>{Math.round(s.monthlySavings).toLocaleString()} ر.س</Text>
                    </View>
                    <View style={styles.scenarioStat}>
                      <Text style={styles.scenarioStatLabel}>مدخرات بعد سنة</Text>
                      <Text style={[styles.scenarioStatValue, { color }]}>{Math.round(s.totalSavings12m).toLocaleString()} ر.س</Text>
                    </View>
                    <View style={styles.scenarioStat}>
                      <Text style={styles.scenarioStatLabel}>مستوى المخاطرة</Text>
                      <View style={[styles.riskPill, { backgroundColor: color + '20' }]}>
                        <Text style={[styles.riskPillText, { color }]}>{s.riskLabel}</Text>
                      </View>
                    </View>
                  </View>
                  {s.insights?.length > 0 && (
                    <View style={styles.insightsBox}>
                      {s.insights.map((ins, j) => (
                        <View key={j} style={styles.insightRow}>
                          <Text style={styles.insightText}>{ins}</Text>
                          <Ionicons name="ellipse" size={6} color={color} style={{ marginTop: 7 }} />
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}

            {/* Chart */}
            <View style={styles.chartCard}>
              <Text style={styles.chartTitle}>تحليل المسار الزمني</Text>
              <Text style={styles.chartSub}>توقعات المال والنمو للسنة القادمة</Text>
              <View style={styles.chartLegend}>
                {sim.scenarios.map(s => (
                  <View key={s.type} style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: SCENARIO_COLORS[s.type] ?? '#4A90E2' }]} />
                    <Text style={styles.legendText}>{s.label}</Text>
                  </View>
                ))}
              </View>
              <View style={{ alignItems: 'center', paddingTop: 8 }}>
                <ScenarioChart scenarios={sim.scenarios} startSavings={startSavings} />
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
              <Text style={styles.recText}>{sim.recommendation}</Text>
            </View>
          </>
        )}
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
  loadingCard: {
    backgroundColor: '#152038', borderRadius: 18, padding: 40, alignItems: 'center', gap: 16,
    borderWidth: 1, borderColor: '#1E3050',
  },
  loadingText: { color: '#8B9BB4', fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  errorCard: {
    backgroundColor: '#152038', borderRadius: 18, padding: 32, alignItems: 'center', gap: 12,
    borderWidth: 1, borderColor: '#FF8C4230',
  },
  errorText: { color: '#8B9BB4', fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', lineHeight: 22 },
  retryBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#00C85320',
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, marginTop: 4,
  },
  retryText: { color: '#00C853', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  scenarioCard: {
    backgroundColor: '#152038', borderRadius: 18, padding: 18, marginBottom: 12,
    borderWidth: 1, borderColor: '#1E3050',
  },
  scenarioHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 10, justifyContent: 'flex-end' },
  scenarioBadge: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  scenarioTag: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right' },
  scenarioTitle: { fontSize: 18, color: '#FFFFFF', fontFamily: 'Inter_700Bold', textAlign: 'right' },
  recommendedPill: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'center' },
  recommendedPillText: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  scenarioDesc: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 20, marginBottom: 14 },
  scenarioStats: { gap: 12 },
  scenarioStat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scenarioStatLabel: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_400Regular' },
  scenarioStatValue: { fontSize: 17, fontFamily: 'Inter_700Bold' },
  riskPill: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  riskPillText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  insightsBox: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#1E3050', gap: 8 },
  insightRow: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end', alignItems: 'flex-start' },
  insightText: { flex: 1, fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 20 },
  chartCard: { backgroundColor: '#152038', borderRadius: 18, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: '#1E3050' },
  chartTitle: { fontSize: 17, color: '#FFFFFF', fontFamily: 'Inter_700Bold', textAlign: 'right', marginBottom: 4 },
  chartSub: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginBottom: 12 },
  chartLegend: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginBottom: 8, flexWrap: 'wrap' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular' },
  recCard: { backgroundColor: '#152038', borderRadius: 18, padding: 18, borderWidth: 1, borderColor: '#1E3050' },
  recHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, justifyContent: 'flex-end' },
  recIconBox: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center' },
  recTitle: { fontSize: 16, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
  recText: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 22 },
  bottomBar: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: '#0B1426', borderTopWidth: 1, borderTopColor: '#1E3050', gap: 10 },
  ctaBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
  pdfBtn: { alignItems: 'center', paddingVertical: 6 },
  pdfBtnText: { color: '#8B9BB4', fontSize: 13, fontFamily: 'Inter_400Regular' },
});
