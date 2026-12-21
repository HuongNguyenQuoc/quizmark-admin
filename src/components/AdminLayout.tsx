import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Cpu, HardDrive, LayoutDashboard, Settings, Users } from "lucide-react";
import { BrandLogo, BrandWordmark } from "./BrandLogo";

const NAV_ITEMS = [
  { to: "/", label: "Tổng quan", icon: LayoutDashboard, end: true },
  { to: "/users", label: "Giáo viên", icon: Users, end: false },
  { to: "/ai", label: "Giám sát AI", icon: Cpu, end: false },
  { to: "/storage", label: "Lưu trữ S3", icon: HardDrive, end: false }
];

const SETTINGS_SUB_ITEMS = [
  { to: "/settings/profile", label: "Hồ sơ & Giao diện" },
  { to: "/settings/security", label: "Bảo mật & Phiên" },
  { to: "/settings/audit-log", label: "Nhật ký thao tác" }
];

export function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const isSettingsRoute = location.pathname.startsWith("/settings");
  const [settingsOpen, setSettingsOpen] = useState(isSettingsRoute);

  useEffect(() => {
    if (isSettingsRoute) {
      setSettingsOpen(true);
    }
  }, [isSettingsRoute]);

  const handleToggleSettings = () => {
    const next = !settingsOpen;
    setSettingsOpen(next);
    if (next && !isSettingsRoute) {
      navigate("/settings/profile");
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      <aside className="w-full md:w-64 shrink-0 bg-[var(--sidebar)] border-b md:border-b-0 md:border-r border-[var(--border)] p-3.5 flex flex-col md:justify-between gap-3 md:min-h-screen">
        {/* Khối trên: Logo + 4 mục chính */}
        <div className="flex md:flex-col gap-3 w-full min-w-0">
          <div className="hidden md:flex items-center gap-2.5 px-2 py-2">
            <BrandLogo size="sm" />
            <BrandWordmark size="sm" />
          </div>

          <nav className="flex md:flex-col gap-1 overflow-x-auto whitespace-nowrap w-full">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] transition ${
                    isActive
                      ? "nav-active"
                      : "text-[var(--muted-foreground)] hover:bg-[var(--content)] hover:text-[var(--foreground)]"
                  }`
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                <span>{label}</span>
              </NavLink>
            ))}

            {/* Nút Cài đặt cho màn hình Mobile */}
            <button
              type="button"
              onClick={handleToggleSettings}
              className={`flex md:hidden items-center gap-2 px-3 py-2.5 rounded-xl text-[13px] transition ${
                isSettingsRoute
                  ? "nav-active"
                  : "text-[var(--muted-foreground)] hover:bg-[var(--content)]"
              }`}
            >
              <Settings className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
              <span>Cài đặt</span>
            </button>
          </nav>
        </div>

        {/* Sub-tabs Cài đặt cho Mobile */}
        {settingsOpen && (
          <div className="flex md:hidden items-center gap-1.5 overflow-x-auto whitespace-nowrap pt-1 border-t border-[var(--border)]">
            {SETTINGS_SUB_ITEMS.map((sub) => (
              <NavLink
                key={sub.to}
                to={sub.to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-xs transition ${
                    isActive
                      ? "brand-bg text-white font-semibold"
                      : "bg-[var(--content)] text-[var(--muted-foreground)]"
                  }`
                }
              >
                {sub.label}
              </NavLink>
            ))}
          </div>
        )}

        {/* Khối Bottom-Left Desktop: Cài đặt (xổ xuống 3 mục con) */}
        <div className="hidden md:block mt-auto pt-3 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={handleToggleSettings}
            className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] text-left transition ${
              isSettingsRoute
                ? "nav-active"
                : "text-[var(--muted-foreground)] hover:bg-[var(--content)] hover:text-[var(--foreground)]"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Settings className="w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
              <span>Cài đặt</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                settingsOpen ? "rotate-180" : ""
              }`}
              strokeWidth={2}
            />
          </button>

          {settingsOpen && (
            <div className="flex flex-col gap-0.5 mt-1.5 ml-4 pl-3 border-l border-[var(--border)]">
              {SETTINGS_SUB_ITEMS.map((sub) => (
                <NavLink
                  key={sub.to}
                  to={sub.to}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-lg text-[13px] text-left transition ${
                      isActive
                        ? "bg-[#1565C0]/14 text-[#1565C0] dark:bg-sky-400/15 dark:text-sky-400 font-semibold"
                        : "text-[var(--muted-foreground)] hover:bg-[var(--content)] hover:text-[var(--foreground)]"
                    }`
                  }
                >
                  {sub.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 md:p-6 max-w-6xl w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
