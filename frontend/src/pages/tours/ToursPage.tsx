import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toursApi } from "../../lib/api";
import { formatVndLabel } from "../../lib/format";

type Tour = {
  _id: string;
  title: string;
  code?: string;
  destinationSlug: string;
  regionTag?: string;
  durationDays: number;
  durationText?: string;
  pricePerPersonVnd: number;
  maxParticipants: number;
  seatsLeft?: number;
  guide?: {
    name: string;
    avatarUrl?: string;
    rating?: number;
    reviewsCount?: number;
  };
  stats?: { avgRating?: number; reviewCount?: number };
  coverPhotoUrl?: string;
  style?: string;
  description?: string;
};

const fallbackImage =
  "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80";

export default function ToursPage() {
  const [items, setItems] = useState<Tour[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [styleFilter, setStyleFilter] = useState("all");
  const [durationFilter, setDurationFilter] = useState("all");
  const [priceFilter, setPriceFilter] = useState("all");

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    toursApi
      .list()
      .then(({ tours }) => {
        if (!active) return;
        if (tours) {
          const apiMapped: Tour[] = (tours as any[]).map((t) => ({
            _id: t._id,
            title: t.title,
            code: t.code,
            destinationSlug: t.destinationSlug,
            regionTag: t.destination?.region || t.destinationSlug || "",
            durationDays: t.durationDays,
            durationText: t.durationDays ? `${t.durationDays} ngày` : undefined,
            pricePerPersonVnd: t.pricePerPersonVnd,
            maxParticipants: t.maxParticipants,
            seatsLeft: t.remainingSeats,
            guide: {
              name: t.guide?.name || "",
              avatarUrl: t.guide?.avatarUrl,
              rating: t.stats?.avgRating,
              reviewsCount: t.stats?.reviewCount,
            },
            coverPhotoUrl: t.coverPhotoUrl || fallbackImage,
            style: t.style || "",
            description: t.description || "",
          }));
          setItems(apiMapped);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Không thể tải danh sách tour.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const styles = [
    { id: "all", label: "TẤT CẢ PHONG CÁCH" },
    { id: "trekking", label: "Trekking & Leo núi nguyên sinh" },
    { id: "cuisine", label: "Ẩm thực & Chợ phiên đêm" },
    { id: "ocean", label: "Du thuyền vịnh vắng & Cắm trại" },
    { id: "craft", label: "Làng nghề & Thủ công truyền thống" },
  ];

  const filteredTours = items.filter((tour) => {
    if (styleFilter !== "all" && tour.style !== styleFilter) return false;
    if (durationFilter === "1" && tour.durationDays !== 1) return false;
    if (durationFilter === "2-3" && (tour.durationDays < 2 || tour.durationDays > 3)) return false;
    if (durationFilter === "4+" && tour.durationDays < 4) return false;

    if (priceFilter === "<1m" && tour.pricePerPersonVnd >= 1000000) return false;
    if (
      priceFilter === "1-2m" &&
      (tour.pricePerPersonVnd < 1000000 || tour.pricePerPersonVnd > 2000000)
    )
      return false;
    if (priceFilter === ">2m" && tour.pricePerPersonVnd <= 2000000) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        tour.title.toLowerCase().includes(q) ||
        tour.destinationSlug.toLowerCase().includes(q) ||
        (tour.guide?.name && tour.guide.name.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP NOTIFICATION STRIP */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>DISPATCH LOG // TUYẾN LỮ HÀNH ĐẶC SẮC // BẢO CHỨNG BỞI NGƯỜI BẢN SỨ // VER 2026-OCT</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
              MẠNG LƯỚI TOURS NGUYÊN BẢN VIỆT NAM
            </span>
          </div>
        </div>
      </div>

      {/* HEADER SECTION */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-10 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr] lg:items-end">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                HÀNH TRÌNH CHUYÊN SÂU // KHÔNG ĐI THEO VẾT XE ĐẠI TRÀ
              </p>
              <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl lg:text-6xl">
                Những chuyến đi độc bản cùng người dẫn đường bản xứ
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#171717]/70">
                Nói không với tour mua sắm ép buộc hay lịch trình khuôn mẫu. Từng trải nghiệm được thiết kế trực tiếp bởi hướng dẫn viên sinh ra và lớn lên tại địa phương, cam kết mở ra lát cắt chân thực nhất về đời sống xứ người.
              </p>
            </div>

            <div className="border border-[#171717]/15 bg-[#F5F1E8] p-5 shadow-[2px_2px_0px_#171717]">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="text-[#171717]/60">ĐÃ ĐẶT VÉ TRONG THÁNG 10:</span>
                <span className="font-bold text-[#C85C3B]">512 lượt</span>
              </div>
              <div className="mt-2 h-2 w-full bg-[#171717]/10 rounded-full overflow-hidden">
                <div className="h-full bg-[#7A8B72] rounded-full" style={{ width: "91%" }} />
              </div>
              <p className="mt-2 text-[11px] text-[#171717]/50 font-mono">
                91% các đoàn đạt chuẩn nhóm nhỏ dưới 8 người
              </p>
            </div>
          </div>

          {/* 4 FEATURE GUARANTEES */}
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Card 1: Bản địa thẩm định */}
            <div className="group border border-[#171717]/15 bg-white p-5 shadow-[3px_3px_0px_#171717] hover:shadow-[4px_4px_0px_#C85C3B] hover:-translate-y-0.5 transition-all">
              <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2.5">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                  TIÊU CHUẨN // 01
                </span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[#171717]/60 border border-[#171717]/15 bg-[#F5F1E8] px-1.5 py-0.5">
                  XÁC THỰC
                </span>
              </div>
              <div className="mt-3.5 flex h-10 w-10 items-center justify-center border border-[#171717] bg-[#F5F1E8] text-[#C85C3B] shadow-[2px_2px_0px_#171717] group-hover:bg-[#171717] group-hover:text-white transition-colors">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 20h18L14 7l-4 6-3-4-4 11z" />
                  <path d="M14 7l2.5 3.5" />
                  <circle cx="18" cy="5" r="1.5" />
                </svg>
              </div>
              <h3 className="font-serif text-sm font-bold text-[#171717] mt-3 group-hover:text-[#C85C3B] transition-colors">
                100% Bản địa thẩm định
              </h3>
              <p className="mt-1.5 text-xs text-[#171717]/65 leading-relaxed font-sans">
                Giúp gìn giữ bản sắc &amp; trực tiếp hỗ trợ sinh kế cộng đồng tại địa phương.
              </p>
              <div className="mt-3.5 pt-2.5 border-t border-dashed border-[#171717]/15 flex items-center justify-between font-mono text-[9px] text-[#171717]/50">
                <span>TIÊU CHÍ ROUTE</span>
                <span className="text-[#54724A] font-semibold">✓ ĐÃ THẨM DUYỆT</span>
              </div>
            </div>

            {/* Card 2: Nhóm nhỏ giới hạn */}
            <div className="group border border-[#171717]/15 bg-white p-5 shadow-[3px_3px_0px_#171717] hover:shadow-[4px_4px_0px_#C85C3B] hover:-translate-y-0.5 transition-all">
              <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2.5">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                  TIÊU CHUẨN // 02
                </span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[#171717]/60 border border-[#171717]/15 bg-[#F5F1E8] px-1.5 py-0.5">
                  4 - 8 KHÁCH
                </span>
              </div>
              <div className="mt-3.5 flex h-10 w-10 items-center justify-center border border-[#171717] bg-[#F5F1E8] text-[#54724A] shadow-[2px_2px_0px_#171717] group-hover:bg-[#171717] group-hover:text-white transition-colors">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3 className="font-serif text-sm font-bold text-[#171717] mt-3 group-hover:text-[#C85C3B] transition-colors">
                Nhóm nhỏ giới hạn
              </h3>
              <p className="mt-1.5 text-xs text-[#171717]/65 leading-relaxed font-sans">
                Tuyệt đối không ghép đoàn xô bồ, bảo toàn sự tĩnh lặng &amp; trải nghiệm nguyên bản.
              </p>
              <div className="mt-3.5 pt-2.5 border-t border-dashed border-[#171717]/15 flex items-center justify-between font-mono text-[9px] text-[#171717]/50">
                <span>QUY MÔ ĐOÀN</span>
                <span className="text-[#54724A] font-semibold">✓ TỐI ĐA 8 PAX</span>
              </div>
            </div>

            {/* Card 3: Minh bạch không phụ phí ẩn */}
            <div className="group border border-[#171717]/15 bg-white p-5 shadow-[3px_3px_0px_#171717] hover:shadow-[4px_4px_0px_#C85C3B] hover:-translate-y-0.5 transition-all">
              <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2.5">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                  TIÊU CHUẨN // 03
                </span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[#171717]/60 border border-[#171717]/15 bg-[#F5F1E8] px-1.5 py-0.5">
                  NIÊM YẾT
                </span>
              </div>
              <div className="mt-3.5 flex h-10 w-10 items-center justify-center border border-[#171717] bg-[#F5F1E8] text-[#C85C3B] shadow-[2px_2px_0px_#171717] group-hover:bg-[#171717] group-hover:text-white transition-colors">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <line x1="7" y1="7" x2="7.01" y2="7" strokeWidth="2.5" />
                  <path d="M9.5 14.5l5-5" strokeDasharray="1.5 1.5" />
                </svg>
              </div>
              <h3 className="font-serif text-sm font-bold text-[#171717] mt-3 group-hover:text-[#C85C3B] transition-colors">
                Minh bạch không phí ẩn
              </h3>
              <p className="mt-1.5 text-xs text-[#171717]/65 leading-relaxed font-sans">
                Trọn gói chi phí niêm yết rõ ràng, không hoa hồng mua sắm bắt buộc.
              </p>
              <div className="mt-3.5 pt-2.5 border-t border-dashed border-[#171717]/15 flex items-center justify-between font-mono text-[9px] text-[#171717]/50">
                <span>HỢP ĐỒNG ĐIỆN TỬ</span>
                <span className="text-[#54724A] font-semibold">✓ KHÔNG PHÍ ẨN</span>
              </div>
            </div>

            {/* Card 4: Bảo hiểm du lịch toàn diện */}
            <div className="group border border-[#171717]/15 bg-white p-5 shadow-[3px_3px_0px_#171717] hover:shadow-[4px_4px_0px_#C85C3B] hover:-translate-y-0.5 transition-all">
              <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2.5">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                  TIÊU CHUẨN // 04
                </span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[#171717]/60 border border-[#171717]/15 bg-[#F5F1E8] px-1.5 py-0.5">
                  100 TRIỆU Đ
                </span>
              </div>
              <div className="mt-3.5 flex h-10 w-10 items-center justify-center border border-[#171717] bg-[#F5F1E8] text-[#54724A] shadow-[2px_2px_0px_#171717] group-hover:bg-[#171717] group-hover:text-white transition-colors">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <h3 className="font-serif text-sm font-bold text-[#171717] mt-3 group-hover:text-[#C85C3B] transition-colors">
                Bảo hiểm Trust Vault
              </h3>
              <p className="mt-1.5 text-xs text-[#171717]/65 leading-relaxed font-sans">
                Hạn mức bảo hộ 100.000.000 VNĐ/khách suốt hành trình với ký quỹ an toàn.
              </p>
              <div className="mt-3.5 pt-2.5 border-t border-dashed border-[#171717]/15 flex items-center justify-between font-mono text-[9px] text-[#171717]/50">
                <span>QUỸ TRUST VAULT</span>
                <span className="text-[#54724A] font-semibold">✓ BẢO VỆ 24/7</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* SEARCH & FILTERS TOOLBAR */}
      <div className="border-b border-[#171717]/10 bg-[#E9E2D4] px-6 py-6 sm:px-10">
        <div className="mx-auto max-w-7xl space-y-4">
          <div className="grid gap-3 md:grid-cols-[1fr_200px_200px_auto]">
            <div className="relative">
              <span className="absolute left-4 top-3.5 text-[#171717]/40">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </span>
              <input
                type="text"
                placeholder="Tìm cung đường mạo hiểm, bản làng, Guide bản địa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border border-[#171717]/20 bg-white py-3 pl-11 pr-4 text-sm text-[#171717] placeholder-[#171717]/40 outline-none focus:border-[#C85C3B]"
              />
            </div>
            <select
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value)}
              className="route-select border border-[#171717]/30 bg-white px-4 py-3 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
            >
              <option value="all">Thời lượng (Mọi ngày)</option>
              <option value="1">1 Ngày (Trong ngày)</option>
              <option value="2-3">2 - 3 Ngày (Cuối tuần)</option>
              <option value="4+">4+ Ngày (Dài ngày)</option>
            </select>
            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              className="route-select border border-[#171717]/30 bg-white px-4 py-3 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
            >
              <option value="all">Mức giá (Mọi mức)</option>
              <option value="<1m">&lt; 1 Triệu VNĐ</option>
              <option value="1-2m">1 - 2 Triệu VNĐ</option>
              <option value=">2m">&gt; 2 Triệu VNĐ</option>
            </select>
            <button
              type="button"
              className="route-btn route-btn-accent py-3 px-6 text-xs font-bold"
            >
              TÌM TOUR
            </button>
          </div>

          {/* STYLE PILLS */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {styles.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStyleFilter(st.id)}
                className={`px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider transition ${
                  styleFilter === st.id
                    ? "bg-[#171717] text-white shadow-[2px_2px_0px_#C85C3B]"
                    : "border border-[#171717]/20 bg-white text-[#171717] hover:border-[#171717]"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TOURS GRID */}
      <div className="mx-auto max-w-7xl px-6 py-10 sm:px-10 space-y-8">
        <div className="flex items-center justify-between border-b border-[#171717]/10 pb-4">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
              LỊCH KHỞI HÀNH CÔNG KHAI
            </p>
            <h2 className="font-serif text-3xl font-bold text-[#171717]">
              Các Tuyến Độc Bản Khởi Hành Sớm Nhất
            </h2>
          </div>
          <span className="font-mono text-xs text-[#171717]/50">
            HIỂN THỊ {filteredTours.length} LỘ TRÌNH
          </span>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTours.map((tour) => (
            <div
              key={tour._id}
              className="group flex flex-col justify-between border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] transition hover:-translate-y-1 hover:shadow-[5px_5px_0px_#C85C3B]"
            >
              <div>
                {/* PHOTO & REGION BADGE */}
                <div className="relative aspect-[16/10] overflow-hidden bg-[#171717]/10">
                  <img
                    src={tour.coverPhotoUrl}
                    alt={tour.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 bg-[#171717]/85 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
                    {tour.regionTag || "ĐỘC BẢN // BẢN XỨ"}
                  </span>
                  {tour.code && (
                    <span className="absolute top-3 right-3 bg-white/90 px-2 py-0.5 font-mono text-[9px] font-semibold text-[#171717]">
                      {tour.code}
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#171717]/50">
                    <span>{tour.durationText || `${tour.durationDays} Ngày`}</span>
                    <span>Tối đa {tour.maxParticipants} khách</span>
                  </div>

                  <h3 className="mt-2 font-serif text-xl font-bold leading-snug text-[#171717] group-hover:text-[#C85C3B] transition">
                    {tour.title}
                  </h3>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#171717]/65">
                    {tour.description}
                  </p>

                  {/* GUIDE AVATAR & RATING */}
                  {tour.guide && (
                    <div className="mt-4 flex items-center justify-between border-t border-[#171717]/10 pt-3">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={tour.guide.avatarUrl}
                          alt={tour.guide.name}
                          className="h-7 w-7 rounded-full object-cover border border-[#171717]/20"
                        />
                        <div>
                          <p className="text-xs font-semibold text-[#171717] leading-tight">
                            {tour.guide.name}
                          </p>
                          <p className="font-mono text-[10px] text-[#171717]/50">Người dẫn đường</p>
                        </div>
                      </div>
                      <div className="text-right font-mono text-xs">
                        <span className="font-bold text-[#C85C3B]">{tour.guide.rating} ★</span>
                        <span className="text-[10px] text-[#171717]/40 block">
                          ({tour.guide.reviewsCount} đánh giá)
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* CARD FOOTER PRICING & CTA */}
              <div className="border-t border-[#171717]/10 bg-[#F5F1E8]/50 p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-mono text-[9px] uppercase tracking-wider text-[#171717]/50 block">
                      GIÁ NIÊM YẾT TRỌN GÓI
                    </span>
                    <span className="font-mono text-xl font-bold text-[#171717]">
                      {formatVndLabel(tour.pricePerPersonVnd)}
                    </span>
                    <span className="text-[11px] text-[#171717]/50"> / khách</span>
                  </div>

                  <Link
                    to={`/tours/${tour._id}`}
                    className="route-btn route-btn-accent py-2.5 px-5 text-xs font-bold"
                  >
                    ĐẶT VÉ →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* BOTTOM ASSURANCE BANNER */}
        <div className="border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#171717]/15 bg-[#F5F1E8] shadow-[2px_2px_0px_#171717]">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-[#54724A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </div>
              <div>
                <p className="font-bold text-[#171717]">
                  CAM KẾT MINH BẠCH VÀ BẢO VỆ DU KHÁCH BỞI TRUST VAULT
                </p>
                <p className="text-[#171717]/65 mt-0.5 leading-relaxed">
                  Tiền cọc của bạn được giữ an toàn tại tài khoản bảo chứng Vietcombank Escrow, chỉ giải ngân sau khi chuyến đi kết thúc và được nghiệm thu trọn vẹn.
                </p>
              </div>
            </div>
            <Link
              to="/pricing"
              className="route-btn route-btn-ghost whitespace-nowrap py-2 px-5 text-xs font-semibold"
            >
              QUY CHẾ BẢO VỆ DU KHÁCH
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
