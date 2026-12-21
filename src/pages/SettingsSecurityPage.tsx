import { useState, type FormEvent } from "react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { adminApi, setStoredToken } from "../lib/adminApi";
import { formatDateTime } from "../lib/format";

export function SettingsSecurityPage() {
  const { admin, logout } = useAuth();
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [modalMode, setModalMode] = useState<"revoke" | "logout" | null>(null);
  const [busyModal, setBusyModal] = useState(false);

  if (!admin) return null;

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      showToast("Vui lòng nhập đầy đủ thông tin", "error");
      return;
    }
    if (newPassword.length < 8) {
      showToast("Mật khẩu mới tối thiểu 8 ký tự", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Mật khẩu xác nhận không khớp", "error");
      return;
    }

    setSavingPw(true);
    try {
      const res = await adminApi.changePassword(currentPassword, newPassword);
      setStoredToken(res.token);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Đổi mật khẩu thành công", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Đổi mật khẩu thất bại", "error");
    } finally {
      setSavingPw(false);
    }
  };

  const handleConfirmModal = async () => {
    if (modalMode === "logout") {
      setModalMode(null);
      logout();
      showToast("Đã đăng xuất", "info");
      return;
    }
    if (modalMode === "revoke") {
      setBusyModal(true);
      try {
        const res = await adminApi.revokeSessions();
        setStoredToken(res.token);
        showToast("Đã đăng xuất các thiết bị khác", "success");
        setModalMode(null);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Thu hồi phiên thất bại", "error");
      } finally {
        setBusyModal(false);
      }
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <h1 className="text-xl font-bold tracking-tight">Bảo mật & Phiên</h1>

      <form
        onSubmit={handleChangePassword}
        className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4"
      >
        <h2 className="text-sm font-bold">Đổi mật khẩu</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div>
            <label htmlFor="pw-current" className="block font-medium mb-1">
              Mật khẩu hiện tại
            </label>
            <input
              id="pw-current"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--content)] focus:outline-2 focus:outline-[#1565C0]"
            />
          </div>
          <div>
            <label htmlFor="pw-new" className="block font-medium mb-1">
              Mật khẩu mới
            </label>
            <input
              id="pw-new"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 8 ký tự"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--content)] focus:outline-2 focus:outline-[#1565C0]"
            />
          </div>
          <div>
            <label htmlFor="pw-confirm" className="block font-medium mb-1">
              Xác nhận mật khẩu mới
            </label>
            <input
              id="pw-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--content)] focus:outline-2 focus:outline-[#1565C0]"
            />
          </div>
        </div>
        <div className="flex justify-end pt-2 border-t border-[var(--border)]">
          <button
            type="submit"
            disabled={savingPw}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white brand-bg hover:opacity-95 disabled:opacity-50"
          >
            {savingPw ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
        <h2 className="text-sm font-bold">Phiên đăng nhập</h2>
        <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--content)] border border-[var(--border)] text-xs">
          <div>
            <div className="font-semibold font-mono">@{admin.username}</div>
            <div className="text-[var(--muted-foreground)] mt-0.5">
              Đăng nhập lúc {formatDateTime(admin.lastLoginAt)}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setModalMode("revoke")}
              className="px-3.5 py-2 rounded-xl border border-amber-500/40 text-amber-600 hover:bg-amber-500/10 text-xs font-semibold"
            >
              Đăng xuất mọi thiết bị
            </button>
            <button
              type="button"
              onClick={() => setModalMode("logout")}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={modalMode !== null}
        title={modalMode === "revoke" ? "Đăng xuất khỏi mọi thiết bị?" : "Đăng xuất tài khoản?"}
        description={
          modalMode === "revoke"
            ? "Toàn bộ phiên đăng nhập trên các trình duyệt khác sẽ bị buộc đăng nhập lại."
            : `Kết thúc phiên làm việc hiện tại của @${admin.username}.`
        }
        confirmLabel={modalMode === "revoke" ? "Đăng xuất mọi thiết bị" : "Đăng xuất"}
        danger
        busy={busyModal}
        onCancel={() => setModalMode(null)}
        onConfirm={() => void handleConfirmModal()}
      />
    </div>
  );
}
