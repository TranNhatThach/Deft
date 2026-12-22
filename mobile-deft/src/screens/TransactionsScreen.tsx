/**
 * TransactionsScreen — Working search, category filter (no stale resets), pagination, local dates.
 */
import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Platform,
  Share,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { SmartQuickAddBar } from '../components/SmartQuickAddBar';
import { RADII, SHADOWS, TABULAR_NUMS, formatCurrency } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import {
  createTransaction,
  listTransactionsPaginated,
} from '../api/services/transactionService';
import { listCategories } from '../api/services/categoryService';
import { buildCsvContent } from '../utils/csv';
import {
  extractApiErrorMessage,
  formatLocalIsoDate,
  todayIsoDate,
} from '../api/mappers';
import type { TransactionListItem } from '../api/mappers';
import type {
  Category,
  TransactionSortOption,
  TransactionType,
} from '../../../shared/types';

const PAGE_SIZE = 20;

const SORT_OPTIONS: readonly { value: TransactionSortOption; label: string }[] = [
  { value: 'date_desc', label: 'Mới nhất' },
  { value: 'amount_desc', label: 'Cao → Thấp' },
  { value: 'amount_asc', label: 'Thấp → Cao' },
];

function groupByDate(transactions: TransactionListItem[]): Record<string, TransactionListItem[]> {
  const groups: Record<string, TransactionListItem[]> = {};
  const today = todayIsoDate();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = formatLocalIsoDate(yesterdayDate);

  for (const tx of transactions) {
    const key =
      tx.date === today
        ? 'Hôm nay'
        : tx.date === yesterday
          ? 'Hôm qua'
          : tx.date.split('-').reverse().join('/');
    if (!groups[key]) groups[key] = [];
    groups[key].push(tx);
  }
  return groups;
}

