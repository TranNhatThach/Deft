/**
 * CategoryManagementScreen — Add/Edit category modals, Lucide icon picker, accessible Delete.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Header } from '../components/Header';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { SegmentedControl } from '../components/SegmentedControl';
import { Icon } from '../components/Icon';
import { CATEGORY_ICON_OPTIONS, CanonicalIconKey } from '../components/iconRegistry';
import { Toast } from '../components/Toast';
import { RADII, SHADOWS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import {
  createCategory,
  updateCategory,
  deleteCategory,
  listCategories,
} from '../api/services/categoryService';
import { extractApiErrorMessage } from '../api/mappers';
import type { Category } from '../../../shared/types';

export const CategoryManagementScreen = ({ navigation }: any) => {
  const { colors, isDark } = useTheme();
  const { toast, showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedType, setSelectedType] = useState<'expense' | 'income'>('expense');

  const [showModal, setShowModal] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState<CanonicalIconKey>('tag');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      setCategories(await listCategories());
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Không tải được danh mục.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData]),
  );

  const filtered = categories.filter((c) => c.type === selectedType);

  const openAdd = () => {
    setEditingCat(null);
    setCatName('');
    setCatIcon(selectedType === 'expense' ? 'utensils' : 'wallet');
    setShowModal(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.name);
    const known = CATEGORY_ICON_OPTIONS.find((opt) => opt.key === cat.icon);
    setCatIcon(known ? known.key : 'tag');
    setShowModal(true);
  };

  const handleSave = async () => {
    const name = catName.trim();
    if (!name) {
      showToast('Vui lòng nhập tên danh mục.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (editingCat) {
        await updateCategory(editingCat.id, { name, icon: catIcon });
        showToast('Đã cập nhật danh mục.', 'success');
      } else {
        await createCategory({ name, type: selectedType, icon: catIcon });
        showToast('Đã thêm danh mục mới.', 'success');
      }
      setShowModal(false);
      await loadData(false);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Lưu danh mục thất bại.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDelete = (cat: Category) => {
    setDeleteTarget(cat);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Đã xoá danh mục.', 'success');
      await loadData(false);
    } catch (err) {
      showToast(
        extractApiErrorMessage(err, 'Không thể xoá danh mục đang được sử dụng.'),
        'error',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
      <Header
        title="Quản lý danh mục"
        showBack
        onBackPress={() => navigation.goBack()}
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
        <View style={{ marginBottom: 18 }}>
          <SegmentedControl
            options={[
              {
                label: 'Chi tiêu',
                value: 'expense',
                icon: 'arrow-down-right',
                activeColor: colors.overBudget,
                activeTextColor: '#FFFFFF',
              },
              {
                label: 'Thu nhập',
                value: 'income',
                icon: 'arrow-up-right',
                activeColor: colors.safe,
                activeTextColor: '#FFFFFF',
              },
            ]}
            selectedValue={selectedType}
            onChange={(v) => setSelectedType(v as 'expense' | 'income')}
          />
        </View>

        {error && categories.length === 0 ? (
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

        {loading && categories.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
        ) : filtered.length === 0 ? (
          <Text style={[s.emptySub, { color: colors.muted }]}>
            Chưa có danh mục {selectedType === 'expense' ? 'chi tiêu' : 'thu nhập'}.
          </Text>
        ) : (
          <View style={s.grid}>
            {filtered.map((cat) => (
              <View
                key={cat.id}
                style={[
                  s.gridCard,
                  !isDark && SHADOWS.card,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={s.gridTop}>
                  <View
                    style={[
                      s.catIconCircle,
                      {
                        backgroundColor:
                          cat.type === 'income' ? colors.incomeBg : colors.primarySoftBg,
                      },
                    ]}
                  >
                    <Icon
                      name={cat.icon || 'tag'}
                      size={19}
                      color={cat.type === 'income' ? colors.incomeText : colors.primaryText}
                    />
                  </View>
                  <View style={s.cardActions}>
                    <TouchableOpacity
                      style={[s.actionIconBtn, { backgroundColor: colors.subtle }]}
                      onPress={() => openEdit(cat)}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Sửa danh mục ${cat.name}`}
                    >
                      <Icon name="pencil" size={14} color={colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[s.actionIconBtn, { backgroundColor: colors.expenseBg }]}
                      onPress={() => handleDelete(cat)}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Xoá danh mục ${cat.name}`}
                    >
                      <Icon name="trash-2" size={14} color={colors.overBudget} />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={[s.catName, { color: colors.text }]} numberOfLines={1}>
                  {cat.name}
                </Text>
                <Text style={[s.chipText, { color: colors.muted }]}>
                  {cat.type === 'expense' ? 'Chi tiêu' : 'Thu nhập'}
                </Text>
              </View>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={[s.addBtn, !isDark && SHADOWS.primaryButton, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
          onPress={openAdd}
          accessibilityRole="button"
          accessibilityLabel="Thêm danh mục mới"
        >
          <Icon name="plus" size={20} color="#FFFFFF" />
          <Text style={s.addBtnText}>Thêm danh mục</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <KeyboardAvoidingView
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>
              {editingCat
                ? 'Chỉnh sửa danh mục'
                : `Thêm danh mục ${selectedType === 'expense' ? 'chi tiêu' : 'thu nhập'}`}
            </Text>

            <Text style={[s.fieldLabel, { color: colors.muted }]}>Tên danh mục</Text>
            <TextInput
              style={[
                s.fieldInput,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={catName}
              onChangeText={setCatName}
              placeholder="Ví dụ: Cà phê"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Tên danh mục"
            />

            <Text style={[s.fieldLabel, { color: colors.muted }]}>Chọn biểu tượng</Text>
            <View style={s.iconGrid}>
              {CATEGORY_ICON_OPTIONS.map((opt) => {
                const active = opt.key === catIcon;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      s.iconPick,
                      {
                        backgroundColor: active ? colors.primary : colors.subtle,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                    onPress={() => setCatIcon(opt.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Biểu tượng ${opt.label}`}
                  >
                    <Icon
                      name={opt.key}
                      size={18}
                      color={active ? '#FFFFFF' : colors.textSecondary}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowModal(false)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, { backgroundColor: colors.primary }]}
                disabled={saving}
                onPress={handleSave}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.saveBtnText}>Lưu</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmDialog
        visible={!!deleteTarget}
        title="Xoá danh mục"
        message={`Bạn có chắc muốn xoá "${deleteTarget?.name ?? ''}"?`}
        confirmLabel="Xoá"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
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
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  gridCard: {
    width: '48%',
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 14,
  },
  gridTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  catIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardActions: { flexDirection: 'row', gap: 6 },
  actionIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  chipText: { fontSize: 11, fontWeight: '600' },
  emptySub: { fontSize: 13, textAlign: 'center', marginVertical: 20 },
  addBtn: {
    borderRadius: RADII.button,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', marginBottom: 14 },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  fieldInput: {
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 14,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  iconPick: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalActions: { flexDirection: 'row', gap: 12 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelBtnText: { fontWeight: '700' },
  saveBtn: {
    flex: 1,
    borderRadius: RADII.button,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700' },
});
