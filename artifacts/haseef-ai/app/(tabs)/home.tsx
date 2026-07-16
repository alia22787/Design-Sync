import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  Platform, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '@/context/AppContext';
import ScoreCircle from '@/components/ScoreCircle';
import { getDashboardInsights, DashboardInsights } from '@/services/ai.service';
import * as Haptics from 'expo-haptics';

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: string; color: string }) {
  return (
    <View style={stat.card}>
      <View style={stat.top}>
        <Ionicons name={icon as any} size={18} color={color} />
        <Text style={stat.label}>{label}</Text>
      </View>
      <Text style={[stat.value, { color }]}>
        {value.toLocaleString()}{'\n'}
        <Text style={stat.currency}>ر.س</Text>
      </Text>
    </View>
  );
}

const stat = StyleSheet.create({
  card: { flex: 1, backgroundColor: '#152038', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#1E3050', margin: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8, justifyContent: 'flex-end' },
  label: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_500Medium', textAlign: 'right' },
  value: { fontSize: 20, fontFamily: 'Inter_700Bold', textAlign: 'right', lineHeight: 26 },
  currency: { fontSize: 12, fontFamily: 'Inter_400Regular', color: '#8B9BB4' },
});

function QuickAction({ icon, label, color, onPress }: { icon: string; label: string; color: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={qa.card} onPress={onPress} activeOpacity={0.8}>
      <View style={[qa.iconBox, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon as any} size={22} color={color} />
      </View>
      <Text style={qa.label}>{label}</Text>
    </TouchableOpacity>
  );
}

const qa = StyleSheet.create({
  card: { flex: 1, backgroundColor: '#152038', borderRadius: 16, padding: 16, margin: 4, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#1E3050' },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, color: '#FFFFFF', fontFamily: 'Inter_500Medium', textAlign: 'center' },
});

function SkeletonBlock({ height = 60, borderRadius = 12 }: { height?: number; borderRadius?: number }) {
  return <View style={[sk.block, { height, borderRadius }]} />;
}
const sk = StyleSheet.create({
  block: { backgroundColor: '#152038', borderWidth: 1, borderColor: '#1E3050', marginBottom: 12 },
});

export default function HomeScreen() {
  const { user, profile, score, decisions, isLoading } = useAppContext();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;

  const [aiDashboard, setAiDashboard] = useState<DashboardInsights | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const fetchedRef = useRef(false);

  // Fetch AI dashboard summary once when the profile is available
  useEffect(() => {
    if (!profile || fetchedRef.current) return;
    fetchedRef.current = true;
    setAiLoading(true);
    getDashboardInsights(profile, decisions, score)
      .then(setAiDashboard)
      .catch(() => {}) // graceful fallback to local recommendation text
      .finally(() => setAiLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const income = profile ? profile.salary + profile.extraIncome : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'صباح الخير' : hour < 17 ? 'مساء الخير' : 'مساء النور';
  const initials = user?.name ? user.name.charAt(0).toUpperCase() : 'م';

  const getRecommendation = () => {
    if (!profile) return 'أكمل ملفك المالي للحصول على توصيات مخصصة وتحليلات دقيقة.';
    const savingsRate = income > 0 ? Math.round((profile.savings / income) * 100) : 0;
    if (decisions.length > 0) {
      const latest = decisions[0];
      const riskLabel = latest.analysis.riskLevel === 'high' ? 'مرتفعة' : latest.analysis.riskLevel === 'medium' ? 'متوسطة' : 'منخفضة';
      return `آخر قرار لك كانت درجة مخاطرته ${riskLabel}. تدفقك المالي الشهري المتوقع ${Math.round(latest.analysis.monthlyFlow).toLocaleString()} ريال.`;
    }
    if (savingsRate < 10) return 'يمكنك زيادة ادخارك بتعديل بعض قراراتك المالية في بند الترفيه والاشتراكات.';
    if (score >= 80) return 'وضعك المالي ممتاز. فكر في تنويع استثماراتك لزيادة العوائد على المدى البعيد.';
    return 'حافظ على نسبة ادخارك وابحث عن فرص لزيادة مصادر الدخل لتحسين وضعك المالي.';
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </TouchableOpacity>
        <Text style={styles.appName}>Haseef AI</Text>
        <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="notifications-outline" size={24} color="#8B9BB4" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.greeting}>{greeting}، {user?.name ?? 'مستخدم'}</Text>

        {isLoading ? (
          <>
            <View style={{ alignItems: 'center', marginBottom: 28 }}>
              <ActivityIndicator color="#00C853" size="large" />
            </View>
            <SkeletonBlock height={120} borderRadius={18} />
            <SkeletonBlock height={80} />
            <SkeletonBlock height={80} />
          </>
        ) : (
          <>
            {/* Score */}
            <View style={styles.scoreSection}>
              <ScoreCircle score={score} />
            </View>

            {/* Stats grid */}
            {profile ? (
              <View style={styles.statsGrid}>
                <View style={styles.statsRow}>
                  <StatCard label="الدخل" value={income} icon="wallet-outline" color="#4A90E2" />
                  <StatCard label="الادخار" value={profile.savings} icon="trending-up-outline" color="#00C853" />
                </View>
                <View style={styles.statsRow}>
                  <StatCard label="المصروفات" value={profile.expenses} icon="cart-outline" color="#FF8C42" />
                  <StatCard label="الالتزامات" value={profile.commitments} icon="document-text-outline" color="#FF4444" />
                </View>
              </View>
            ) : (
              <TouchableOpacity style={styles.createProfileCard} onPress={() => router.push('/profile')} activeOpacity={0.8}>
                <Ionicons name="person-add-outline" size={28} color="#00C853" />
                <Text style={styles.createProfileText}>أنشئ ملفك المالي للبدء</Text>
                <Text style={styles.createProfileSub}>احصل على تحليلات مخصصة وتوصيات ذكية</Text>
              </TouchableOpacity>
            )}

            {/* AI Recommendation */}
            <View style={styles.recCard}>
              <View style={styles.recHeader}>
                <View style={styles.recIconBox}>
                  <Ionicons name="sparkles" size={20} color="#00C853" />
                </View>
                <Text style={styles.recTitle}>توصية حصيف الذكية</Text>
                {aiDashboard?.healthLabel ? (
                  <View style={styles.healthPill}>
                    <Text style={styles.healthPillText}>{aiDashboard.healthLabel}</Text>
                  </View>
                ) : null}
              </View>
              {aiLoading ? (
                <View style={styles.recLoadingRow}>
                  <ActivityIndicator color="#00C853" size="small" />
                  <Text style={styles.recText}>حصيف يحلل وضعك المالي...</Text>
                </View>
              ) : (
                <>
                  <Text style={styles.recText}>{aiDashboard?.summary ?? getRecommendation()}</Text>
                  {aiDashboard?.insights?.map((ins, i) => (
                    <View key={i} style={styles.insightRow}>
                      <Text style={styles.insightText}>{ins}</Text>
                      <Ionicons name="ellipse" size={5} color="#00C853" style={{ marginTop: 8 }} />
                    </View>
                  ))}
                </>
              )}
              <TouchableOpacity onPress={() => router.push('/assistant')} style={styles.recLink}>
                <Text style={styles.recLinkText}>اسأل حصيف</Text>
                <Ionicons name="chevron-back" size={14} color="#00C853" />
              </TouchableOpacity>
            </View>

            {/* Recent Decisions Summary */}
            {decisions.length > 0 && (
              <View style={styles.decisionsSummary}>
                <View style={styles.decisionsSummaryHeader}>
                  <TouchableOpacity onPress={() => router.push('/decisions')}>
                    <Text style={styles.decisionsSummaryLink}>عرض الكل</Text>
                  </TouchableOpacity>
                  <Text style={styles.sectionTitle}>آخر القرارات</Text>
                </View>
                {decisions.slice(0, 2).map(d => {
                  const riskColor = d.analysis.riskLevel === 'high' ? '#FF4444' : d.analysis.riskLevel === 'medium' ? '#FF8C42' : '#00C853';
                  return (
                    <View key={d.id} style={styles.decisionRow}>
                      <Text style={[styles.decisionRisk, { color: riskColor }]}>
                        {d.analysis.riskLevel === 'high' ? 'مرتفعة' : d.analysis.riskLevel === 'medium' ? 'متوسطة' : 'منخفضة'}
                      </Text>
                      <View style={{ flex: 1 }} />
                      <Text style={styles.decisionTitle} numberOfLines={1}>{d.decision.title || d.decision.typeName}</Text>
                      <Text style={styles.decisionAmount}>{d.decision.amount.toLocaleString()} ر.س</Text>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Quick Actions */}
            <Text style={styles.sectionTitle}>إجراءات سريعة</Text>
            <View style={styles.actionsGrid}>
              <View style={styles.statsRow}>
                <QuickAction icon="chatbubble-ellipses-outline" label="اسأل حصيف" color="#00C853"
                  onPress={async () => { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/assistant'); }} />
                <QuickAction icon="add-circle-outline" label={'تحليل قرار\nجديد'} color="#4A90E2"
                  onPress={async () => { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/decisions'); }} />
              </View>
              <View style={styles.statsRow}>
                <QuickAction icon="document-text-outline" label="تحليل عقد" color="#FF8C42"
                  onPress={async () => { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/decisions'); }} />
                <QuickAction icon="analytics-outline" label={'محاكاة\nالمستقبل'} color="#9B59B6"
                  onPress={async () => { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push('/simulation'); }} />
              </View>
            </View>
          </>
        )}
        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#1E3050' },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#00C85330', borderWidth: 1, borderColor: '#00C85360', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#00C853', fontSize: 16, fontFamily: 'Inter_700Bold' },
  appName: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16 },
  greeting: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 24 },
  scoreSection: { alignItems: 'center', marginBottom: 28 },
  statsGrid: { marginBottom: 20 },
  statsRow: { flexDirection: 'row', marginBottom: 0 },
  createProfileCard: { backgroundColor: '#152038', borderRadius: 18, padding: 24, marginBottom: 20, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#00C85330', borderStyle: 'dashed' },
  createProfileText: { fontSize: 17, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  createProfileSub: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'center' },
  recCard: { backgroundColor: '#152038', borderRadius: 18, padding: 18, marginBottom: 20, borderWidth: 1, borderColor: '#1E3050' },
  recHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, justifyContent: 'flex-end' },
  recIconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center' },
  recTitle: { fontSize: 17, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
  recText: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 22 },
  recLoadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'flex-end' },
  healthPill: { backgroundColor: '#00C85320', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, marginLeft: 'auto' },
  healthPillText: { color: '#00C853', fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  insightRow: { flexDirection: 'row', gap: 8, justifyContent: 'flex-end', alignItems: 'flex-start', marginTop: 8 },
  insightText: { flex: 1, fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 20 },
  recLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 10, gap: 4 },
  recLinkText: { fontSize: 13, color: '#00C853', fontFamily: 'Inter_600SemiBold' },
  decisionsSummary: { backgroundColor: '#152038', borderRadius: 18, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#1E3050' },
  decisionsSummaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  decisionsSummaryLink: { fontSize: 13, color: '#00C853', fontFamily: 'Inter_600SemiBold' },
  decisionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#1E3050' },
  decisionAmount: { fontSize: 14, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
  decisionTitle: { flex: 1, fontSize: 13, color: '#8B9BB4', textAlign: 'right' },
  decisionRisk: { fontSize: 12, fontFamily: 'Inter_600SemiBold' },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 12 },
  actionsGrid: {},
});
