import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "../context/ToastContext";
import { adminApi, type AiConfig, type AiLogsResponse } from "../lib/adminApi";
import { formatDateTime, formatTimeShort } from "../lib/format";

type ProviderFilter = "all" | "gemini" | "groq" | "error";

export function AiMonitorPage() {
  const { showToast } = useToast();
  const [config, setConfig] = useState<AiConfig>({
    geminiEnabled: true,
    groqEnabled: true,
    dailyAiLimitPerUser: 50,
    updatedAt: null
  });
  const [logsRes, setLogsRes] = useState<AiLogsResponse | null>(null);
  const [providerFilter, setProviderFilter] = useState<ProviderFilter>("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, logs] = await Promise.all([adminApi.getAiConfig(), adminApi.getAiLogs(7)]);
      setConfig(cfg);
      setLogsRes(logs);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Không tải được dữ liệu AI", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveConfig = async () => {
    setSaving(true);
    try {
      const saved = await adminApi.saveAiConfig({
        geminiEnabled: config.geminiEnabled,
        groqEnabled: config.groqEnabled,
        dailyAiLimitPerUser: Math.max(0, Math.floor(Number(config.dailyAiLimitPerUser) || 0))
      });
      setConfig(saved);
      showToast(
        !saved.geminiEnabled && !saved.groqEnabled
          ? "Đã lưu (cả Gemini và Groq đều đang tắt)"
          : "Đã lưu cấu hình AI",
        !saved.geminiEnabled && !saved.groqEnabled ? "error" : "success"
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Lưu cấu hình thất bại", "error");
    } finally {
      setSaving(false);
    }
  };

  const filteredLogs = useMemo(() => {
    const items = logsRes?.logs || [];
    return items.filter((l) => {
      if (providerFilter === "gemini") return l.provider === "gemini";
      if (providerFilter === "groq") return l.provider === "groq";
      if (providerFilter === "error") return l.status !== "success";
      return true;
    });
  }, [logsRes, providerFilter]);

  const m = logsRes?.metrics;
  const geminiShare = m && m.total > 0 ? Math.round((m.geminiCount / m.total) * 100) : 0;
  const groqShare = m && m.total > 0 ? Math.round((m.groqCount / m.total) * 100) : 0;

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold tracking-tight">Giám sát AI</h1>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Cấu hình hệ thống AI</h2>
          {config.updatedAt && (
            <span className="text-xs text-[var(--muted-foreground)]">
              Cập nhật: {formatDateTime(config.updatedAt)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--content)] flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold">Gemini</div>
              <div className="text-xs text-[var(--muted-foreground)] mt-0.5">4-hydrogen · 3.6-flash</div>
            </div>
            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, geminiEnabled: !c.geminiEnabled }))}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                config.geminiEnabled ? "bg-[#1565C0]" : "bg-gray-400/50"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  config.geminiEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--content)] flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold">Groq</div>
              <div className="text-xs text-[var(--muted-foreground)] mt-0.5">qwen/qwen3.8-27b</div>
            </div>
            <button
              type="button"
              onClick={() => setConfig((c) => ({ ...c, groqEnabled: !c.groqEnabled }))}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                config.groqEnabled ? "bg-[#1565C0]" : "bg-gray-400/50"
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  config.groqEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--content)] flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold">Hạn mức / ngày</div>
              <div className="text-xs text-[var(--muted-foreground)] mt-0.5">0 = không giới hạn</div>
            </div>
            <input
              type="number"
              min={0}
              max={10000}
              value={config.dailyAiLimitPerUser}
              onChange={(e) =>
                setConfig((c) => ({ ...c, dailyAiLimitPerUser: Math.max(0, Number(e.target.value) || 0) }))
              }
              className="w-20 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-xs font-mono font-bold text-center"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveConfig()}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white brand-bg hover:opacity-95 disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : "Lưu cấu hình"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="text-xs text-[var(--muted-foreground)]">Độ trễ TB Gemini</div>
          <div className="text-xl font-bold mt-1 font-mono">{(m?.avgGeminiLatencyMs || 0).toLocaleString()} ms</div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">{geminiShare}% tổng lượt</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="text-xs text-[var(--muted-foreground)]">Độ trễ TB Groq</div>
          <div className="text-xl font-bold mt-1 font-mono text-sky-600">
            {(m?.avgGroqLatencyMs || 0).toLocaleString()} ms
          </div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">{groqShare}% tổng lượt</div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <div className="text-xs text-[var(--muted-foreground)]">Tỷ lệ lỗi</div>
          <div className="text-xl font-bold mt-1 font-mono text-red-500">{m?.errorRate ?? 0}%</div>
          <div className="text-xs text-[var(--muted-foreground)] mt-0.5">{m?.errorCount ?? 0} lượt / 7 ngày</div>
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold">Nhật ký chấm AI</h2>
          <div className="flex items-center gap-1.5 text-xs">
            {(
              [
                ["all", "Tất cả"],
                ["gemini", "Gemini"],
                ["groq", "Groq"],
                ["error", "Lỗi"]
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setProviderFilter(k)}
                className={`px-2.5 py-1 rounded-lg border ${
                  providerFilter === k
                    ? "border-[#1565C0] bg-[#1565C0]/15 text-[#1565C0] font-semibold"
                    : "border-[var(--border)] text-[var(--muted-foreground)]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[650px]">
            <thead className="text-[var(--muted-foreground)] border-b border-[var(--border)]">
              <tr>
                <th className="py-2 pr-3 font-medium">Giờ</th>
                <th className="py-2 pr-3 font-medium">Giáo viên</th>
                <th className="py-2 pr-3 font-medium">Provider</th>
                <th className="py-2 pr-3 font-medium">Model</th>
                <th className="py-2 pr-3 font-medium">Số câu</th>
                <th className="py-2 pr-3 font-medium">Độ trễ</th>
                <th className="py-2 font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[var(--muted-foreground)]">
                    Đang tải nhật ký...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[var(--muted-foreground)]">
                    Chưa có nhật ký nào.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l, idx) => (
                  <tr key={`${l.timestamp}-${idx}`}>
                    <td className="py-2.5 pr-3 font-mono text-[var(--muted-foreground)] whitespace-nowrap">
                      {formatTimeShort(l.timestamp)}
                    </td>
                    <td className="py-2.5 pr-3 font-medium whitespace-nowrap">{l.email || l.uid || "—"}</td>
                    <td className="py-2.5 pr-3 uppercase font-mono whitespace-nowrap">
                      {l.provider === "none" ? "—" : l.provider}
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-[var(--content)] border border-[var(--border)] font-mono">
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
