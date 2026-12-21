import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { StatCard } from "../components/StatCard";
import { useToast } from "../context/ToastContext";
import { adminApi, getCachedData, type TeacherDetailResponse } from "../lib/adminApi";
import { formatBytesToMb, formatDateTime } from "../lib/format";

export function UserDetailPage() {
  const { uid = "" } = useParams();
  const { showToast } = useToast();
  const [detail, setDetail] = useState<TeacherDetailResponse | null>(() =>
    uid ? getCachedData<TeacherDetailResponse>(`user_detail:${uid}`) : null
  );
  const [loading, setLoading] = useState(() => !uid || !getCachedData<TeacherDetailResponse>(`user_detail:${uid}`));
  const [tab, setTab] = useState<"exams" | "grades">("exams");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lockReason, setLockReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!uid) return;
    if (!getCachedData(`user_detail:${uid}`)) setLoading(true);
    try {
      const res = await adminApi.getUserDetail(uid);
      setDetail(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không tải được chi tiết giáo viên", "error");
    } finally {
      setLoading(false);
    }
  }, [uid, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggleLock = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      const nextDisabled = !detail.user.disabled;
      await adminApi.setUserDisabled(detail.user.uid, nextDisabled, nextDisabled ? lockReason.trim() : undefined);
      setDetail({ ...detail, user: { ...detail.user, disabled: nextDisabled } });
      showToast(nextDisabled ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản", "success");
      setConfirmOpen(false);
      setLockReason("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Thao tác thất bại", "error");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="text-xs text-[var(--muted-foreground)] py-10">Đang tải chi tiết...</div>;
  }
  if (!detail) {
    return (
      <div className="space-y-3">
        <Link to="/users" className="inline-flex items-center gap-1.5 text-xs brand-text font-medium hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại danh sách</span>
        </Link>
        <div className="text-xs text-[var(--muted-foreground)]">Không tìm thấy tài khoản.</div>
      </div>
    );
  }

  const { user, exams, recentGrades } = detail;

  return (
    <div className="space-y-4">
      <Link to="/users" className="inline-flex items-center gap-1.5 text-xs brand-text font-medium hover:underline">
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Quay lại danh sách</span>
      </Link>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-bold">{user.displayName}</h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap ${
                user.disabled ? "bg-red-500/15 text-red-500" : "bg-emerald-500/15 text-emerald-600"
              }`}
            >
              {user.disabled ? "Đã khóa" : "Hoạt động"}
            </span>
          </div>
          <p className="text-xs text-[var(--muted-foreground)] mt-1">
            {user.email} · Tạo lúc {formatDateTime(user.createdAt)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold text-white ${
            user.disabled ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {user.disabled ? "Mở khóa tài khoản" : "Khóa tài khoản"}
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <StatCard label="Đề thi" value={exams.length} />
        <StatCard label="Lớp học" value={detail.classroomCount} />
        <StatCard
          label="Lưu trữ S3"
          value={`${formatBytesToMb(detail.storageBytes)} MB`}
          sub={`${detail.storageFiles} ảnh`}
        />
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
        <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2.5 text-xs">
          <button
            type="button"
            onClick={() => setTab("exams")}
            className={`px-3 py-1.5 rounded-lg font-semibold ${
              tab === "exams" ? "brand-bg text-white" : "text-[var(--muted-foreground)] hover:bg-[var(--content)]"
            }`}
          >
            Đề thi ({exams.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("grades")}
            className={`px-3 py-1.5 rounded-lg font-semibold ${
              tab === "grades" ? "brand-bg text-white" : "text-[var(--muted-foreground)] hover:bg-[var(--content)]"
            }`}
          >
            Lịch sử chấm ({recentGrades.length})
          </button>
        </div>

        {tab === "exams" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[540px]">
              <thead className="text-[var(--muted-foreground)] border-b border-[var(--border)]">
                <tr>
                  <th className="py-2 pr-3 font-medium">Tên đề thi</th>
                  <th className="py-2 pr-3 font-medium">Loại phiếu</th>
                  <th className="py-2 pr-3 font-medium">Số câu</th>
                  <th className="py-2 pr-3 font-medium">Mã đề</th>
                  <th className="py-2 font-medium">Đã chấm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {exams.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[var(--muted-foreground)]">
                      Chưa có dữ liệu.
                    </td>
                  </tr>
                ) : (
                  exams.map((e) => (
                    <tr key={e.id}>
                      <td className="py-2.5 pr-3 font-semibold">{e.name}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)]">
                          {e.template}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 tabular-nums">{e.questionCount}</td>
                      <td className="py-2.5 pr-3 font-mono">{e.codes.join(", ") || "—"}</td>
                      <td className="py-2.5 tabular-nums font-medium">{e.gradedCount}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[540px]">
              <thead className="text-[var(--muted-foreground)] border-b border-[var(--border)]">
                <tr>
                  <th className="py-2 pr-3 font-medium">SBD</th>
                  <th className="py-2 pr-3 font-medium">Thí sinh</th>
                  <th className="py-2 pr-3 font-medium">Đề thi</th>
                  <th className="py-2 pr-3 font-medium">Mã đề</th>
                  <th className="py-2 pr-3 font-medium">Điểm</th>
                  <th className="py-2 font-medium">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {recentGrades.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-[var(--muted-foreground)]">
                      Chưa có dữ liệu.
                    </td>
                  </tr>
                ) : (
                  recentGrades.map((g) => (
                    <tr key={g.id}>
                      <td className="py-2.5 pr-3 font-mono font-semibold">{g.sbd}</td>
                      <td className="py-2.5 pr-3">{g.studentName}</td>
                      <td className="py-2.5 pr-3">{g.examName}</td>
                      <td className="py-2.5 pr-3 font-mono">{g.examCode}</td>
                      <td className="py-2.5 pr-3 font-bold text-emerald-600 tabular-nums">{g.score}</td>
                      <td className="py-2.5 text-[var(--muted-foreground)] whitespace-nowrap">
                        {formatDateTime(g.timestamp)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title={user.disabled ? `Mở khóa ${user.displayName}?` : `Khóa tài khoản ${user.displayName}?`}
        description={
          user.disabled
            ? `Khôi phục quyền truy cập cho ${user.email}.`
            : `${user.email} sẽ không thể đăng nhập và chấm bài cho đến khi được mở khóa.`
        }
        confirmLabel={user.disabled ? "Mở khóa" : "Khóa tài khoản"}
        danger={!user.disabled}
        busy={busy}
        onCancel={() => {
          setConfirmOpen(false);
          setLockReason("");
        }}
        onConfirm={() => void handleToggleLock()}
      >
        {!user.disabled && (
          <div className="space-y-1.5 text-xs">
            <label htmlFor="lock-reason-detail" className="block font-medium">
              Lý do khóa (tùy chọn)
            </label>
            <input
              id="lock-reason-detail"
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
