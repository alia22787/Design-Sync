import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Platform, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext, Profile } from '@/context/AppContext';
import * as Haptics from 'expo-haptics';

const GOALS = [
  { key: 'house', label: 'منزل', icon: 'home-outline' },
  { key: 'car', label: 'سيارة', icon: 'car-outline' },
  { key: 'marriage', label: 'زواج', icon: 'heart-outline' },
  { key: 'investment', label: 'استثمار', icon: 'trending-up-outline' },
  { key: 'travel', label: 'سفر', icon: 'airplane-outline' },
  { key: 'emergency', label: 'طوارئ', icon: 'shield-outline' },
];

function NumField({ label, value, onChange, icon }: {
  label: string; value: string; onChange: (v: string) => void; icon: string;
}) {
  return (
    <View style={f.card}>
      <Text style={f.label}>{label}</Text>
      <View style={f.row}>
        <Text style={f.currency}>ريال</Text>
        <TextInput
          style={f.input}
          value={value}
          onChangeText={onChange}
          placeholder="0.00"
          placeholderTextColor="#4A6080"
          keyboardType="numeric"
          textAlign="right"
        />
        <Ionicons name={icon as any} size={18} color="#4A6080" />
      </View>
    </View>
  );
}

const f = StyleSheet.create({
  card: { backgroundColor: '#152038', borderRadius: 14, borderWidth: 1, borderColor: '#1E3050', padding: 16, marginBottom: 12 },
  label: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium', textAlign: 'right', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  currency: { color: '#4A6080', fontSize: 14, fontFamily: 'Inter_400Regular' },
  input: { flex: 1, color: '#FFFFFF', fontSize: 18, fontFamily: 'Inter_700Bold', textAlign: 'right', paddingVertical: 0 },
});

export default function ProfileScreen() {
  const { profile, updateProfile, user, logout } = useAppContext();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  const [salary, setSalary] = useState(profile?.salary?.toString() ?? '');
  const [extraIncome, setExtraIncome] = useState(profile?.extraIncome?.toString() ?? '');
  const [expenses, setExpenses] = useState(profile?.expenses?.toString() ?? '');
  const [commitments, setCommitments] = useState(profile?.commitments?.toString() ?? '');
  const [savings, setSavings] = useState(profile?.savings?.toString() ?? '');
  const [age, setAge] = useState(profile?.age?.toString() ?? '25');
  const [goal, setGoal] = useState(profile?.goal ?? '');
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (!salary.trim()) {
      Alert.alert('تنبيه', 'يرجى إدخال الراتب الشهري');
      return;
    }
    const p: Profile = {
      salary: parseFloat(salary) || 0,
      extraIncome: parseFloat(extraIncome) || 0,
      expenses: parseFloat(expenses) || 0,
      commitments: parseFloat(commitments) || 0,
      savings: parseFloat(savings) || 0,
      age: parseInt(age) || 25,
      goal,
    };
    await updateProfile(p);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={logout}>
          <Ionicons name="log-out-outline" size={22} color="#FF4444" />
        </TouchableOpacity>
        <View style={styles.headerTextArea}>
          <Text style={styles.headerTitle}>أنشئ ملفك المالي</Text>
          <Text style={styles.headerSub}>ساعدنا في فهم وضعك المالي لنقدم توصيات دقيقة</Text>
        </View>
        <View style={styles.avatarBadge}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0)?.toUpperCase() ?? 'م'}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: bottomPad + 90 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <NumField label="الراتب الشهري" value={salary} onChange={setSalary} icon="wallet-outline" />
        <NumField label="دخل إضافي" value={extraIncome} onChange={setExtraIncome} icon="card-outline" />
        <NumField label="المصروفات الشهرية" value={expenses} onChange={setExpenses} icon="cart-outline" />
        <NumField label="الالتزامات الشهرية" value={commitments} onChange={setCommitments} icon="document-text-outline" />
        <NumField label="المدخرات" value={savings} onChange={setSavings} icon="trending-up-outline" />

        {/* Age */}
        <View style={f.card}>
          <Text style={f.label}>العمر</Text>
          <View style={f.row}>
            <TextInput
              style={f.input}
              value={age}
              onChangeText={setAge}
              placeholder="25"
              placeholderTextColor="#4A6080"
              keyboardType="numeric"
              textAlign="right"
            />
            <Ionicons name="calendar-outline" size={18} color="#4A6080" />
          </View>
        </View>

        {/* Goal selection */}
        <Text style={styles.sectionTitle}>الهدف المالي</Text>
        <View style={styles.goalsGrid}>
          {GOALS.map(g => (
            <TouchableOpacity
              key={g.key}
              style={[styles.goalCard, goal === g.key && styles.goalCardActive]}
              onPress={() => setGoal(g.key)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={g.icon as any}
                size={24}
                color={goal === g.key ? '#00C853' : '#8B9BB4'}
              />
              <Text style={[styles.goalLabel, goal === g.key && { color: '#00C853' }]}>
                {g.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Save button */}
      <View style={[styles.bottomBar, { paddingBottom: bottomPad + 8 }]}>
        <TouchableOpacity
          style={[styles.saveBtn, saved && { backgroundColor: '#00A843' }]}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <Ionicons name={saved ? 'checkmark-circle' : 'checkmark'} size={20} color="#000" />
          <Text style={styles.saveBtnText}>{saved ? 'تم الحفظ!' : 'إنشاء الملف'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: {
    flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20,
    paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#1E3050', gap: 12,
  },
  headerTextArea: { flex: 1, alignItems: 'flex-end' },
  headerTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  headerSub: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  avatarBadge: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#00C85320', borderWidth: 1, borderColor: '#00C85460',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#00C853', fontSize: 16, fontFamily: 'Inter_700Bold' },
  content: { padding: 16 },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 12, marginTop: 4 },
  goalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' },
  goalCard: {
    alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: '#152038', borderRadius: 14, borderWidth: 1, borderColor: '#1E3050',
    paddingVertical: 14, paddingHorizontal: 16, minWidth: 90,
  },
  goalCardActive: { borderColor: '#00C853', backgroundColor: '#00C85315' },
  goalLabel: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_500Medium' },
  bottomBar: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: '#0B1426', borderTopWidth: 1, borderTopColor: '#1E3050' },
  saveBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  saveBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
});
