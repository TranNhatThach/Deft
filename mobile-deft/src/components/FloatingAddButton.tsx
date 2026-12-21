/**
 * FloatingAddButton — Accessible FAB for adding new transactions.
 */
import React from 'react';
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Icon } from './Icon';
import { useTheme } from '../context/ThemeContext';

interface FloatingAddButtonProps {
  onPress: () => void;
  accessibilityLabel?: string;
}

export const FloatingAddButton: React.FC<FloatingAddButtonProps> = ({
  onPress,
  accessibilityLabel = 'Thêm giao dịch mới',
}) => {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[
        s.fab,
        {
          backgroundColor: colors.primary,
          shadowColor: colors.primary,
        },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
    >
      <Icon name="plus" size={24} color="#FFFFFF" strokeWidth={2.2} />
    </TouchableOpacity>
  );
};

const s = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
    zIndex: 90,
  },
});
