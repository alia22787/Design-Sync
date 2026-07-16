import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '@/context/AppContext';
import ScoreCircle from '@/components/ScoreCircle';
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
  card: {
    flex: 1, backgroundColor: '#152038', borderRadius: 16, padding: 14,
    borderWidth: 1, borderColor: '#1E3050', margin: 4,
  },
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
  card: {
    flex: 1, backgroundColor: '#152038', borderRadius: 16, padding: 16,
    margin: 4, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#1E3050',
  },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, color: '#FFFFFF', fontFamily: 'Inter_500Medium', textAlign: 'center' },
});

export default function HomeScreen() {
  const { user, profile, score } = useAppContext();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const income = profile ? profile.salary + profile.extraIncome : 0;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'صباح الخير' : hour < 17 ? 'مساء الخير' : 'مساء النور';
  const initials = user?.name ? user.name.charAt(0).toUpperCase() : 'م';

  const getRecommendation = () => {
    if (!profile) return 'أكمل ملفك المالي للحصول على توصيات مخصصة.';
    const totalIncome = profile.salary + profile.extraIncome;
    const savingsRate = totalIncome > 0 ? Math.round((profile.savings / totalIncome) * 100) : 0;
    if (savingsRate < 10) return `يمكنك زيادة ادخارك بنسبة 18% إذا قمت بتعديل بعض قراراتك المالية في الترفيه.`;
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

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting */}
        <Text style={styles.greeting}>{greeting}, {user?.name ?? 'مستخدم'}</Text>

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
          <TouchableOpacity
            style={styles.createProfileCard}
            onPress={() => router.push('/profile')}
            activeOpacity={0.8}
          >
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
          </View>
          <Text style={styles.recText}>{getRecommendation()}</Text>
          <TouchableOpacity
            onPress={() => router.push('/assistant')}
            style={styles.recLink}
          >
            <Text style={styles.recLinkText}>عرض التفاصيل</Text>
            <Ionicons name="chevron-back" size={14} color="#00C853" />
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>إجراءات سريعة</Text>
        <View style={styles.actionsGrid}>
          <View style={styles.statsRow}>
            <QuickAction
              icon="chatbubble-ellipses-outline"
              label="اسأل حصيف"
              color="#00C853"
              onPress={async () => {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/assistant');
              }}
            />
            <QuickAction
              icon="add-circle-outline"
              label={'تحليل قرار\nجديد'}
              color="#4A90E2"
              onPress={async () => {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/decisions');
              }}
            />
          </View>
          <View style={styles.statsRow}>
            <QuickAction
              icon="document-text-outline"
              label="تحليل عقد"
              color="#FF8C42"
              onPress={async () => {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/decisions');
              }}
            />
            <QuickAction
              icon="analytics-outline"
              label={'محاكاة\nالمستقبل'}
              color="#9B59B6"
              onPress={async () => {
                await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                router.push('/simulation');
              }}
            />
          </View>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: '#1E3050',
  },
  avatar: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#00C85330', borderWidth: 1, borderColor: '#00C85360',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#00C853', fontSize: 16, fontFamily: 'Inter_700Bold' },
  appName: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16 },
  greeting: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 24 },
  scoreSection: { alignItems: 'center', marginBottom: 28 },
  statsGrid: { marginBottom: 20 },
  statsRow: { flexDirection: 'row', marginBottom: 0 },
  createProfileCard: {
    backgroundColor: '#152038', borderRadius: 18, padding: 24, marginBottom: 20,
    alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#00C85330', borderStyle: 'dashed',
  },
  createProfileText: { fontSize: 17, color: '#FFFFFF', fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  createProfileSub: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'center' },
  recCard: {
    backgroundColor: '#152038', borderRadius: 18, padding: 18, marginBottom: 24,
    borderWidth: 1, borderColor: '#1E3050',
  },
  recHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, justifyContent: 'flex-end' },
  recIconBox: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center',
  },
  recTitle: { fontSize: 17, color: '#FFFFFF', fontFamily: 'Inter_700Bold' },
  recText: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 22 },
  recLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 10, gap: 4 },
  recLinkText: { fontSize: 13, color: '#00C853', fontFamily: 'Inter_600SemiBold' },
  sectionTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 12 },
  actionsGrid: {},
});
