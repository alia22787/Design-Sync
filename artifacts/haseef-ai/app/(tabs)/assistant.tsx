import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  FlatList, Platform, KeyboardAvoidingView, Alert, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppContext, Profile } from '@/context/AppContext';
import {
  saveChatMessage,
  subscribeToChatMessages,
  clearChatHistory,
  StoredMessage,
} from '@/services/firestore.service';
import { streamChat, ChatHistoryMessage } from '@/services/ai.service';

const QUICK_REPLIES = ['حلل مصاريفي', 'توقعات الادخار', 'نصيحة استثمارية'];

function getAIResponse(msg: string, profile: Profile | null): string {
  const m = msg.toLowerCase();
  const income = profile ? profile.salary + profile.extraIncome : 0;

  if (m.includes('مرحب') || m.includes('هلا') || m.includes('السلام') || m.includes('كيف'))
    return 'مرحباً! أنا حصيف، مستشارك المالي الذكي. يمكنني مساعدتك في تحليل قراراتك المالية أو تقديم توصيات مخصصة. كيف يمكنني خدمتك اليوم؟';

  if (m.includes('حلل مصاريفي') || m.includes('مصاريف') || m.includes('مصروف')) {
    if (profile && income > 0) {
      const expenseRatio = Math.round((profile.expenses / income) * 100);
      return `بناءً على ملفك المالي، نسبة مصروفاتك ${expenseRatio}% من دخلك. ${expenseRatio > 70 ? 'هذه النسبة مرتفعة — أنصحك بمراجعة بنود الإنفاق.' : 'النسبة معقولة، ولكن دائماً يوجد مجال للتحسين.'} هل تريد خطة لتحسين إدارة مصروفاتك؟`;
    }
    return 'لتحليل مصروفاتك بدقة، أنصح بتتبعها لشهر كامل وتصنيفها: ضروريات (50%)، ادخار (20%)، رغبات (30%). هل تريد مساعدة في وضع ميزانية مخصصة؟';
  }

  if (m.includes('توقعات الادخار') || m.includes('ادخار') || m.includes('توفير')) {
    if (profile && income > 0) {
      const rate = Math.round((profile.savings / income) * 100);
      const target = Math.round(income * 0.25);
      return `نسبة ادخارك الحالية ${rate}% من دخلك (${profile.savings.toLocaleString()} ريال). الهدف المثالي 25% أي ${target.toLocaleString()} ريال. ${rate < 20 ? 'يمكنك رفع هذه النسبة بتقليل الإنفاق على الترفيه والاشتراكات.' : 'أنت تسير بشكل ممتاز!'}`;
    }
    return 'الهدف الذهبي للادخار هو قاعدة 50/30/20: 50% للضروريات، 30% للرغبات، 20% للادخار والاستثمار. هل تريد وضع خطة ادخار مخصصة؟';
  }

  if (m.includes('نصيحة استثمارية') || m.includes('استثمار') || m.includes('أسهم') || m.includes('صندوق')) {
    if (profile && income > 0) {
      const cashFlow = income - profile.expenses - profile.commitments - profile.savings;
      if (cashFlow > 500)
        return `لديك طاقة استثمارية ${Math.round(cashFlow).toLocaleString()} ريال شهرياً. أنصح بتنويع المحفظة: 40% صناديق استثمار متوازنة، 30% أسهم محلية، 20% أسهم دولية، 10% ذهب.`;
    }
    return 'قبل الاستثمار: صندوق طوارئ يغطي 6 أشهر من نفقاتك، ثم ابدأ بصناديق الاستثمار المتوازنة لتقليل المخاطر.';
  }

  if (m.includes('سيارة'))
    return profile && income > 0
      ? `بناءً على دخلك (${income.toLocaleString()} ريال)، الحد الأقصى للقسط الشهري للسيارة هو ${Math.round(income * 0.15).toLocaleString()} ريال. أنصح بدفعة أولى 20% على الأقل.`
      : 'القاعدة: قسط السيارة لا يتجاوز 15% من دخلك الشهري، والدفعة الأولى 20% كحد أدنى.';

  if (m.includes('منزل') || m.includes('بيت') || m.includes('عقار') || m.includes('شقة'))
    return profile && income > 0
      ? `بناءً على دخلك، القسط العقاري لا يتجاوز ${Math.round(income * 0.3).toLocaleString()} ريال شهرياً (30%). يمكنك الحصول على تمويل تقريبي حتى ${Math.round(income * 0.3 * 12 * 25).toLocaleString()} ريال.`
      : 'القسط العقاري المناسب لا يتجاوز 28-30% من دخلك الشهري. الدفعة الأولى المثالية 20% أو أكثر.';

  if (m.includes('دين') || m.includes('قرض') || m.includes('التزام'))
    return profile && income > 0
      ? `إجمالي التزاماتك ${profile.commitments.toLocaleString()} ريال (${Math.round((profile.commitments / income) * 100)}% من دخلك). الحد الأمن 35-40%. ${profile.commitments / income > 0.4 ? 'وضعك يحتاج مراجعة.' : 'وضعك مقبول.'}`
      : 'الحد الأمن للديون والالتزامات هو 35-40% من دخلك الشهري.';

  if (m.includes('تقاعد') || m.includes('مستقبل'))
    return profile
      ? `لديك ${Math.max(5, 60 - profile.age)} سنة للتقاعد. يمكنك استخدام أداة المحاكاة لرؤية توقعات مدخراتك على المدى البعيد.`
      : 'التخطيط للتقاعد يجب أن يبدأ مبكراً. قاعدة 4%: وفّر ما يعادل 25 ضعف نفقاتك السنوية.';

  const defaults = [
    'سؤال مهم! يمكنني تقديم تحليل تفصيلي. هل تريد استخدام أداة "القرارات" لإجراء تحليل شامل؟',
    'يمكنني مساعدتك. هل يمكنك إعطائي تفاصيل أكثر حتى أقدم توصية دقيقة ومخصصة لوضعك؟',
    'موضوع مهم يستحق التحليل. بناءً على بياناتك المالية، سأقدم لك أفضل التوصيات.',
  ];
  return defaults[Math.floor(Math.random() * defaults.length)];
}

