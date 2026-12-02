import { NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import { authApi } from "../../lib/api";
import { useAuth } from "../../store/auth";

const items = [
  ["/admin", "Overview"], ["/admin/users", "Users"], ["/admin/guides", "Guide approvals"],
  ["/admin/content", "Destinations & events"], ["/admin/tours", "Tour moderation"], ["/admin/transactions", "Transactions"],
];

export default function AdminLayout() {
  const user = useAuth((state) => state.user);
  const clearSession = useAuth((state) => state.logout);
  const navigate = useNavigate();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
      navigate("/login", { replace: true });
    }
  };
  return <div className="min-h-screen bg-[#F5F1E8] text-[#171717] lg:grid lg:grid-cols-[250px_1fr]">
    <aside className="border-b border-[#171717]/10 bg-[#171717] px-6 py-7 text-white lg:min-h-screen lg:border-b-0 lg:border-r lg:px-7">
      <div className="flex items-center justify-between lg:block"><div className="text-2xl font-bold tracking-[-.05em]">ROUTE<span className="text-[#C85C3B]">/</span></div><span className="rounded-full border border-white/15 px-2 py-1 font-mono text-[8px] uppercase tracking-widest text-white/50">Admin</span></div>
      <nav className="mt-8 flex gap-1 overflow-x-auto lg:flex-col">{items.map(([to, label]) => <NavLink end={to === "/admin"} key={to} to={to} className={({ isActive }) => `whitespace-nowrap px-3 py-3 text-sm transition ${isActive ? "bg-white text-[#171717]" : "text-white/55 hover:text-white"}`}>{label}</NavLink>)}</nav>
      <div className="mt-8 border-t border-white/10 pt-6"><p className="font-mono text-[9px] uppercase tracking-[.2em] text-white/30">Đăng nhập với</p><p className="mt-2 truncate text-sm">{user.name}</p><p className="hidden pt-4 text-xs leading-5 text-white/35 lg:block">Khu vực quản trị riêng tư</p><button type="button" onClick={logout} className="mt-5 w-full border border-white/20 px-3 py-2.5 text-left text-xs font-medium text-white/80 transition hover:border-[#E6AD93] hover:bg-[#C85C3B] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6AD93]">Đăng xuất</button></div>
    </aside><main className="min-w-0"><Outlet /></main>
  </div>;
}
