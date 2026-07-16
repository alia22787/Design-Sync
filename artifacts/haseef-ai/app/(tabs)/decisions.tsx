import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

const DECISIONS = [
  { type: 'car', name: 'شراء سيارة', subtitle: 'تقييم الجدوى والتمويل', icon: 'car-outline', color: '#FF8C42' },
  { type: 'house', name: 'قرض عقاري', subtitle: 'تخطيط السكن والاستثمار', icon: 'home-outline', color: '#4A90E2' },
  { type: 'personal', name: 'قرض شخصي', subtitle: 'دراسة الالتزامات الشهرية', icon: 'card-outline', color: '#9B59B6' },
  { type: 'device', name: 'شراء جهاز', subtitle: 'مقارنة الكاش والتقسيط', icon: 'phone-portrait-outline', color: '#5A7A8A' },
  { type: 'travel', name: 'سفر', subtitle: 'ميزانية الرحلة والادخار', icon: 'airplane-outline', color: '#1ABC9C' },
  { type: 'investment', name: 'استثمار', subtitle: 'تحليل المخاطر والعوائد', icon: 'trending-up-outline', color: '#00C853' },
  { type: 'other', name: 'قرار آخر', subtitle: 'تخصيص قرار مالي جديد', icon: 'add-circle-outline', color: '#8B9BB4' },
];

function DecisionCard({ type, name, subtitle, icon, color, onPress }: {
  type: string; name: string; subtitle: string; icon: string; color: string; onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.iconBox, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon as any} size={26} color={color} />
      </View>
      <Text style={styles.cardName}>{name}</Text>
      <Text style={styles.cardSub}>{subtitle}</Text>
    </TouchableOpacity>
  );
}

export default function DecisionsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 67) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="notifications-outline" size={24} color="#8B9BB4" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>حلل قراراً جديد؟</Text>
          <Text style={styles.headerSub}>اختر نوع القرار المالي الذي تفكر فيه</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.grid, { paddingBottom: bottomPad + 90 }]}
        showsVerticalScrollIndicator={false}
      >
        {DECISIONS.map((d, idx) => {
          if (idx % 2 !== 0) return null;
          const next = DECISIONS[idx + 1];
          return (
            <View key={d.type} style={styles.row}>
              <DecisionCard
                {...d}
                onPress={async () => {
                  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  router.push({ pathname: '/decision-form', params: { type: d.type, typeName: d.name } });
                }}
              />
              {next ? (
                <DecisionCard
                  {...next}
                  onPress={async () => {
                    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({ pathname: '/decision-form', params: { type: next.type, typeName: next.name } });
                  }}
                />
              ) : (
                <View style={{ flex: 1, margin: 6 }} />
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Bottom CTA */}
      <View style={[styles.bottomBar, { paddingBottom: bottomPad + 8 }]}>
        <TouchableOpacity
          style={styles.ctaBtn}
          activeOpacity={0.85}
          onPress={() => router.push({ pathname: '/decision-form', params: { type: 'other', typeName: 'قرار آخر' } })}
        >
          <Ionicons name="sparkles" size={18} color="#000" />
          <Text style={styles.ctaBtnText}>تحليل القرار ذكياً</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0B1426' },
  header: { paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#1E3050' },
  headerCenter: { marginTop: 8 },
  headerTitle: { fontSize: 26, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  headerSub: { fontSize: 14, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right', marginTop: 4 },
  grid: { padding: 12 },
  row: { flexDirection: 'row' },
  card: {
    flex: 1, backgroundColor: '#152038', borderRadius: 18, padding: 18, margin: 6,
    alignItems: 'flex-end', gap: 8, borderWidth: 1, borderColor: '#1E3050',
  },
  iconBox: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardName: { fontSize: 15, fontFamily: 'Inter_700Bold', color: '#FFFFFF', textAlign: 'right' },
  cardSub: { fontSize: 12, color: '#8B9BB4', fontFamily: 'Inter_400Regular', textAlign: 'right' },
  bottomBar: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: '#0B1426', borderTopWidth: 1, borderTopColor: '#1E3050' },
  ctaBtn: {
    backgroundColor: '#00C853', borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  ctaBtnText: { color: '#000', fontSize: 17, fontFamily: 'Inter_700Bold' },
});
