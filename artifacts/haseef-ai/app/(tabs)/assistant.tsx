import React, { useState, useRef, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, Platform, KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';
import { Profile } from '@/context/AppContext';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: string;
}

const QUICK_REPLIES = ['حلل مصاريفي', 'توقعات الادخار', 'نصيحة استثمارية'];

function getAIResponse(msg: string, profile: Profile | null): string {
  const m = msg.toLowerCase();
  const income = profile ? profile.salary + profile.extraIncome : 0;

  if (m.includes('مرحب') || m.includes('هلا') || m.includes('السلام') || m.includes('كيف'))
    return 'مرحباً! أنا حصيف، مستشارك المالي الذكي. يمكنني مساعدتك في تحليل قراراتك المالية أو تقديم توصيات مخصصة. كيف يمكنني خدمتك اليوم؟';

  if (m.includes('حلل مصاريفي') || m.includes('مصاريف') || m.includes('مصروف')) {
    if (profile && income > 0) {
      const expenseRatio = Math.round((profile.expenses / income) * 100);
      return `بناءً على ملفك المالي، نسبة مصروفاتك ${expenseRatio}% من دخلك. ${expenseRatio > 70 ? 'هذه النسبة مرتفعة — أنصحك بمراجعة بنود الإنفاق وتحديد ما يمكن تقليصه.' : 'النسبة معقولة، ولكن دائماً يوجد مجال للتحسين.'} هل تريد خطة لتحسين إدارة مصروفاتك؟`;
    }
    return 'لتحليل مصروفاتك بدقة، أنصح بتتبعها لشهر كامل وتصنيفها: ضروريات (50%)، ادخار (20%)، رغبات (30%). هل تريد مساعدة في وضع ميزانية مخصصة؟';
  }

  if (m.includes('توقعات الادخار') || m.includes('ادخار') || m.includes('توفير')) {
    if (profile && income > 0) {
      const rate = Math.round((profile.savings / income) * 100);
      const target = Math.round(income * 0.25);
      return `نسبة ادخارك الحالية ${rate}% من دخلك (${profile.savings.toLocaleString()} ريال). الهدف المثالي 25% أي ${target.toLocaleString()} ريال شهرياً. ${rate < 20 ? 'يمكنك رفع هذه النسبة بتقليل الإنفاق على الترفيه والاشتراكات.' : 'أنت تسير بشكل ممتاز في مسار الادخار!'}`;
    }
    return 'الهدف الذهبي للادخار هو قاعدة 50/30/20: 50% للضروريات، 30% للرغبات، 20% للادخار والاستثمار. هل تريد وضع خطة ادخار مخصصة لك؟';
  }

  if (m.includes('نصيحة استثمارية') || m.includes('استثمار') || m.includes('أسهم') || m.includes('صندوق')) {
    if (profile && income > 0) {
      const cashFlow = income - profile.expenses - profile.commitments - profile.savings;
      if (cashFlow > 500) {
        return `لديك طاقة استثمارية ${Math.round(cashFlow).toLocaleString()} ريال شهرياً. أنصح بتنويع المحفظة: 40% صناديق استثمار متوازنة، 30% أسهم محلية، 20% أسهم دولية، 10% ذهب. هل تريد تحليلاً أعمق؟`;
      }
    }
    return 'قبل الاستثمار، تأكد أن لديك: صندوق طوارئ (3-6 أشهر نفقات)، لا ديون ذات فوائد مرتفعة. ثم ابدأ بصناديق الاستثمار المتوازنة لتقليل المخاطر. هل تريد تفاصيل أكثر؟';
  }

  if (m.includes('سيارة'))
    return profile && income > 0
      ? `بناءً على دخلك (${income.toLocaleString()} ريال)، الحد الأقصى للقسط الشهري للسيارة هو ${Math.round(income * 0.15).toLocaleString()} ريال (15% من الدخل). أنصح بدفعة أولى لا تقل عن 20% لتقليل الفوائد.`
      : 'القاعدة: قسط السيارة لا يتجاوز 15% من دخلك الشهري، والدفعة الأولى 20% كحد أدنى. هل تريد تحليل قرار الشراء بالتفصيل؟';

  if (m.includes('منزل') || m.includes('بيت') || m.includes('عقار') || m.includes('شقة'))
    return profile && income > 0
      ? `بناءً على دخلك، القسط العقاري لا يتجاوز ${Math.round(income * 0.3).toLocaleString()} ريال شهرياً (30%). يمكنك الحصول على قرض تقريبي حتى ${Math.round(income * 0.3 * 12 * 25).toLocaleString()} ريال لمدة 25 سنة.`
      : 'القسط العقاري المناسب لا يتجاوز 28-30% من دخلك الشهري. الدفعة الأولى المثالية 20% أو أكثر. هل تريد حساب قدرتك الشرائية؟';

  if (m.includes('دين') || m.includes('قرض') || m.includes('التزام'))
    return profile && income > 0
      ? `إجمالي التزاماتك الشهرية ${profile.commitments.toLocaleString()} ريال (${Math.round((profile.commitments / income) * 100)}% من دخلك). الحد الأمن هو 35-40%. ${profile.commitments / income > 0.4 ? 'وضعك يحتاج مراجعة — فكر في سداد الديون ذات الفوائد المرتفعة أولاً.' : 'وضعك مقبول.'}` : 'الحد الأمن للديون والالتزامات هو 35-40% من دخلك الشهري. إذا تجاوزت هذه النسبة، أنصح بخطة لتسريع السداد.';

  const defaults = [
    'سؤال مهم! بناءً على وضعك المالي، يمكنني تقديم تحليل تفصيلي. هل تريد استخدام أداة "القرارات" لإجراء تحليل شامل؟',
    'يمكنني مساعدتك في هذا الموضوع. هل يمكنك إعطائي تفاصيل أكثر حتى أقدم لك توصية دقيقة ومخصصة لوضعك؟',
    'موضوع مهم يستحق التحليل. بناءً على بياناتك المالية، سأقدم لك أفضل التوصيات. هل تريد الاستفاضة في هذا الموضوع؟',
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

const mkId = () => Date.now().toString() + Math.random().toString(36).substring(2, 7);
const mkTime = () => {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
};

export default function AssistantScreen() {
  const { profile } = useAppContext();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;
  const inputRef = useRef<TextInput>(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: mkId(),
      text: 'مرحباً! أنا حصيف، مستشارك المالي الذكي. يمكنني مساعدتك في تحليل قراراتك المالية أو تقديم توصية استثمارية مخصصة.',
      isUser: false,
      timestamp: mkTime(),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setInput('');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const userMsg: Message = { id: mkId(), text: trimmed, isUser: true, timestamp: mkTime() };
    setMessages(prev => [userMsg, ...prev]);

    setIsTyping(true);
    await new Promise(r => setTimeout(r, 900 + Math.random() * 600));
    setIsTyping(false);

    const resp = getAIResponse(trimmed, profile);
    const botMsg: Message = { id: mkId(), text: resp, isUser: false, timestamp: mkTime() };
    setMessages(prev => [botMsg, ...prev]);
  }, [profile]);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        <View style={styles.statusDot} />
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>اسأل حصيف</Text>
          <Text style={styles.headerSub}>حصيف متصل</Text>
        </View>
        <View style={styles.botIcon}>
          <Ionicons name="hardware-chip-outline" size={22} color="#00C853" />
        </View>
      </View>

      {/* Messages */}
      <FlatList
        data={messages}
        inverted
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={isTyping ? (
          <View style={[styles.bubble, styles.botBubble]}>
            <Text style={styles.typingDots}>يكتب...</Text>
          </View>
        ) : null}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.isUser ? styles.userBubble : styles.botBubble]}>
            {!item.isUser && (
              <View style={styles.botAvatar}>
                <Ionicons name="sparkles" size={12} color="#00C853" />
              </View>
            )}
            <View style={styles.bubbleContent}>
              <Text style={[styles.bubbleText, item.isUser && styles.userBubbleText]}>
                {item.text}
              </Text>
              <Text style={[styles.bubbleTime, item.isUser && { color: '#00000050' }]}>
                {item.timestamp}
              </Text>
            </View>
          </View>
        )}
      />

      {/* Quick Replies */}
      <View style={styles.quickRow}>
        {QUICK_REPLIES.map(r => (
          <TouchableOpacity key={r} style={styles.chip} onPress={() => sendMessage(r)} activeOpacity={0.8}>
            <Text style={styles.chipText}>{r}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Input */}
      <View style={[styles.inputBar, { paddingBottom: bottomPad + 8 }]}>
        <TouchableOpacity
          style={[styles.sendBtn, !input.trim() && { opacity: 0.5 }]}
          onPress={() => sendMessage(input)}
          disabled={!input.trim()}
        >
          <Ionicons name="arrow-back" size={20} color="#000" />
        </TouchableOpacity>
        <TextInput
          ref={inputRef}
          style={styles.textInput}
          value={input}
          onChangeText={setInput}
          placeholder="اسأل حصيف..."
          placeholderTextColor="#4A6080"
          textAlign="right"
          multiline
          onSubmitEditing={() => sendMessage(input)}
          returnKeyType="send"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 14,
    borderBottomWidth: 1, borderBottomColor: '#1E3050', gap: 12,
    justifyContent: 'flex-end',
  },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00C853', marginLeft: 'auto' },
  headerInfo: { alignItems: 'flex-end' },
  headerTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  headerSub: { fontSize: 12, color: '#00C853', fontFamily: 'Inter_400Regular' },
  botIcon: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center',
  },
  messageList: { padding: 16, paddingBottom: 4 },
  bubble: { flexDirection: 'row', marginBottom: 14, gap: 8 },
  botBubble: { justifyContent: 'flex-end', alignItems: 'flex-start' },
  userBubble: { justifyContent: 'flex-start', flexDirection: 'row-reverse' },
  botAvatar: {
    width: 26, height: 26, borderRadius: 8, backgroundColor: '#00C85320',
    alignItems: 'center', justifyContent: 'center', marginTop: 4, flexShrink: 0,
  },
  bubbleContent: { maxWidth: '78%' },
  bubbleText: {
    backgroundColor: '#152038', color: '#FFFFFF', fontSize: 14,
    fontFamily: 'Inter_400Regular', padding: 14, borderRadius: 16,
    textAlign: 'right', lineHeight: 22,
    borderTopRightRadius: 4,
  },
  userBubbleText: {
    backgroundColor: '#00C853', color: '#000',
    borderTopRightRadius: 16, borderTopLeftRadius: 4,
    textAlign: 'right',
  },
  bubbleTime: { fontSize: 11, color: '#4A6080', marginTop: 4, textAlign: 'right', paddingHorizontal: 4 },
  typingDots: { color: '#8B9BB4', fontSize: 14, padding: 14 },
  quickRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' },
  chip: {
    backgroundColor: '#152038', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: '#1E3050',
  },
  chipText: { color: '#00C853', fontSize: 13, fontFamily: 'Inter_500Medium' },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingTop: 10,
    borderTopWidth: 1, borderTopColor: '#1E3050', gap: 10, backgroundColor: '#0B1426',
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: '#00C853',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  textInput: {
    flex: 1, backgroundColor: '#152038', borderRadius: 22, paddingHorizontal: 18,
    paddingVertical: 12, color: '#FFFFFF', fontSize: 15, fontFamily: 'Inter_400Regular',
    maxHeight: 120, borderWidth: 1, borderColor: '#1E3050', textAlign: 'right',
  },
});
