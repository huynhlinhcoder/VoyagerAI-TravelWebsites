import { ReactNode, useMemo, useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import { authApi } from "../../../lib/api";
import { useAuth } from "../../../store/auth";
import { GuideChromeContext } from "./chrome";
import Header from "./Header";
import Sidebar from "./Sidebar";

export default function MasterLayoutGuide() {
  const user = useAuth((state) => state.user);
  const clearSession = useAuth((state) => state.logout);
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerAction, setHeaderAction] = useState<ReactNode>(null);
  const chrome = useMemo(() => ({ setHeaderAction }), []);

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "guide") return <Navigate to="/" replace />;

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
      navigate("/login", { replace: true });
    }
  };

  return (
    <GuideChromeContext.Provider value={chrome}>
      <div className="min-h-screen bg-[#F5F1E8] text-[#171717] lg:grid lg:grid-cols-[250px_1fr]">
        <Sidebar user={user} open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={logout} />
        <div className="flex min-w-0 flex-col">
          <Header
            user={user}
            menuOpen={menuOpen}
            onMenuToggle={() => setMenuOpen((open) => !open)}
            action={headerAction}
          />
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </div>
    </GuideChromeContext.Provider>
  );
}
