import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { AdminOverviewResponse, PublishedThemeRecord } from '@shared/types';
import { adminApi } from '@/api/services';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { BUILTIN_THEME_PACKS, getDefaultThemePack, validateThemePackPayload } from '@/themes';
import { extractApiError, formatDate, triggerFileDownload } from '@/utils/format';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Icon } from '@/components/Icon';
import { Badge, Button, Card, Select, Textarea } from '@/components/ui';

interface AdminThemesPanelProps {
  overview: AdminOverviewResponse | null;
}

export const AdminThemesPanel: React.FC<AdminThemesPanelProps> = ({ overview }) => {
  const { showToast } = useToast();
  const { saveCustomPack, setPackSelection, activePack, customPacks } = useTheme();

  const [basePackId, setBasePackId] = useState<string>(BUILTIN_THEME_PACKS[0]?.id ?? 'soft-blue');
  const [jsonText, setJsonText] = useState<string>(() =>
    JSON.stringify(
      {
        ...BUILTIN_THEME_PACKS[0],
        id: 'beta-spring-mint',
        name: 'Beta Spring Mint',
        category: 'curated',
      },
      null,
      2,
    ),
  );
  const [validationError, setValidationError] = useState<string>('');
  const [serverThemes, setServerThemes] = useState<PublishedThemeRecord[]>([]);
  const [loadingThemes, setLoadingThemes] = useState<boolean>(true);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<PublishedThemeRecord | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const loadServerThemes = useCallback(async () => {
    setLoadingThemes(true);
    try {
      const res = await adminApi.listThemes();
      setServerThemes(res?.data ?? []);
    } catch {
      setServerThemes([]);
    } finally {
      setLoadingThemes(false);
    }
  }, []);

  useEffect(() => {
    void loadServerThemes();
  }, [loadServerThemes]);

  const packNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of [...BUILTIN_THEME_PACKS, ...customPacks]) {
      map.set(p.id, p.name);
    }
    for (const s of serverThemes) {
      map.set(s.id, s.name);
    }
    map.set('default', 'Mặc định hệ thống');
    map.set('auto', 'Tự động theo mùa');
    return map;
  }, [customPacks, serverThemes]);

  const parsedPreview = useMemo(() => {
    try {
      const parsed = JSON.parse(jsonText);
      return validateThemePackPayload(parsed, getDefaultThemePack());
    } catch {
      return { ok: false as const, error: 'JSON không hợp lệ (kiểm tra dấu ngoặc hoặc dấu phẩy).' };
    }
  }, [jsonText]);

  const totalUsers = overview?.totals.users ?? 0;
  const modeDist = overview?.mode_distribution ?? { light: 0, dark: 0, unset: 0 };
  const themeDist = overview?.theme_distribution ?? [];

  const handleLoadBasePack = (id: string) => {
    setBasePackId(id);
    const found = BUILTIN_THEME_PACKS.find((p) => p.id === id);
    if (!found) return;
    setJsonText(
      JSON.stringify(
        {
          ...found,
          id: `${found.id}-v2`,
          name: `${found.name} (Draft)`,
          category: 'curated',
        },
        null,
        2,
      ),
    );
    setValidationError('');
  };

  const handleApplyLocalPreview = () => {
    if (!parsedPreview.ok) {
      setValidationError(parsedPreview.error);
      return;
    }
    setValidationError('');
    saveCustomPack(parsedPreview.pack, true);
    showToast({
      variant: 'success',
      title: 'Đã lưu & áp dụng thử cục bộ',
      description: `Pack "${parsedPreview.pack.name}" đã kích hoạt trên trình duyệt hiện tại.`,
    });
  };

  const handlePublishGlobal = async () => {
    if (!parsedPreview.ok) {
      setValidationError(parsedPreview.error);
      return;
    }
    setPublishing(true);
    setValidationError('');
    try {
      const saved = await adminApi.upsertTheme({
        id: parsedPreview.pack.id,
        name: parsedPreview.pack.name,
        status: 'published',
        manifest: parsedPreview.pack as unknown as Record<string, unknown>,
      });
      await loadServerThemes();
      showToast({
        variant: 'success',
        title: 'Đã phát hành Theme toàn hệ thống',
        description: `"${saved.name}" sẽ xuất hiện trong Theme Gallery của tất cả người dùng.`,
      });
    } catch (err) {
      setValidationError(extractApiError(err, 'Không thể phát hành Theme lên server.'));
    } finally {
      setPublishing(false);
    }
  };

  const handleToggleStatus = async (item: PublishedThemeRecord) => {
    const nextStatus = item.status === 'published' ? 'draft' : 'published';
    try {
      await adminApi.updateThemeStatus(item.id, { status: nextStatus });
      await loadServerThemes();
      showToast({
        variant: 'success',
        title: nextStatus === 'published' ? 'Đã phát hành lại Theme' : 'Đã chuyển sang bản nháp',
      });
    } catch (err) {
      showToast({ variant: 'error', title: 'Cập nhật thất bại', description: extractApiError(err) });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.removeTheme(deleteTarget.id);
      setDeleteTarget(null);
      await loadServerThemes();
      showToast({ variant: 'info', title: 'Đã xóa Theme khỏi server' });
    } catch (err) {
      showToast({ variant: 'error', title: 'Xóa thất bại', description: extractApiError(err) });
    } finally {
      setDeleting(false);
    }
  };

  const handleExportPresetJson = () => {
    if (!parsedPreview.ok) {
      setValidationError(parsedPreview.error);
      return;
    }
    setValidationError('');
    triggerFileDownload(
      JSON.stringify(parsedPreview.pack, null, 2),
      `deft-theme-${parsedPreview.pack.id}.json`,
      'application/json;charset=utf-8',
    );
    showToast({ variant: 'success', title: 'Đã xuất tệp preset ThemeSkin V2' });
  };

  return (
    <div className="space-y-4">
      {/* Real Analytics from users.ui_preferences */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-ink">Phân bổ ThemeSkin V2 thực tế</h3>
              <p className="text-[11px] text-ink-muted">
                Tổng hợp từ <code className="rounded bg-subtle px-1 py-0.5 font-mono text-[11px] text-ink">user.ui_preferences.packSelection</code> trên {totalUsers} tài khoản
              </p>
            </div>
            <Badge tone="brand">Đang dùng: {activePack.name}</Badge>
          </div>
          {themeDist.length === 0 ? (
            <p className="py-6 text-center text-xs text-ink-muted">
              Chưa có dữ liệu chọn giao diện từ người dùng.
            </p>
          ) : (
            <div className="space-y-2.5">
              {themeDist.map((entry) => {
                const pct = totalUsers > 0 ? Math.min(100, Math.round((entry.count / totalUsers) * 100)) : 0;
                return (
                  <div key={entry.pack_id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">
                        {packNameMap.get(entry.pack_id) ?? entry.pack_id}
                      </span>
                      <span className="font-semibold text-ink tabular-nums">
                        {entry.count} <span className="font-normal text-ink-muted">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-subtle">
                      <div
                        className="h-full rounded-full bg-brand transition-[width] duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-bold text-ink">Chế độ Sáng / Tối</h3>
          <p className="text-[11px] text-ink-muted">Tỷ lệ ưa thích giao diện</p>
          <div className="mt-4 space-y-2.5">
            {[
              { label: 'Chế độ Sáng', icon: 'sun', value: modeDist.light },
              { label: 'Chế độ Tối', icon: 'moon', value: modeDist.dark },
              { label: 'Chưa thiết lập', icon: 'palette', value: modeDist.unset },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl border border-hairline bg-subtle/40 px-3 py-2.5"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-ink">
                  <Icon name={row.icon} size={14} className="text-ink-muted" forceLucide />
                  {row.label}
                </span>
                <span className="text-sm font-bold text-ink tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Published Themes Registry (live DB table published_themes) */}
      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-ink">Theme phát hành trên server (<code className="rounded bg-subtle px-1 py-0.5 font-mono text-[11px] text-ink">published_themes</code>)</h3>
            <p className="text-[11px] text-ink-muted">
              Mọi theme ở trạng thái <strong>Đã phát hành</strong> tự động xuất hiện trong Theme Gallery của người dùng qua <code className="font-mono">GET /themes</code>.
            </p>
          </div>
          <Badge tone="safe">{serverThemes.filter((t) => t.status === 'published').length} đang phát hành</Badge>
        </div>

        {loadingThemes ? (
          <p className="py-4 text-xs text-ink-muted">Đang tải danh sách theme từ server...</p>
        ) : serverThemes.length === 0 ? (
          <p className="rounded-xl border border-hairline bg-subtle/30 px-3 py-5 text-center text-xs text-ink-muted">
            Chưa có theme nào được phát hành từ Admin. Dùng xưởng bên dưới để phát hành theme đầu tiên!
          </p>
        ) : (
          <div className="space-y-2">
            {serverThemes.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-subtle/30 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-ink">{item.name}</span>
                    <Badge tone={item.status === 'published' ? 'safe' : 'neutral'}>
                      {item.status === 'published' ? 'Đã phát hành' : 'Bản nháp'}
                    </Badge>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-ink-muted tabular-nums">
                    {item.id} · cập nhật {formatDate(item.updated_at)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="secondary" size="sm" onClick={() => void handleToggleStatus(item)}>
                    {item.status === 'published' ? 'Ẩn (Nháp)' : 'Phát hành'}
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteTarget(item)}>
                    Xóa
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Theme Preset Validator & Release Studio */}
      <Card className="p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-ink">Xưởng kiểm định &amp; phát hành Theme mới</h3>
              <Badge tone="brand">Phát hành trực tiếp (Zero Deploy)</Badge>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Kiểm tra schema &amp; mã màu hex an toàn (chặn JS tùy ý), xem thử cục bộ hoặc phát hành thẳng vào Theme Gallery toàn hệ thống.
            </p>
          </div>
          <div className="w-56">
            <Select
              aria-label="Chọn theme nền mẫu"
              value={basePackId}
              onChange={(e) => handleLoadBasePack(e.target.value)}
            >
              {BUILTIN_THEME_PACKS.map((p) => (
                <option key={p.id} value={p.id}>
                  Mẫu: {p.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-2 lg:col-span-2">
            <Textarea
              id="admin-theme-json"
              label="Cấu hình ThemePack JSON"
              rows={11}
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setValidationError('');
              }}
              className="font-mono text-[11px]"
            />
            {(validationError || !parsedPreview.ok) && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-exceeded/30 bg-exceeded/5 px-3 py-2 text-xs text-exceeded"
              >
                <Icon name="alert-circle" size={14} className="mt-0.5 shrink-0" forceLucide />
                <span>{validationError || (!parsedPreview.ok ? parsedPreview.error : '')}</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="rounded-xl border border-hairline bg-subtle/35 p-3.5">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Xem trước gói giao diện
              </p>
              {parsedPreview.ok ? (
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-bold text-ink">{parsedPreview.pack.name}</p>
                    <p className="font-mono text-[10px] text-ink-muted">id: {parsedPreview.pack.id}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {parsedPreview.pack.previewSwatches.map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        title={hex}
                        className="h-7 w-7 rounded-lg border border-black/10"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    <Badge tone="brand">{parsedPreview.pack.skin.surfaceStyle}</Badge>
                    <Badge tone="neutral">{parsedPreview.pack.skin.fontPreset}</Badge>
                    <Badge tone="neutral">{parsedPreview.pack.skin.iconPack}</Badge>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-safe">
                    <Icon name="check-circle-2" size={14} forceLucide />
                    <span>Hợp lệ — sẵn sàng phát hành</span>
                  </div>
                </div>
              ) : (
                <p className="py-4 text-xs text-ink-muted">
                  Sửa lỗi JSON bên trái để xem trước bảng màu và thuộc tính skin.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Button
                variant="primary"
                size="sm"
                leftIcon="upload"
                className="w-full"
                loading={publishing}
                disabled={!parsedPreview.ok || publishing}
                onClick={() => void handlePublishGlobal()}
              >
                Phát hành cho mọi người
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon="sparkles"
                className="w-full"
                disabled={!parsedPreview.ok}
                onClick={handleApplyLocalPreview}
              >
                Lưu &amp; áp dụng thử cục bộ
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon="download"
                className="w-full"
                disabled={!parsedPreview.ok}
                onClick={handleExportPresetJson}
              >
                Xuất JSON sao lưu
              </Button>
              {activePack.id !== BUILTIN_THEME_PACKS[0]?.id && (
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon="rotate-ccw"
                  className="w-full"
                  onClick={() => {
                    setPackSelection(BUILTIN_THEME_PACKS[0]?.id ?? 'soft-blue');
                    showToast({ variant: 'info', title: 'Đã quay về giao diện mặc định' });
                  }}
                >
                  Đặt lại theme mặc định
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        danger
        title="Xác nhận xóa Theme"
        description={`Bạn sắp xóa "${deleteTarget?.name ?? ''}" (${deleteTarget?.id ?? ''}) khỏi server. Người dùng đang dùng theme này sẽ tự động quay về theme mặc định.`}
        confirmLabel="Xóa Theme"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
