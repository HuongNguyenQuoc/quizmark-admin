import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "../context/ToastContext";
import { adminApi, type AuditLogEntry } from "../lib/adminApi";
import { formatDateTime } from "../lib/format";

type AuditFilter = "all" | "account" | "system" | "security";

const ACTION_META: Record<string, { label: string; tone: string }> = {
  LOCK_USER: { label: "Khóa tài khoản", tone: "bg-red-500/15 text-red-500" },
  UNLOCK_USER: { label: "Mở khóa tài khoản", tone: "bg-emerald-500/15 text-emerald-600" },
  AI_CONFIG: { label: "Cấu hình AI", tone: "bg-[#1565C0]/15 text-[#1565C0]" },
  CLEAN_S3: { label: "Dọn ảnh S3", tone: "bg-amber-500/15 text-amber-600" },
  UPDATE_PROFILE: { label: "Cập nhật hồ sơ", tone: "bg-[#1565C0]/15 text-[#1565C0]" },
  CHANGE_PASSWORD: { label: "Đổi mật khẩu", tone: "bg-emerald-500/15 text-emerald-600" },
  REVOKE_SESSIONS: { label: "Thu hồi phiên", tone: "bg-amber-500/15 text-amber-600" },
  LOGIN: { label: "Đăng nhập", tone: "bg-emerald-500/15 text-emerald-600" }
};

export function SettingsAuditPage() {
  const { showToast } = useToast();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<AuditFilter>("all");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAuditLogs(30);
      setLogs(res.logs);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không tải được nhật ký thao tác", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    return logs.filter((a) => {
      if (filter === "account") return ["LOCK_USER", "UNLOCK_USER"].includes(a.action);
      if (filter === "system") return ["AI_CONFIG", "CLEAN_S3"].includes(a.action);
      if (filter === "security") {
        return ["UPDATE_PROFILE", "CHANGE_PASSWORD", "REVOKE_SESSIONS", "LOGIN"].includes(a.action);
      }
      return true;
    });
  }, [logs, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight">Nhật ký thao tác</h1>
        <span className="px-3 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] text-xs font-mono font-medium whitespace-nowrap">
          {filtered.length} bản ghi
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        {(
          [
            ["all", "Tất cả"],
            ["account", "Giáo viên"],
            ["system", "AI & Lưu trữ S3"],
            ["security", "Hồ sơ & Bảo mật"]
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`px-3 py-1.5 rounded-lg border ${
              filter === k
                ? "border-[#1565C0] bg-[#1565C0]/15 text-[#1565C0] font-semibold"
                : "border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)]"
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-[var(--content)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th className="py-3 px-4 font-medium whitespace-nowrap">Thời gian</th>
                <th className="py-3 px-3 font-medium whitespace-nowrap">Hành động</th>
                <th className="py-3 px-3 font-medium whitespace-nowrap">Đối tượng</th>
                <th className="py-3 px-4 font-medium">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[var(--muted-foreground)]">
                    Đang tải nhật ký...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-[var(--muted-foreground)]">
                    Chưa có bản ghi nào.
                  </td>
                </tr>
              ) : (
                filtered.map((a, idx) => {
                  const meta = ACTION_META[a.action] || {
                    label: a.action,
                    tone: "bg-[var(--content)] text-[var(--muted-foreground)]"
                  };
                  return (
                    <tr key={`${a.timestamp}-${idx}`} className="hover:bg-[var(--content)]/50">
                      <td className="py-3 px-4 font-mono text-[var(--muted-foreground)] whitespace-nowrap">
                        {formatDateTime(a.timestamp)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap ${meta.tone}`}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono whitespace-nowrap">{a.target}</td>
                      <td className="py-3 px-4 text-[var(--muted-foreground)]">{a.detail}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
