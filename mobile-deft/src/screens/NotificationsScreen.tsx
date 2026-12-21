/**
 * NotificationsScreen — Period reminders, burn-rate forecast tiles, unread badge sync, toast errors.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { Badge } from '../components/Badge';
import { SegmentedControl } from '../components/SegmentedControl';
import { Toast } from '../components/Toast';
import { RADII, SHADOWS, TABULAR_NUMS, formatCurrency } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useNotificationBadge } from '../context/NotificationBadgeContext';
import { useToast } from '../hooks/useToast';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/services/notificationService';
import { extractApiErrorMessage } from '../api/mappers';
import type { NotificationListItem } from '../api/mappers';

export const NotificationsScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { setUnreadCount } = useNotificationBadge();
  const { toast, showToast } = useToast();
  const currency = user?.currency || 'VND';

  const [notifs, setNotifs] = useState<NotificationListItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await listNotifications({ limit: 50, page: 1 });
      setNotifs(res.items);
      setUnreadCount(res.unreadCount);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Không tải được thông báo.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setUnreadCount]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData]),
  );

  const markAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast('Đã đánh dấu tất cả là đã đọc.', 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không thể đánh dấu đã đọc.'), 'error');
    }
  };

  const markOneRead = async (item: NotificationListItem) => {
    if (item.isRead) return;
    try {
      await markNotificationRead(item.id);
      setNotifs((prev) => {
        const updated = prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n));
        setUnreadCount(updated.filter((n) => !n.isRead).length);
        return updated;
      });
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không thể cập nhật trạng thái thông báo.'), 'error');
    }
  };

  const visibleNotifs = filter === 'unread' ? notifs.filter((n) => !n.isRead) : notifs;
  const todayNotifs = visibleNotifs.filter((n) => n.group === 'today');
  const yesterdayNotifs = visibleNotifs.filter((n) => n.group === 'yesterday');
  const olderNotifs = visibleNotifs.filter((n) => n.group === 'older');
  const hasUnread = notifs.some((n) => !n.isRead);
  const unreadCountLocal = notifs.filter((n) => !n.isRead).length;

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
      <Header
        title="Thông báo"
        showBack={navigation.canGoBack()}
        onBackPress={() => navigation.goBack()}
        rightActionText={hasUnread ? 'Đọc tất cả' : undefined}
        onRightActionPress={hasUnread ? markAllRead : undefined}
        rightActionAccessibilityLabel="Đánh dấu tất cả đã đọc"
      />

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Text style={[s.pageTitle, { color: colors.text }]}>Trung tâm thông báo</Text>

        <View style={s.filterWrap}>
          <SegmentedControl
            options={[
              { label: `Tất cả (${notifs.length})`, value: 'all', activeColor: colors.primary },
              {
                label: `Chưa đọc (${unreadCountLocal})`,
                value: 'unread',
                activeColor: colors.primary,
              },
            ]}
            selectedValue={filter}
            onChange={(val) => setFilter(val as 'all' | 'unread')}
          />
        </View>

        {error ? (
          <View
            style={[
              s.errorBox,
              { backgroundColor: colors.expenseBg, borderColor: colors.expenseBorder },
            ]}
          >
            <Icon name="alert-circle" size={18} color={colors.overBudget} />
            <Text style={[s.errorText, { color: colors.expenseText }]}>{error}</Text>
            <TouchableOpacity
              onPress={() => loadData(false)}
              style={[s.retryBtn, { backgroundColor: colors.overBudget }]}
              accessibilityRole="button"
            >
              <Text style={s.retryText}>Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading && notifs.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
        ) : visibleNotifs.length === 0 ? (
          <View style={[s.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Icon name="bell" size={26} color={colors.muted} />
            <Text style={[s.emptyText, { color: colors.muted }]}>
              {filter === 'unread' ? 'Không có thông báo chưa đọc.' : 'Chưa có thông báo nào.'}
            </Text>
          </View>
        ) : (
          <>
            <NotifSection
              label="HÔM NAY"
              items={todayNotifs}
              currency={currency}
              navigation={navigation}
              onRead={markOneRead}
            />
            <NotifSection
              label="HÔM QUA"
              items={yesterdayNotifs}
              currency={currency}
              navigation={navigation}
              onRead={markOneRead}
            />
            <NotifSection
              label="TRƯỚC ĐÓ"
              items={olderNotifs}
              currency={currency}
              navigation={navigation}
              onRead={markOneRead}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
};

function NotifSection({
  label,
  items,
  currency,
  navigation,
  onRead,
}: {
  label: string;
  items: NotificationListItem[];
  currency: string;
  navigation: any;
  onRead: (item: NotificationListItem) => void;
}) {
  const { colors } = useTheme();
  if (!items.length) return null;
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={[s.sectionTitle, { color: colors.muted }]}>{label}</Text>
      {items.map((n) => (
        <NotifCard
          key={n.id}
          notif={n}
          currency={currency}
          navigation={navigation}
          onRead={() => onRead(n)}
        />
      ))}
    </View>
  );
}

function NotifCard({
  notif,
  currency,
  navigation,
  onRead,
}: {
  notif: NotificationListItem;
  currency: string;
  navigation: any;
  onRead: () => void;
}) {
  const { colors, isDark } = useTheme();

  const accentMap: Record<string, string> = {
    over_budget: colors.overBudget,
    warning_80: colors.critical,
    warning_70: colors.warning,
    warning_50: colors.attention,
    period_reminder: colors.primary,
    transaction_alert: colors.primary,
  };
  const borderColor = accentMap[notif.type] || colors.border;
  const iconBgMap: Record<string, string> = {
    over_budget: colors.expenseBg,
    warning_80: colors.expenseBg,
    warning_70: colors.warningBg,
    warning_50: colors.warningBg,
    period_reminder: colors.primarySoftBg,
    transaction_alert: colors.primarySoftBg,
  };
  const iconBg = iconBgMap[notif.type] || colors.subtle;
  const iconName =
    notif.type === 'period_reminder'
      ? 'calendar'
      : notif.type === 'transaction_alert'
        ? 'zap'
        : 'alert-triangle';
  const showActions =
    notif.type === 'over_budget' ||
    notif.type === 'warning_80' ||
    notif.type === 'period_reminder';
  const showForecast =
    notif.forecastDaysLeft !== undefined && notif.forecastDaysLeft !== null;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      style={[
        s.card,
        !isDark && SHADOWS.card,
        {
          backgroundColor: notif.isRead ? colors.card : colors.unreadCardBg,
          borderColor: colors.border,
          borderLeftColor: borderColor,
        },
      ]}
      onPress={onRead}
      accessibilityRole="button"
      accessibilityLabel={`${notif.title}. ${notif.message}`}
    >
      <View style={s.cardHeader}>
        <View style={s.topLeft}>
          <View style={[s.iconCircle, { backgroundColor: iconBg }]}>
            <Icon name={iconName} size={16} color={borderColor} />
          </View>
          {!notif.isRead ? (
            <View style={[s.unreadDot, { backgroundColor: colors.primary }]} />
          ) : null}
          <Text style={[s.timeText, { color: colors.muted }]}>{notif.createdAt}</Text>
        </View>
        <Badge type={notif.type} />
      </View>

      <Text style={[s.notifTitle, { color: colors.text }]}>{notif.title}</Text>
      <Text style={[s.notifMessage, { color: colors.textSecondary }]}>{notif.message}</Text>

      {showForecast || notif.remaining !== undefined || notif.periodDaysLeft !== undefined ? (
        <View style={s.metaChips}>
          {showForecast ? (
            <View style={[s.metaChip, { backgroundColor: colors.subtle }]}>
              <Icon name="trending-up" size={12} color={borderColor} />
              <Text style={[s.metaChipText, TABULAR_NUMS, { color: colors.text }]}>
                Dự báo còn {notif.forecastDaysLeft} ngày
              </Text>
            </View>
          ) : null}
          {notif.remaining !== undefined ? (
            <View style={[s.metaChip, { backgroundColor: colors.subtle }]}>
              <Text style={[s.metaChipText, TABULAR_NUMS, { color: colors.text }]}>
                Còn lại: {formatCurrency(notif.remaining, currency)}
              </Text>
            </View>
          ) : null}
          {notif.periodDaysLeft !== undefined ? (
            <View style={[s.metaChip, { backgroundColor: colors.subtle }]}>
              <Text style={[s.metaChipText, TABULAR_NUMS, { color: colors.text }]}>
                Kỳ còn {notif.periodDaysLeft} ngày
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {showActions ? (
        <View style={s.btnRow}>
          <TouchableOpacity
            style={[s.primaryBtn, { backgroundColor: colors.primary }]}
            onPress={() =>
              navigation.navigate('TransactionsTab', {
                categoryId: notif.categoryId,
                categoryName: notif.categoryName,
              })
            }
            accessibilityRole="button"
          >
            <Text style={s.primaryBtnText}>Xem giao dịch</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.secondaryBtn, { backgroundColor: colors.primarySoftBg }]}
            onPress={() => navigation.navigate('BudgetTab')}
            accessibilityRole="button"
          >
            <Text style={[s.secondaryBtnText, { color: colors.primaryText }]}>
              Điều chỉnh hạn mức
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  pageTitle: { fontSize: 20, fontWeight: '800', marginBottom: 12 },
  filterWrap: { marginBottom: 16 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADII.button,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { flex: 1, fontSize: 13 },
  retryBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 10 },
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    borderLeftWidth: 3,
    padding: 14,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  topLeft: { flexDirection: 'row', alignItems: 'center' },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  timeText: { fontSize: 12 },
  notifTitle: { fontSize: 14, fontWeight: '700', marginBottom: 4 },
  notifMessage: { fontSize: 13, lineHeight: 18 },
  metaChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.badge,
  },
  metaChipText: { fontSize: 11, fontWeight: '600' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  primaryBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.button - 2,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.button - 2,
    alignItems: 'center',
  },
  secondaryBtnText: { fontSize: 12, fontWeight: '700' },
  emptyCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { textAlign: 'center', fontSize: 14 },
});
