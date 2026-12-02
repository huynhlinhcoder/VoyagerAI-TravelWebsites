import { useEffect, useState, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { authApi, getStoredAccessToken, notificationsApi, NotificationItem } from "../../../lib/api";
import { showToast } from "../../../lib/toast";
import { ROUTER } from "../../../routes/paths";
import { AuthUser, useAuth } from "../../../store/auth";

interface NavSubItem {
  to: string;
  badge: string;
  label: string;
  sublabel: string;
  tag?: string;
}

interface NavGroup {
  id: string;
  label: string;
  index: string;
  matchPaths: string[];
  items: NavSubItem[];
}

const navGroups: NavGroup[] = [
  {
    id: "explore",
    label: "Khám phá",
    index: "01",
    matchPaths: ["/destinations", "/tours"],
    items: [
      {
        to: "/destinations",
        badge: "01",
        label: "Điểm đến bản địa",
        sublabel: "Tọa độ 63 tỉnh thành & chỉ dẫn thực địa",
      },
      {
        to: "/tours",
        badge: "02",
        label: "Tour tuyển chọn",
        sublabel: "Cung đường độc bản cùng Guide bản địa",
      },
    ],
  },
  {
    id: "events",
    label: "Sự kiện",
    index: "02",
    matchPaths: ["/events"],
    items: [
      {
        to: "/events",
        badge: "01",
        label: "Tất cả sự kiện",
        sublabel: "Lễ hội mùa vụ & nghi thức cổ truyền",
      },
      {
        to: "/events/calendar",
        badge: "02",
        label: "Niên lịch 24 Tiết khí",
        sublabel: "Lịch mộc bản âm dương & thời vụ canh tác",
        tag: "MỚI",
      },
      {
        to: "/events/map",
        badge: "03",
        label: "Hải đồ Thực địa",
        sublabel: "Sa bàn viễn thám & radar định vị sự kiện",
        tag: "RADAR",
      },
    ],
  },
  {
    id: "community",
    label: "Cộng đồng",
    index: "03",
    matchPaths: ["/trips/public", "/guides", "/become-guide"],
    items: [
      {
        to: "/trips/public",
        badge: "01",
        label: "Nhật ký hành trình",
        sublabel: "Lộ trình thực tế từ cộng đồng lữ khách",
      },
      {
        to: "/guides",
        badge: "02",
        label: "Mạng lưới Guide",
        sublabel: "Đội ngũ dẫn đường am hiểu địa phương",
      },
      {
        to: "/become-guide",
        badge: "03",
        label: "Trở thành Guide",
        sublabel: "Đăng ký mở tour & gia nhập hệ thống ROUTE",
      },
    ],
  },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const navigate = useNavigate();
  const location = useLocation();

  const storedUser = useAuth((state) => state.user);
  const storedUserId = storedUser?.id;
  const setSession = useAuth((state) => state.setSession);
  const rememberMe = useAuth((state) => state.rememberMe);
  const clearSession = useAuth((state) => state.logout);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const previousUnreadCountRef = useRef<number | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const closeMenu = () => {
    setMobileOpen(false);
    setAccountOpen(false);
    setOpenDropdown(null);
    setNotificationsOpen(false);
  };

  // Close menus on page route transition
  useEffect(() => {
    closeMenu();
  }, [location.pathname]);

  const handleMouseEnter = (id: string) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setOpenDropdown(id);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setOpenDropdown(null);
    }, 180);
  };

  const toggleDropdown = (id: string) => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setOpenDropdown((prev) => (prev === id ? null : id));
  };

  const isGroupActive = (group: NavGroup) => {
    return group.matchPaths.some(
      (path) => location.pathname === path || location.pathname.startsWith(`${path}/`)
    );
  };

  useEffect(() => {
    if (!user) {
      previousUnreadCountRef.current = null;
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    notificationsApi
      .list()
      .then(({ notifications: items, unreadCount: count }) => {
        setNotifications(items);
        setUnreadCount(count);
      })
      .catch(() => undefined);
  }, [user]);

  useEffect(() => {
    if (!user || previousUnreadCountRef.current === null) {
      previousUnreadCountRef.current = unreadCount;
      return;
    }

    if (unreadCount > previousUnreadCountRef.current && !notificationsOpen) {
      const newest = [...notifications]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .find((item) => !item.readAt);

      if (newest) {
        showToast({
          title: "Thông báo mới",
          message: newest.title,
          type: "info",
        });
      }
    }

    previousUnreadCountRef.current = unreadCount;
  }, [user, notifications, unreadCount, notificationsOpen]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setAccountOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (navRef.current && !navRef.current.contains(target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Escape key listener to close dropdowns
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    let active = true;
    const accessToken = getStoredAccessToken();
    if (!storedUserId || !accessToken) {
      setUser(null);
      return;
    }

    authApi
      .me()
      .then((current) => {
        if (!active) return;
        const authenticated: AuthUser = {
          id: current._id,
          name: current.name,
          email: current.email,
          avatarUrl: current.avatarUrl,
          role: current.role,
          emailVerified: current.emailVerified,
        };
        setSession(authenticated, accessToken, rememberMe);
        setUser(authenticated);
      })
      .catch(() => {
        if (active) {
          clearSession();
          setUser(null);
        }
      });

    return () => {
      active = false;
    };
  }, [storedUserId, setSession, clearSession, rememberMe]);

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      clearSession();
      closeMenu();
    }
  };

  const markNotificationRead = async (notification: NotificationItem) => {
    if (notification.readAt) return;
    setNotifications((current) =>
      current.map((item) =>
        item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item
      )
    );
    setUnreadCount((count) => Math.max(0, count - 1));
    await notificationsApi.markRead(notification._id).catch(() => undefined);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/destinations?q=${encodeURIComponent(searchQuery.trim())}`);
      closeMenu();
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[#171717]/15 bg-[#F5F1E8]/95 backdrop-blur-md">
      {/* ARCHIVAL DISPATCH TOP BAR */}
      <div className="border-b border-[#171717]/10 bg-[#E9E2D4]/75 px-6 py-1">
        <div className="mx-auto flex max-w-7xl items-center justify-between font-mono text-[9px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#54724A] animate-pulse" />
            <span>ARCHIVAL DISPATCH: NO. 24/VN</span>
          </div>
          <span className="hidden md:inline">MẠNG LƯỚI KHÁM PHÁ BẢN ĐỊA &amp; HÀNH TRÌNH CHỌN LỌC</span>
          <span className="hidden sm:inline">HANOI — SAIGON — DA NANG</span>
        </div>
      </div>

      {/* HEADER MAIN BAR */}
      <div className="mx-auto flex h-[66px] max-w-7xl items-center justify-between px-6 sm:px-8 lg:px-10">
        {/* BRAND & TRANSIT DESK */}
        <div className="flex items-center gap-5 shrink-0">
          <Link to={ROUTER.USER.home} className="flex flex-col group">
            <div className="flex items-baseline gap-1">
              <span className="font-serif text-2xl font-bold tracking-tight text-[#171717] group-hover:text-[#C85C3B] transition-colors leading-none">
                ROUTE
              </span>
              <span className="font-mono text-[9px] text-[#C85C3B] font-semibold uppercase tracking-wider ml-1">
                N° 402
              </span>
            </div>
            <span className="font-mono text-[8px] uppercase tracking-wider text-[#171717]/45 mt-0.5 hidden sm:block">
              BẢN ĐỒ &amp; HÀNH TRÌNH THỰC ĐỊA
            </span>
          </Link>
        </div>

        {/* CENTER NAVIGATION (STREAMLINED DROPDOWNS & TABS) */}
        <nav
          ref={navRef}
          className="hidden lg:flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider"
        >
          {navGroups.map((group) => {
            const groupActive = isGroupActive(group);
            const isOpen = openDropdown === group.id;

            return (
              <div
                key={group.id}
                className="relative"
                onMouseEnter={() => handleMouseEnter(group.id)}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  type="button"
                  onClick={() => toggleDropdown(group.id)}
                  aria-expanded={isOpen}
                  className={`flex items-center gap-1.5 px-3 py-1.5 uppercase transition ${
                    groupActive
                      ? "bg-[#C85C3B] text-white shadow-[2px_2px_0px_#171717]"
                      : isOpen
                      ? "bg-[#171717] text-white shadow-[2px_2px_0px_#C85C3B]"
                      : "text-[#171717]/80 hover:bg-[#171717]/5 hover:text-[#171717]"
                  }`}
                >
                  <span>{group.label}</span>
                  <span
                    className={`text-[9px] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  >
                    ▾
                  </span>
                </button>

                {/* DROPDOWN POPOVER CARD */}
                {isOpen && (
                  <div className="absolute left-0 top-full pt-1.5 z-50 min-w-[280px]">
                    <div className="overflow-hidden border border-[#171717] bg-white shadow-[4px_4px_0px_#171717]">
                      {/* Subheader */}
                      <div className="flex items-center justify-between border-b border-[#171717]/10 bg-[#F5F1E8] px-3.5 py-2">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                          DANH MỤC // {group.label.toUpperCase()}
                        </span>
                        <span className="font-mono text-[9px] text-[#171717]/40">N° {group.index}</span>
                      </div>

                      {/* Submenu List */}
                      <div className="p-1 divide-y divide-[#171717]/5 font-mono">
                        {group.items.map((item) => {
                          const isItemActive =
                            location.pathname === item.to ||
                            location.pathname.startsWith(`${item.to}/`);
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => setOpenDropdown(null)}
                              className={`group/item flex items-start gap-2.5 p-2.5 transition text-left ${
                                isItemActive
                                  ? "bg-[#F5F1E8] border-l-2 border-[#C85C3B]"
                                  : "hover:bg-[#F5F1E8] border-l-2 border-transparent hover:border-[#171717]"
                              }`}
                            >
                              <span
                                className={`font-mono text-[10px] font-bold ${
                                  isItemActive
                                    ? "text-[#C85C3B]"
                                    : "text-[#171717]/40 group-hover/item:text-[#171717]"
                                }`}
                              >
                                {item.badge}
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-xs font-bold font-serif leading-none ${
                                      isItemActive
                                        ? "text-[#C85C3B]"
                                        : "text-[#171717] group-hover/item:text-[#C85C3B]"
                                    }`}
                                  >
                                    {item.label}
                                  </span>
                                  {item.tag && (
                                    <span className="px-1 py-0.5 bg-[#C85C3B]/10 border border-[#C85C3B]/30 text-[#C85C3B] font-mono text-[8px] font-bold leading-none">
                                      {item.tag}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 font-sans text-[11px] text-[#171717]/55 leading-snug line-clamp-1">
                                  {item.sublabel}
                                </p>
                              </div>
                              <span
                                className={`text-xs transition-transform group-hover/item:translate-x-0.5 ${
                                  isItemActive
                                    ? "text-[#C85C3B]"
                                    : "text-[#171717]/30 group-hover/item:text-[#171717]"
                                }`}
                              >
                                →
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* SINGLE DIRECT LINK: PRICING */}
          <NavLink
            to="/pricing"
            className={({ isActive }) =>
              `px-3 py-1.5 transition uppercase ${
                isActive
                  ? "bg-[#C85C3B] text-white shadow-[2px_2px_0px_#171717]"
                  : "text-[#171717]/80 hover:bg-[#171717]/5 hover:text-[#171717]"
              }`
            }
          >
            Bảng giá
          </NavLink>
        </nav>

        {/* RIGHT ACTIONS: SEARCH, QUICK ACTION, NOTIFICATIONS, USER */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {/* EDITORIAL SEARCH BAR WITH INTEGRATED SUBMIT BUTTON */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <div className="flex items-center border border-[#171717] bg-white shadow-[2px_2px_0px_#171717] focus-within:border-[#C85C3B] focus-within:shadow-[3px_3px_0px_#C85C3B] transition-all">
              <span className="pl-2.5 pr-1.5 text-[#171717]/50">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                type="text"
                placeholder="Tìm điểm đến, tour..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-28 xl:w-44 py-1.5 pr-2 text-xs font-mono placeholder-[#171717]/40 outline-none bg-transparent transition-all focus:w-40 xl:focus:w-56"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="pr-2 text-[#171717]/40 hover:text-[#171717] text-xs font-mono"
                  title="Xóa tìm kiếm"
                >
                  ✕
                </button>
              )}
              <button
                type="submit"
                className="border-l border-[#171717]/20 bg-[#F5F1E8] px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-wider text-[#171717] hover:bg-[#C85C3B] hover:text-white transition-colors flex items-center gap-1 shrink-0"
                title="Thực hiện tìm kiếm"
              >
                <span>TÌM</span>
                <span className="text-[9px]">→</span>
              </button>
            </div>
          </form>

          {/* QUICK CREATE ACTION */}
          <Link
            to="/trips/new"
            className="route-btn route-btn-accent py-1.5 px-3.5 text-xs font-mono font-bold tracking-wider flex items-center gap-1.5 shadow-[2px_2px_0px_#171717] hover:shadow-[3px_3px_0px_#171717] hover:-translate-y-0.5 transition-all shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>TẠO CHUYẾN ĐI</span>
          </Link>

          {/* PASS STATUS OR LOGIN */}
          {user ? (
            <div className="flex items-center gap-2.5">
              {/* NOTIFICATION */}
              <div className="relative" ref={notificationsRef}>
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  aria-label="Thông báo"
                  className="relative p-1.5 text-[#171717]/70 hover:text-[#171717] transition"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#C85C3B] font-mono text-[8px] font-bold text-white shadow-sm">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notificationsOpen && (
                  <div className="absolute right-0 mt-3 w-80 overflow-hidden border border-[#171717] bg-white shadow-[4px_4px_0px_#171717] z-50">
                    <div className="border-b border-[#171717]/10 bg-[#F5F1E8] p-3 flex justify-between items-center font-mono text-[10px] uppercase text-[#171717]/70">
                      <span className="font-bold text-[#C85C3B]">THÔNG BÁO THỰC ĐỊA</span>
                      <span>{unreadCount} MỚI</span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-[#171717]/10 text-xs">
                      {notifications.length > 0 ? (
                        notifications.map((n) => (
                          <div
                            key={n._id}
                            onClick={() => markNotificationRead(n)}
                            className="p-3 hover:bg-[#F5F1E8] cursor-pointer transition"
                          >
                            <p className="font-semibold text-[#171717]">{n.title}</p>
                            <p className="text-[11px] text-[#171717]/60 mt-0.5">{n.message}</p>
                          </div>
                        ))
                      ) : (
                        <p className="p-4 text-center text-[#171717]/40 font-mono text-[11px]">
                          Không có thông báo mới
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* USER PROFILE AVATAR DROPDOWN */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setAccountOpen(!accountOpen)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#171717]/20 bg-[#171717] text-white overflow-hidden shadow-sm hover:scale-105 transition"
                >
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-mono text-xs font-bold">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                </button>

                {accountOpen && (
                  <div className="absolute right-0 mt-3 w-56 border border-[#171717] bg-white shadow-[4px_4px_0px_#171717] z-50 font-mono text-xs divide-y divide-[#171717]/10">
                    <div className="p-3 bg-[#F5F1E8]/60">
                      <p className="font-bold text-[#171717] truncate">{user.name}</p>
                      <p className="text-[10px] text-[#171717]/50 truncate">{user.email}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        to="/profile"
                        onClick={closeMenu}
                        className="block px-3 py-2 hover:bg-[#F5F1E8] transition"
                      >
                        Hồ sơ &amp; Thẻ lữ hành
                      </Link>
                      <Link
                        to="/trips/mine"
                        onClick={closeMenu}
                        className="block px-3 py-2 hover:bg-[#F5F1E8] transition"
                      >
                        Hành trình của tôi
                      </Link>
                      <Link
                        to="/trips/registrations"
                        onClick={closeMenu}
                        className="block px-3 py-2 hover:bg-[#F5F1E8] transition"
                      >
                        Vé đã đăng ký
                      </Link>
                      {user.role === "admin" && (
                        <Link
                          to="/admin"
                          onClick={closeMenu}
                          className="block px-3 py-2 text-[#C85C3B] font-bold hover:bg-[#F5F1E8] transition"
                        >
                          Khu vực quản trị
                        </Link>
                      )}
                      {user.role === "guide" && (
                        <Link
                          to="/guide"
                          onClick={closeMenu}
                          className="block px-3 py-2 text-[#C85C3B] font-bold hover:bg-[#F5F1E8] transition"
                        >
                          Bảng điều khiển Guide
                        </Link>
                      )}
                    </div>
                    <div className="p-1">
                      <button
                        type="button"
                        onClick={logout}
                        className="w-full text-left px-3 py-2 text-[#B33A32] font-semibold hover:bg-[#F5F1E8] transition"
                      >
                        Đăng xuất
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="route-btn route-btn-ghost py-1.5 px-3 text-xs font-mono font-semibold"
              >
                ĐĂNG NHẬP
              </Link>
              <Link
                to="/register"
                className="route-btn route-btn-accent py-1.5 px-3 text-xs font-mono font-bold"
              >
                CẤP THẺ
              </Link>
            </div>
          )}
        </div>

        {/* MOBILE BURGER */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="flex items-center gap-1.5 border border-[#171717] bg-white px-3 py-1.5 font-mono text-xs font-bold uppercase shadow-[2px_2px_0px_#171717] hover:shadow-[3px_3px_0px_#171717] hover:-translate-y-0.5 active:translate-y-0 active:shadow-[1px_1px_0px_#171717] transition-all"
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
          >
            {mobileOpen ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                <span>ĐÓNG</span>
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
                <span>MENU</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      {mobileOpen && (
        <div className="border-t border-[#171717]/10 bg-white p-5 lg:hidden space-y-5 max-h-[85vh] overflow-y-auto">
          {/* Mobile Search */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center border border-[#171717] bg-white shadow-[2px_2px_0px_#171717] focus-within:border-[#C85C3B] focus-within:shadow-[3px_3px_0px_#C85C3B] transition-all">
            <span className="pl-3 pr-2 text-[#171717]/50">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Tìm điểm đến, bản làng, tọa độ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent py-2.5 pr-2 text-xs font-mono placeholder-[#171717]/40 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="pr-2 text-[#171717]/40 hover:text-[#171717] text-xs font-mono"
                title="Xóa tìm kiếm"
              >
                ✕
              </button>
            )}
            <button
              type="submit"
              className="border-l border-[#171717] bg-[#C85C3B] px-3.5 py-2.5 font-mono text-xs font-bold text-white hover:bg-[#A83822] transition-colors shrink-0"
            >
              TÌM KIẾM
            </button>
          </form>

          {/* Grouped Accordion / Sections */}
          <div className="space-y-4">
            {navGroups.map((group) => (
              <div key={group.id} className="border border-[#171717]/10 bg-[#F5F1E8]/30 p-3">
                <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C85C3B]">
                    {group.index} // {group.label}
                  </span>
                  <span className="font-mono text-[9px] text-[#171717]/40">
                    {group.items.length} MỤC
                  </span>
                </div>
                <div className="mt-2 space-y-1 font-mono text-xs">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={closeMenu}
                      className={({ isActive }) =>
                        `flex items-center justify-between p-2 transition ${
                          isActive
                            ? "bg-[#C85C3B] text-white font-bold"
                            : "text-[#171717] hover:bg-[#F5F1E8]"
                        }`
                      }
                    >
                      <div>
                        <span className="font-semibold block">{item.label}</span>
                        <span className="text-[10px] opacity-70 block">{item.sublabel}</span>
                      </div>
                      <span className="text-xs">→</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}

            {/* BẢNG GIÁ */}
            <div className="p-1">
              <NavLink
                to="/pricing"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `flex items-center justify-between p-3 border border-[#171717]/10 transition font-mono text-xs uppercase font-bold ${
                    isActive
                      ? "bg-[#C85C3B] text-white"
                      : "bg-[#F5F1E8]/40 text-[#171717] hover:bg-[#F5F1E8]"
                  }`
                }
              >
                <span>04 // BẢNG GIÁ &amp; THẺ HỘI VIÊN</span>
                <span>→</span>
              </NavLink>
            </div>
          </div>

          {/* QUICK CTA */}
          <div>
            <Link
              to="/trips/new"
              onClick={closeMenu}
              className="route-btn route-btn-accent w-full text-center py-2.5 text-xs font-mono font-bold block"
            >
              + Tạo hành trình mới
            </Link>
          </div>

          {/* USER ACTIONS */}
          {user ? (
            <div className="pt-2 border-t border-[#171717]/10 space-y-2 font-mono text-xs">
              <div className="bg-[#F5F1E8] p-2.5 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#171717]">{user.name}</p>
                  <p className="text-[10px] text-[#171717]/50">{user.email}</p>
                </div>
                <Link
                  to="/profile"
                  onClick={closeMenu}
                  className="text-[#C85C3B] font-bold text-xs"
                >
                  Xem thẻ
                </Link>
              </div>
              <Link to="/trips/mine" onClick={closeMenu} className="block py-1 text-[#171717]">
                Hành trình của tôi
              </Link>
              <Link to="/trips/registrations" onClick={closeMenu} className="block py-1 text-[#171717]">
                Vé đã đăng ký
              </Link>
              {user.role === "admin" && (
                <Link to="/admin" onClick={closeMenu} className="block py-1 text-[#C85C3B] font-bold">
                  Khu vực quản trị
                </Link>
              )}
              {user.role === "guide" && (
                <Link to="/guide" onClick={closeMenu} className="block py-1 text-[#C85C3B] font-bold">
                  Bảng điều khiển Guide
                </Link>
              )}
              <button
                type="button"
                onClick={logout}
                className="block py-1 text-[#B33A32] font-bold"
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <div className="pt-2 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                onClick={closeMenu}
                className="route-btn route-btn-ghost text-center py-2 text-xs font-mono"
              >
                ĐĂNG NHẬP
              </Link>
              <Link
                to="/register"
                onClick={closeMenu}
                className="route-btn route-btn-accent text-center py-2 text-xs font-mono font-bold"
              >
                CẤP THẺ
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
