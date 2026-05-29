import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Home, Search, Heart, ListChecks, History, LogOut, MapPin } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const NAV = [
  { to: "/app", icon: Home, label: "Início", end: true, id: "home" },
  { to: "/app/search", icon: Search, label: "Buscar", id: "search" },
  { to: "/app/lists", icon: ListChecks, label: "Listas", id: "lists" },
  { to: "/app/favorites", icon: Heart, label: "Favoritos", id: "favorites" },
  { to: "/app/history", icon: History, label: "Histórico", id: "history" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen pb-24 md:pb-0">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <NavLink to="/app" className="flex items-center gap-2" data-testid="header-logo">
            <div className="w-9 h-9 rounded-xl bg-sky-200 flex items-center justify-center shadow-card">
              <MapPin className="w-5 h-5 text-sky-900" />
            </div>
            <span className="kalirr-logo text-xl">KALIRR</span>
          </NavLink>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => (
              <NavLink
                key={n.id}
                to={n.to}
                end={n.end}
                data-testid={`nav-desktop-${n.id}`}
                className={({ isActive }) =>
                  `px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    isActive ? "bg-sky-100 text-sky-900" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-2 text-sm text-slate-600" data-testid="header-user">
              <div className="w-8 h-8 rounded-full bg-sky-100 flex items-center justify-center text-sky-900 font-semibold">
                {user?.name?.[0]?.toUpperCase() || "U"}
              </div>
              <span className="hidden lg:inline font-medium text-slate-800">{user?.name}</span>
            </div>
            <button
              onClick={handleLogout}
              data-testid="logout-btn"
              className="p-2 rounded-full hover:bg-slate-100 text-slate-600 transition-colors"
              aria-label="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        <Outlet />
      </main>

      {/* Bottom Nav (mobile) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white/90 backdrop-blur-xl border-t border-slate-100 shadow-[0_-4px_20px_rgba(0,0,0,0.03)]"
        data-testid="bottom-nav"
      >
        <div className="grid grid-cols-5">
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <NavLink
                key={n.id}
                to={n.to}
                end={n.end}
                data-testid={`nav-mobile-${n.id}`}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-3 gap-1 text-[11px] font-medium transition-colors ${
                    isActive ? "text-sky-900" : "text-slate-500"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className={`p-1.5 rounded-full ${isActive ? "bg-sky-100" : ""}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    {n.label}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