export const TransactionsScreen = ({ navigation, route }: any) => {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { toast, showToast, hideToast } = useToast();
  const currency = user?.currency || 'VND';

  const [transactions, setTransactions] = useState<TransactionListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  const [selectedCatId, setSelectedCatId] = useState<string | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [sortBy, setSortBy] = useState<TransactionSortOption>('date_desc');
  const [filterBadgeName, setFilterBadgeName] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const selectedCatRef = useRef(selectedCatId);
  selectedCatRef.current = selectedCatId;
  const typeFilterRef = useRef(typeFilter);
  typeFilterRef.current = typeFilter;
  const sortByRef = useRef(sortBy);
  sortByRef.current = sortBy;
  const activeSearchRef = useRef(activeSearch);
  activeSearchRef.current = activeSearch;
  const skipNextFocusRef = useRef(false);

  const fetchTransactions = useCallback(
    async (opts: {
      catId: string | 'all';
      type?: 'all' | TransactionType;
      sort?: TransactionSortOption;
      search: string;
      nextPage: number;
      append?: boolean;
      isRefresh?: boolean;
    }) => {
      if (opts.append) setLoadingMore(true);
      else if (opts.isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      const effectiveType = opts.type ?? typeFilterRef.current;
      const effectiveSort = opts.sort ?? sortByRef.current;

      try {
        const query = {
          ...(opts.catId !== 'all' ? { category_id: opts.catId } : {}),
          ...(effectiveType !== 'all' ? { type: effectiveType } : {}),
          ...(opts.search.trim() ? { search: opts.search.trim() } : {}),
          sort: effectiveSort,
          page: opts.nextPage,
          limit: PAGE_SIZE,
        };

        const [txPage, cats] = await Promise.all([
          listTransactionsPaginated(query),
          opts.append ? Promise.resolve(null) : listCategories(),
        ]);

        setTransactions((prev) =>
          opts.append ? [...prev, ...txPage.items] : txPage.items,
        );
        setPage(txPage.page);
        setTotalPages(txPage.totalPages);
        if (cats) setCategories(cats);
      } catch (err) {
        setError(extractApiErrorMessage(err, 'Không tải được danh sách giao dịch.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [],
  );

  useFocusEffect(
    useCallback(() => {
      if (skipNextFocusRef.current) {
        skipNextFocusRef.current = false;
        return;
      }

      const incomingCatId = route.params?.categoryId as string | undefined;
      const incomingCatName = route.params?.categoryName as string | undefined;
      const deletedTx = route.params?.deletedTx as
        | {
            type: TransactionType;
            amount: number;
            category_id: string;
            note?: string | null;
            transaction_date: string;
          }
        | undefined;

      if (deletedTx) {
        navigation.setParams({ deletedTx: undefined });
        showToast('Đã xoá giao dịch.', 'success', 6000, {
          actionLabel: 'Hoàn tác',
          onAction: async () => {
            try {
              await createTransaction(deletedTx);
              showToast('Đã khôi phục giao dịch.', 'success');
              await fetchTransactions({
                catId: selectedCatRef.current,
                type: typeFilterRef.current,
                sort: sortByRef.current,
                search: activeSearchRef.current,
                nextPage: 1,
                isRefresh: true,
              });
            } catch (err) {
              showToast(extractApiErrorMessage(err, 'Không thể hoàn tác giao dịch.'), 'error');
            }
          },
        });
      }

      if (incomingCatId) {
        selectedCatRef.current = incomingCatId;
        setSelectedCatId(incomingCatId);
        setFilterBadgeName(incomingCatName || null);
        skipNextFocusRef.current = true;
        navigation.setParams({ categoryId: undefined, categoryName: undefined });
        fetchTransactions({
          catId: incomingCatId,
          search: activeSearchRef.current,
          nextPage: 1,
        });
      } else {
        fetchTransactions({
          catId: selectedCatRef.current,
          search: activeSearchRef.current,
          nextPage: 1,
        });
      }
    }, [
      route.params?.categoryId,
      route.params?.categoryName,
      route.params?.deletedTx,
      navigation,
      fetchTransactions,
      showToast,
    ]),
  );

  const handleSelectChip = (id: string | 'all') => {
    setSelectedCatId(id);
    setFilterBadgeName(null);
    fetchTransactions({ catId: id, type: typeFilter, sort: sortBy, search: activeSearch, nextPage: 1 });
  };

  const handleSelectType = (nextType: 'all' | TransactionType) => {
    setTypeFilter(nextType);
    fetchTransactions({
      catId: selectedCatId,
      type: nextType,
      sort: sortBy,
      search: activeSearch,
      nextPage: 1,
    });
  };

  const handleCycleSort = () => {
    const idx = SORT_OPTIONS.findIndex((o) => o.value === sortBy);
    const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length].value;
    setSortBy(next);
    fetchTransactions({
      catId: selectedCatId,
      type: typeFilter,
      sort: next,
      search: activeSearch,
      nextPage: 1,
    });
  };

  const handleSearchSubmit = () => {
    const q = searchInput.trim();
    setActiveSearch(q);
    fetchTransactions({ catId: selectedCatId, type: typeFilter, sort: sortBy, search: q, nextPage: 1 });
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearch('');
    fetchTransactions({ catId: selectedCatId, type: typeFilter, sort: sortBy, search: '', nextPage: 1 });
  };

  const handleToggleSearch = () => {
    if (searchOpen && (searchInput || activeSearch)) {
      handleClearSearch();
    }
    setSearchOpen((prev) => !prev);
  };

  const handleLoadMore = () => {
    if (loadingMore || page >= totalPages) return;
    fetchTransactions({
      catId: selectedCatId,
      type: typeFilter,
      sort: sortBy,
      search: activeSearch,
      nextPage: page + 1,
      append: true,
    });
  };

  const handleExportCsv = async () => {
    if (transactions.length === 0) {
      showToast('Không có giao dịch nào để xuất CSV.', 'info');
      return;
    }
    const csv = buildCsvContent(
      ['Ngày', 'Loại', 'Danh mục', 'Ghi chú', `Số tiền (${currency})`],
      transactions.map((tx) => [
        tx.date,
        tx.type === 'expense' ? 'Chi tiêu' : 'Thu nhập',
        tx.categoryName,
        tx.note ?? '',
        Math.abs(tx.amount),
      ]),
    );
    const filename = `deft-transactions-${todayIsoDate()}.csv`;

    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.style.display = 'none';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast(`Đã tải xuống ${filename}`, 'success');
      } else {
        await Share.share({ title: filename, message: csv });
      }
    } catch {
      showToast('Không xuất được tệp CSV.', 'error');
    }
  };

  const activeSortLabel = SORT_OPTIONS.find((o) => o.value === sortBy)?.label ?? 'Mới nhất';

  const filterChips = [
    { id: 'all' as const, name: 'Tất cả', icon: 'list' },
    ...categories.map((c) => ({ id: c.id, name: c.name, icon: c.icon || 'tag' })),
  ];
  const grouped = groupByDate(transactions);
  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Toast
        message={toast.message}
        type={toast.type}
        visible={toast.visible}
        actionLabel={toast.actionLabel}
        onAction={toast.onAction}
        onDismiss={hideToast}
      />
      <Header
        title="Giao dịch"
        showSearch
        searchActive={searchOpen}
        onSearchPress={handleToggleSearch}
        showNotifications
        onNotificationsPress={() => navigation.navigate('Notifications')}
      />

      {searchOpen ? (
        <View
          style={[
            s.searchBarWrap,
            { backgroundColor: colors.background, borderBottomColor: colors.border },
          ]}
        >
          <View
            style={[
              s.searchBar,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Icon name="search" size={16} color={colors.muted} />
            <TextInput
              style={[s.searchInput, { color: colors.text }]}
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder="Tìm theo ghi chú hoặc danh mục..."
              placeholderTextColor={colors.muted}
              returnKeyType="search"
              onSubmitEditing={handleSearchSubmit}
              autoFocus
              accessibilityLabel="Ô tìm kiếm giao dịch"
            />
            {searchInput ? (
              <TouchableOpacity
                onPress={handleClearSearch}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Xoá từ khoá tìm kiếm"
              >
                <Icon name="x" size={16} color={colors.muted} />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity
            style={[s.searchBtn, { backgroundColor: colors.primary }]}
            onPress={handleSearchSubmit}
            accessibilityRole="button"
            accessibilityLabel="Thực hiện tìm kiếm"
          >
            <Text style={s.searchBtnText}>Tìm</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() =>
              fetchTransactions({
                catId: selectedCatId,
                search: activeSearch,
                nextPage: 1,
                isRefresh: true,
              })
            }
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {categories.length > 0 ? (
          <SmartQuickAddBar
            categories={categories}
            currency={currency}
            onCreated={() =>
              void fetchTransactions({
                catId: selectedCatId,
                type: typeFilter,
                sort: sortBy,
                search: activeSearch,
                nextPage: 1,
                isRefresh: true,
              })
            }
            onNotify={showToast}
          />
        ) : null}

        {filterBadgeName && selectedCatId !== 'all' ? (
          <View style={s.filterBanner}>
            <Text style={[s.filterHint, { color: colors.primaryText }]}>
              Đang lọc: {filterBadgeName}
            </Text>
            <TouchableOpacity
              onPress={() => handleSelectChip('all')}
              accessibilityRole="button"
              accessibilityLabel="Xoá bộ lọc danh mục"
            >
              <Text style={[s.clearFilter, { color: colors.muted }]}>Xoá lọc</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View
          style={[
            s.filterCard,
            !isDark && SHADOWS.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {filterChips.map((cat) => {
              const active = selectedCatId === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.8}
                  style={[
                    s.chip,
                    {
                      backgroundColor: active ? colors.primary : colors.subtle,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => handleSelectChip(cat.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Icon
                    name={cat.icon}
                    size={13}
                    color={active ? '#FFFFFF' : colors.textSecondary}
                  />
                  <Text
                    style={[
                      s.chipText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={[s.typeSortRow, { borderTopColor: colors.border }]}>
            <View style={[s.typeSegment, { backgroundColor: colors.subtle }]}>
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'expense', label: 'Chi' },
                  { id: 'income', label: 'Thu' },
                ] as const
              ).map((opt) => {
                const active = typeFilter === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    onPress={() => handleSelectType(opt.id)}
                    style={[
                      s.typePill,
                      active && { backgroundColor: colors.card },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        s.typePillText,
                        { color: active ? colors.primaryText : colors.muted },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <TouchableOpacity
                onPress={() => void handleExportCsv()}
                style={[
                  s.sortBtn,
                  { backgroundColor: colors.subtle, borderColor: colors.border },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Xuất CSV giao dịch đang hiển thị"
              >
                <Icon name="download" size={12} color={colors.primaryText} />
                <Text style={[s.sortBtnText, { color: colors.textSecondary }]}>CSV</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCycleSort}
                style={[
                  s.sortBtn,
                  { backgroundColor: colors.subtle, borderColor: colors.border },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Đổi sắp xếp, hiện tại ${activeSortLabel}`}
              >
                <Icon name="filter" size={12} color={colors.primaryText} />
                <Text style={[s.sortBtnText, { color: colors.textSecondary }]}>
                  {activeSortLabel}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {!loading && transactions.length > 0 ? (
          <View style={s.summaryRow}>
            <View
              style={[
                s.summaryTile,
                !isDark && SHADOWS.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[s.summaryIcon, { backgroundColor: colors.expenseBg }]}>
                <Icon name="arrow-up-right" size={14} color={colors.overBudget} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.summaryLabel, { color: colors.muted }]}>Tổng chi</Text>
                <Text
                  style={[s.summaryValue, TABULAR_NUMS, { color: colors.overBudget }]}
                  numberOfLines={1}
                >
                  -{formatCurrency(totalExpense, currency)}
                </Text>
              </View>
            </View>
            <View
              style={[
                s.summaryTile,
                !isDark && SHADOWS.card,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[s.summaryIcon, { backgroundColor: colors.incomeBg }]}>
                <Icon name="arrow-down-right" size={14} color={colors.incomeText} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.summaryLabel, { color: colors.muted }]}>Tổng thu</Text>
                <Text
                  style={[s.summaryValue, TABULAR_NUMS, { color: colors.incomeText }]}
                  numberOfLines={1}
                >
                  +{formatCurrency(totalIncome, currency)}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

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
              style={[s.retryBtn, { backgroundColor: colors.overBudget }]}
              onPress={() =>
                fetchTransactions({ catId: selectedCatId, search: activeSearch, nextPage: 1 })
              }
              accessibilityRole="button"
            >
              <Text style={s.retryText}>Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading && transactions.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
        ) : transactions.length === 0 ? (
          <View style={[s.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Icon name="folder-open" size={26} color={colors.muted} />
            <Text style={[s.emptyText, { color: colors.muted }]}>
              {activeSearch
                ? 'Không tìm thấy giao dịch phù hợp.'
                : 'Chưa có giao dịch nào.'}
            </Text>
          </View>
        ) : (
          <>
            {Object.entries(grouped).map(([label, txList]) => (
              <TxGroup
                key={label}
                label={label}
                txList={txList}
                currency={currency}
                navigation={navigation}
              />
            ))}

            {page < totalPages ? (
              <TouchableOpacity
                style={[
                  s.loadMoreBtn,
                  !isDark && SHADOWS.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={handleLoadMore}
                disabled={loadingMore}
                accessibilityRole="button"
                accessibilityLabel="Tải thêm giao dịch"
              >
                {loadingMore ? (
                  <ActivityIndicator color={colors.primary} size="small" />
                ) : (
                  <Text style={[s.loadMoreText, { color: colors.primaryText }]}>
                    Tải thêm giao dịch ({page}/{totalPages})
                  </Text>
                )}
              </TouchableOpacity>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
};

function TxGroup({
  label,
  txList,
  currency,
  navigation,
}: {
  label: string;
  txList: TransactionListItem[];
  currency: string;
  navigation: any;
}) {
  const { colors, isDark } = useTheme();
  const total = txList.reduce((sum, t) => sum + t.amount, 0);

  return (
    <View style={{ marginBottom: 18 }}>
      <View style={s.groupHeader}>
        <Text style={[s.groupTitle, { color: colors.text }]}>{label}</Text>
        <Text
          style={[
            s.groupTotal,
            TABULAR_NUMS,
            { color: total < 0 ? colors.overBudget : colors.incomeText },
          ]}
        >
          {formatCurrency(total, currency)}
        </Text>
      </View>
      <View
        style={[
          s.txGroupCard,
          !isDark && SHADOWS.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {txList.map((tx, i) => (
          <TouchableOpacity
            key={tx.id}
            style={[
              s.txRow,
              i < txList.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: colors.border,
              },
            ]}
            onPress={() => navigation.navigate('AddEditTransaction', { transaction: tx })}
            accessibilityRole="button"
            accessibilityLabel={`${tx.note || tx.categoryName}, ${formatCurrency(tx.amount, currency)}`}
          >
            <View
              style={[
                s.txIcon,
                {
                  backgroundColor:
                    tx.type === 'income' ? colors.incomeBg : colors.primarySoftBg,
                },
              ]}
            >
              <Icon
                name={tx.categoryIcon || 'tag'}
                size={18}
                color={tx.type === 'income' ? colors.incomeText : colors.primaryText}
              />
            </View>
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={[s.txNote, { color: colors.text }]} numberOfLines={1}>
                {tx.note || tx.categoryName}
              </Text>
              <Text style={[s.txMeta, { color: colors.muted }]} numberOfLines={1}>
                {tx.categoryName}
              </Text>
            </View>
            <Text
              style={[
                s.txAmount,
                TABULAR_NUMS,
                { color: tx.type === 'expense' ? colors.overBudget : colors.incomeText },
              ]}
            >
              {formatCurrency(tx.amount, currency)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, padding: 0 },
  searchBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  scroll: { padding: 16, paddingBottom: 96 },
  filterBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  filterHint: { fontSize: 13, fontWeight: '600' },
  clearFilter: { fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },
  filterCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  summaryTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: RADII.card,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  summaryIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryLabel: { fontSize: 11, marginBottom: 1 },
  summaryValue: { fontSize: 13, fontWeight: '800' },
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
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  groupTitle: { fontSize: 14, fontWeight: '700' },
  groupTotal: { fontSize: 13, fontWeight: '700' },
  txGroupCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
  txIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  txNote: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  txMeta: { fontSize: 12 },
  txAmount: { fontSize: 14, fontWeight: '700' },
  emptyCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: { textAlign: 'center', fontSize: 14 },
  loadMoreBtn: {
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  loadMoreText: { fontSize: 13, fontWeight: '700' },
  typeSortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  typeSegment: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  typePill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
  },
  typePillText: { fontSize: 12, fontWeight: '700' },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sortBtnText: { fontSize: 11, fontWeight: '700' },
});
