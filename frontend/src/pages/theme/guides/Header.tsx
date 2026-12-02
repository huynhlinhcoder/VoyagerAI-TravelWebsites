import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ROUTER } from "../../../routes/paths";
import { AuthUser } from "../../../store/auth";
import { guidePageMeta } from "./nav";

type HeaderProps = {
  user: AuthUser;
  menuOpen: boolean;
  onMenuToggle: () => void;
  action?: ReactNode;
};

export default function Header({ user, menuOpen, onMenuToggle, action }: HeaderProps) {
  const { pathname } = useLocation();
  const meta = guidePageMeta(pathname);
  const publicProfile = user.id ? `${ROUTER.USER.guides}/${user.id}` : ROUTER.USER.guides;

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-[#171717]/10 bg-[#F5F1E8]/90 px-5 backdrop-blur-xl sm:px-6 lg:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuToggle}
          aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
          aria-expanded={menuOpen}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#171717]/15 lg:hidden"
        >
          <span className="relative block h-4 w-4">
            <span className={`absolute left-0 top-1 block h-px w-4 bg-[#171717] transition ${menuOpen ? "translate-y-[3px] rotate-45" : ""}`} />
            <span className={`absolute left-0 top-3 block h-px w-4 bg-[#171717] transition ${menuOpen ? "-translate-y-[3px] -rotate-45" : ""}`} />
          </span>
        </button>
        <div className="min-w-0">
          <p className="font-mono text-[9px] uppercase tracking-[.2em] text-[#C85C3B]">{meta.eyebrow}</p>
          <p className="truncate font-serif text-xl leading-tight tracking-[-.03em] sm:text-2xl">{meta.title}</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {action}
        <Link
          to={publicProfile}
          className="hidden rounded-full border border-[#171717]/15 px-3.5 py-2 text-[11px] font-semibold transition hover:border-[#171717] sm:inline-flex"
        >
          Trang công khai
        </Link>
        <Link
          to={ROUTER.GUIDE.profile}
          className="flex items-center gap-2 rounded-full border border-[#171717]/10 py-1 pl-1 pr-3 transition hover:border-[#171717]"
        >
          <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-[#D8C9AD] text-[11px] font-semibold">
            {user.avatarUrl ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" /> : user.name.charAt(0).toUpperCase()}
          </span>
          <span className="hidden max-w-28 truncate text-[11px] font-semibold sm:block">{user.name}</span>
        </Link>
      </div>
    </header>
  );
}
