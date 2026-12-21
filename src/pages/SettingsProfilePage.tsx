import { useState, type FormEvent } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme, type ThemeMode } from "../context/ThemeContext";
import { useToast } from "../context/ToastContext";
import { adminApi } from "../lib/adminApi";
import { formatDateTime, getInitials } from "../lib/format";

const THEME_OPTIONS: Array<{ key: ThemeMode; label: string; icon: typeof Monitor }> = [
  { key: "system", label: "Theo hệ thống", icon: Monitor },
  { key: "light", label: "Sáng", icon: Sun },
  { key: "dark", label: "Tối", icon: Moon }
];

export function SettingsProfilePage() {
  const { admin, setAdmin } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const [displayName, setDisplayName] = useState(admin?.displayName || "");
  const [saving, setSaving] = useState(false);

  if (!admin) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = displayName.trim();
    if (!trimmed) {
      showToast("Tên hiển thị không được để trống", "error");
      return;
    }
    setSaving(true);
    try {
      const updated = await adminApi.updateMe(trimmed);
      setAdmin(updated);
      showToast("Đã lưu hồ sơ", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lưu hồ sơ thất bại", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <h1 className="text-xl font-bold tracking-tight">Hồ sơ & Giao diện</h1>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl brand-bg text-white font-bold text-base flex items-center justify-center shadow">
            {getInitials(admin.displayName)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold">{admin.displayName}</h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1565C0]/15 text-[#1565C0] whitespace-nowrap">
                Quản trị viên
              </span>
            </div>
            <div className="text-xs font-mono text-[var(--muted-foreground)] mt-0.5">@{admin.username}</div>
          </div>
        </div>

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-display-name" className="block font-medium mb-1">
                Tên hiển thị
              </label>
              <input
                id="admin-display-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--content)] text-xs focus:outline-2 focus:outline-[#1565C0]"
              />
            </div>
            <div>
              <label className="block font-medium mb-1 text-[var(--muted-foreground)]">Tên đăng nhập</label>
              <input
                type="text"
                value={admin.username}
                disabled
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--content)]/60 text-xs font-mono opacity-75 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-[var(--border)]">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white brand-bg hover:opacity-95 disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : "Lưu hồ sơ"}
            </button>
          </div>
        </div>
      </form>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
        <h2 className="text-sm font-bold">Giao diện hiển thị</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {THEME_OPTIONS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTheme(key);
                showToast(`Giao diện: ${label}`, "info");
              }}
              className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-left transition ${
                theme === key
                  ? "border-[#1565C0] bg-[#1565C0]/12 text-[#1565C0] dark:text-sky-400 font-semibold ring-1 ring-[#1565C0]"
                  : "border-[var(--border)] bg-[var(--content)] hover:border-[#1565C0]/50 font-medium"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--content)] border border-[var(--border)] text-xs flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-semibold">Phiên hiện tại</div>
            <div className="text-[var(--muted-foreground)] mt-0.5">
              Đăng nhập lúc {formatDateTime(admin.lastLoginAt)}
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 font-medium whitespace-nowrap">
            Đang hoạt động
          </span>
        </div>
      </div>
    </div>
  );
}
