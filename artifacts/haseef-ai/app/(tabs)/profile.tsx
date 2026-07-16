import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Platform, Alert, ActivityIndicator, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useAppContext, Profile } from '@/context/AppContext';

const GOALS = [
  { key: 'house', label: 'منزل', icon: 'home-outline' },
  { key: 'car', label: 'سيارة', icon: 'car-outline' },
  { key: 'marriage', label: 'زواج', icon: 'heart-outline' },
  { key: 'investment', label: 'استثمار', icon: 'trending-up-outline' },
  { key: 'travel', label: 'سفر', icon: 'airplane-outline' },
  { key: 'emergency', label: 'طوارئ', icon: 'shield-outline' },
];

function NumField({ label, value, onChange, icon, disabled }: {
  label: string; value: string; onChange: (v: string) => void; icon: string; disabled?: boolean;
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
          editable={!disabled}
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
  const { profile, updateProfile, user, logout, uploadProfileImage } = useAppContext();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  const [salary, setSalary] = useState('');
  const [extraIncome, setExtraIncome] = useState('');
  const [expenses, setExpenses] = useState('');
  const [commitments, setCommitments] = useState('');
  const [savings, setSavings] = useState('');
  const [age, setAge] = useState('25');
  const [goal, setGoal] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saved, setSaved] = useState(false);

  // Sync form from real-time profile
  useEffect(() => {
    if (!profile) return;
    setSalary(profile.salary > 0 ? profile.salary.toString() : '');
    setExtraIncome(profile.extraIncome > 0 ? profile.extraIncome.toString() : '');
    setExpenses(profile.expenses > 0 ? profile.expenses.toString() : '');
    setCommitments(profile.commitments > 0 ? profile.commitments.toString() : '');
    setSavings(profile.savings > 0 ? profile.savings.toString() : '');
    setAge(profile.age > 0 ? profile.age.toString() : '25');
    setGoal(profile.goal ?? '');
  }, [profile]);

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
    setSaving(true);
    try {
      await updateProfile(p);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSaved(true);
      setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      Alert.alert('خطأ', 'تعذّر حفظ الملف الشخصي، حاول مرة أخرى');
    } finally {
      setSaving(false);
    }
  };

  const handleImagePick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('إذن مرفوض', 'يرجى السماح للتطبيق بالوصول إلى مكتبة الصور');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;

    setUploadingImage(true);
    try {
      await uploadProfileImage(result.assets[0].uri);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Alert.alert('خطأ', 'تعذّر رفع الصورة، حاول مرة أخرى');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('تسجيل الخروج', 'هل تريد تسجيل الخروج؟', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'خروج', style: 'destructive', onPress: logout },
    ]);
  };

  const initials = user?.name?.charAt(0)?.toUpperCase() ?? 'م';

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color="#FF4444" />
        </TouchableOpacity>
        <View style={styles.headerTextArea}>
          <Text style={styles.headerTitle}>الملف المالي</Text>
          <Text style={styles.headerSub}>بياناتك محفوظة على السحابة بشكل آمن</Text>
        </View>

        {/* Profile image */}
        <TouchableOpacity style={styles.avatarBtn} onPress={handleImagePick} disabled={uploadingImage}>
          {uploadingImage ? (
            <ActivityIndicator color="#00C853" style={styles.avatarUploadIndicator} />
          ) : user?.photoURL ? (
            <Image source={{ uri: user.photoURL }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{initials}</Text>
          )}
          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={10} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      </View>

      {/* User info */}
      <View style={styles.userInfoRow}>
        <Text style={styles.userName}>{user?.name ?? 'مستخدم'}</Text>
        <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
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
        <NumField label="المدخرات الحالية" value={savings} onChange={setSavings} icon="trending-up-outline" />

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
              <Ionicons name={g.icon as any} size={24} color={goal === g.key ? '#00C853' : '#8B9BB4'} />
              <Text style={[styles.goalLabel, goal === g.key && { color: '#00C853' }]}>{g.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Save button */}
      <View style={[styles.bottomBar, { paddingBottom: bottomPad + 8 }]}>
        <TouchableOpacity
          style={[styles.saveBtn, (saving || saved) && { opacity: 0.85 }, saved && { backgroundColor: '#00A843' }]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#000" size="small" />
          ) : (
            <Ionicons name={saved ? 'checkmark-circle' : 'cloud-upload-outline'} size={20} color="#000" />
          )}
          <Text style={styles.saveBtnText}>
            {saving ? 'جاري الحفظ...' : saved ? 'تم الحفظ بنجاح!' : 'حفظ الملف المالي'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: {
    flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: 20,
    paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#1E3050', gap: 12,
  },
  headerTextArea: { flex: 1, alignItems: 'flex-end' },
  headerTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  headerSub: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  avatarBtn: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: '#00C85320', borderWidth: 1.5, borderColor: '#00C85460',
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  avatarImage: { width: 48, height: 48, borderRadius: 24 },
  avatarText: { color: '#00C853', fontSize: 18, fontFamily: 'Inter_700Bold' },
  avatarUploadIndicator: { position: 'absolute' },
  cameraIcon: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: '#00C853', width: 16, height: 16, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  userInfoRow: { paddingHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#1E3050' },
  userName: { fontSize: 16, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  userEmail: { fontSize: 13, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right' },
  content: { padding: 16 },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right', marginBottom: 12, marginTop: 4 },
  goalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end', marginBottom: 8 },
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
