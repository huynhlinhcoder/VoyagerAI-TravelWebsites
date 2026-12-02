import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { eventsApi } from "../../lib/api";
import { formatDate, formatVndLabel } from "../../lib/format";
import EventsViewTabs from "./EventsViewTabs";

type EventItem = {
  _id: string;
  title: string;
  date: string;
  category?: string;
  venue?: string;
  price?: number;
  coverImage?: string;
  posterUrl?: string;
  description?: string;
  excerpt?: string;
  destination?: { slug?: string; name?: string };
  region?: string;
  scale?: string;
  lunarDate?: string;
  badge?: string;
};

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80";

type RegionKey = "all" | "north" | "central" | "highlands" | "delta";

const REGIONS: { key: RegionKey; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "north", label: "Núi phía Bắc" },
  { key: "central", label: "Miền Trung" },
  { key: "highlands", label: "Tây Nguyên" },
  { key: "delta", label: "Đồng Bằng Sông Cửu Long" },
];

export default function EventsPage() {
  const [items, setItems] = useState<EventItem[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  // Bộ lọc tương tác
  const [search, setSearch] = useState("");
  const [selectedRegion, setSelectedRegion] = useState<RegionKey>("all");
  const [selectedSeason, setSelectedSeason] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [savedEventIds, setSavedEventIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    eventsApi
      .list({ page, limit: 12 })
      .then(({ events, message: responseMessage, pages: totalPages }) => {
        if (active) {
          const apiItems = (events as EventItem[]) || [];
          setItems(apiItems);
          setMessage(responseMessage || "");
          setPages(totalPages || 1);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Không thể tải danh sách sự kiện.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  const combinedList = items;
  const spotlightEvent = items[0];

  // Lọc theo từ khóa, vùng miền, mùa vụ và thể loại
  const filteredEvents = useMemo(() => {
    return combinedList.filter((event) => {
      // 1. Search text
      if (search.trim()) {
        const query = search.toLowerCase();
        const matchTitle = event.title.toLowerCase().includes(query);
        const matchVenue = (event.venue || "").toLowerCase().includes(query);
        const matchDest = (event.destination?.name || "").toLowerCase().includes(query);
        const matchDesc = (event.description || "").toLowerCase().includes(query);
        if (!matchTitle && !matchVenue && !matchDest && !matchDesc) return false;
      }

      // 2. Region filter
      if (selectedRegion !== "all") {
        if (event.region && event.region !== selectedRegion) return false;
      }

      // 3. Season filter (q1, q2, q3, q4)
      if (selectedSeason !== "all" && event.date) {
        const month = new Date(event.date).getMonth() + 1;
        if (selectedSeason === "q1" && (month < 1 || month > 3)) return false;
        if (selectedSeason === "q2" && (month < 4 || month > 6)) return false;
        if (selectedSeason === "q3" && (month < 7 || month > 9)) return false;
        if (selectedSeason === "q4" && (month < 10 || month > 12)) return false;
      }

      // 4. Category filter
      if (selectedCategory !== "all" && event.category) {
        if (selectedCategory === "heritage" && !event.category.includes("tâm linh") && !event.category.includes("Di sản")) return false;
        if (selectedCategory === "nature" && !event.category.includes("hoa") && !event.category.includes("nông nghiệp")) return false;
        if (selectedCategory === "performance" && !event.category.includes("chiêng") && !event.category.includes("nhạc")) return false;
        if (selectedCategory === "market" && !event.category.includes("chợ") && !event.category.includes("phiên")) return false;
      }

      return true;
    });
  }, [combinedList, search, selectedRegion, selectedSeason, selectedCategory]);

  const toggleSaveEvent = (id: string) => {
    setSavedEventIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="w-full bg-[#FCF9F8] text-[#1C1B1B]">
      <EventsViewTabs />
      {/* =========================================================================
          SECTION 1: TOP ARCHIVAL INDEX HEADER & FILTER CONSOLE
          ========================================================================= */}
      <section className="w-full border-b border-[#171717]/10 bg-[#F6F3F2] px-6 py-10 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-6">
          {/* Eyebrow + Chronology Stamp */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C85C3B] opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#C85C3B]" />
              </span>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                LỊCH TRÌNH VĂN HÓA // BIÊN NIÊN SỰ KIỆN 2025 // TOÀN HẢI TRÌNH VIỆT NAM
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px]">
              <span className="border border-[#7A8B72]/30 bg-white px-2.5 py-1 uppercase tracking-wider text-[#54724A] shadow-sm">
                QUY MÔ TOÀN QUỐC: 63 ĐỊA HẠT
              </span>
              <span className="hidden text-[#171717]/60 sm:inline uppercase tracking-wider">
                CẬP NHẬT: TIẾT LẬP ĐÔNG 2025
              </span>
            </div>
          </div>

          {/* Main Headline & Editorial Deck */}
          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="font-serif text-4xl font-semibold tracking-[-0.03em] sm:text-5xl lg:text-6xl text-[#171717] leading-[1.08]">
                Những mùa lễ hội &amp; Nghi thức ngàn đời giữa lòng đất mẹ.
              </h1>
            </div>
            <div className="lg:col-span-4">
              <p className="text-sm leading-relaxed text-[#171717]/70 sm:text-base">
                Theo dõi chu kỳ mùa vụ, hội thề cổ truyền và những lễ đón trăng, lễ xuống đồng của các cộng đồng bản địa trên khắp 63 tỉnh thành trước khi xếp hành trang khởi hành.
              </p>
            </div>
          </div>

          {/* Interactive Search & Filtering Console */}
          <div className="mt-4 border border-[#171717]/15 bg-white p-5 shadow-[3px_3px_0px_#171717]">
            {/* Search Row & Region Chips */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="relative flex items-center md:col-span-6">
                <span className="absolute left-3.5 font-mono text-sm text-[#171717]/40">⌕</span>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm kiếm lễ hội, tên tộc người, tỉnh thành hoặc mã vùng..."
                  className="w-full border border-[#171717]/20 bg-[#F5F1E8] py-2.5 pl-10 pr-4 text-sm text-[#171717] placeholder:text-[#171717]/40 outline-none focus:border-[#C85C3B] focus:bg-white"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 md:col-span-6 md:pb-0">
                <span className="shrink-0 font-mono text-[10px] uppercase tracking-widest text-[#171717]/50">
                  Vùng miền:
                </span>
                {REGIONS.map((r) => {
                  const active = selectedRegion === r.key;
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => setSelectedRegion(r.key)}
                      className={`shrink-0 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider transition ${
                        active
                          ? "border-[#171717] bg-[#171717] text-white"
                          : "border-[#171717]/15 bg-white text-[#171717]/70 hover:border-[#171717] hover:text-[#171717]"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Secondary Filters: Season & Category */}
            <div className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-2">
              {/* Season Filter */}
              <div className="flex flex-col gap-1.5">
                <label className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#171717]/60">
                  <span className="text-[#C85C3B]">◈</span> Chu kỳ tiết khí &amp; Mùa vụ
                </label>
                <select
                  value={selectedSeason}
                  onChange={(e) => setSelectedSeason(e.target.value)}
                  className="route-select w-full border border-[#171717]/25 bg-[#F5F1E8] px-3.5 py-2.5 font-medium text-xs sm:text-sm text-[#171717] outline-none hover:border-[#171717] focus:border-[#C85C3B] focus:bg-white transition cursor-pointer"
                >
                  <option value="all">Toàn bộ 12 tháng lịch pháp</option>
                  <option value="q1">Tháng 1 - 3: Mùa xuân hội thề &amp; Lễ mở cổng trời</option>
                  <option value="q2">Tháng 4 - 6: Mùa nước đổ &amp; Hội tế thần biển</option>
                  <option value="q3">Tháng 7 - 9: Mùa vàng lúa chín &amp; Lễ cúng cơm mới</option>
                  <option value="q4">Tháng 10 - 12: Mùa mây, hoa dã quỳ &amp; Nhảy lửa mùa đông</option>
                </select>
              </div>

              {/* Category Filter */}
              <div className="flex flex-col gap-1.5">
                <label className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-[#171717]/60">
                  <span className="text-[#54724A]">◈</span> Hệ thống nghi thức &amp; Diễn xướng
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="route-select w-full border border-[#171717]/25 bg-[#F5F1E8] px-3.5 py-2.5 font-medium text-xs sm:text-sm text-[#171717] outline-none hover:border-[#171717] focus:border-[#C85C3B] focus:bg-white transition cursor-pointer"
                >
                  <option value="all">Tất cả hình thái nghi lễ</option>
                  <option value="heritage">Lễ hội tâm linh &amp; Di sản phi vật thể</option>
                  <option value="nature">Mùa hoa, thổ nhưỡng &amp; Canh tác nông nghiệp</option>
                  <option value="performance">Diễn xướng cồng chiêng, âm nhạc &amp; Vũ đạo</option>
                  <option value="market">Hội chợ phiên cổ truyền &amp; Trao đổi sắc tộc</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 2: FEATURED EVENT BANNER / HERO SHOWCASE
          ========================================================================= */}
      {spotlightEvent && <section className="w-full px-6 py-12 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="group relative grid grid-cols-1 overflow-hidden border border-[#171717]/15 bg-white shadow-[4px_4px_0px_#171717] lg:grid-cols-12">
            {/* Left Visual Side */}
            <div className="relative min-h-[380px] overflow-hidden bg-[#171717] lg:col-span-7 lg:min-h-[500px]">
              <img
                src={spotlightEvent?.coverImage}
                alt={spotlightEvent?.title}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-[#171717]/30 to-transparent lg:hidden" />

              {/* Top Left Stamp Badge Over Photo */}
              <div className="absolute left-4 top-4 flex flex-col gap-2">
                <span className="border border-[#171717] bg-[#B33A32] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white shadow-[2px_2px_0px_#171717]">
                  {spotlightEvent?.badge || "TIÊU ĐIỂM THÁNG 11"}
                </span>
                <span className="border border-[#171717]/20 bg-white/90 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#171717] backdrop-blur">
                  {spotlightEvent.destination?.name || spotlightEvent.destination?.slug || "Sự kiện nổi bật"}
                </span>
              </div>

              {/* Fire Particle Graphic Accents */}
              <div className="absolute bottom-4 left-4 hidden sm:flex items-center gap-2 border border-white/20 bg-[#171717]/85 px-3 py-1.5 font-mono text-[10px] text-white backdrop-blur">
                <span className="text-[#E6AD93]"><svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg></span>
                <span>{spotlightEvent.category || "Sự kiện địa phương"}</span>
              </div>
            </div>

            {/* Right Content & Heritage Dossier */}
            <div className="flex flex-col justify-between border-t border-[#171717]/10 bg-[#E9E2D4] p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:p-10">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="font-bold uppercase tracking-widest text-[#54724A]">
                    {spotlightEvent.category || "Sự kiện địa phương"}
                  </span>
                  <span className="text-[#171717]/50">
                    {spotlightEvent._id}
                  </span>
                </div>

                <div>
                  <h2 className="font-serif text-3xl font-semibold leading-tight text-[#171717] sm:text-4xl">
                    {spotlightEvent?.title}
                  </h2>
                  <p className="mt-2 font-serif text-sm font-semibold text-[#C85C3B]">
                    {spotlightEvent?.venue}
                  </p>
                </div>

                {/* Time Manifest Ledger */}
                <div className="flex flex-col gap-2.5 border border-[#171717]/15 bg-white p-4 shadow-[2px_2px_0px_#171717]">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="uppercase text-[#171717]/55">DƯƠNG LỊCH:</span>
                    <span className="font-bold text-[#171717]">{formatDate(spotlightEvent.date)}</span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10px] border-t border-[#171717]/10 pt-2">
                    <span className="uppercase text-[#171717]/55">ÂM LỊCH:</span>
                    <span className="font-bold text-[#C85C3B]">{spotlightEvent?.lunarDate}</span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10px] border-t border-[#171717]/10 pt-2">
                    <span className="uppercase text-[#171717]/55">QUY MÔ ĐỊA PHƯƠNG:</span>
                    <span className="font-bold text-[#54724A]">{spotlightEvent?.scale}</span>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#171717]/75 italic">
                  “{spotlightEvent?.description}”
                </p>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-6">
                <Link
                  to={`/destinations/${spotlightEvent?.destination?.slug || ""}`}
                  className="route-btn route-btn-accent"
                >
                  Xem chi tiết hồ sơ →
                </Link>
                <Link
                  to={`/trips/new?destinationSlug=${spotlightEvent?.destination?.slug || ""}`}
                  className="route-btn route-btn-ghost"
                >
                  Lên hành trình ghé dịp này
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>}

      {/* =========================================================================
          SECTION 3: CURATED / FILTERED EVENT GRID
          ========================================================================= */}
      <section className="w-full px-6 py-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-8">
          {/* Section Title & Counter */}
          <div className="flex flex-col justify-between gap-3 border-b border-[#171717]/10 pb-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                DANH MỤC THỰC ĐỊA // MÙA VỤ 2025
              </span>
              <h2 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl">
                Hải trình lễ hội chọn lọc theo tiết khí
              </h2>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px] text-[#171717]/60">
              <span>HIỂN THỊ</span>
              <span className="rounded bg-[#E9E2D4] px-2 py-0.5 font-bold text-[#171717]">
                {String(filteredEvents.length).padStart(2, "0")}
              </span>
              <span>SỰ KIỆN QUÝ NÀY</span>
            </div>
          </div>

          {/* Alert / Notice from API if any */}
          {message && !isLoading && !error && (
            <div className="border-l-2 border-[#C85C3B] bg-[#FFF8F6] p-3 text-xs text-[#171717]/70">
              {message}
            </div>
          )}

          {error && (
            <div role="alert" className="border border-[#B33A32]/30 bg-[#F4D8D3] p-4 text-sm text-[#A43C30]">
              {error}
            </div>
          )}

          {/* Grid Cards */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {/* Skeleton while loading */}
            {isLoading && !error && (
              Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex h-[420px] animate-pulse flex-col border border-[#171717]/15 bg-white p-4 shadow-[3px_3px_0px_#171717]"
                >
                  <div className="h-44 w-full bg-[#171717]/10" />
                  <div className="mt-4 h-4 w-1/2 bg-[#171717]/15" />
                  <div className="mt-2 h-6 w-3/4 bg-[#171717]/10" />
                  <div className="mt-4 h-12 w-full bg-[#171717]/5" />
                </div>
              ))
            )}

            {/* Loaded cards */}
            {!isLoading && filteredEvents.map((event) => {
              const isSaved = !!savedEventIds[event._id];
              return (
                <article
                  key={event._id}
                  className="group flex flex-col justify-between overflow-hidden border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] transition-all duration-300 hover:-translate-y-1 hover:border-[#C85C3B] hover:shadow-[5px_5px_0px_#C85C3B]"
                >
                  {/* Image container */}
                  <div className="relative h-48 overflow-hidden bg-[#171717]/10">
                    <img
                      src={event.coverImage || event.posterUrl || FALLBACK_IMAGE}
                      alt={event.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        if (e.currentTarget.src !== FALLBACK_IMAGE) e.currentTarget.src = FALLBACK_IMAGE;
                      }}
                    />

                    {/* Badge top-left */}
                    <span className="absolute left-3 top-3 border border-[#171717] bg-[#C85C3B] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white shadow-[1.5px_1.5px_0px_#171717]">
                      {event.badge || event.category || "LỄ HỘI BẢN ĐỊA"}
                    </span>

                    {/* Destination bottom-right */}
                    {event.destination?.name && (
                      <span className="absolute bottom-3 right-3 border border-[#171717]/20 bg-white/95 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#171717] backdrop-blur">
                        {event.destination.name}
                      </span>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between font-mono text-[9px] text-[#171717]/55">
                        <span className="uppercase">{formatDate(event.date)}</span>
                        {event.lunarDate && (
                          <span className="font-bold text-[#54724A]">{event.lunarDate}</span>
                        )}
                      </div>

                      <h3 className="mt-2 font-serif text-xl font-bold leading-snug text-[#171717] transition-colors group-hover:text-[#C85C3B] line-clamp-2">
                        {event.title}
                      </h3>

                      <p className="mt-2 text-xs leading-relaxed text-[#171717]/65 line-clamp-2">
                        {event.description || event.venue || "Hành trình trải nghiệm văn hóa truyền thống tuyển chọn bởi cộng đồng ROUTE."}
                      </p>
                    </div>

                    {/* Sub-meta and footer buttons */}
                    <div className="mt-4 flex flex-col gap-3 border-t border-[#171717]/10 pt-3">
                      {event.scale ? (
                        <div className="flex items-center gap-1.5 bg-[#DDE8D8]/50 px-2 py-1 font-mono text-[9px] text-[#54724A]">
                          <span>◎</span>
                          <span className="truncate">{event.scale}</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between font-mono text-[9px] text-[#171717]/50">
                          <span className="truncate">{event.venue || "Địa điểm cập nhật"}</span>
                          <span className="font-bold text-[#171717]">
                            {event.price && event.price > 0 ? formatVndLabel(event.price) : "Miễn phí"}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1">
                        {event.destination?.slug ? (
                          <Link
                            to={`/destinations/${event.destination.slug}`}
                            className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C85C3B] hover:underline"
                          >
                            <span>Hồ sơ chi tiết</span>
                            <span>↗</span>
                          </Link>
                        ) : (
                          <Link
                            to="/trips/new"
                            className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C85C3B] hover:underline"
                          >
                            <span>Lên lịch đi</span>
                            <span>→</span>
                          </Link>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleSaveEvent(event._id)}
                          className={`p-1.5 text-xs transition ${
                            isSaved ? "text-[#C85C3B]" : "text-[#171717]/40 hover:text-[#C85C3B]"
                          }`}
                          title={isSaved ? "Đã lưu vào danh sách hành trình" : "Lưu vào hành trình"}
                        >
                          {isSaved ? "★ Đã lưu" : "☆ Lưu"}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Empty state */}
          {!isLoading && filteredEvents.length === 0 && (
            <div className="flex flex-col items-center justify-center border border-dashed border-[#171717]/25 bg-white p-16 text-center shadow-[3px_3px_0px_#171717]">
              <span className="font-mono text-3xl text-[#C85C3B]">⌕</span>
              <p className="mt-4 font-serif text-2xl font-semibold text-[#171717]">
                Không tìm thấy lễ hội phù hợp
              </p>
              <p className="mt-2 max-w-md text-sm text-[#171717]/60">
                Hãy thử nới lỏng từ khóa tìm kiếm hoặc chọn lại vùng miền và chu kỳ tiết khí.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedRegion("all");
                  setSelectedSeason("all");
                  setSelectedCategory("all");
                }}
                className="route-btn route-btn-accent mt-6"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          )}
        </div>
      </section>

      {/* =========================================================================
          SECTION 4: CULTURAL ETIQUETTE NOTICE (SỔ TAY THỰC ĐỊA ROUTE)
          ========================================================================= */}
      <section className="w-full px-6 py-10 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="border border-[#171717]/15 bg-[#E9E2D4] p-6 shadow-[3px_3px_0px_#171717] sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              {/* Column 1: Stamp & Manifesto */}
              <div className="flex flex-col gap-3 lg:col-span-4">
                <div>
                  <span className="inline-block border border-[#171717] bg-[#B33A32] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white shadow-[2px_2px_0px_#171717] -rotate-1">
                    SỔ TAY THỰC ĐỊA ROUTE
                  </span>
                </div>
                <h3 className="font-serif text-2xl font-semibold text-[#171717]">
                  Quy tắc ứng xử di sản &amp; Tôn trọng không gian thiêng
                </h3>
                <p className="text-xs leading-relaxed text-[#171717]/70">
                  Mỗi lễ hội bản địa là đời sống tinh thần thiêng liêng tích tụ qua trăm năm của đồng bào. Du khách đặt chân tới vùng đất của họ là những chứng nhân văn hóa, không phải người tiêu thụ hình ảnh đơn thuần.
                </p>
              </div>

              {/* Column 2 & 3: 3 Rules Ledger */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-8">
                <div className="flex flex-col gap-2 border border-[#171717]/15 bg-white p-4 shadow-[2px_2px_0px_#171717]">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#C85C3B]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    <span>NGHI THỨC &amp; ẢNH CHỤP</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#171717]/75">
                    Không dùng đèn flash chiếu thẳng vào thầy cúng, già làng hoặc các đồng nam đang làm lễ nhập đồng. Xin phép trước khi chụp chân dung cận cảnh.
                  </p>
                </div>

                <div className="flex flex-col gap-2 border border-[#171717]/15 bg-white p-4 shadow-[2px_2px_0px_#171717]">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#54724A]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 16s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="20" x2="4" y2="16"/></svg>
                    <span>BÀN THỜ &amp; THAN HỒNG</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#171717]/75">
                    Không dẫm chân lên tro than của đàn cúng nhảy lửa, không tự ý chạm vào cột nêu, thuyền thế mạng hay đồ lễ khi chưa có sự cho phép.
                  </p>
                </div>

                <div className="flex flex-col gap-2 border border-[#171717]/15 bg-white p-4 shadow-[2px_2px_0px_#171717]">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold text-[#171717]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg>
                    <span>KHOẢNG CÁCH THÀNH KÍNH</span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#171717]/75">
                    Giữ yên lặng tuyệt đối khi đọc sớ tế lễ. Mặc trang phục dài kín đáo, không chen lấn hàng ngũ hành lễ của các bậc trưởng bối bản làng.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================================
          SECTION 5: EDITORIAL PAGINATION BAR
          ========================================================================= */}
      <section className="w-full px-6 pb-16 pt-4 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 border border-[#171717]/15 bg-white p-4 shadow-[3px_3px_0px_#171717] sm:flex-row">
          {/* Counter Detail */}
          <div className="flex items-center gap-2 font-mono text-[10px] text-[#171717]/60">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-[#C85C3B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
            <span>TRANG TÀI LIỆU: BỘ SƯU TẬP 2025 • TỔNG CỘNG {Math.max(pages, 1)} TRANG</span>
          </div>

          {/* Page Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="route-btn route-btn-ghost route-btn-compact disabled:opacity-30 disabled:cursor-not-allowed"
            >
              ← Trang trước
            </button>

            {Array.from({ length: Math.min(pages, 5) }).map((_, i) => {
              const pageNumber = i + 1;
              const isActive = pageNumber === page;
              return (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => setPage(pageNumber)}
                  className={`h-8 w-8 font-mono text-xs font-bold transition ${
                    isActive
                      ? "border border-[#171717] bg-[#C85C3B] text-white shadow-[1.5px_1.5px_0px_#171717]"
                      : "border border-[#171717]/20 bg-white text-[#171717] hover:border-[#171717]"
                  }`}
                >
                  {String(pageNumber).padStart(2, "0")}
                </button>
              );
            })}

            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              className="route-btn route-btn-ghost route-btn-compact disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Trang sau →
            </button>
          </div>

          {/* Quick Action / Calendar Sync */}
          <div className="hidden md:flex items-center gap-2">
            <Link
              to="/trips/new"
              className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#54724A] hover:underline"
            >
              ⊕ Lập kế hoạch chuyến đi lễ hội
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
