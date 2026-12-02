import { useEffect, useState } from "react";
import { adminApi } from "../../lib/api";
import { formatVndLabel } from "../../lib/format";

type FilterTab = "all" | "pending" | "published" | "needs_adjustment";

interface TourItem {
  _id: string;
  title: string;
  code: string;
  destinationSlug: string;
  region: string;
  guideName: string;
  guideCode: string;
  pricePerPersonVnd: number;
  escrowDepositVnd: number;
  duration: string;
  participants: string;
  status: "pending" | "published" | "needs_adjustment";
  statusBadge: string;
  priorityLevel?: string;
  coverImage: string;
  summary: string;
  safetyChecks: { label: string; passed: boolean }[];
  warningNote?: string;
}

export default function AdminToursPage() {
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [regionFilter, setRegionFilter] = useState("all");
  const [toursList, setToursList] = useState<TourItem[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .tours()
      .then(({ tours }) => {
        if (tours) {
          // Merge real API data if exists
          const apiFormatted = tours.map((t: any) => ({
            _id: t._id,
            title: t.title,
            code: t._id,
            destinationSlug: t.destinationSlug || "",
            region: t.destination?.region || t.destinationSlug || "",
            guideName: t.guide?.name || "",
            guideCode: t.guide?._id || "",
            pricePerPersonVnd: t.pricePerPersonVnd || 0,
            escrowDepositVnd: 0,
            duration: t.durationDays ? `${t.durationDays} ngày` : "",
            participants: `Tối đa ${t.maxParticipants || 0} khách`,
            status: (t.moderationHold?.active
              ? "needs_adjustment"
              : t.status === "published"
              ? "published"
              : "pending") as any,
            statusBadge: t.moderationHold?.active
              ? "BỊ KHÓA KIỂM DUYỆT"
              : t.status === "published"
              ? "ĐANG CÔNG KHAI"
              : "BẢN NHÁP CỦA HDV",
            warningNote: t.moderationHold?.active
              ? `Lý do khóa: ${t.moderationHold.reason || "—"}`
              : undefined,
            coverImage: t.coverPhotoUrl || "",
            summary: t.description || "",
            safetyChecks: t.safetyChecks || [],
          }));
          setToursList(apiFormatted);
        }
      })
      .catch(() => setToursList([]));
  }, []);

  // Guides publish their own tours; admins moderate afterwards by placing a
  // moderation hold (off sale + cannot republish) and releasing it later.
  const handleUnpublish = async (id: string) => {
    const reason = window.prompt("Lý do tạm dừng mở bán (sẽ gửi tới hướng dẫn viên):");
    if (!reason?.trim()) return;
    setError("");
    setNotice("");
    try {
      await adminApi.unpublishTour(id, reason.trim());
      setToursList((curr) =>
        curr.map((t) =>
          t._id === id
            ? {
                ...t,
                status: "needs_adjustment",
                statusBadge: "BỊ KHÓA KIỂM DUYỆT",
                warningNote: `Lý do khóa: ${reason.trim()}`,
              }
            : t
        )
      );
      setNotice("Đã tạm dừng mở bán và khóa kiểm duyệt. Hướng dẫn viên không thể mở bán lại cho tới khi gỡ khóa.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể tạm dừng tour.");
    }
  };

  const handleRelease = async (id: string) => {
    setError("");
    setNotice("");
    try {
      await adminApi.releaseTour(id);
      setToursList((curr) =>
        curr.map((t) =>
          t._id === id
            ? { ...t, status: "pending", statusBadge: "BẢN NHÁP CỦA HDV", warningNote: undefined }
            : t
        )
      );
      setNotice("Đã gỡ khóa kiểm duyệt. Hướng dẫn viên có thể chỉnh sửa và mở bán lại.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể gỡ khóa.");
    }
  };

  const countBy = (status: TourItem["status"]) => toursList.filter((t) => t.status === status).length;

  const filtered = toursList.filter((item) => {
    if (filter === "pending" && item.status !== "pending") return false;
    if (filter === "published" && item.status !== "published") return false;
    if (filter === "needs_adjustment" && item.status !== "needs_adjustment") return false;
    if (regionFilter !== "all" && !item.region.toLowerCase().includes(regionFilter.toLowerCase())) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.guideName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP METADATA BAR */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>KIỂM DUYỆT LỮ HÀNH // TIÊU CHUẨN AN TOÀN VÀ VĂN HÓA BẢN ĐỊA // VER 2026-REV</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
              HỆ THỐNG TRỰC TUYẾN 100%
            </span>
            <span>HỘI ĐỒNG: BẢO VỆ DU KHÁCH</span>
          </div>
        </div>
      </div>

      {/* HEADER */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-8 sm:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              KIỂM DUYỆT NỘI DUNG & AN TOÀN TOUR DÃ NGOẠI
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl">
              Kiểm duyệt Tour & Lộ trình độc bản
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#171717]/70">
              Phê duyệt các chương trình trải nghiệm do hướng dẫn viên bản địa đề xuất; đối soát phương án an toàn dã ngoại, giá niêm yết và tỷ lệ ký quỹ bảo chứng theo tiêu chuẩn bản xứ.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="route-btn route-btn-accent flex items-center gap-2 text-xs font-semibold"
            >
              <span>+</span> Thêm hồ sơ đăng ký mới (F2)
            </button>
          </div>
        </div>

        {/* 4 KPI METRIC CARDS */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-[#171717]/10 bg-[#F5F1E8] p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#171717]/50">
              TỔNG HỒ SƠ TOURS ĐĂNG KÝ
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#171717] sm:text-3xl">
              52 HỒ SƠ
            </p>
            <div className="mt-3 flex items-center justify-between text-xs text-[#171717]/50">
              <span>04 hồ sơ mới hôm nay</span>
              <span className="font-mono">100% số hóa</span>
            </div>
          </div>

          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#54724A]">
              ĐANG MỞ BÁN CÔNG KHAI
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#54724A] sm:text-3xl">
              44 TUYẾN
            </p>
            <div className="mt-3 flex items-center justify-between text-xs text-[#171717]/50">
              <span>Tỷ lệ lấp đầy: 78.4%</span>
              <span className="font-mono">3.200+ lượt</span>
            </div>
          </div>

          <div className="border border-[#B33A32]/20 bg-[#F4D8D3]/30 p-5 shadow-[2px_2px_0px_#B33A32]">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#B33A32]">
                CHỜ PHÊ DUYỆT LẦN ĐẦU
              </p>
              <span className="rounded bg-[#B33A32] px-1.5 py-0.2 font-mono text-[9px] font-bold text-white">
                CẦN XỬ LÝ
              </span>
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-[#B33A32] sm:text-3xl">
              05 BỘ TUYẾN
            </p>
            <div className="mt-3 flex items-center justify-between text-xs text-[#171717]/50">
              <span className="text-[#B33A32] font-semibold">03 tour sắp mở bán</span>
              <span className="font-mono">Hạn duyệt 24h</span>
            </div>
          </div>

          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#946414]">
              TẠM DỪNG / CẢNH BÁO
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#946414] sm:text-3xl">
              03 TUYẾN
            </p>
            <div className="mt-3 flex items-center justify-between text-xs text-[#171717]/50">
              <span>Vi phạm khung giá/y tế</span>
              <span className="font-mono">Chờ sửa</span>
            </div>
          </div>
        </div>
      </header>

      {/* FILTER TOOLBAR */}
      <div className="border-b border-[#171717]/10 bg-[#E9E2D4] px-6 py-4 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `TẤT CẢ LỘ TRÌNH (${toursList.length})` },
              { id: "pending", label: `BẢN NHÁP (${countBy("pending")})` },
              { id: "published", label: `ĐANG CÔNG KHAI (${countBy("published")})` },
              { id: "needs_adjustment", label: `BỊ KHÓA KIỂM DUYỆT (${countBy("needs_adjustment")})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as FilterTab)}
                className={`px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider transition ${
                  filter === tab.id
                    ? "bg-[#171717] text-white shadow-[2px_2px_0px_#C85C3B]"
                    : "border border-[#171717]/20 bg-white text-[#171717] hover:border-[#171717]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              placeholder="Tìm theo tên tour, mã #TR, Guide..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 border border-[#171717]/20 bg-white px-3 py-1.5 text-xs text-[#171717] placeholder-[#171717]/40 outline-none focus:border-[#C85C3B]"
            />
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              className="route-select border border-[#171717]/30 bg-white px-3 py-1.5 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
            >
              <option value="all">Địa bàn thực địa (Tất cả)</option>
              {[...new Set(toursList.map((tour) => tour.region).filter(Boolean))].map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* NOTICE */}
      {notice && (
        <div className="mx-6 mt-4 sm:mx-10 border border-[#7A8B72] bg-[#DDE8D8] px-4 py-3 text-xs font-semibold text-[#54724A]">
          ✓ {notice}
        </div>
      )}

      {error && (
        <div role="alert" className="mx-6 mt-4 sm:mx-10 border border-[#B33A32]/30 bg-[#F4D8D3] px-4 py-3 text-xs font-semibold text-[#A43C30]">
          {error}
        </div>
      )}

      {/* TOURS LIST CARDS */}
      <main className="px-6 py-8 sm:px-10 space-y-6">
        {filtered.map((item) => (
          <div
            key={item._id}
            className={`border bg-white p-6 shadow-[3px_3px_0px_#171717] transition ${
              item.status === "pending"
                ? "border-[#B33A32]/40 bg-[#FFFDFB]"
                : item.status === "needs_adjustment"
                ? "border-[#946414]/30 bg-[#FFFDF8]"
                : "border-[#171717]/15"
            }`}
          >
            {/* CARD TOP META */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171717]/10 pb-3 font-mono text-[10px]">
              <div className="flex items-center gap-3">
                <span
                  className={`font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                    item.status === "pending"
                      ? "bg-[#B33A32] text-white"
                      : item.status === "needs_adjustment"
                      ? "bg-[#946414] text-white"
                      : "bg-[#DDE8D8] text-[#54724A]"
                  }`}
                >
                  {item.statusBadge}
                </span>
                <span className="text-[#171717]/50">{item.code}</span>
              </div>
              {item.priorityLevel && (
                <span className="font-bold text-[#B33A32]">{item.priorityLevel}</span>
              )}
            </div>

            <div className="mt-5 grid gap-6 lg:grid-cols-[220px_1fr_260px]">
              {/* IMAGE & GUIDE INFO */}
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#171717]/10 bg-[#171717]/5">
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute bottom-2 left-2 rounded bg-[#171717]/80 px-2 py-0.5 font-mono text-[9px] text-white">
                    {item.duration}
                  </span>
                </div>
                <div className="mt-3">
                  <p className="font-mono text-[9px] uppercase tracking-wider text-[#171717]/50">
                    Người dẫn đường bản xứ
                  </p>
                  <p className="font-semibold text-sm text-[#171717]">{item.guideName}</p>
                  <p className="font-mono text-[10px] text-[#171717]/60">{item.guideCode}</p>
                </div>
              </div>

              {/* CONTENT DESCRIPTION & SAFETY CHECKS */}
              <div className="flex flex-col justify-between">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#171717]">{item.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#171717]/70">{item.summary}</p>

                  {/* WARNING NOTE IF ANY */}
                  {item.warningNote && (
                    <div className="mt-3 border border-[#946414]/30 bg-[#F5E0B8]/40 p-3 text-xs text-[#7A5210] rounded">
                      <p className="font-bold flex items-center gap-1.5">
                        <span>⚠️</span> CẢNH BÁO KIỂM SOÁT VIÊN:
                      </p>
                      <p className="mt-1 leading-relaxed">{item.warningNote}</p>
                    </div>
                  )}

                  {/* SAFETY CHECKS */}
                  <div className="mt-4 border border-[#171717]/10 bg-[#F5F1E8]/60 p-3">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-[#171717]/60 mb-2">
                      HỒ SƠ AN TOÀN & ĐIỀU KIỆN THỰC ĐỊA
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2 text-xs">
                      {item.safetyChecks.map((sc, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className={sc.passed ? "text-[#54724A] font-bold" : "text-[#B33A32] font-bold"}>
                            {sc.passed ? "✓" : "✗"}
                          </span>
                          <span className={sc.passed ? "text-[#171717]/80" : "text-[#B33A32] font-medium"}>
                            {sc.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-4 font-mono text-[11px] text-[#171717]/60 border-t border-[#171717]/10 pt-3">
                  <span>THỜI LƯỢNG: {item.duration}</span>
                  <span>QUY MÔ: {item.participants}</span>
                  <span>ĐỊA BÀN: {item.region}</span>
                </div>
              </div>

              {/* PRICING & ACTIONS */}
              <div className="flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-[#171717]/10 lg:pl-6">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#171717]/50">
                    GIÁ NIÊM YẾT ĐỀ XUẤT
                  </p>
                  <p className="font-mono text-2xl font-bold text-[#171717]">
                    {formatVndLabel(item.pricePerPersonVnd)}
                    <span className="text-xs font-normal text-[#171717]/50"> / khách</span>
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#171717]/60">
                    Ký quỹ: {formatVndLabel(item.escrowDepositVnd)}
                  </p>
                </div>

                <div className="mt-6 flex flex-col gap-2">
                  {item.status === "pending" && (
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#171717]/45">
                      Bản nháp — hướng dẫn viên tự mở bán, không cần duyệt trước.
                    </p>
                  )}

                  {item.status === "published" && (
                    <button
                      type="button"
                      onClick={() => void handleUnpublish(item._id)}
                      className="route-btn route-btn-danger w-full text-center py-1.5 text-xs"
                    >
                      Tạm dừng mở bán &amp; khóa kiểm duyệt
                    </button>
                  )}

                  {item.status === "needs_adjustment" && (
                    <button
                      type="button"
                      onClick={() => void handleRelease(item._id)}
                      className="route-btn route-btn-ghost w-full text-center py-1.5 text-xs"
                    >
                      Gỡ khóa kiểm duyệt
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}
