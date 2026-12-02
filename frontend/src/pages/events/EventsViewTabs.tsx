import { Link, useLocation } from "react-router-dom";

export default function EventsViewTabs() {
  const { pathname } = useLocation();

  const tabs = [
    {
      to: "/events",
      label: "Danh Mục Biên Tập",
      badge: "CATALOG",
      icon: (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
          <line x1="8" y1="7" x2="16" y2="7" />
          <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
      ),
      exact: true,
    },
    {
      to: "/events/calendar",
      label: "Niên Lịch Mộc Bản (24 Tiết Khí)",
      badge: "ALMANAC",
      icon: (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="4" width="18" height="18" rx="1" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
      exact: false,
    },
    {
      to: "/events/map",
      label: "Sa Bàn Trắc Địa & Hải Đồ",
      badge: "MAP EXPEDITION",
      icon: (
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" fillOpacity="0.3" />
        </svg>
      ),
      exact: false,
    },
  ];

  return (
    <div className="w-full border-b border-[#171717]/15 bg-[#E9E2D4]/90 backdrop-blur-sm px-6 py-2">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            CHẾ ĐỘ TRẢI NGHIỆM:
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider">
          {tabs.map((tab) => {
            const isActive = tab.exact ? pathname === tab.to : pathname.startsWith(tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`flex items-center gap-1.5 border px-3 py-1.5 transition ${
                  isActive
                    ? "border-[#171717] bg-[#171717] text-white shadow-[2px_2px_0px_#C85C3B]"
                    : "border-[#171717]/20 bg-white/80 text-[#171717]/75 hover:border-[#171717] hover:bg-white hover:text-[#171717]"
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span
                  className={`text-[8px] px-1 py-0.2 rounded ${
                    isActive ? "bg-[#C85C3B] text-white" : "bg-[#171717]/5 text-[#171717]/50"
                  }`}
                >
                  {tab.badge}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