const mkTime = () => {
  const d = new Date();
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
};

export default function AssistantScreen() {
  const { profile, firebaseUser } = useAppContext();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [messages, setMessages] = useState<StoredMessage[]>([]);

  // Real-time chat listener
  useEffect(() => {
    if (!firebaseUser) { setLoadingHistory(false); return; }
    const unsub = subscribeToChatMessages(firebaseUser.uid, (msgs) => {
      setMessages(msgs);
      setLoadingHistory(false);
    });
    return unsub;
  }, [firebaseUser]);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !firebaseUser || isTyping) return;
    setInput('');
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Save user message to Firestore
    await saveChatMessage(firebaseUser.uid, trimmed, true).catch(() => {});

    setIsTyping(true);
    setStreamingText('');

    // Build conversation history (messages are newest-first) + the new message.
    // Dedupe: a fast Firestore snapshot may already include the message we just saved.
    const prior = messages
      .slice(0, 30)
      .reverse()
      .map(m => ({ role: m.isUser ? ('user' as const) : ('assistant' as const), content: m.text }));
    const last = prior[prior.length - 1];
    if (last?.role === 'user' && last.content === trimmed) prior.pop();
    const history: ChatHistoryMessage[] = [...prior, { role: 'user' as const, content: trimmed }];

    let resp: string;
    try {
      resp = await streamChat(history, profile, chunk => {
        setStreamingText(prev => prev + chunk);
      });
    } catch {
      // Fallback to local rule-based response if the AI service is unreachable
      resp = getAIResponse(trimmed, profile);
    }

    setIsTyping(false);
    setStreamingText('');
    // Save AI response to Firestore
    await saveChatMessage(firebaseUser.uid, resp, false).catch(() => {});
  }, [profile, firebaseUser, messages, isTyping]);

  const handleClear = () => {
    if (!firebaseUser) return;
    if (Platform.OS === 'web') {
      // Alert.alert with buttons is a no-op on web — use the browser confirm dialog
      if (typeof window !== 'undefined' && window.confirm('هل تريد حذف تاريخ المحادثة كاملاً؟')) {
        clearChatHistory(firebaseUser.uid).catch(() => {});
      }
      return;
    }
    Alert.alert('مسح المحادثة', 'هل تريد حذف تاريخ المحادثة كاملاً؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'مسح', style: 'destructive',
        onPress: () => clearChatHistory(firebaseUser.uid).catch(() => {}),
      },
    ]);
  };

  // Convert StoredMessage to display format (messages already newest-first from Firestore query)
  const displayMessages = messages.map(m => ({
    id: m.id,
    text: m.text,
    isUser: m.isUser,
    timestamp: m.timestamp.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit', hour12: false }),
  }));

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 8 }]}>
        {messages.length > 0 && (
          <TouchableOpacity onPress={handleClear} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="trash-outline" size={20} color="#FF4444" />
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }} />
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>اسأل حصيف</Text>
          <Text style={styles.headerSub}>حصيف متصل</Text>
        </View>
        <View style={styles.botIcon}>
          <Ionicons name="hardware-chip-outline" size={22} color="#00C853" />
        </View>
      </View>

      {/* Messages */}
      {loadingHistory ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color="#00C853" />
          <Text style={styles.loadingText}>جاري تحميل المحادثة...</Text>
        </View>
      ) : (
        <FlatList
          data={displayMessages}
          inverted
          keyExtractor={item => item.id}
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={isTyping ? (
            <View style={[styles.bubble, styles.botBubble]}>
              <View style={styles.botAvatar}>
                <Ionicons name="sparkles" size={12} color="#00C853" />
              </View>
              <View style={styles.bubbleContent}>
                {streamingText ? (
                  <Text style={styles.bubbleText}>{streamingText}</Text>
                ) : (
                  <Text style={styles.typingDots}>يكتب...</Text>
                )}
              </View>
            </View>
          ) : null}
          ListFooterComponent={
            displayMessages.length === 0 ? (
              <View style={styles.emptyChat}>
                <View style={styles.emptyChatIcon}>
                  <Ionicons name="sparkles" size={32} color="#00C853" />
                </View>
                <Text style={styles.emptyChatTitle}>ابدأ محادثتك مع حصيف</Text>
                <Text style={styles.emptyChatSub}>استفسر عن أي موضوع مالي وسأجيبك بتوصية مخصصة لوضعك</Text>
              </View>
            ) : null
          }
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
      )}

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
  },
  headerInfo: { alignItems: 'flex-end' },
  headerTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#FFFFFF' },
  headerSub: { fontSize: 12, color: '#00C853', fontFamily: 'Inter_400Regular' },
  botIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center' },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: '#8B9BB4', fontSize: 14, fontFamily: 'Inter_400Regular' },
  messageList: { padding: 16, paddingBottom: 4 },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 32, gap: 12 },
  emptyChatIcon: { width: 72, height: 72, borderRadius: 20, backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center' },
  emptyChatTitle: { fontSize: 18, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'center' },
  emptyChatSub: { fontSize: 14, color: '#8B9BB4', textAlign: 'center', lineHeight: 22 },
  bubble: { flexDirection: 'row', marginBottom: 14, gap: 8 },
  botBubble: { justifyContent: 'flex-end', alignItems: 'flex-start' },
  userBubble: { justifyContent: 'flex-start', flexDirection: 'row-reverse' },
  botAvatar: { width: 26, height: 26, borderRadius: 8, backgroundColor: '#00C85320', alignItems: 'center', justifyContent: 'center', marginTop: 4, flexShrink: 0 },
  bubbleContent: { maxWidth: '78%' },
  bubbleText: { backgroundColor: '#152038', color: '#FFFFFF', fontSize: 14, fontFamily: 'Inter_400Regular', padding: 14, borderRadius: 16, textAlign: 'right', lineHeight: 22, borderTopRightRadius: 4 },
  userBubbleText: { backgroundColor: '#00C853', color: '#000', borderTopRightRadius: 16, borderTopLeftRadius: 4, textAlign: 'right' },
  bubbleTime: { fontSize: 11, color: '#4A6080', marginTop: 4, textAlign: 'right', paddingHorizontal: 4 },
  typingDots: { color: '#8B9BB4', fontSize: 14, padding: 14 },
  quickRow: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' },
  chip: { backgroundColor: '#152038', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: '#1E3050' },
  chipText: { color: '#00C853', fontSize: 13, fontFamily: 'Inter_500Medium' },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#1E3050', gap: 10, backgroundColor: '#0B1426' },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#00C853', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  textInput: { flex: 1, backgroundColor: '#152038', borderRadius: 22, paddingHorizontal: 18, paddingVertical: 12, color: '#FFFFFF', fontSize: 15, maxHeight: 120, borderWidth: 1, borderColor: '#1E3050', textAlign: 'right' },
});
