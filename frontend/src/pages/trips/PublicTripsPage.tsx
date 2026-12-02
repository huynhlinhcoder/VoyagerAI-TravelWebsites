import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { tripsApi } from "../../lib/api";
import { formatVndLabel } from "../../lib/format";

type PublicTrip = {
  _id: string;
  title: string;
  budget: number;
  numDays: number;
  destination?: { name: string; slug?: string };
  author?: { name: string };
  excerpt?: string;
  coverPhotoUrl?: string;
  createdAt?: string;
};

const fallbackImage = "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80";

export default function PublicTripsPage() {
  const [items, setItems] = useState<PublicTrip[]>([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeRegion, setActiveRegion] = useState("all");
  const [budgetFilter, setBudgetFilter] = useState("all");
  const [daysFilter, setDaysFilter] = useState("all");

  useEffect(() => {
    tripsApi
      .public()
      .then(({ trips }) => setItems(trips as PublicTrip[]))
      .catch((err) => setError(err.message));
  }, []);

  const regions = [
    { id: "all", label: "Tất cả" },
    { id: "taybac", label: "Tây Bắc & Đông Bắc" },
    { id: "mientrung", label: "Miền Trung di sản" },
    { id: "taynguyen", label: "Tây Nguyên" },
    { id: "mientay", label: "Đồng bằng sông Cửu Long" },
    { id: "island", label: "Đảo & Vùng biển" },
  ];

  const filteredTrips = items.filter((trip) => {
    if (search && !trip.title.toLowerCase().includes(search.toLowerCase()) && !trip.destination?.name?.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (budgetFilter === "low" && trip.budget > 3000000) return false;
    if (budgetFilter === "mid" && (trip.budget <= 3000000 || trip.budget > 6000000)) return false;
    if (budgetFilter === "high" && trip.budget <= 6000000) return false;
    if (daysFilter === "short" && trip.numDays > 2) return false;
    if (daysFilter === "medium" && (trip.numDays < 3 || trip.numDays > 4)) return false;
    if (daysFilter === "long" && trip.numDays <= 4) return false;
    return true;
  });
  const sharedBudget = items.reduce((sum, trip) => sum + (trip.budget || 0), 0);
  const destinationsCount = new Set(items.map((trip) => trip.destination?.slug).filter(Boolean)).size;

  return (
    <div className="bg-[#F5F1E8] text-[#171717]">
      {/* 1. HEADER SECTION */}
      <section className="border-b border-[#171717]/15 px-6 pb-12 pt-10 lg:px-10 lg:pb-16 lg:pt-14">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/15 pb-4 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#C85C3B]" />
              BIÊN NIÊN CHUYẾN ĐI BẢN ĐỊA // SỔ BỘ MỞ BỞI ROUTE
            </div>
            <div className="border border-[#7A8B72] bg-[#7A8B72]/15 px-3 py-1 font-mono text-[10px] text-[#53634C]">
              CƠ CHẾ XÁC THỰC THỰC ĐỊA ROUTE 4.2
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
                Hành trình cộng đồng & Nhật ký chi phí thực tế
              </h1>
              <p className="mt-4 max-w-2xl text-base text-[#171717]/75">
                Tuyển tập các hành trình tự do do cộng đồng du lịch ROUTE khảo sát và chia sẻ. Minh bạch từng khoản chi, thời gian di chuyển và kinh nghiệm đúc kết từ thực địa.
              </p>
            </div>

            <Link
              to="/trips/new"
              className="route-btn route-btn-accent shrink-0 px-6 py-3.5 font-mono text-xs uppercase shadow-[3px_3px_0px_#171717]"
            >
              + CHIA SẺ HÀNH TRÌNH CỦA BẠN →
            </Link>
          </div>

          {/* 4 THỐNG KÊ KPI CARDS */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-dashed border-[#171717]/20 pt-8 sm:grid-cols-3">
            <div className="border-l-2 border-[#C85C3B] pl-4">
              <p className="font-mono text-3xl font-bold text-[#171717]">{items.length}</p>
              <p className="mt-1 font-mono text-[10px] uppercase text-[#171717]/60">Hành trình đã chia sẻ</p>
            </div>
            <div className="border-l-2 border-[#7A8B72] pl-4">
              <p className="font-mono text-3xl font-bold text-[#171717]">{destinationsCount}</p>
              <p className="mt-1 font-mono text-[10px] uppercase text-[#171717]/60">Tỉnh thành thực địa</p>
            </div>
            <div className="border-l-2 border-[#171717] pl-4">
              <p className="font-mono text-3xl font-bold text-[#171717]">{formatVndLabel(sharedBudget)}</p>
              <p className="mt-1 font-mono text-[10px] uppercase text-[#171717]/60">Tổng ngân sách cộng đồng</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FILTER & SEARCH TOOLBAR */}
      <section className="border-b border-[#171717]/15 bg-[#E9E2D4] px-6 py-6 lg:px-10">
        <div className="mx-auto max-w-7xl space-y-4">
          {/* Ô tìm kiếm */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm cung đường, điểm dừng, tác giả, lộ trình..."
                className="w-full border border-[#171717]/20 bg-white px-4 py-3 font-mono text-xs outline-none"
              />
            </div>
            <button
              type="button"
              className="route-btn route-btn-primary px-6 py-3 font-mono text-xs uppercase"
            >
              LỌC NÂNG CAO
            </button>
          </div>

          {/* Vùng miền tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="font-mono text-[10px] font-bold uppercase text-[#171717]/50 mr-2">VÙNG MIỀN:</span>
            {regions.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRegion(r.id)}
                className={`px-3 py-1 font-mono text-[10px] font-semibold uppercase ${
                  activeRegion === r.id
                    ? "bg-[#171717] text-white"
                    : "border border-[#171717]/15 bg-white text-[#171717]/70 hover:border-[#171717]"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {/* Bộ lọc ngân sách & số ngày */}
          <div className="flex flex-wrap items-center gap-6 pt-1 font-mono text-[10px]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#171717]/50 uppercase">NGÂN SÁCH:</span>
              {["all", "low", "mid", "high"].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBudgetFilter(b)}
                  className={`px-2 py-0.5 uppercase ${budgetFilter === b ? "bg-[#C85C3B] text-white" : "text-[#171717]/70 hover:underline"}`}
                >
                  {b === "all" ? "Tất cả" : b === "low" ? "< 3M" : b === "mid" ? "3-6M" : "> 6M"}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold text-[#171717]/50 uppercase">SỐ NGÀY:</span>
              {["all", "short", "medium", "long"].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDaysFilter(d)}
                  className={`px-2 py-0.5 uppercase ${daysFilter === d ? "bg-[#7A8B72] text-white" : "text-[#171717]/70 hover:underline"}`}
                >
                  {d === "all" ? "Tất cả" : d === "short" ? "1-2N" : d === "medium" ? "3-4N" : "> 4N"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. POSTCARD TRIP LIST */}
      <section className="px-6 py-12 lg:px-10 lg:py-16">
        <div className="mx-auto max-w-7xl space-y-6">
          {error && (
            <div className="rounded border border-[#B33A32]/30 bg-[#B33A32]/10 p-4 font-mono text-xs text-[#B33A32]">
              {error}
            </div>
          )}

          {filteredTrips.length === 0 && !error && (
            <div className="border border-[#171717]/20 bg-white p-12 text-center shadow-[3px_3px_0px_#171717]">
              <p className="font-serif text-2xl font-medium">Chưa tìm thấy hành trình phù hợp.</p>
              <p className="mt-2 text-sm text-[#171717]/60">Hãy thử đổi từ khóa tìm kiếm hoặc khởi tạo hành trình mới.</p>
              <Link
                to="/trips/new"
                className="route-btn route-btn-accent mt-6 px-6 py-3 font-mono text-xs uppercase"
              >
                Khởi tạo ngay →
              </Link>
            </div>
          )}

          {filteredTrips.map((trip) => (
            <article
              key={trip._id}
              className="border border-[#171717]/20 bg-white p-6 shadow-[3px_3px_0px_#171717] transition hover:border-[#171717] sm:p-8"
            >
              <div className="grid gap-6 lg:grid-cols-[220px_1fr_200px]">
                {/* Image & Stamp */}
                <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#171717]/15">
                  <img
                    src={trip.coverPhotoUrl || fallbackImage}
                    alt={trip.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute bottom-2 left-2 border border-[#B33A32] bg-[#B33A32] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                    ĐƯỜNG ĐÈO CAO NGUYÊN
                  </div>
                </div>

                {/* Content */}
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                    {trip.destination?.name || "ĐỊA ĐIỂM DU KHẢO"} // HÀNH TRÌNH TỰ DO
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl text-[#171717]">
                    {trip.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#171717]/65">
                    {trip.author?.name ? `Khảo sát bởi ${trip.author.name} · ` : ""}
                    {trip.excerpt || "Một hành trình đầy ắp trải nghiệm thực địa sâu sắc, gặp gỡ người dân bản địa và chiêm ngưỡng cảnh quan hùng vĩ."}
                  </p>

                  <div className="mt-5 grid grid-cols-3 gap-2 border-t border-dashed border-[#171717]/15 pt-3 font-mono text-xs text-[#171717]/80">
                    <div>
                      <span className="text-[10px] text-[#171717]/50 block">LỘ TRÌNH</span>
                      <span className="font-bold">{trip.numDays} Ngày {trip.numDays - 1} Đêm</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#171717]/50 block">ĐIỂM DỪNG</span>
                      <span className="font-bold">{trip.numDays * 3} Điểm thực tế</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-[#171717]/50 block">TIÊU CHÍ</span>
                      <span className="font-bold text-[#53634C]">Homestay & Văn hoá</span>
                    </div>
                  </div>
                </div>

                {/* Price & Actions */}
                <div className="flex flex-col justify-between border-t border-dashed border-[#171717]/15 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[#171717]/50 block">CHI PHÍ THỰC TẾ</span>
                    <span className="font-mono text-2xl font-bold text-[#C85C3B]">
                      {formatVndLabel(trip.budget)}
                    </span>
                    <p className="mt-1 font-mono text-[10px] text-[#53634C]">
                      Tiết kiệm ~40% so với tour truyền thống
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col gap-2">
                    <Link
                      to={`/trips/${trip._id}`}
                      className="route-btn route-btn-accent w-full py-2.5 text-center font-mono text-[10px] font-bold uppercase"
                    >
                      XEM CHI TIẾT →
                    </Link>
                    <Link
                      to={`/trips/new?budgetVnd=${trip.budget}&numDays=${trip.numDays}`}
                      className="border border-[#171717]/20 bg-white py-2 text-center font-mono text-[10px] font-semibold text-[#171717] hover:border-[#171717]"
                    >
                      Sao chép lịch trình
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* 4. BOTTOM COMMUNITY BANNER */}
        <div className="mx-auto mt-16 max-w-7xl border border-[#171717]/20 bg-white p-8 shadow-[4px_4px_0px_#171717]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#171717] bg-[#B33A32] text-white shadow-[2px_2px_0px_#171717]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#B33A32]">
                  ĐÓNG GÓP & GHI NHẬN // TRAVEL PASS BADGE
                </span>
                <h3 className="mt-1 font-serif text-2xl font-bold">
                  Bạn vừa hoàn thành một chuyến đi đáng nhớ?
                </h3>
                <p className="text-xs text-[#171717]/70">
                  Đóng góp nhật ký thực địa vào thư viện ROUTE để nhận Travel Pass Badge và hỗ trợ cộng đồng du khách tự túc có nguồn tham khảo chân thực.
                </p>
              </div>
            </div>

            <Link
              to="/trips/new"
              className="route-btn route-btn-primary shrink-0 px-6 py-3.5 font-mono text-xs uppercase"
            >
              CHIA SẺ HÀNH TRÌNH NGAY →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
