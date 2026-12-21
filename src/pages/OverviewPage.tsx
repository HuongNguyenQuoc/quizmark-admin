import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { StatCard } from "../components/StatCard";
import { useToast } from "../context/ToastContext";
import { adminApi, getCachedData, type OverviewResponse } from "../lib/adminApi";
import { formatBytesToMb, formatTimeShort } from "../lib/format";

export function OverviewPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<OverviewResponse | null>(() => getCachedData<OverviewResponse>("overview"));
  const [loading, setLoading] = useState(() => !getCachedData<OverviewResponse>("overview"));
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getOverview(forceRefresh);
      setData(res);
      if (forceRefresh) showToast("Đã làm mới số liệu", "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không tải được dữ liệu tổng quan.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load(false);
  }, [load]);

  if (loading && !data) {
    return <div className="text-xs text-[var(--muted-foreground)] py-10">Đang tải dữ liệu...</div>;
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-[var(--card)] p-5 text-xs space-y-3">
        <div className="font-semibold text-red-500">{error}</div>
        <button
          type="button"
          onClick={() => void load(false)}
          className="px-3.5 py-2 rounded-xl brand-bg text-white font-semibold"
        >
          Thử lại
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { kpis, aiConfig, aiChart7d, recentAiLogs } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight">Tổng quan</h1>
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Hệ thống ổn định
          </span>
          <button
            type="button"
            onClick={() => void load(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-[var(--content)] font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Giáo viên"
          value={kpis.totalTeachers}
          sub={
            <>
              {kpis.activeTeachers} hoạt động · <span className="text-red-500">{kpis.disabledTeachers} khóa</span>
            </>
          }
        />
        <StatCard
          label="Bài đã chấm"
          value={kpis.totalGraded.toLocaleString("vi-VN")}
          sub={`${kpis.totalExams} đề thi`}
        />
        <StatCard
          label="Chấm AI (7 ngày)"
          value={kpis.aiCalls7d}
          sub={<span className="text-emerald-600 font-medium">{kpis.aiSuccessRate7d}% thành công</span>}
        />
        <StatCard
          label="Lưu trữ S3"
          value={`${formatBytesToMb(kpis.storageBytes)} MB`}
          sub={`Giới hạn ${formatBytesToMb(kpis.storageLimitBytes)} MB`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold">Lượt chấm AI 7 ngày qua</h2>
            <Link to="/ai" className="text-xs brand-text font-medium hover:underline">
              Chi tiết
            </Link>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={aiChart7d} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--card)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px"
                  }}
                />
                <Bar dataKey="gemini" stackId="a" name="Gemini" fill="#1565C0" radius={[0, 0, 3, 3]} />
                <Bar dataKey="groq" stackId="a" name="Groq" fill="#0EA5E9" />
                <Bar dataKey="error" stackId="a" name="Lỗi" fill="#EF4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted-foreground)] mt-2">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#1565C0]" />
              Gemini
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#0EA5E9]" />
              Groq
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" />
              Lỗi
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold mb-3">Cấu hình AI</h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--content)] border border-[var(--border)]">
                <span className="font-medium">Gemini</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
                    aiConfig.geminiEnabled ? "bg-emerald-500/15 text-emerald-600" : "bg-red-500/15 text-red-500"
                  }`}
                >
                  {aiConfig.geminiEnabled ? "Đang bật" : "Đã tắt"}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--content)] border border-[var(--border)]">
                <span className="font-medium">Groq</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-semibold whitespace-nowrap ${
                    aiConfig.groqEnabled ? "bg-emerald-500/15 text-emerald-600" : "bg-red-500/15 text-red-500"
                  }`}
                >
                  {aiConfig.groqEnabled ? "Đang bật" : "Đã tắt"}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--content)] border border-[var(--border)]">
                <span className="font-medium">Hạn mức / ngày</span>
                <span className="font-mono font-bold">
                  {aiConfig.dailyAiLimitPerUser === 0 ? "Không giới hạn" : `${aiConfig.dailyAiLimitPerUser} lượt`}
                </span>
              </div>
            </div>
          </div>
          <Link
            to="/ai"
            className="w-full py-2 rounded-xl text-xs font-semibold text-white brand-bg hover:opacity-95 text-center"
          >
            Điều chỉnh
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold">Hoạt động AI gần nhất</h2>
          <Link to="/ai" className="text-xs brand-text font-medium hover:underline">
            Xem tất cả
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th className="py-2 pr-3 font-medium">Thời gian</th>
                <th className="py-2 pr-3 font-medium">Giáo viên</th>
                <th className="py-2 pr-3 font-medium">Model</th>
                <th className="py-2 pr-3 font-medium">Số câu</th>
                <th className="py-2 pr-3 font-medium">Độ trễ</th>
                <th className="py-2 font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {recentAiLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[var(--muted-foreground)]">
                    Chưa có lượt chấm AI nào.
                  </td>
                </tr>
              ) : (
                recentAiLogs.slice(0, 6).map((l, idx) => (
                  <tr key={`${l.timestamp}-${idx}`}>
                    <td className="py-2.5 pr-3 font-mono text-[var(--muted-foreground)] whitespace-nowrap">
                      {formatTimeShort(l.timestamp)}
                    </td>
                    <td className="py-2.5 pr-3 font-medium whitespace-nowrap">{l.email || l.uid || "—"}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md font-mono bg-[var(--content)] border border-[var(--border)]">
                        {l.modelUsed || "—"}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums whitespace-nowrap">{l.questionCount}</td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums whitespace-nowrap">{l.latencyMs} ms</td>
                    <td className="py-2.5 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-medium whitespace-nowrap ${
                          l.status === "success"
                            ? "bg-emerald-500/15 text-emerald-600"
                            : "bg-red-500/15 text-red-500"
                        }`}
                      >
                        {l.status === "success" ? "Thành công" : l.errorMessage || `Lỗi (${l.httpStatus})`}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
