import { useCallback, useEffect, useState } from "react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../context/ToastContext";
import { adminApi, getCachedData, type StorageResponse } from "../lib/adminApi";
import { formatBytesToMb } from "../lib/format";

export function StoragePage() {
  const { showToast } = useToast();
  const [data, setData] = useState<StorageResponse | null>(() => getCachedData<StorageResponse>("storage"));
  const [loading, setLoading] = useState(() => !getCachedData<StorageResponse>("storage"));
  const [target, setTarget] = useState<StorageResponse["users"][number] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (forceRefresh = false) => {
    if (!getCachedData("storage")) setLoading(true);
    try {
      const res = await adminApi.getStorage(forceRefresh);
      setData(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không tải được thông tin lưu trữ", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleConfirmClean = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await adminApi.cleanUserStorage(target.uid);
      showToast(`Đã xóa ảnh S3 của ${target.email}`, "success");
      setTarget(null);
      await load(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Xóa ảnh thất bại", "error");
    } finally {
      setBusy(false);
    }
  };

  const totalBytes = data?.totalBytes ?? 0;
  const limitBytes = data?.limitBytes ?? 5 * 1024 * 1024 * 1024;
  const pct = Math.min(100, (totalBytes / limitBytes) * 100);

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold tracking-tight">Lưu trữ S3</h1>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs text-[var(--muted-foreground)]">Dung lượng sử dụng</div>
            <div className="text-2xl font-bold tabular-nums mt-0.5">
              {formatBytesToMb(totalBytes)} MB{" "}
              <span className="text-xs font-normal text-[var(--muted-foreground)]">
                / {formatBytesToMb(limitBytes)} MB
              </span>
            </div>
          </div>
          <div className="text-xs font-medium text-[var(--muted-foreground)]">
            {(data?.totalFiles ?? 0).toLocaleString("vi-VN")} tệp ảnh
          </div>
        </div>
        <div className="w-full h-2.5 rounded-full bg-[var(--content)] overflow-hidden">
          <div className="h-full rounded-full brand-bg" style={{ width: `${Math.max(pct, totalBytes > 0 ? 3 : 0)}%` }} />
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-[var(--content)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th className="py-3 px-4 font-medium">Giáo viên</th>
                <th className="py-3 px-3 font-medium">Số tệp</th>
                <th className="py-3 px-3 font-medium">Dung lượng</th>
                <th className="py-3 px-3 font-medium">Tỷ trọng</th>
                <th className="py-3 px-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--muted-foreground)]">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : !data || data.users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[var(--muted-foreground)]">
                    Chưa có dữ liệu lưu trữ.
                  </td>
                </tr>
              ) : (
                data.users.map((u) => {
                  const share = totalBytes > 0 ? (u.bytes / totalBytes) * 100 : 0;
                  return (
                    <tr key={u.uid}>
                      <td className="py-3 px-4">
                        <div className="font-semibold">{u.displayName}</div>
                        <div className="text-[var(--muted-foreground)]">{u.email}</div>
                      </td>
                      <td className="py-3 px-3 tabular-nums whitespace-nowrap">{u.files} ảnh</td>
                      <td className="py-3 px-3 font-mono font-semibold tabular-nums whitespace-nowrap">
                        {formatBytesToMb(u.bytes)} MB
                      </td>
                      <td className="py-3 px-3 w-40">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-[var(--content)] overflow-hidden">
                            <div className="h-full rounded-full brand-bg" style={{ width: `${share.toFixed(1)}%` }} />
                          </div>
                          <span className="w-9 text-right tabular-nums text-[var(--muted-foreground)]">
                            {share.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={u.files === 0}
                          onClick={() => setTarget(u)}
                          className={`px-3 py-1 rounded-lg font-medium ${
                            u.files === 0
                              ? "opacity-40 cursor-not-allowed border border-[var(--border)]"
                              : "bg-red-600/15 text-red-600 hover:bg-red-600/25"
                          }`}
                        >
                          Dọn ảnh
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(target)}
        title={target ? `Xóa ${target.files} ảnh của ${target.displayName}?` : ""}
        description={
          target
            ? `Toàn bộ ${formatBytesToMb(target.bytes)} MB ảnh của ${target.email} sẽ bị xóa vĩnh viễn và không thể khôi phục.`
            : ""
        }
        confirmLabel={target ? `Xóa (${formatBytesToMb(target.bytes)} MB)` : "Xóa"}
        danger
        busy={busy}
        onCancel={() => setTarget(null)}
        onConfirm={() => void handleConfirmClean()}
      />
    </div>
  );
}
