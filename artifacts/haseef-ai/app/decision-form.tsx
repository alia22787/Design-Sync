import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Platform, Alert, ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext, AnalysisResult, Profile } from '@/context/AppContext';
import { analyzeDecisionAI } from '@/services/ai.service';
import { showAlert } from '@/utils/alert';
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

// ─── Reusable field (uniform 56px input row, matches profile screen) ──────────

function Field({ label, value, onChange, icon, disabled, required, suffix, placeholder = '0.00', grow, keyboardType = 'numeric' }: {
  label: string; value: string; onChange: (v: string) => void; icon: string;
  disabled?: boolean; required?: boolean; suffix?: string | null; placeholder?: string;
  grow?: boolean; keyboardType?: 'numeric' | 'default';
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[f.field, grow && f.fieldGrow]}>
      <View style={f.labelRow}>
        {required && <Text style={f.requiredMark}>*</Text>}
        <Text style={f.label}>{label}</Text>
      </View>
      <View style={[f.inputBox, focused && f.inputBoxFocused]}>
        {suffix ? <Text style={f.currency}>{suffix}</Text> : null}
        <TextInput
          style={f.input}
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#4A6080"
          keyboardType={keyboardType}
          textAlign="right"
          editable={!disabled}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
      <View style={f.iconBox} pointerEvents="none">
        <Ionicons name={icon as any} size={18} color={focused ? '#00C853' : '#4A6080'} />
      </View>
    </View>
  );
}

const f = StyleSheet.create({
  field: { marginBottom: 16 },
  fieldGrow: { flex: 1 },
  labelRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 4, marginBottom: 8 },
  label: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium', textAlign: 'right', letterSpacing: 0.2 },
  requiredMark: { color: '#00C853', fontSize: 13, fontFamily: 'Inter_700Bold' },
  inputBox: {
    height: 56, backgroundColor: '#152038', borderRadius: 14,
    borderWidth: 1, borderColor: '#1E3050',
    flexDirection: 'row', alignItems: 'center',
    paddingLeft: 14, paddingRight: 58, gap: 10,
  },
  inputBoxFocused: { borderColor: '#00C853', backgroundColor: '#16233D' },
  currency: { color: '#4A6080', fontSize: 13, fontFamily: 'Inter_400Regular' },
  input: { flex: 1, minWidth: 0, color: '#FFFFFF', fontSize: 17, fontFamily: 'Inter_600SemiBold', textAlign: 'right', paddingVertical: 0, height: '100%' },
  iconBox: {
    position: 'absolute', right: 11, bottom: 11,
    width: 34, height: 34, borderRadius: 10, backgroundColor: '#1E305060',
    alignItems: 'center', justifyContent: 'center',
  },
});

// ─── Section wrapper (title + icon + card) ────────────────────────────────────

function Section({ title, icon, children, subtitle }: {
  title: string; icon: string; children: React.ReactNode; subtitle?: string;
}) {
  return (
    <View style={sec.wrap}>
      <View style={sec.headerRow}>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text style={sec.title}>{title}</Text>
          {subtitle ? <Text style={sec.subtitle}>{subtitle}</Text> : null}
        </View>
        <View style={sec.iconBox}>
          <Ionicons name={icon as any} size={16} color="#00C853" />
        </View>
      </View>
      <View style={sec.card}>{children}</View>
    </View>
  );
}

