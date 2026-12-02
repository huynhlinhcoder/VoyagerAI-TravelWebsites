import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { destinationsApi } from "../../lib/api";
import { normalizeDisplayText } from "../../lib/text";
import { formatVndLabel } from "../../lib/format";

type Destination = {
  _id: string;
  slug: string;
  name: string;
  country: string;
  region?: string;
  coverImage?: string;
  days?: string;
  budget?: number;
  season?: string;
  tag?: string;
};

const fallbackImage =
  "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80";

export default function DestinationsPage() {
  const [items, setItems] = useState<Destination[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [region, setRegion] = useState("Tất cả vùng");
  const [search, setSearch] = useState("");
  const [seasonFilter, setSeasonFilter] = useState("all");

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    destinationsApi
      .list()
      .then(({ destinations }) => {
        if (!active) return;
        if (destinations && destinations.length > 0) {
          const mapped = (destinations as any[]).map((item) => ({
            _id: item._id,
            slug: item.slug,
            name: normalizeDisplayText(item.name),
            country: normalizeDisplayText(item.country),
            region: normalizeDisplayText(item.region || "Việt Nam"),
            coverImage: item.coverImage || fallbackImage,
          }));
          setItems(mapped);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Không thể tải danh sách điểm đến.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const regions = [
    "Tất cả vùng",
    "Tây Bắc & Đông Bắc",
    "Miền Trung & Cao nguyên",
    "Tây Nam Bộ & Sông nước",
    "Đồng bằng Bắc Bộ & Biển đảo",
  ];

  const visible = items.filter((item) => {
    if (region !== "Tất cả vùng" && item.region !== region) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.name.toLowerCase().includes(q) ||
        (item.region && item.region.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP DISPATCH STRIP */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>DISPATCH JOURNAL // DI SẢN BẢN ĐỊA // 63 TỈNH THÀNH // MẠNG LƯỚI KHẢO SÁT THỰC ĐỊA</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
              QUY CHUẨN: TIÊU CHUẨN ISO-27001
            </span>
            <span>BẢO TỒN VĂN HÓA BẢN XỨ</span>
          </div>
        </div>
      </div>

      {/* HEADER SECTION */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-10 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                63 TỈNH THÀNH // TỌA ĐỘ VĂN HÓA BẢN ĐỊA
              </p>
              <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl lg:text-6xl">
                Khám phá điểm đến
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#171717]/70">
                Dữ liệu khảo sát thực địa được thẩm định trực tiếp bởi cộng đồng người dẫn đường bản xứ. Chọn một điểm đến để giải mã phong thổ, mùa vàng ruộng bậc thang và ẩm thực cội nguồn.
              </p>
            </div>

            <div className="border border-[#171717]/15 bg-[#F5F1E8] p-5 shadow-[2px_2px_0px_#171717]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7A8B72]/20 border border-[#7A8B72]/30">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#54724A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 22 16 8"/><path d="M17.5 6.5c.19.58.32 1.19.32 1.83a5 5 0 0 1-9.63 1.87"/><path d="M10.26 4A9 9 0 0 1 21.5 8.33"/></svg>
                </div>
                <div>
                  <p className="font-serif text-sm font-bold text-[#171717]">
                    Quy chuẩn thực địa nguyên bản
                  </p>
                  <p className="mt-0.5 text-xs text-[#171717]/60 leading-relaxed">
                    100% người bản xứ đồng hành, cam kết zero footprint và chia sẻ doanh thu trực tiếp với người dân bản quán.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* SEARCH & FILTER TOOLBAR */}
      <div className="border-b border-[#171717]/10 bg-[#E9E2D4] px-6 py-6 sm:px-10">
        <div className="mx-auto max-w-7xl space-y-4">
          <div className="grid gap-3 md:grid-cols-[1fr_240px_auto]">
            <div className="relative">
              <span className="absolute left-4 top-3.5 text-[#171717]/40">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </span>
              <input
                type="text"
                placeholder="Tìm kiếm điểm đến: Tỉnh thành, hẻm núi, vịnh biển, bản làng..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border border-[#171717]/20 bg-white py-3 pl-11 pr-4 text-sm text-[#171717] placeholder-[#171717]/40 outline-none focus:border-[#C85C3B]"
              />
            </div>
            <select
              value={seasonFilter}
              onChange={(e) => setSeasonFilter(e.target.value)}
              className="route-select border border-[#171717]/30 bg-white px-4 py-3 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
            >
              <option value="all">Mùa trong năm (Mọi thời điểm)</option>
              <option value="autumn">Mùa Thu (Tháng 9 - 11)</option>
              <option value="spring">Mùa Xuân (Tháng 1 - 3)</option>
              <option value="summer">Mùa Hè (Tháng 5 - 8)</option>
            </select>
            <button
              type="button"
              className="route-btn route-btn-accent py-3 px-6 text-xs font-bold"
            >
              TÌM ĐIỂM ĐẾN
            </button>
          </div>

          {/* REGION PILLS */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/50 mr-2">
              BỘ LỌC VÙNG ĐỊA LÝ:
            </span>
            {regions.map((reg) => (
              <button
                key={reg}
                type="button"
                onClick={() => setRegion(reg)}
                className={`px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider transition ${
                  region === reg
                    ? "bg-[#171717] text-white shadow-[2px_2px_0px_#C85C3B]"
                    : "border border-[#171717]/20 bg-white text-[#171717] hover:border-[#171717]"
                }`}
              >
                {reg}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-10 sm:px-10 space-y-12">
        {/* Database destinations */}
        {/* SECTION TITLE */}
        <div className="flex items-center justify-between border-b border-[#171717]/10 pb-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
              DANH MỤC TỌA ĐỘ TOÀN VÙNG
            </p>
            <h2 className="font-serif text-3xl font-bold text-[#171717]">
              Điểm đến từ cơ sở dữ liệu
            </h2>
          </div>
          <span className="font-mono text-xs text-[#171717]/50">
            HIỂN THỊ {visible.length} ĐIỂM ĐẾN
          </span>
        </div>

        {/* DESTINATIONS GRID */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((dest) => (
            <Link
              key={dest._id}
              to={`/destinations/${dest.slug}`}
              className="group border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] transition hover:-translate-y-1 hover:shadow-[5px_5px_0px_#C85C3B]"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-[#171717]/10">
                <img
                  src={dest.coverImage}
                  alt={dest.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                {dest.tag && (
                  <span className="absolute top-3 left-3 bg-[#171717]/85 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                    {dest.tag}
                  </span>
                )}
                {dest.budget && (
                  <span className="absolute bottom-3 right-3 bg-[#C85C3B] px-2.5 py-1 font-mono text-xs font-bold text-white shadow-sm">
                    {formatVndLabel(dest.budget)}
                  </span>
                )}
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between font-mono text-[10px] text-[#171717]/50">
                  <span>{dest.region}</span>
                  <span>{dest.days || "2 Ngày 1 Đêm"}</span>
                </div>

                <h3 className="mt-2 font-serif text-xl font-bold text-[#171717] group-hover:text-[#C85C3B] transition">
                  {dest.name}
                </h3>

                <div className="mt-4 flex items-center justify-between border-t border-[#171717]/10 pt-3 text-xs">
                  <span className="font-mono text-[11px] text-[#171717]/60">
                    Mùa: {dest.season || "Quanh năm"}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#C85C3B] group-hover:translate-x-1 transition">
                    XEM TOUR →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* BOTTOM BECOME GUIDE CALLOUT BANNER */}
        <div className="border border-[#171717]/15 bg-white p-8 shadow-[4px_4px_0px_#171717]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                CỘNG TÁC THỰC ĐỊA // MẠNG LƯỚI GUIDE BẢN SỨ
              </p>
              <h3 className="mt-1 font-serif text-3xl font-bold text-[#171717]">
                Bạn là người địa phương am hiểu ngõ ngách quê hương?
              </h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#171717]/70">
                Gia nhập mạng lưới hướng dẫn viên bản địa của ROUTE để mở tuyến độc bản, nhận tiền cọc bảo chứng trực tiếp và giới thiệu vẻ đẹp cội nguồn tới du khách yêu sự nguyên bản.
              </p>
            </div>
            <Link
              to="/become-guide"
              className="route-btn route-btn-accent whitespace-nowrap py-3.5 px-8 text-xs font-bold"
            >
              ĐĂNG KÝ LÀM GUIDE BẢN ĐỊA →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
