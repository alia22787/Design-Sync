import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { useRouter } from 'expo-router';

interface Props {
  title?: string;
  showBack?: boolean;
  rightElement?: React.ReactNode;
  onBack?: () => void;
  transparent?: boolean;
}

export default function Header({ title, showBack, rightElement, onBack, transparent }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = () => {
    if (onBack) onBack();
    else router.back();
  };

  const topPad = Platform.OS === 'web' ? Math.max(insets.top, 44) : insets.top;

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: topPad + 8,
          backgroundColor: transparent ? 'transparent' : colors.background,
          borderBottomColor: transparent ? 'transparent' : colors.border,
          borderBottomWidth: transparent ? 0 : 1,
        },
      ]}
    >
      <View style={styles.row}>
        {/* Right side (RTL: this is visually on the right) */}
        <View style={styles.side}>
          {rightElement ?? <View style={styles.placeholder} />}
        </View>

        {/* Center title */}
        {title ? (
          <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
            {title}
          </Text>
        ) : (
          <View />
        )}

        {/* Left side (RTL: this is visually on the left = back button) */}
        <View style={styles.side}>
          {showBack && (
            <TouchableOpacity onPress={handleBack} style={styles.backBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="chevron-forward" size={24} color={colors.foreground} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 10,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    flex: 1,
    textAlign: 'center',
  },
  side: {
    width: 40,
    alignItems: 'center',
  },
  backBtn: {
    padding: 4,
  },
  placeholder: {
    width: 32,
  },
});