const sec = StyleSheet.create({
  wrap: { marginBottom: 24 },
  headerRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, marginBottom: 12 },
  iconBox: { width: 30, height: 30, borderRadius: 9, backgroundColor: '#00C85318', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  subtitle: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 2 },
  card: {
    backgroundColor: '#0F1A30', borderRadius: 18, borderWidth: 1, borderColor: '#1E3050',
    padding: 16, paddingBottom: 0,
  },
});

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function DecisionFormScreen() {
  const { type, typeName } = useLocalSearchParams<{ type: string; typeName: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { profile, setCurrentDecision, setCurrentAnalysis, saveDecision } = useAppContext();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  // Responsive: two-column field rows on tablet/desktop, capped content width
  const isWide = width >= 700;

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [monthlyInstallment, setMonthlyInstallment] = useState('');
  const [expectedOutcome, setExpectedOutcome] = useState('');
  const [outcomeFocused, setOutcomeFocused] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!amount.trim()) {
      showAlert('تنبيه', 'يرجى إدخال المبلغ الإجمالي');
      return;
    }
    setLoading(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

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
      showAlert('خطأ', 'حدث خطأ أثناء التحليل، حاول مرة أخرى');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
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
        <View style={styles.inner}>
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{typeName ?? 'قرار مالي'}</Text>
          </View>

          <Section title="عنوان القرار" icon="create-outline" subtitle="اسم مختصر يميّز هذا القرار">
            <Field
              label="العنوان"
              value={title}
              onChange={setTitle}
              icon="create-outline"
              suffix={null}
              placeholder={`مثال: ${typeName ?? 'قرار مالي'} جديد`}
              keyboardType="default"
              disabled={loading}
            />
          </Section>

          <Section title="المعطيات المالية" icon="cash-outline" subtitle="تكلفة القرار وطريقة سداده">
            <Field
              label="المبلغ الإجمالي"
              value={amount}
              onChange={setAmount}
              icon="cash-outline"
              suffix="ريال"
              required
              disabled={loading}
            />
            <View style={isWide ? styles.rowWide : undefined}>
              <Field
                label="الدفعة الأولى"
                value={downPayment}
                onChange={setDownPayment}
                icon="wallet-outline"
                suffix="ريال"
                placeholder="اختياري"
                grow={isWide}
                disabled={loading}
              />
              <Field
                label="القسط الشهري"
                value={monthlyInstallment}
                onChange={setMonthlyInstallment}
                icon="calendar-outline"
                suffix="ريال"
                placeholder="اختياري"
                grow={isWide}
                disabled={loading}
              />
            </View>
          </Section>

          <Section title="النتائج المرجوة" icon="flag-outline" subtitle="ما الذي تأمل تحقيقه من هذا القرار؟">
            <View style={[styles.outcomeBox, outcomeFocused && styles.outcomeBoxFocused]}>
              <TextInput
                style={styles.outcomeInput}
                value={expectedOutcome}
                onChangeText={setExpectedOutcome}
                placeholder="ما الذي تأمل تحقيقه؟"
                placeholderTextColor="#4A6080"
                textAlign="right"
                multiline
                numberOfLines={3}
                editable={!loading}
                onFocus={() => setOutcomeFocused(true)}
                onBlur={() => setOutcomeFocused(false)}
              />
            </View>
            <View style={styles.hintRow}>
              <Ionicons name="information-circle-outline" size={14} color="#4A6080" />
              <Text style={styles.hint}>سيقوم حصيف بمقارنة هذه الأهداف مع وضعك المالي الحالي.</Text>
            </View>
          </Section>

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
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: { paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#1E3050' },
  backBtn: { alignSelf: 'flex-start', padding: 4, margin: -4 },
  headerCenter: { marginTop: 8 },
  headerTitle: { fontSize: 24, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  headerSub: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  content: { padding: 20 },
  inner: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  typeBadge: {
    backgroundColor: '#00C85320', borderWidth: 1, borderColor: '#00C85440',
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 6, alignSelf: 'flex-end', marginBottom: 20,
  },
  typeBadgeText: { color: '#00C853', fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  rowWide: { flexDirection: 'row-reverse', gap: 12 },
  outcomeBox: {
    backgroundColor: '#152038', borderRadius: 14, borderWidth: 1, borderColor: '#1E3050',
    padding: 14, marginBottom: 16,
  },
  outcomeBoxFocused: { borderColor: '#00C853', backgroundColor: '#16233D' },
  outcomeInput: {
    minHeight: 88, color: '#FFFFFF', fontSize: 16, fontFamily: 'Inter_400Regular',
    textAlign: 'right', textAlignVertical: 'top', paddingVertical: 0,
  },
  hintRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, justifyContent: 'flex-end', marginBottom: 16, marginTop: -6 },
  hint: { fontSize: 12, color: '#4A6080', fontFamily: 'Inter_400Regular', textAlign: 'right', flex: 1 },
  noProfileWarning: {
    backgroundColor: '#FF8C4215', borderRadius: 12, padding: 14, flexDirection: 'row',
    alignItems: 'flex-start', gap: 10, marginBottom: 16, borderWidth: 1, borderColor: '#FF8C4230',
  },
  noProfileText: { flex: 1, color: '#FF8C42', fontSize: 13, fontFamily: 'Inter_400Regular', textAlign: 'right', lineHeight: 20 },
  analyzeBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 18,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 8,
    width: '100%', maxWidth: 720, alignSelf: 'center',
  },
  analyzeBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
});
