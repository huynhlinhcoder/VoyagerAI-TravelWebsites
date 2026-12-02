import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { tourRegistrationsApi, toursApi } from "../../lib/api";
import { formatVndLabel } from "../../lib/format";
import { useAuth } from "../../store/auth";

type Tour = {
  _id: string;
  title: string;
  description?: string;
  destinationSlug?: string;
  durationDays: number;
  pricePerPersonVnd: number;
  maxParticipants: number;
  coverPhotoUrl?: string;
  itineraryOutline?: string[];
  scheduledDates?: { _id: string; date: string; remainingSeats?: number }[];
  guide?: {
    _id?: string;
    name?: string;
    avatarUrl?: string;
    bio?: string;
    rating?: number;
    reviewsCount?: number;
  };
};

const fallbackImage =
  "https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=1400&q=80";

export default function TourDetailPage() {
  const { id } = useParams();
  const user = useAuth((state) => state.user);

  const [tour, setTour] = useState<Tour | null>(null);
  const [dateId, setDateId] = useState("");
  const [seats, setSeats] = useState(1);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    toursApi
      .get(id)
      .then(({ tour: data }) => {
        const loaded = data as Tour;
        setTour(loaded);
        setDateId(loaded.scheduledDates?.[0]?._id || "");
      })
      .catch((err) => setError(err.message));
  }, [id]);

  const register = async () => {
    if (!tour || !dateId) return;
    setLoading(true);
    setError("");
    try {
      const result = await tourRegistrationsApi.create({
        tourId: tour._id,
        scheduledDateId: dateId,
        numSeats: seats,
      });
      if (result.redirectUrl) window.location.assign(result.redirectUrl);
      else window.location.assign("/trips/registrations");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể đăng ký tour.");
    } finally {
      setLoading(false);
    }
  };

  if (error && !tour) {
    return (
      <section className="min-h-[60vh] bg-[#F5F1E8] px-6 py-24 text-center text-[#B33A32]">
        <p className="font-serif text-3xl">{error}</p>
        <Link to="/tours" className="route-btn route-btn-ghost mt-6 inline-block">
          ← Quay lại danh sách tours
        </Link>
      </section>
    );
  }

  if (!tour) {
    return (
      <section className="min-h-[60vh] bg-[#F5F1E8] px-6 py-24 text-center text-[#171717]/55 font-mono">
        Đang tải thông tin tour thực địa...
      </section>
    );
  }

  const selectedDateObj = tour.scheduledDates?.find((d) => d._id === dateId);
  const totalCost = tour.pricePerPersonVnd * seats;
  const depositAmount = Math.round(totalCost * 0.3);

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP BREADCRUMB STRIP */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <Link to="/tours" className="hover:text-[#C85C3B]">
              TOURS THỰC ĐỊA
            </Link>
            <span>/</span>
            <span>{tour.destinationSlug?.toUpperCase() || "VIỆT NAM"}</span>
            <span>/</span>
            <span className="text-[#171717] font-semibold">{tour.title}</span>
          </div>
          <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
            BẢO CHỨNG TRUST VAULT
          </span>
        </div>
      </div>

      {/* HEADER SECTION */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-8 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            HÀNH TRÌNH ĐỘC BẢN // TUYẾN MIỀN CAO THỰC ĐỊA
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#171717] sm:text-5xl lg:text-6xl">
            {tour.title}
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#171717]/70">
            {tour.description ||
              "Cung đường lữ hành chuyên sâu, thiết kế riêng cho người yêu thiên nhiên và phong thổ nguyên bản."}
          </p>

          {/* META SPECS BAR */}
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#171717]/10 pt-6 sm:grid-cols-5 text-xs font-mono">
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">THỜI LƯỢNG</span>
              <span className="font-bold text-[#171717] text-sm">
                {tour.durationDays} Ngày {Math.max(1, tour.durationDays - 1)} Đêm
              </span>
            </div>
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">QUY MÔ ĐOÀN</span>
              <span className="font-bold text-[#171717] text-sm">
                Tối đa {tour.maxParticipants} khách
              </span>
            </div>
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">CẤP ĐỘ THỂ LỰC</span>
              <span className="font-bold text-[#171717] text-sm">Trung bình (8km/ngày)</span>
            </div>
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">ĐIỂM ĐÓN THỰC ĐỊA</span>
              <span className="font-bold text-[#171717] text-sm">Bến trung tâm (07:30)</span>
            </div>
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">BẢO HIỂM LỮ HÀNH</span>
              <span className="font-bold text-[#54724A] text-sm">Gói 100tr/khách</span>
            </div>
          </div>
        </div>
      </header>

      {/* GALLERY SECTION */}
      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-10">
        <div className="grid gap-4 lg:grid-cols-[1.8fr_1fr]">
          <div className="relative aspect-[16/10] overflow-hidden border border-[#171717]/15 bg-[#171717]/10 shadow-[3px_3px_0px_#171717]">
            <img
              src={tour.coverPhotoUrl || fallbackImage}
              alt={tour.title}
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-4 left-4 bg-[#171717]/80 px-3 py-1 font-mono text-xs text-white">
              ẢNH KHẢO SÁT THỰC ĐỊA // GÓC NHÌN ĐỘC BẢN
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
            <div className="relative aspect-[16/9] overflow-hidden border border-[#171717]/15 bg-[#171717]/10 shadow-[2px_2px_0px_#171717]">
              <img
                src="https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=600&q=80"
                alt="Ẩm thực bản địa"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-2 left-2 bg-[#171717]/80 px-2 py-0.5 font-mono text-[10px] text-white">
                Ẩm thực & Chợ phiên
              </span>
            </div>
            <div className="relative aspect-[16/9] overflow-hidden border border-[#171717]/15 bg-[#171717]/10 shadow-[2px_2px_0px_#171717]">
              <img
                src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80"
                alt="Lối mòn thực địa"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-2 left-2 bg-[#171717]/80 px-2 py-0.5 font-mono text-[10px] text-white">
                Lối mòn vách đá
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN CONTENT */}
      <main className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
          {/* LEFT: DETAILED ITINERARY & CONTENT */}
          <div className="space-y-10">
            {/* OVERVIEW & HIGHLIGHTS */}
            <div className="border border-[#171717]/15 bg-white p-8 shadow-[3px_3px_0px_#171717]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                TỔNG QUAN HÀNH TRÌNH // ĐẶC TẢ DI SẢN
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-[#171717]">
                Giá trị độc bản không thể sao chép
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#171717]/70">
                Hành trình đưa bạn vượt khỏi các điểm du lịch xô bồ, chạm tới nhịp sống nguyên bản của đồng bào địa phương. Mọi chặng dừng chân đều được người dẫn đường bản địa chọn lọc cẩn thận, tôn trọng văn hóa và cảnh quan thiên nhiên.
              </p>

              {/* 4 HIGHLIGHT PILLS */}
              <div className="mt-6 grid gap-3 sm:grid-cols-2 text-xs">
                <div className="flex items-center gap-3 border border-[#171717]/10 bg-[#F5F1E8] p-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#171717]/20 bg-white text-[#C85C3B] shadow-[1.5px_1.5px_0px_#171717]">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                      <polyline points="9 22 9 12 15 12 15 22" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-[#171717]">Ngủ homestay nhà trình tường</p>
                    <p className="text-[11px] text-[#171717]/60">Không gian ấm cúng, đậm bản sắc</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border border-[#171717]/10 bg-[#F5F1E8] p-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#171717]/20 bg-white text-[#54724A] shadow-[1.5px_1.5px_0px_#171717]">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                      <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                      <line x1="6" y1="1" x2="6" y2="4" />
                      <line x1="10" y1="1" x2="10" y2="4" />
                      <line x1="14" y1="1" x2="14" y2="4" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-[#171717]">Ẩm thực men lá truyền thống</p>
                    <p className="text-[11px] text-[#171717]/60">Nguyên liệu bản địa tươi lành</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border border-[#171717]/10 bg-[#F5F1E8] p-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#171717]/20 bg-white text-[#C85C3B] shadow-[1.5px_1.5px_0px_#171717]">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 17c5-3 15-3 20 0" />
                      <path d="M4 14l8-9 8 9" />
                      <line x1="12" y1="5" x2="12" y2="19" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-[#171717]">Chèo thuyền ngắm hẻm vực</p>
                    <p className="text-[11px] text-[#171717]/60">Trải nghiệm trên dòng nước biếc</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border border-[#171717]/10 bg-[#F5F1E8] p-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#171717]/20 bg-white text-[#54724A] shadow-[1.5px_1.5px_0px_#171717]">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" fillOpacity="0.25" />
                    </svg>
                  </div>
                  <div>
                    <p className="font-semibold text-[#171717]">100% Người bản xứ đồng hành</p>
                    <p className="text-[11px] text-[#171717]/60">Hiểu từng nếp nhà, gốc cây</p>
                  </div>
                </div>
              </div>
            </div>

            {/* ITINERARY DAYS OUTLINE */}
            <div className="border border-[#171717]/15 bg-white p-8 shadow-[3px_3px_0px_#171717]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                LỘ TRÌNH CHI TIẾT THEO NGÀY
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-[#171717]">
                Hành trình từng chặng thực địa
              </h2>

              <div className="mt-6 space-y-6">
                {(tour.itineraryOutline || []).map((dayText, idx) => (
                  <div
                    key={idx}
                    className="border-l-2 border-[#C85C3B] pl-5 relative space-y-2"
                  >
                    <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-[#C85C3B] text-white flex items-center justify-center font-mono text-[9px] font-bold">
                      {idx + 1}
                    </div>
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C85C3B]">
                      CHẶNG 0{idx + 1}
                    </span>
                    <p className="font-serif text-lg font-bold text-[#171717]">{dayText}</p>
                    <p className="text-xs text-[#171717]/65 leading-relaxed">
                      Đoàn khởi hành từ sáng sớm, có các khoảng nghỉ ngẫu hứng ngắm cảnh và trò chuyện cùng bà con địa phương.
                    </p>
                  </div>
                ))}
                {!tour.itineraryOutline?.length && (
                  <p className="text-sm text-[#171717]/60">Chưa có lộ trình chi tiết.</p>
                )}
              </div>
            </div>

            {/* GUIDE PROFILE SPOTLIGHT */}
            <div className="border border-[#171717]/15 bg-white p-8 shadow-[3px_3px_0px_#171717]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                NGƯỜI DẪN ĐƯỜNG ĐỒNG HÀNH
              </p>
              <div className="mt-4 flex flex-col sm:flex-row items-start gap-5">
                <img
                  src={
                    tour.guide?.avatarUrl ||
                    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80"
                  }
                  alt={tour.guide?.name || "Guide"}
                  className="h-20 w-20 rounded border border-[#171717]/20 object-cover"
                />
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <h3 className="font-serif text-xl font-bold text-[#171717]">
                      {tour.guide?.name || "Hướng dẫn viên"}
                    </h3>
                    <span className="rounded bg-[#DDE8D8] px-2 py-0.5 font-mono text-[9px] font-bold text-[#54724A]">
                      ĐÃ KIỂM ĐỊNH NGHỀ
                    </span>
                  </div>
                  <p className="text-xs italic text-[#171717]/70 leading-relaxed border-l-2 border-[#171717]/20 pl-3">
                    "{tour.guide?.bio || tour.description || "Thông tin hướng dẫn viên chưa được cập nhật."}"
                  </p>
                  <div className="font-mono text-[11px] text-[#171717]/50 pt-1">
                    {tour.guide?.rating
                      ? `ĐÁNH GIÁ: ${tour.guide.rating} ★ (${tour.guide.reviewsCount || 0} lượt)`
                      : "Chưa có đánh giá"}
                  </div>
                </div>
              </div>
            </div>

            {/* INCLUDED & EXCLUDED */}
            <div className="border border-[#171717]/15 bg-white p-8 shadow-[3px_3px_0px_#171717]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                CHI PHÍ DỊCH VỤ THỰC ĐỊA
              </p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-[#171717]">
                Khoản mục chi phí bao gồm & không bao gồm
              </h2>

              <div className="mt-6 grid gap-6 sm:grid-cols-2 text-xs">
                <div className="border border-[#7A8B72]/30 bg-[#DDE8D8]/20 p-5 space-y-2">
                  <p className="font-bold text-[#54724A] uppercase font-mono tracking-wider flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    CHI PHÍ ĐÃ BAO GỒM
                  </p>
                  <ul className="space-y-1.5 text-[#171717]/75">
                    <li>• Xe máy di chuyển kèm xăng xe suốt tuyến</li>
                    <li>• Chỗ ngủ homestay nhà cổ bản địa</li>
                    <li>• Toàn bộ bữa ăn chính theo tiêu chuẩn đặc sản</li>
                    <li>• Thuyền ngắm cảnh trên sông & áo phao an toàn</li>
                    <li>• Bảo hiểm du lịch 100.000.000 VNĐ/người</li>
                    <li>• Hướng dẫn viên bản xứ đồng hành 24/24</li>
                  </ul>
                </div>

                <div className="border border-[#B33A32]/20 bg-[#F4D8D3]/20 p-5 space-y-2">
                  <p className="font-bold text-[#B33A32] uppercase font-mono tracking-wider flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                    CHƯA BAO GỒM
                  </p>
                  <ul className="space-y-1.5 text-[#171717]/75">
                    <li>• Vé xe khách/máy bay đến điểm tập kết ban đầu</li>
                    <li>• Đồ uống có cồn ngoài tiêu chuẩn bữa ăn</li>
                    <li>• Mua sắm quà lưu niệm cá nhân</li>
                    <li>• Tiền bồi dưỡng (tip) tùy tâm cho người bản xứ</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: STICKY BOOKING TICKET BOX */}
          <div>
            <div className="sticky top-6 border border-[#171717]/20 bg-white p-6 shadow-[4px_4px_0px_#171717]">
              <div className="border-b border-[#171717]/10 pb-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase text-[#171717]/50">
                    GIÁ NIÊM YẾT TRỌN GÓI
                  </span>
                  <span className="rounded bg-[#C85C3B] px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                    30% KÝ CỌC
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-mono text-3xl font-bold text-[#171717]">
                    {formatVndLabel(tour.pricePerPersonVnd)}
                  </span>
                  <span className="text-xs text-[#171717]/50 font-mono">/ khách</span>
                </div>
              </div>

              {/* DATE PICKER */}
              <div className="mt-5 space-y-4 text-xs">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                    CHỌN NGÀY KHỞI HÀNH
                  </label>
                  {tour.scheduledDates && tour.scheduledDates.length > 0 ? (
                    <select
                      value={dateId}
                      onChange={(e) => setDateId(e.target.value)}
                      className="route-select w-full border border-[#171717]/30 bg-[#F5F1E8] p-3 font-mono text-xs transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
                    >
                      {tour.scheduledDates.map((date) => (
                        <option key={date._id} value={date._id}>
                          {new Date(date.date).toLocaleDateString("vi-VN")} · Còn{" "}
                          {date.remainingSeats ?? tour.maxParticipants} chỗ
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="border border-[#171717]/15 bg-[#F5F1E8] p-3 font-mono text-xs text-[#171717]/60">
                      Khởi hành thứ Sáu hàng tuần (Liên hệ riêng)
                    </div>
                  )}
                </div>

                {/* NUMBER OF PARTICIPANTS */}
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                    SỐ LƯỢNG KHÁCH (TỐI ĐA {tour.maxParticipants})
                  </label>
                  <div className="flex items-center border border-[#171717]/20 bg-[#F5F1E8]">
                    <button
                      type="button"
                      onClick={() => setSeats((s) => Math.max(1, s - 1))}
                      className="px-4 py-2.5 font-mono text-base font-bold hover:bg-white transition"
                    >
                      -
                    </button>
                    <span className="flex-1 text-center font-mono font-bold text-sm">{seats}</span>
                    <button
                      type="button"
                      onClick={() => setSeats((s) => Math.min(tour.maxParticipants, s + 1))}
                      className="px-4 py-2.5 font-mono text-base font-bold hover:bg-white transition"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* PRICE CALCULATION SUMMARY */}
                <div className="border-t border-[#171717]/10 pt-4 space-y-2 font-mono text-xs">
                  <div className="flex justify-between text-[#171717]/60">
                    <span>
                      {formatVndLabel(tour.pricePerPersonVnd)} × {seats} khách
                    </span>
                    <span>{formatVndLabel(totalCost)}</span>
                  </div>
                  <div className="flex justify-between text-[#54724A]">
                    <span>Bảo hiểm lữ hành & Phí</span>
                    <span>ĐÃ BAO GỒM</span>
                  </div>
                  <div className="flex justify-between font-bold text-base text-[#171717] border-t border-[#171717]/10 pt-2">
                    <span>TỔNG CHI PHÍ:</span>
                    <span>{formatVndLabel(totalCost)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-xs text-[#C85C3B] pt-1">
                    <span>Cọc ký quỹ (30%):</span>
                    <span>{formatVndLabel(depositAmount)}</span>
                  </div>
                </div>

                {/* TRUST VAULT ESCROW NOTICE */}
                <div className="border border-[#7A8B72]/40 bg-[#DDE8D8]/40 p-3 text-xs text-[#2D4A24] rounded">
                  <p className="font-bold flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0 text-[#54724A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    BẢO CHỨNG BỞI TRUST VAULT:
                  </p>
                  <p className="mt-1 leading-relaxed text-[11px]">
                    Bạn chỉ phải thanh toán trước 30% tiền cọc ({formatVndLabel(depositAmount)}). Số tiền được giữ an toàn tại tài khoản bảo chứng Vietcombank Escrow cho tới khi hoàn tất tour.
                  </p>
                </div>

                {/* REFUND POLICY NOTE */}
                <p className="text-[10px] text-[#171717]/50 leading-relaxed font-mono">
                  * Hủy trước 7 ngày: Hoàn 100% tiền cọc.
                  <br />* Hủy trước 3 ngày: Hoàn 50% tiền cọc.
                </p>

                {/* ACTION CTA */}
                {user ? (
                  <button
                    type="button"
                    onClick={register}
                    disabled={loading || (tour.scheduledDates && tour.scheduledDates.length > 0 && !dateId)}
                    className="route-btn route-btn-accent w-full text-center py-3.5 text-xs font-bold disabled:opacity-50"
                  >
                    {loading ? "ĐANG TẠO HỒ SƠ ĐẶT CHỖ..." : "ĐẶT CHỖ & KÝ QUỸ NGAY →"}
                  </button>
                ) : (
                  <div className="space-y-2">
                    <Link
                      to="/login"
                      className="route-btn route-btn-primary w-full text-center py-3.5 text-xs font-bold block"
                    >
                      ĐĂNG NHẬP ĐỂ ĐẶT VÉ →
                    </Link>
                    <p className="text-center text-[10px] text-[#171717]/50">
                      Chưa có tài khoản?{" "}
                      <Link to="/register" className="underline font-bold">
                        Đăng ký ngay
                      </Link>
                    </p>
                  </div>
                )}

                {error && <p className="text-xs text-[#B33A32] font-semibold">{error}</p>}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
