/**
 * Header — Safe-area-aware Plane-grade top bar with accessible actions.
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { useTheme } from '../context/ThemeContext';
import { useNotificationBadge } from '../context/NotificationBadgeContext';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  onBackPress?: () => void;
  showSearch?: boolean;
  onSearchPress?: () => void;
  searchActive?: boolean;
  showNotifications?: boolean;
  onNotificationsPress?: () => void;
  rightActionText?: string;
  onRightActionPress?: () => void;
  rightActionAccessibilityLabel?: string;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  showBack,
  onBackPress,
  showSearch,
  onSearchPress,
  searchActive,
  showNotifications,
  onNotificationsPress,
  rightActionText,
  onRightActionPress,
  rightActionAccessibilityLabel,
}) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { unreadCount } = useNotificationBadge();

  return (
    <View
      style={[
        s.wrapper,
        {
          paddingTop: insets.top,
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={s.container}>
        <View style={s.left}>
          {showBack ? (
            <TouchableOpacity
              style={s.iconBtn}
              onPress={onBackPress}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Quay lại"
            >
              <Icon name="arrow-left" size={20} color={colors.text} />
            </TouchableOpacity>
          ) : null}
        </View>

        <Text style={[s.title, { color: colors.headerTitle }]} numberOfLines={1}>
          {title}
        </Text>

        <View style={s.right}>
          {showSearch && onSearchPress ? (
            <TouchableOpacity
              style={[s.iconBtn, searchActive && { backgroundColor: colors.primarySoftBg }]}
              onPress={onSearchPress}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel={searchActive ? 'Đóng tìm kiếm' : 'Tìm kiếm'}
            >
              <Icon
                name={searchActive ? 'x' : 'search'}
                size={19}
                color={searchActive ? colors.primaryText : colors.textSecondary}
              />
            </TouchableOpacity>
          ) : null}
          {showNotifications && onNotificationsPress ? (
            <TouchableOpacity
              style={[s.iconBtn, { backgroundColor: colors.subtle }]}
              onPress={onNotificationsPress}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={`Thông báo${unreadCount > 0 ? `, ${unreadCount} chưa đọc` : ''}`}
            >
              <Icon name="bell" size={18} color={colors.textSecondary} />
              {unreadCount > 0 ? (
                <View style={[s.notifBadge, { backgroundColor: colors.overBudget }]}>
                  <Text style={s.notifBadgeText}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          ) : null}
          {rightActionText && onRightActionPress ? (
            <TouchableOpacity
              style={[
                s.rightActionBtn,
                { backgroundColor: colors.primarySoftBg, borderColor: colors.primaryBorder },
              ]}
              onPress={onRightActionPress}
              hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={rightActionAccessibilityLabel || rightActionText}
            >
              <Text style={[s.rightText, { color: colors.primaryText }]} numberOfLines={1}>
                {rightActionText}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  wrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  container: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  left: {
    minWidth: 40,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    flex: 1,
    letterSpacing: -0.2,
  },
  right: {
    minWidth: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  rightActionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  rightText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
