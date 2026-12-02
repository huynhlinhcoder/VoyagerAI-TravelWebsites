import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { destinationsApi, toursApi, tripsApi } from "../lib/api";
import { formatVnd, formatVndLabel } from "../lib/format";

const fallbackImage =
  "https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=1200&q=80";

export default function HomePage() {
  const navigate = useNavigate();
  const [destinations, setDestinations] = useState<any[]>([]);
  const [publicTrips, setPublicTrips] = useState<any[]>([]);
  const [tours, setTours] = useState<any[]>([]);
  const [budget, setBudget] = useState("3500000");
  const [destination, setDestination] = useState("");
  const [days, setDays] = useState(3);
  const [pax, setPax] = useState(2);

  useEffect(() => {
    destinationsApi
      .list()
      .then(({ destinations: items }) => setDestinations(items || []))
      .catch(() => undefined);
    tripsApi
      .public()
      .then(({ trips }) => setPublicTrips(trips as any[] || []))
      .catch(() => undefined);
    toursApi
      .list()
      .then(({ tours: items }) => setTours(items as any[] || []))
      .catch(() => undefined);
  }, []);

  const handleCreateJourney = () => {
    const params = new URLSearchParams({
      budgetVnd: budget,
      destinationSlug: destination,
      numDays: String(days),
    });
    navigate(`/trips/new?${params.toString()}`);
  };

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP TICKER BAR */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>ROUTE PASSPORT ARCHIVE // VIỆT NAM DI SẢN BẢN XỨ // ISSUED 2026</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
              HỆ THỐNG TRỰC TUYẾN 100%
            </span>
            <span>MẠNG LƯỚI KHẢO SÁT THỰC ĐỊA</span>
          </div>
        </div>
      </div>

      {/* HERO SECTION */}
      <section className="border-b border-[#171717]/10 bg-white px-6 py-12 sm:px-10 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                BẢN GHI KHẢO SÁT THỰC ĐỊA // DI SẢN PHONG THỔ VIỆT NAM
              </p>
              <h1 className="mt-3 font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-6xl lg:text-7xl leading-[1.05]">
                Đi để thấy Việt Nam qua lăng kính bản địa và chiều sâu văn hóa.
              </h1>
            </div>

            <div className="border-l-2 border-[#171717]/20 pl-6 text-xs text-[#171717]/70 leading-relaxed font-sans">
              <p>
                Khám phá các tọa độ nguyên bản, phong thổ văn hóa đặc sắc cùng cộng đồng người bản xứ. Từng hành trình được bảo chứng tính chân thực và tôn trọng cội nguồn.
              </p>
              <p className="mt-3 font-mono text-[10px] text-[#C85C3B] uppercase tracking-wider">
                ZERO FOOTPRINT · LOCAL EXPERIENCES
              </p>
            </div>
          </div>

          {/* TRIP PLANNING BAR (FORM HÀNH TRÌNH TỰ ĐỘNG) */}
          <div className="mt-12 border border-[#171717]/15 bg-[#F5F1E8] p-6 sm:p-8 shadow-[4px_4px_0px_#171717]">
            <div className="flex flex-wrap items-center justify-between border-b border-[#171717]/10 pb-4 font-mono text-[10px] uppercase text-[#171717]/50">
              <div className="flex items-center gap-2">
                <svg className="h-4 w-4 text-[#C85C3B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" fillOpacity="0.25" />
                </svg>
                <span className="font-semibold text-[#171717]">
                  DỰ TOÁN HÀNH TRÌNH TỰ ĐỘNG // FIELD PASS GENERATOR
                </span>
              </div>
              <span className="text-[#54724A] font-semibold">TÍCH HỢP AI ĐỊA BÀN VIỆT NAM</span>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_180px_auto] items-end">
              {/* Destination */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                  ĐIỂM ĐẾN DỰ KIẾN
                </label>
                <select
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="route-select w-full border border-[#171717]/25 bg-[#F5F1E8]/70 px-3.5 py-3 font-serif text-sm text-[#171717] outline-none hover:border-[#171717] focus:bg-white focus:border-[#C85C3B] transition"
                >
                  <option value="">Chọn điểm đến trên 63 tỉnh thành...</option>
                  {destinations.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Budget */}
              <div>
                <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                  NGÂN SÁCH MONG MUỐN (VNĐ)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formatVnd(budget)}
                    onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))}
                    className="w-full border border-[#171717]/20 bg-white p-3 font-mono text-xs sm:text-sm outline-none focus:border-[#C85C3B]"
                  />
                  <span className="absolute right-3 top-3 font-mono text-[11px] text-[#171717]/40">
                    VNĐ
                  </span>
                </div>
              </div>

              {/* Days & Pax */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                    SỐ NGÀY
                  </label>
                  <select
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="route-select w-full border border-[#171717]/25 bg-[#F5F1E8]/70 px-3 py-3 font-mono text-xs text-[#171717] outline-none hover:border-[#171717] focus:bg-white focus:border-[#C85C3B] transition"
                  >
                    <option value={1}>01 Ngày</option>
                    <option value={2}>02 Ngày</option>
                    <option value={3}>03 Ngày</option>
                    <option value={4}>04 Ngày</option>
                    <option value={5}>05 Ngày</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                    SỐ KHÁCH
                  </label>
                  <select
                    value={pax}
                    onChange={(e) => setPax(Number(e.target.value))}
                    className="route-select w-full border border-[#171717]/25 bg-[#F5F1E8]/70 px-3 py-3 font-mono text-xs text-[#171717] outline-none hover:border-[#171717] focus:bg-white focus:border-[#C85C3B] transition"
                  >
                    <option value={1}>01 Pax</option>
                    <option value={2}>02 Pax</option>
                    <option value={4}>04 Pax</option>
                    <option value={6}>06 Pax</option>
                  </select>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="button"
                onClick={handleCreateJourney}
                className="route-btn route-btn-accent w-full py-3.5 px-6 font-mono text-xs font-bold whitespace-nowrap"
              >
                LÊN HÀNH TRÌNH →
              </button>
            </div>

          </div>

          {/* 4 STATS COUNTER */}
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-2 font-mono">
            <div className="border border-[#171717]/10 bg-[#F5F1E8] p-5 shadow-[2px_2px_0px_#171717]">
              <p className="text-3xl font-bold text-[#171717]">{destinations.length}</p>
              <p className="text-[10px] uppercase tracking-wider text-[#171717]/50 mt-1">
                ĐIỂM ĐẾN TRONG HỆ THỐNG
              </p>
            </div>
            <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
              <p className="text-3xl font-bold text-[#C85C3B]">{publicTrips.length}</p>
              <p className="text-[10px] uppercase tracking-wider text-[#C85C3B] mt-1">
                HÀNH TRÌNH CỘNG ĐỒNG ĐƯỢC CHIA SẺ
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED DESTINATIONS / NHỮNG VÙNG ĐẤT CHUYỂN MÙA */}
      <section className="px-6 py-14 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between border-b border-[#171717]/10 pb-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                KHÁM PHÁ ĐỊA BÀN // TIÊU ĐIỂM
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-[#171717]">
                Những vùng đất chuyển mùa đẹp nhất
              </h2>
            </div>
            <Link
              to="/destinations"
              className="font-mono text-xs font-semibold text-[#171717] hover:text-[#C85C3B] transition"
            >
              XEM TẤT CẢ ĐIỂM ĐẾN →
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {destinations.slice(0, 3).map((item: any) => (
              <Link
                key={item._id}
                to={`/destinations/${item.slug}`}
                className="group border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] transition hover:-translate-y-1 hover:shadow-[4px_4px_0px_#C85C3B]"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#171717]/10">
                  <img
                    src={item.coverImage || fallbackImage}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 bg-[#171717]/80 px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                    {item.region || item.country}
                  </span>
                  <span className="absolute bottom-3 right-3 bg-[#C85C3B] px-2 py-0.5 font-mono text-xs font-bold text-white">
                    {item.country}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-serif text-lg font-bold text-[#171717] group-hover:text-[#C85C3B] transition">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-[#171717]/65 leading-relaxed">{item.description || item.region}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-[#171717]/10 pt-3 font-mono text-xs">
                    <span className="font-bold text-[#171717]">
                      {item.name}
                    </span>
                    <span className="text-[#C85C3B] font-bold">XEM CHI TIẾT →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED TOURS / TRẢI NGHIỆM ĐỘC BẢN */}
      <section className="border-t border-[#171717]/10 bg-white px-6 py-14 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between border-b border-[#171717]/10 pb-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                TUYỂN CHỌN TOURS // THẨM ĐỊNH THỰC ĐỊA
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-[#171717]">
                Trải nghiệm độc bản cùng người bản địa
              </h2>
            </div>
            <Link
              to="/tours"
              className="font-mono text-xs font-semibold text-[#171717] hover:text-[#C85C3B] transition"
            >
              XEM TOÀN BỘ TOURS →
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {tours.slice(0, 2).map((tour: any) => (
              <div
                key={tour._id}
                className="border border-[#171717]/15 bg-[#F5F1E8] shadow-[3px_3px_0px_#171717] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/9] overflow-hidden border border-[#171717]/10 mb-4">
                    <img src={tour.coverPhotoUrl || fallbackImage} alt={tour.title} className="h-full w-full object-cover" />
                    <span className="absolute top-2 left-2 bg-[#171717]/80 px-2 py-0.5 font-mono text-[9px] text-white">
                      {tour.destination?.name || tour.destinationSlug || "Tour"}
                    </span>
                    <span className="absolute bottom-2 right-2 bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#171717]">
                      {tour.durationDays ? `${tour.durationDays} ngày` : ""}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#171717]">{tour.title}</h3>
                  <div className="mt-3 flex items-center justify-between border-t border-[#171717]/10 pt-3">
                    <div className="flex items-center gap-2">
                      <img
                        src={tour.guide?.avatarUrl || fallbackImage}
                        alt={tour.guide?.name || "Guide"}
                        className="h-6 w-6 rounded-full object-cover"
                      />
                      <span className="text-xs font-semibold text-[#171717]">{tour.guide?.name || ""}</span>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#C85C3B]">
                      {tour.stats?.avgRating ? `${tour.stats.avgRating} ★` : ""}
                    </span>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#171717]/10 pt-3">
                  <span className="font-mono text-base font-bold text-[#171717]">
                    {formatVndLabel(tour.pricePerPersonVnd || 0)}
                  </span>
                  <Link
                    to="/tours"
                    className="route-btn route-btn-accent py-1.5 px-4 text-xs font-bold"
                  >
                    ĐẶT VÉ TOUR →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMMUNITY ITINERARIES / HÀNH TRÌNH CỘNG ĐỒNG NỔI BẬT */}
      <section className="px-6 py-14 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between border-b border-[#171717]/10 pb-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                CỘNG ĐỒNG // FIELD ITINERARIES
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold text-[#171717]">
                Hành trình cộng đồng nổi bật
              </h2>
            </div>
            <Link
              to="/trips/public"
              className="font-mono text-xs font-semibold text-[#171717] hover:text-[#C85C3B] transition"
            >
              XEM TOÀN BỘ SỔ TAY CỘNG ĐỒNG →
            </Link>
          </div>

          <div className="mt-6 space-y-3">
            {publicTrips.slice(0, 3).map((trip: any) => (
              <div
                key={trip._id}
                className="border border-[#171717]/15 bg-white p-4 shadow-[2px_2px_0px_#171717] flex flex-wrap items-center justify-between gap-4 transition hover:border-[#C85C3B]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#C85C3B]/10 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#C85C3B]">
                      {trip.destination?.name || "Hành trình cộng đồng"}
                    </span>
                    <h3 className="font-serif text-base font-bold text-[#171717]">
                      {trip.title}
                    </h3>
                  </div>
                  <p className="font-mono text-[11px] text-[#171717]/50 mt-1">
                    Biên soạn bởi: <strong>{trip.author?.name || "Du khách"}</strong> · Thời lượng: {trip.numDays || 0} ngày
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-sm font-bold text-[#171717]">
                    {formatVndLabel(trip.budget)}
                  </span>
                  <Link
                    to={`/trips/${trip._id}`}
                    className="route-btn route-btn-ghost py-1.5 px-3 text-xs font-semibold"
                  >
                    XEM LỘ TRÌNH →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* WHY ROUTE TRAVEL PASS */}
      <section className="border-t border-[#171717]/10 bg-white px-6 py-16 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
              GIÁ TRỊ CỐT LÕI // FIELD PASS
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-[#171717] sm:text-4xl">
              Tại sao lại là ROUTE Travel Pass?
            </h2>
            <p className="mt-3 text-xs sm:text-sm text-[#171717]/65 leading-relaxed">
              Một tấm thẻ thông hành kết nối bạn trực tiếp với văn hóa và con người bản xứ, loại bỏ hoàn toàn trung gian thương mại.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {/* Card 1 */}
            <div className="group border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717] hover:shadow-[4px_4px_0px_#C85C3B] hover:-translate-y-0.5 transition-all">
              <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2.5">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                  TIÊU CHUẨN // 01
                </span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[#171717]/60 border border-[#171717]/15 bg-[#F5F1E8] px-1.5 py-0.5">
                  TỰ CHỦ
                </span>
              </div>
              <div className="mt-4 flex h-11 w-11 items-center justify-center border border-[#171717] bg-[#F5F1E8] text-[#C85C3B] shadow-[2px_2px_0px_#171717] group-hover:bg-[#171717] group-hover:text-white transition-colors">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 20h18L14 7l-4 6-3-4-4 11z" />
                  <path d="M14 7l2.5 3.5" />
                  <circle cx="18" cy="5" r="1.5" />
                </svg>
              </div>
              <h3 className="mt-3.5 font-serif text-lg font-bold text-[#171717] group-hover:text-[#C85C3B] transition-colors">
                Tự do khám phá linh hoạt
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#171717]/70 font-sans">
                Lên lộ trình tự túc theo sở thích hoặc chọn đi cùng người bản địa. Tự do thay đổi điểm dừng mà không bị ràng buộc khuôn mẫu.
              </p>
              <div className="mt-4 pt-3 border-t border-dashed border-[#171717]/15 flex items-center justify-between font-mono text-[9px] text-[#171717]/50">
                <span>LỘ TRÌNH MỞ</span>
                <span className="text-[#54724A] font-semibold">✓ 100% TỰ DO</span>
              </div>
            </div>

            {/* Card 2 */}
            <div className="group border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717] hover:shadow-[4px_4px_0px_#C85C3B] hover:-translate-y-0.5 transition-all">
              <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2.5">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                  TIÊU CHUẨN // 02
                </span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[#171717]/60 border border-[#171717]/15 bg-[#F5F1E8] px-1.5 py-0.5">
                  BẢN XỨ
                </span>
              </div>
              <div className="mt-4 flex h-11 w-11 items-center justify-center border border-[#171717] bg-[#F5F1E8] text-[#54724A] shadow-[2px_2px_0px_#171717] group-hover:bg-[#171717] group-hover:text-white transition-colors">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" fillOpacity="0.25" />
                </svg>
              </div>
              <h3 className="mt-3.5 font-serif text-lg font-bold text-[#171717] group-hover:text-[#C85C3B] transition-colors">
                Hướng dẫn viên bản địa
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#171717]/70 font-sans">
                100% người đồng hành sinh ra và lớn lên tại địa phương. Am hiểu từng phong tục, tập quán và ngõ ngách nguyên bản.
              </p>
              <div className="mt-4 pt-3 border-t border-dashed border-[#171717]/15 flex items-center justify-between font-mono text-[9px] text-[#171717]/50">
                <span>CHỨNG NHẬN ĐỒNG HÀNH</span>
                <span className="text-[#54724A] font-semibold">✓ ĐÃ THẨM ĐỊNH</span>
              </div>
            </div>

            {/* Card 3 */}
            <div className="group border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717] hover:shadow-[4px_4px_0px_#C85C3B] hover:-translate-y-0.5 transition-all">
              <div className="flex items-center justify-between border-b border-[#171717]/10 pb-2.5">
                <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                  TIÊU CHUẨN // 03
                </span>
                <span className="font-mono text-[8px] font-bold uppercase tracking-wider text-[#171717]/60 border border-[#171717]/15 bg-[#F5F1E8] px-1.5 py-0.5">
                  BẢO AN
                </span>
              </div>
              <div className="mt-4 flex h-11 w-11 items-center justify-center border border-[#171717] bg-[#F5F1E8] text-[#C85C3B] shadow-[2px_2px_0px_#171717] group-hover:bg-[#171717] group-hover:text-white transition-colors">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <h3 className="mt-3.5 font-serif text-lg font-bold text-[#171717] group-hover:text-[#C85C3B] transition-colors">
                Bảo hiểm &amp; Trust Vault
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#171717]/70 font-sans">
                Tiền cọc giữ an toàn 30% tại quỹ Escrow liên ngân hàng. Bảo hiểm toàn diện lên tới 100.000.000 VNĐ/khách suốt hành trình.
              </p>
              <div className="mt-4 pt-3 border-t border-dashed border-[#171717]/15 flex items-center justify-between font-mono text-[9px] text-[#171717]/50">
                <span>QUỸ LIÊN NGÂN HÀNG</span>
                <span className="text-[#54724A] font-semibold">✓ 100M VNĐ/KHÁCH</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA FOOTER BANNER */}
      <section className="px-6 py-12 sm:px-10">
        <div className="mx-auto max-w-7xl border border-[#171717]/15 bg-[#171717] p-8 text-white shadow-[4px_4px_0px_#C85C3B]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#E6AD93]">
                KHỞI TẠO HỘ CHIẾU // BẮT ĐẦU NGAY HÔM NAY
              </p>
              <h3 className="mt-2 font-serif text-3xl font-bold">
                Sẵn sàng cầm trên tay tấm vé hành trình của riêng bạn?
              </h3>
              <p className="mt-2 max-w-2xl text-xs sm:text-sm text-white/70 leading-relaxed">
                Đăng ký tài khoản miễn phí để nhận Travel Pass, lưu trữ nhật ký cá nhân và khám phá hơn 300+ tuyến lữ hành độc bản khắp Việt Nam.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/register"
                className="route-btn route-btn-accent whitespace-nowrap py-3.5 px-8 text-xs font-bold"
              >
                TẠO HỘ CHIẾU ROUTE →
              </Link>
              <Link
                to="/pricing"
                className="route-btn route-btn-inverse whitespace-nowrap py-3.5 px-6 text-xs font-semibold"
              >
                TÌM HIỂU THẺ HỘI VIÊN
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
