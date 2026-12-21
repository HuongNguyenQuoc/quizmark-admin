import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Search } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../context/ToastContext";
import { adminApi, getCachedData, type TeacherRow } from "../lib/adminApi";
import { formatDateTime } from "../lib/format";

type StatusFilter = "all" | "active" | "disabled";

export function UsersPage() {
  const { showToast } = useToast();
  const cachedUsers = getCachedData<{ dailyAiLimitPerUser: number; users: TeacherRow[] }>("users");
  const [users, setUsers] = useState<TeacherRow[]>(() => cachedUsers?.users ?? []);
  const [dailyLimit, setDailyLimit] = useState(() => cachedUsers?.dailyAiLimitPerUser ?? 50);
  const [loading, setLoading] = useState(() => !cachedUsers);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [targetUser, setTargetUser] = useState<TeacherRow | null>(null);
  const [lockReason, setLockReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!getCachedData("users")) setLoading(true);
    try {
      const res = await adminApi.getUsers();
      setUsers(res.users);
      setDailyLimit(res.dailyAiLimitPerUser);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không tải được danh sách giáo viên", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === "active" && u.disabled) return false;
      if (filter === "disabled" && !u.disabled) return false;
      if (q && !(u.displayName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [users, search, filter]);

  const handleConfirmToggle = async () => {
    if (!targetUser) return;
    setBusy(true);
    try {
      const nextDisabled = !targetUser.disabled;
      await adminApi.setUserDisabled(targetUser.uid, nextDisabled, nextDisabled ? lockReason.trim() : undefined);
      setUsers((prev) => prev.map((u) => (u.uid === targetUser.uid ? { ...u, disabled: nextDisabled } : u)));
      showToast(nextDisabled ? `Đã khóa ${targetUser.email}` : `Đã mở khóa ${targetUser.email}`, "success");
      setTargetUser(null);
      setLockReason("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cập nhật thất bại", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = () => {
    const header = ["UID", "Ho ten", "Email", "Trang thai", "So de", "Bai da cham", "AI hom nay"];
    const rows = filtered.map((u) => [
      u.uid,
      `"${u.displayName.replace(/"/g, '""')}"`,
      u.email,
      u.disabled ? "Da khoa" : "Hoat dong",
      u.examCount,
      u.gradedCount,
      u.aiToday
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quizmark-teachers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất ${filtered.length} tài khoản ra CSV`, "success");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight">Giáo viên</h1>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--content)] text-xs font-medium"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Xuất CSV</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc email..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--card)] text-xs focus:outline-2 focus:outline-[#1565C0]"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs">
          {(
            [
              ["all", "Tất cả"],
              ["active", "Hoạt động"],
              ["disabled", "Đã khóa"]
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
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-[var(--content)] text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th className="py-3 px-4 font-medium">Tài khoản</th>
                <th className="py-3 px-3 font-medium">Trạng thái</th>
                <th className="py-3 px-3 font-medium">Đề / Bài chấm</th>
                <th className="py-3 px-3 font-medium">AI hôm nay</th>
                <th className="py-3 px-3 font-medium">Hoạt động cuối</th>
                <th className="py-3 px-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--muted-foreground)]">
                    Đang tải danh sách...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[var(--muted-foreground)]">
                    Không tìm thấy tài khoản nào.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr key={u.uid} className="hover:bg-[var(--content)]/60">
                    <td className="py-3 px-4">
                      <div className="font-semibold">{u.displayName}</div>
                      <div className="text-[var(--muted-foreground)]">{u.email}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-medium whitespace-nowrap ${
                          u.disabled ? "bg-red-500/15 text-red-500" : "bg-emerald-500/15 text-emerald-600"
                        }`}
                      >
                        {u.disabled ? "Đã khóa" : "Hoạt động"}
                      </span>
                    </td>
                    <td className="py-3 px-3 tabular-nums whitespace-nowrap">
                      <span className="font-semibold">{u.examCount}</span> đề ·{" "}
                      <span className="font-semibold">{u.gradedCount}</span> bài
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={
                          dailyLimit > 0 && u.aiToday >= dailyLimit * 0.85 ? "text-amber-600 font-bold" : ""
                        }
                      >
                        {u.aiToday} / {dailyLimit || "∞"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[var(--muted-foreground)] whitespace-nowrap">
                      {formatDateTime(u.lastSignInAt)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                      <Link
                        to={`/users/${encodeURIComponent(u.uid)}`}
                        className="inline-block px-2.5 py-1 rounded-lg border border-[var(--border)] hover:bg-[var(--content)] font-medium"
                      >
                        Chi tiết
                      </Link>
                      <button
                        type="button"
                        onClick={() => setTargetUser(u)}
                        className={`px-2.5 py-1 rounded-lg font-medium ${
                          u.disabled
                            ? "bg-emerald-600 text-white"
                            : "bg-red-600/15 text-red-600 hover:bg-red-600/25"
                        }`}
                      >
                        {u.disabled ? "Mở khóa" : "Khóa"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(targetUser)}
        title={
          targetUser
            ? targetUser.disabled
              ? `Mở khóa tài khoản ${targetUser.displayName}?`
              : `Khóa tài khoản ${targetUser.displayName}?`
            : ""
        }
        description={
          targetUser
            ? targetUser.disabled
              ? `Khôi phục quyền truy cập cho ${targetUser.email}.`
              : `${targetUser.email} sẽ không thể đăng nhập và chấm bài cho đến khi được mở khóa lại.`
            : ""
        }
        confirmLabel={targetUser?.disabled ? "Mở khóa" : "Khóa tài khoản"}
        danger={!targetUser?.disabled}
        busy={busy}
        onCancel={() => {
          setTargetUser(null);
          setLockReason("");
        }}
        onConfirm={() => void handleConfirmToggle()}
      >
        {targetUser && !targetUser.disabled && (
          <div className="space-y-1.5 text-xs">
            <label htmlFor="lock-reason-users" className="block font-medium">
              Lý do khóa (tùy chọn)
            </label>
            <input
              id="lock-reason-users"
              type="text"
              maxLength={200}
              value={lockReason}
              onChange={(e) => setLockReason(e.target.value)}
              placeholder="VD: Vi phạm quy định sử dụng..."
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--content)] text-xs focus:outline-2 focus:outline-[#1565C0]"
            />
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
