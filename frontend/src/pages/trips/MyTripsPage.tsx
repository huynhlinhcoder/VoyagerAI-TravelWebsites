import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { tripsApi } from "../../lib/api";
import { useAuth } from "../../store/auth";
import { formatDate, formatVndLabel } from "../../lib/format";

type Trip = {
  _id: string;
  title: string;
  budget: number;
  numDays: number;
  status: string;
  startDate?: string;
  destination?: { name: string; slug?: string };
  coverPhotoUrl?: string;
};

const fallbackImage = "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80";

export default function MyTripsPage() {
  const user = useAuth((state) => state.user);
  const [items, setItems] = useState<Trip[]>([]);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (user) {
      tripsApi
        .mine()
        .then(({ trips }) => setItems(trips as Trip[]))
        .catch((err) => setError(err.message));
    }
  }, [user]);

  if (!user) {
    return (
      <section className="bg-[#F5F1E8] px-6 py-28 text-center text-[#171717]">
        <span className="font-mono text-xs uppercase tracking-widest text-[#C85C3B]">YÊU CẦU ĐĂNG NHẬP</span>
        <h1 className="mt-3 font-serif text-5xl font-semibold">Đăng nhập để xem hành trình của bạn.</h1>
        <p className="mt-4 text-[#171717]/70">Truy cập toàn bộ sổ tay lộ trình và vé du lịch đã tạo.</p>
        <Link to="/login" className="route-btn route-btn-accent mt-8 px-6 py-3.5 font-mono text-xs uppercase">
          Đăng nhập ngay →
        </Link>
      </section>
    );
  }

  const allTrips = items;

  const filtered = allTrips.filter((t) => {
    if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.destination?.name.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (activeTab === "draft") return t.status === "draft";
    if (activeTab === "upcoming") return ["confirmed", "active"].includes(t.status);
    if (activeTab === "completed") return t.status === "completed";
    return true;
  });

  const totalDays = allTrips.reduce((acc, cur) => acc + (cur.numDays || 0), 0);
  const totalBudget = allTrips.reduce((acc, cur) => acc + (cur.budget || 0), 0);

  return (
    <div className="bg-[#F5F1E8] text-[#171717]">
      {/* 1. HEADER SECTION */}
      <section className="border-b border-[#171717]/15 px-6 pb-12 pt-10 lg:px-10 lg:pb-16 lg:pt-14">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/15 pb-4 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#C85C3B]" />
              BẢO CHỨNG NHẬT KÝ LỮ HÀNH // SỔ BỘ ROUTE
            </div>
            <div className="text-[#171717]/50 font-medium">LƯU TRỮ CÁ NHÂN VĨNH VIỄN</div>
          </div>

          <div className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
                Hành trình của tôi & Sổ tay lộ trình
              </h1>
              <p className="mt-4 max-w-2xl text-base text-[#171717]/75">
                Tổng hợp các kế hoạch khảo sát, lộ trình thực tế đã kiểm toán ngân sách và vé du lịch điện tử đã lưu trữ trên hệ thống ROUTE.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/trips/public"
                className="border border-[#171717]/20 bg-white px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-[#171717] hover:border-[#171717]"
              >
                Thư viện cộng đồng
              </Link>
              <Link
                to="/trips/new"
                className="route-btn route-btn-accent px-6 py-3.5 font-mono text-xs uppercase shadow-[3px_3px_0px_#171717]"
              >
                + TẠO HÀNH TRÌNH MỚI
              </Link>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-dashed border-[#171717]/20 pt-8 sm:grid-cols-3">
            <div className="border-l-2 border-[#C85C3B] pl-4">
              <p className="font-mono text-3xl font-bold text-[#171717]">
                {String(allTrips.length).padStart(2, "0")}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase text-[#171717]/60">Chuyến đi đã tạo</p>
            </div>
            <div className="border-l-2 border-[#7A8B72] pl-4">
              <p className="font-mono text-3xl font-bold text-[#171717]">{totalDays} ngày</p>
              <p className="mt-1 font-mono text-[10px] uppercase text-[#171717]/60">Tổng thời gian xê dịch</p>
            </div>
            <div className="border-l-2 border-[#B33A32] pl-4">
              <p className="font-mono text-3xl font-bold text-[#171717]">{formatVndLabel(totalBudget)}</p>
              <p className="mt-1 font-mono text-[10px] uppercase text-[#171717]/60">Ngân sách dự toán</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FILTER & SEARCH TOOLBAR */}
      <section className="border-b border-[#171717]/15 bg-[#E9E2D4] px-6 py-4 lg:px-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `TẤT CẢ HÀNH TRÌNH (${allTrips.length})` },
              { id: "draft", label: `BẢN NHÁP (${allTrips.filter((t) => t.status === "draft").length})` },
              { id: "upcoming", label: `SẮP KHỞI HÀNH (${allTrips.filter((t) => ["confirmed", "active"].includes(t.status)).length})` },
              { id: "completed", label: `ĐÃ HOÀN THÀNH (${allTrips.filter((t) => t.status === "completed").length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider ${
                  activeTab === tab.id
                    ? "bg-[#171717] text-white"
                    : "border border-[#171717]/15 bg-white text-[#171717]/70 hover:border-[#171717]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-72">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm hành trình, điểm đến..."
              className="w-full border border-[#171717]/20 bg-white px-3 py-1.5 font-mono text-xs outline-none"
            />
          </div>
        </div>
      </section>

      {/* 3. TRIP CARDS LIST */}
      <section className="px-6 py-12 lg:px-10 lg:py-16">
        <div className="mx-auto max-w-7xl space-y-6">
          {error && (
            <div className="rounded border border-[#B33A32]/30 bg-[#B33A32]/10 p-4 font-mono text-xs text-[#B33A32]">
              {error}
            </div>
          )}

          {filtered.length === 0 && !error && (
            <div className="border border-[#171717]/20 bg-white p-12 text-center shadow-[3px_3px_0px_#171717]">
              <p className="font-serif text-2xl font-medium">Chưa có hành trình nào trong mục này.</p>
              <p className="mt-2 text-sm text-[#171717]/60">Tạo hành trình mới hoặc lấy cảm hứng từ thư viện cộng đồng.</p>
              <Link
                to="/trips/new"
                className="route-btn route-btn-accent mt-6 px-6 py-3 font-mono text-xs uppercase"
              >
                Bắt đầu hành trình mới →
              </Link>
            </div>
          )}

          {filtered.map((trip) => {
            const isDraft = trip.status === "draft";
            const isCompleted = trip.status === "completed";

            return (
              <article
                key={trip._id}
                className="border border-[#171717]/20 bg-white p-6 shadow-[3px_3px_0px_#171717] transition hover:border-[#171717] sm:p-8"
              >
                <div className="grid gap-6 lg:grid-cols-[220px_1fr_220px]">
                  {/* Photo & Stamp */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#171717]/15">
                    <img
                      src={trip.coverPhotoUrl || fallbackImage}
                      alt={trip.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 border border-[#B33A32] bg-[#B33A32] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                      {isDraft ? "BẢN NHÁP (ĐANG SOẠN)" : isCompleted ? "ĐÃ HOÀN THÀNH" : "SẮP KHỞI HÀNH"}
                    </div>
                  </div>

                  {/* Body */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#171717]/15 pb-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                        MÃ BỘ NHẬT KÝ: #{trip._id.slice(-8).toUpperCase()}
                      </span>
                      <span className="font-mono text-[10px] text-[#171717]/50">
                        {trip.startDate ? `Khởi hành: ${formatDate(trip.startDate)}` : "Chưa đặt ngày"}
                      </span>
                    </div>

                    <h3 className="mt-3 font-serif text-2xl font-bold sm:text-3xl text-[#171717]">
                      {trip.title}
                    </h3>
                    <p className="mt-2 text-xs text-[#171717]/65">
                      Điểm đến: <b className="text-[#171717]">{trip.destination?.name || "Khám phá địa phương"}</b>. Lộ trình được thiết kế cá nhân hoá và lưu trữ trên Travel Pass.
                    </p>

                    <div className="mt-6 grid grid-cols-3 gap-2 border-t border-dashed border-[#171717]/15 pt-3 font-mono text-xs text-[#171717]/80">
                      <div>
                        <span className="text-[10px] text-[#171717]/50 block">THỜI LƯỢNG</span>
                        <span className="font-bold">{trip.numDays} Ngày</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#171717]/50 block">NGÂN SÁCH</span>
                        <span className="font-bold text-[#C85C3B]">{formatVndLabel(trip.budget)}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-[#171717]/50 block">TRẠNG THÁI</span>
                        <span className="font-bold uppercase text-[#53634C]">{trip.status}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-col justify-between border-t border-dashed border-[#171717]/15 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                    <div>
                      <span className="font-mono text-[10px] uppercase text-[#171717]/50 block">HÀNH ĐỘNG</span>
                      <p className="font-mono text-xs text-[#171717]/70 mt-1">Sổ tay thực địa</p>
                    </div>

                    <div className="mt-6 flex flex-col gap-2">
                      <Link
                        to={`/trips/${trip._id}`}
                        className="route-btn route-btn-accent w-full py-2.5 text-center font-mono text-[10px] font-bold uppercase"
                      >
                        {isDraft ? "TIẾP TỤC SOẠN →" : "XEM CHI TIẾT →"}
                      </Link>

                      <Link
                        to={`/trips/${trip._id}/tools`}
                        className="border border-[#171717]/20 bg-white py-2 text-center font-mono text-[10px] font-semibold text-[#171717] hover:border-[#171717]"
                      >
                        Bộ công cụ chuyến đi
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* 4. BOTTOM BANNER */}
        <div className="mx-auto mt-16 max-w-7xl border border-[#171717]/20 bg-[#E9E2D4] p-8 shadow-[4px_4px_0px_#171717]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#171717] bg-[#53634C] text-white shadow-[2px_2px_0px_#171717]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>
                </svg>
              </div>
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#53634C]">
                  NGUỒN CẢM HỨNG THỰC ĐỊA // HÀNH TRÌNH TIẾP THEO
                </span>
                <h3 className="mt-1 font-serif text-2xl font-bold">
                  Cần ý tưởng mới cho chuyến đi tiếp theo?
                </h3>
                <p className="text-xs text-[#171717]/70">
                  Khám phá các hành trình thực tế được chia sẻ bởi cộng đồng du khách và hướng dẫn viên địa phương.
                </p>
              </div>
            </div>

            <Link
              to="/trips/public"
              className="route-btn route-btn-primary shrink-0 px-6 py-3.5 font-mono text-xs uppercase"
            >
              KHÁM PHÁ CỘNG ĐỒNG →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
