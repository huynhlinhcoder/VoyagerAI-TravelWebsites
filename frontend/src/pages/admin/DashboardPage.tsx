import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminDashboardStats, adminApi } from "../../lib/api";
import { formatVndLabel } from "../../lib/format";

const emptyStats: AdminDashboardStats = {
  users: 0,
  trips: 0,
  transactions: 0,
  revenue: 0,
  guidesPending: 0,
  guidesApproved: 0,
  toursPublished: 0,
  tourRegistrationsConfirmed: 0,
};

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats>(emptyStats);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setError("");
    setLoading(true);
    try {
      const { stats: loaded } = await adminApi.dashboard();
      if (loaded) {
        setStats({
          users: loaded.users ?? 0,
          trips: loaded.trips ?? 0,
          transactions: loaded.transactions ?? 0,
          revenue: loaded.revenue ?? 0,
          guidesPending: loaded.guidesPending ?? emptyStats.guidesPending,
          guidesApproved: loaded.guidesApproved ?? emptyStats.guidesApproved,
          toursPublished: loaded.toursPublished ?? emptyStats.toursPublished,
          tourRegistrationsConfirmed:
            loaded.tourRegistrationsConfirmed ?? emptyStats.tourRegistrationsConfirmed,
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể tải số liệu quản trị.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const cards = [
    {
      label: "TỔNG DU KHÁCH ĐĂNG KÝ",
      value: stats.users.toLocaleString("vi-VN"),
      note: "Số liệu từ cơ sở dữ liệu",
      to: "/admin/users",
      badge: "ACTIVE",
    },
    {
      label: "HÀNH TRÌNH ĐÃ THIẾT KẾ",
      value: stats.trips.toLocaleString("vi-VN"),
      note: "Hành trình trong cơ sở dữ liệu",
      to: "/admin/content",
      badge: "EXPEDITION",
    },
    {
      label: "DOANH SỐ ĐÃ GIẢI NGÂN",
      value: formatVndLabel(stats.revenue),
      note: `${stats.transactions} giao dịch qua Trust Vault`,
      to: "/admin/transactions",
      badge: "ESCROW",
    },
    {
      label: "TOURS CÔNG KHAI THỰC ĐỊA",
      value: stats.toursPublished.toLocaleString("vi-VN"),
      note: `${stats.tourRegistrationsConfirmed} lượt giữ chỗ`,
      to: "/admin/tours",
      badge: "PUBLISHED",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP STATUS STRIP */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>ADMIN CONTROL ROOM // TRUNG TÂM ĐIỀU HÀNH HỆ THỐNG ROUTE</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
              HỆ THỐNG TRỰC TUYẾN 100%
            </span>
            <span>CẬP NHẬT: 08:30 HÔM NAY</span>
          </div>
        </div>
      </div>

      {/* HEADER */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-8 sm:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              BẢNG ĐIỀU HÀNH TỔNG QUAN // SYSTEM DISPATCH COCKPIT
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl">
              Chào buổi sáng, Quản trị viên
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#171717]/70">
              Giám sát tình trạng vận hành các tuyến lữ hành thực địa, dòng tiền bảo chứng ký quỹ và kiểm định chất lượng hướng dẫn viên bản xứ.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="route-btn route-btn-ghost flex items-center gap-2 text-xs font-semibold"
            >
              <span>↻</span> {loading ? "Đang cập nhật..." : "Làm mới dữ liệu"}
            </button>
            <Link
              to="/admin/tours"
              className="route-btn route-btn-accent flex items-center gap-2 text-xs font-bold"
            >
              <span>✓</span> Xử lý hồ sơ chờ ({stats.guidesPending})
            </Link>
          </div>
        </div>

        {/* 4 KPI METRIC CARDS */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card, idx) => (
            <Link
              key={idx}
              to={card.to}
              className="group border border-[#171717]/15 bg-white p-5 shadow-[3px_3px_0px_#171717] transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#C85C3B]"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#171717]/50">
                  {card.label}
                </span>
                <span className="rounded bg-[#171717]/5 px-1.5 py-0.2 font-mono text-[8px] font-bold text-[#171717]/60">
                  {card.badge}
                </span>
              </div>
              <p className="mt-3 font-serif text-3xl font-bold text-[#171717]">{card.value}</p>
              <p className="mt-2 text-xs text-[#54724A] font-semibold flex items-center justify-between">
                <span>{card.note}</span>
                <span className="opacity-0 group-hover:opacity-100 transition text-[#C85C3B]">→</span>
              </p>
            </Link>
          ))}
        </div>
      </header>

      <main className="px-6 py-8 sm:px-10">
      {/* SYSTEM SUMMARY TABLE */}
        <div className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
          <div className="flex items-center justify-between border-b border-[#171717]/10 bg-[#F5F1E8] px-6 py-4">
            <h3 className="font-serif text-lg font-bold text-[#171717]">
              Tổng kiểm kê Trạng thái Toàn mạng lưới
            </h3>
            <span className="font-mono text-[10px] text-[#171717]/50">
              ĐỒNG BỘ: MÁY CHỦ TRUNG TÂM
            </span>
          </div>

          <div className="p-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 font-mono text-xs">
            <div className="border border-[#171717]/10 bg-[#F5F1E8]/50 p-4">
              <span className="text-[#171717]/50 block">HƯỚNG DẪN VIÊN HOẠT ĐỘNG:</span>
              <span className="font-serif text-2xl font-bold text-[#171717] mt-1 block">
                {stats.guidesApproved} Người
              </span>
              <span className="text-[10px] text-[#54724A] mt-1 block">100% người bản xứ</span>
            </div>

            <div className="border border-[#171717]/10 bg-[#F5F1E8]/50 p-4">
              <span className="text-[#171717]/50 block">ĐƠN CHỜ PHÊ DUYỆT:</span>
              <span className="font-serif text-2xl font-bold text-[#B33A32] mt-1 block">
                {stats.guidesPending} Hồ sơ
              </span>
              <span className="text-[10px] text-[#B33A32] mt-1 block">Hạn thẩm định trong ngày</span>
            </div>

            <div className="border border-[#171717]/10 bg-[#F5F1E8]/50 p-4">
              <span className="text-[#171717]/50 block">TUYẾN LỮ HÀNH CÔNG KHAI:</span>
              <span className="font-serif text-2xl font-bold text-[#171717] mt-1 block">
                {stats.toursPublished} Lộ trình
              </span>
              <span className="text-[10px] text-[#7A8B72] mt-1 block">Trải dài 63 tỉnh thành</span>
            </div>

            <div className="border border-[#171717]/10 bg-[#F5F1E8]/50 p-4">
              <span className="text-[#171717]/50 block">ĐẶT CHỖ ĐÃ XÁC NHẬN:</span>
              <span className="font-serif text-2xl font-bold text-[#54724A] mt-1 block">
                {stats.tourRegistrationsConfirmed} Lượt
              </span>
              <span className="text-[10px] text-[#171717]/50 mt-1 block">Cọc an toàn 30%</span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
