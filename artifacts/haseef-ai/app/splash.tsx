import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

function NetworkBg() {
  const nodes = [
    { x: 60, y: 80 }, { x: 180, y: 50 }, { x: 300, y: 120 },
    { x: 40, y: 200 }, { x: 200, y: 180 }, { x: 340, y: 230 },
    { x: 100, y: 320 }, { x: 250, y: 300 }, { x: 360, y: 360 },
    { x: 30, y: 400 }, { x: 170, y: 430 }, { x: 310, y: 410 },
  ];
  const edges = [
    [0,1],[1,2],[0,4],[1,4],[2,5],[3,4],[4,5],[3,6],[4,7],[5,8],[6,7],[7,8],[6,9],[7,10],[8,11],[9,10],[10,11]
  ];
  return (
    <Svg width={width} height={500} style={StyleSheet.absoluteFill}>
      {edges.map(([a,b], i) => (
        <Line
          key={i}
          x1={nodes[a].x} y1={nodes[a].y}
          x2={nodes[b].x} y2={nodes[b].y}
          stroke="#00C853" strokeWidth="0.6" strokeOpacity="0.25"
        />
      ))}
      {nodes.map((n, i) => (
        <Circle key={i} cx={n.x} cy={n.y} r={i % 3 === 0 ? 4 : 2.5}
          fill="#00C853" fillOpacity={i % 3 === 0 ? 0.6 : 0.35} />
      ))}
    </Svg>
  );
}

export default function SplashScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;
  const bottomPad = Platform.OS === 'web' ? Math.max(insets.bottom, 34) : insets.bottom;

  return (
    <LinearGradient colors={['#0B1426', '#0D1E38', '#0B1426']} style={styles.root}>
      <NetworkBg />

      <View style={[styles.content, { paddingTop: topPad + 48, paddingBottom: bottomPad + 24 }]}>
        {/* Logo */}
        <View style={styles.logoRow}>
          <View style={styles.logoBadge}>
            <Ionicons name="trending-up" size={22} color="#00C853" />
          </View>
          <Text style={styles.logoText}>حصيف  |  Haseef AI</Text>
        </View>

        <Text style={styles.tagline}>مستشارك الذكي لاتخاذ القرار المالي</Text>

        {/* Feature card */}
        <View style={styles.featureCard}>
          <Ionicons name="analytics-outline" size={32} color="#00C853" />
          <Text style={styles.featureText}>اعرف أثر قرارك قبل أن تتخذه</Text>
        </View>

        <View style={styles.spacer} />

        {/* CTA */}
        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={() => router.push('/login')}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaText}>ابدأ الآن</Text>
          <Ionicons name="arrow-back" size={20} color="#000" style={{ marginRight: 4 }} />
        </TouchableOpacity>

        <Text style={styles.powered}>مدعوم بأقوى خوارزميات الذكاء الاصطناعي المالية</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#00C85320',
    borderWidth: 1,
    borderColor: '#00C85340',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontSize: 22,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  tagline: {
    fontSize: 16,
    color: '#8B9BB4',
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    marginBottom: 48,
  },
  featureCard: {
    backgroundColor: '#152038',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#1E3050',
    padding: 28,
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },
  featureText: {
    fontSize: 17,
    color: '#FFFFFF',
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },
  spacer: { flex: 1 },
  ctaBtn: {
    backgroundColor: '#00C853',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 20,
    gap: 8,
  },
  ctaText: {
    color: '#000',
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
  },
  powered: {
    fontSize: 12,
    color: '#4A6080',
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
});
