import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext, AnalysisResult, Profile } from '@/context/AppContext';
import { analyzeDecisionAI } from '@/services/ai.service';
import * as Haptics from 'expo-haptics';

// ─── Analysis Engine ──────────────────────────────────────────────────────────

function analyzeDecision(
  { amount, downPayment, monthlyInstallment }: {
    amount: number; downPayment: number; monthlyInstallment: number;
  },
  profile: Profile | null,
): AnalysisResult {
  if (!profile) {
    return {
      riskLevel: 'medium',
      aiSummary: 'يرجى إكمال ملفك المالي أولاً للحصول على تحليل دقيق.',
      monthlyFlow: 0, savingsRate: -13, goalAchievementMonths: 50,
      debtRatio: 35, positives: ['تلبية احتياج حالي ضروري'],
      risks: ['بيانات مالية غير مكتملة'],
      recommendations: [
        { text: 'أكمل ملفك المالي أولاً', icon: 'person-outline' },
        { text: 'اختيار خيار أقل تكلفة', icon: 'pricetag-outline' },
      ],
    };
  }
  const income = profile.salary + profile.extraIncome;
  const newCommitments = profile.commitments + monthlyInstallment;
  const monthlyFlow = income - profile.expenses - newCommitments;
  const debtRatio = income > 0 ? Math.round((newCommitments / income) * 100) : 35;
  const newSavings = Math.max(0, monthlyFlow * 0.25);
  const prevSavingsRate = income > 0 ? Math.round((profile.savings / income) * 100) : 10;
  const newSavingsRate = income > 0 ? Math.round((newSavings / income) * 100) : 0;
  const savingsRate = newSavingsRate - prevSavingsRate;

  const riskLevel: 'low' | 'medium' | 'high' =
    debtRatio > 40 || monthlyFlow < 0 ? 'high' : debtRatio > 25 ? 'medium' : 'low';

  const goalNet = amount - downPayment;
  const goalAchievementMonths = newSavings > 0 ? Math.ceil(goalNet / newSavings) : 50;

  const riskText = riskLevel === 'high' ? 'مرتفعة' : riskLevel === 'medium' ? 'متوسطة' : 'منخفضة';
  const goal = profile.goal === 'house' ? 'شراء المنزل' : profile.goal === 'car' ? 'شراء السيارة' : 'الهدف المالي';
  const aiSummary = `بناءً على بياناتك الحالية، سيؤثر هذا القرار على معدل الادخار وتحقيق هدف ${goal}. درجة المخاطرة ${riskText} — ${monthlyFlow > 0 ? `ويبقى هامش مالي ${Math.round(monthlyFlow).toLocaleString()} ريال شهرياً.` : 'والتدفق النقدي سيكون سلبياً.'}`;

  const positives: string[] = [];
  const risks: string[] = [];
  const recommendations: { text: string; icon: string }[] = [];

  if (monthlyFlow > 0) positives.push('تلبية احتياج حالي ضروري');
  if (debtRatio < 30) positives.push('نسبة الدين في المعدل المقبول');
  if (downPayment > 0) positives.push('زيادة القيمة الصافية للأصول');
  if (positives.length === 0) positives.push('القرار يلبي هدفاً واضحاً');

  if (monthlyFlow < 1000) risks.push('انخفاض السيولة الظاهرة');
  if (debtRatio > 30) risks.push('ارتفاع نسبة الاستقطاع');
  if (downPayment < amount * 0.2 && amount > 0) risks.push('الدفعة الأولى أقل من الموصى به (20%)');
  if (risks.length === 0) risks.push('مراقبة نسبة الإنفاق الشهري');

  recommendations.push({ text: 'زيادة الدفعة الأولى بنسبة 10%', icon: 'card-outline' });
  if (goalAchievementMonths > 36) recommendations.push({ text: 'تأجيل الشراء 3 أشهر', icon: 'time-outline' });
  recommendations.push({ text: 'اختيار خيار أقل تكلفة', icon: 'pricetag-outline' });

  return { riskLevel, aiSummary, monthlyFlow, savingsRate, goalAchievementMonths, debtRatio, positives, risks, recommendations };
}

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function DecisionFormScreen() {
  const { type, typeName } = useLocalSearchParams<{ type: string; typeName: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { profile, setCurrentDecision, setCurrentAnalysis, saveDecision } = useAppContext();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [monthlyInstallment, setMonthlyInstallment] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!amount.trim()) {
      Alert.alert('تنبيه', 'يرجى إدخال المبلغ الإجمالي');
      return;
    }
    setLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const decisionData = {
        type: type ?? 'other',
        typeName: typeName ?? 'قرار مالي',
        title: title || typeName || 'قرار مالي',
        amount: parseFloat(amount) || 0,
        downPayment: parseFloat(downPayment) || 0,
        monthlyInstallment: parseFloat(monthlyInstallment) || 0,
        expectedOutcome,
      };

      // Gemini-powered analysis via API server; local engine as fallback
      let analysis: AnalysisResult;
      try {
        analysis = await analyzeDecisionAI(decisionData, profile);
      } catch {
        analysis = analyzeDecision(decisionData, profile);
      }

      // Save to local context (for immediate result/simulation navigation)
      setCurrentDecision(decisionData);
      setCurrentAnalysis(analysis);

      // Persist to Firestore in the background
      saveDecision(decisionData, analysis).catch(() => {});

      router.push('/decision-result');
    } catch (err) {
      Alert.alert('خطأ', 'حدث خطأ أثناء التحليل، حاول مرة أخرى');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-forward" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>تحليل القرار</Text>
          <Text style={styles.headerSub}>دع الذكاء الاصطناعي يساعدك في تقييم جدوى قرارك المالي</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.typeBadge}>
          <Text style={styles.typeBadgeText}>{typeName ?? 'قرار مالي'}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>عنوان القرار</Text>
          <View style={styles.inputCard}>
            <Ionicons name="create-outline" size={18} color="#4A6080" />
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder={`مثال: ${typeName ?? 'قرار مالي'} جديد`}
              placeholderTextColor="#4A6080"
              textAlign="right"
              editable={!loading}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>المعطيات المالية</Text>
          <Text style={styles.fieldLabel}>المبلغ الإجمالي</Text>
          <View style={styles.inputCard}>
            <Text style={styles.sarText}>ر.س</Text>
            <TextInput
              style={styles.input}
              value={amount}
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor="#4A6080"
              keyboardType="numeric"
              textAlign="right"
              editable={!loading}
            />
            <Ionicons name="cash-outline" size={18} color="#4A6080" />
          </View>
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>القسط الشهري</Text>
              <View style={[styles.inputCard, { marginBottom: 0 }]}>
                <Ionicons name="calendar-outline" size={16} color="#4A6080" />
                <TextInput
                  style={styles.input}
                  value={monthlyInstallment}
                  onChangeText={setMonthlyInstallment}
                  placeholder="اختياري"
                  placeholderTextColor="#4A6080"
                  keyboardType="numeric"
                  textAlign="right"
                  editable={!loading}
                />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>الدفعة الأولى</Text>
              <View style={[styles.inputCard, { marginBottom: 0 }]}>
                <Ionicons name="wallet-outline" size={16} color="#4A6080" />
                <TextInput
                  style={styles.input}
                  value={downPayment}
                  onChangeText={setDownPayment}
                  placeholder="اختياري"
                  placeholderTextColor="#4A6080"
                  keyboardType="numeric"
                  textAlign="right"
                  editable={!loading}
                />
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>النتائج المرجوة</Text>
          <View style={[styles.inputCard, { alignItems: 'flex-start', paddingVertical: 14 }]}>
            <TextInput
              style={[styles.input, { minHeight: 80 }]}
              value={expectedOutcome}
              onChangeText={setExpectedOutcome}
              placeholder="ما الذي تأمل تحقيقه؟"
              placeholderTextColor="#4A6080"
              textAlign="right"
              multiline
              numberOfLines={3}
              editable={!loading}
            />
          </View>
          <View style={styles.hintRow}>
            <Ionicons name="information-circle-outline" size={14} color="#4A6080" />
            <Text style={styles.hint}>سيقوم حصيف بمقارنة هذه الأهداف مع وضعك المالي الحالي.</Text>
          </View>
        </View>

        {!profile && (
          <View style={styles.noProfileWarning}>
            <Ionicons name="warning-outline" size={18} color="#FF8C42" />
            <Text style={styles.noProfileText}>
              لم يُنشأ ملفك المالي — أكمله من تبويب "الملف" للحصول على تحليل أدق.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.analyzeBtn, loading && { opacity: 0.7 }]}
          onPress={handleAnalyze}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <>
              <ActivityIndicator color="#000" size="small" />
              <Text style={styles.analyzeBtnText}>جاري التحليل...</Text>
            </>
          ) : (
            <>
              <Ionicons name="analytics" size={20} color="#000" />
              <Text style={styles.analyzeBtnText}>ابدأ التحليل</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: { paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#1E3050' },
  headerCenter: { marginTop: 8 },
  headerTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  headerSub: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  content: { padding: 20 },
  typeBadge: {
    backgroundColor: '#00C85320', borderWidth: 1, borderColor: '#00C85440',
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, alignSelf: 'flex-end', marginBottom: 20,
  },
  typeBadgeText: { color: '#00C853', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 12 },
  fieldLabel: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium', textAlign: 'right', marginBottom: 8 },
  inputCard: {
    backgroundColor: '#152038', borderRadius: 14, borderWidth: 1, borderColor: '#1E3050',
    padding: 16, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12,
  },
  input: { flex: 1, color: '#FFFFFF', fontSize: 16, fontFamily: 'Inter_400Regular', textAlign: 'right', paddingVertical: 0 },
  sarText: { color: '#4A6080', fontSize: 13 },
  twoCol: { flexDirection: 'row', gap: 10 },
  hintRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, justifyContent: 'flex-end', marginTop: 8 },
  hint: { fontSize: 12, color: '#4A6080', fontFamily: 'Inter_400Regular', textAlign: 'right', flex: 1 },
  noProfileWarning: {
    backgroundColor: '#FF8C4215', borderRadius: 12, padding: 14, flexDirection: 'row',
    alignItems: 'flex-start', gap: 10, marginBottom: 16, borderWidth: 1, borderColor: '#FF8C4230',
  },
  noProfileText: { flex: 1, color: '#FF8C42', fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 20 },
  analyzeBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 18,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 8,
  },
  analyzeBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
});
