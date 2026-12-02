import { NavLink } from "react-router-dom";
import { ROUTER } from "../../../routes/paths";
import { AuthUser } from "../../../store/auth";
import { GUIDE_NAV } from "./nav";

type SidebarProps = {
  user: AuthUser;
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
};

export default function Sidebar({ user, open, onClose, onLogout }: SidebarProps) {
  return (
    <>
      <button
        type="button"
        aria-label="Đóng menu"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/40 transition lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[250px] flex-col bg-[#171717] px-6 py-7 text-white transition-transform lg:static lg:min-h-screen lg:translate-x-0 lg:border-r lg:border-white/10 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between">
          <NavLink to={ROUTER.GUIDE.home} onClick={onClose} className="text-2xl font-bold tracking-[-.05em]">
            ROUTE<span className="text-[#C85C3B]">/</span>
          </NavLink>
          <span className="rounded-full border border-white/15 px-2 py-1 font-mono text-[8px] uppercase tracking-widest text-[#E6AD93]">
            Guide
          </span>
        </div>

        <nav aria-label="Khu vực hướng dẫn viên" className="mt-8 flex flex-1 flex-col gap-1">
          {GUIDE_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={"end" in item ? item.end : false}
              onClick={onClose}
              className={({ isActive }) =>
                `whitespace-nowrap px-3 py-3 text-sm transition ${isActive ? "bg-white text-[#171717]" : "text-white/55 hover:text-white"}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="mt-8 border-t border-white/10 pt-6">
          <p className="font-mono text-[9px] uppercase tracking-[.2em] text-white/30">Đăng nhập với</p>
          <p className="mt-2 truncate text-sm">{user.name}</p>
          <p className="mt-1 truncate text-xs text-white/35">{user.email}</p>
          <NavLink
            to="/"
            onClick={onClose}
            className="mt-4 block text-xs text-white/45 underline-offset-4 transition hover:text-white hover:underline"
          >
            Xem trang khám phá →
          </NavLink>
          <button
            type="button"
            onClick={onLogout}
            className="mt-5 w-full border border-white/20 px-3 py-2.5 text-left text-xs font-medium text-white/80 transition hover:border-[#E6AD93] hover:bg-[#C85C3B] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6AD93]"
          >
            Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
