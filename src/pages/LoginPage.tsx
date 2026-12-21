import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { BrandLogo, BrandWordmark } from "../components/BrandLogo";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/adminApi";

export function LoginPage() {
  const { admin, login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (admin) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError("Vui lòng nhập tên đăng nhập và mật khẩu.");
      return;
    }
    setSubmitting(true);
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Không thể kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--card)] p-7 shadow-xl space-y-6"
      >
        <div className="flex flex-col items-center text-center gap-2.5">
          <BrandLogo size="lg" />
          <BrandWordmark size="lg" />
        </div>

        <div className="space-y-3.5">
          <div>
            <label htmlFor="username" className="block text-xs font-medium mb-1">
              Tên đăng nhập
            </label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Nhập tên đăng nhập"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--content)] text-xs focus:outline-2 focus:outline-[#1565C0]"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium mb-1">
              Mật khẩu
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--content)] text-xs focus:outline-2 focus:outline-[#1565C0]"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/12 border border-red-500/30 text-red-500 px-3 py-2 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl text-xs font-semibold text-white brand-bg hover:opacity-95 disabled:opacity-50 mt-1"
          >
            {submitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </div>
      </form>
    </div>
  );
}
