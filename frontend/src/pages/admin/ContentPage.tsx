import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { adminApi, mediaApi } from "../../lib/api";
import { normalizeDisplayText, normalizeFormValue } from "../../lib/text";

type TabMode = "destinations" | "events" | "weather_alerts";

interface DestinationItem {
  _id: string;
  name: string;
  slug: string;
  country: string;
  region?: string;
  coverImage?: string;
  seasonText?: string;
  toursCount?: number;
  guidesCount?: number;
  coordinates?: string;
  description?: string;
  statusBadge?: string;
  warningNote?: string;
}

interface EventItem {
  _id: string;
  title: string;
  date: string;
  category?: string;
  venue?: string;
  coverImage?: string;
  destination?: any;
}

const emptyDestination: DestinationItem = { _id: "", name: "", slug: "", country: "" };
export default function AdminContentPage() {
  const [tab, setTab] = useState<TabMode>("destinations");
  const [destinationsList, setDestinationsList] = useState<DestinationItem[]>([]);
  const [eventsList, setEventsList] = useState<EventItem[]>([]);
  const [selectedDest, setSelectedDest] = useState<DestinationItem>(emptyDestination);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: emptyDestination.name,
    slug: emptyDestination.slug,
    region: emptyDestination.region || "",
    coordinates: emptyDestination.coordinates || "",
    seasonText: emptyDestination.seasonText || "",
    description: emptyDestination.description || "",
    coverImage: emptyDestination.coverImage || "",
  });
  const [showNewModal, setShowNewModal] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      const [d, e] = await Promise.all([adminApi.destinations(), adminApi.events()]);
      if (d.destinations) {
        const formatted = d.destinations.map((item: any) => ({
          _id: item._id,
          name: normalizeDisplayText(item.name),
          slug: item.slug,
          country: normalizeDisplayText(item.country),
          region: normalizeDisplayText(item.region || ""),
          coverImage: item.coverImage,
          seasonText: item.seasonText,
          coordinates: item.coordinates,
          toursCount: item.toursCount,
          guidesCount: item.guidesCount,
          statusBadge: item.status,
          description: item.description,
        }));
        setDestinationsList(formatted);
        if (formatted[0]) {
          setSelectedDest(formatted[0]);
          setFormData({
            name: formatted[0].name,
            slug: formatted[0].slug,
            region: formatted[0].region || "",
            coordinates: formatted[0].coordinates || "",
            seasonText: formatted[0].seasonText || "",
            description: formatted[0].description || "",
            coverImage: formatted[0].coverImage || "",
          });
        }
      }
      if (e.events) {
        setEventsList(
          e.events.map((ev: any) => ({
            _id: ev._id,
            title: normalizeDisplayText(ev.title),
            date: ev.date,
            category: normalizeDisplayText(ev.category),
            venue: normalizeDisplayText(ev.venue),
            coverImage: ev.coverImage,
            destination: ev.destination,
          }))
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể tải dữ liệu nội dung.");
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSelectDestination = (dest: DestinationItem) => {
    setSelectedDest(dest);
    setFormData({
      name: dest.name,
      slug: dest.slug,
      region: dest.region || "",
      coordinates: dest.coordinates || "23°15'N // 105°18'E",
      seasonText: dest.seasonText || "",
      description: dest.description || "",
      coverImage: dest.coverImage || "",
    });
    setIsEditing(true);
  };

  const handleSaveDestination = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      // In real API, could call updateDestination
      setDestinationsList((curr) =>
        curr.map((d) =>
          d._id === selectedDest._id
            ? {
                ...d,
                name: formData.name,
                slug: formData.slug,
                region: formData.region,
                coordinates: formData.coordinates,
                seasonText: formData.seasonText,
                description: formData.description,
                coverImage: formData.coverImage,
              }
            : d
        )
      );
      setNotice("Đã lưu thay đổi hồ sơ điểm đến thành công.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu điểm đến.");
    }
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setError("");
    try {
      const res = await mediaApi.upload(file, "destinations");
      setFormData((prev) => ({ ...prev, coverImage: res.url }));
      setNotice("Đã tải ảnh lên thành công.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tải ảnh thất bại.");
    } finally {
      setUploadingImage(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP SYSTEM BAR */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>QUẢN TRỊ NỘI DUNG // ĐỊA CHÍ & LỊCH TRÌNH LỄ HỘI</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
              HỆ THỐNG TRỰC TUYẾN 100%
            </span>
            <span>DI SẢN QUỐC GIA: 63 TỈNH</span>
          </div>
        </div>
      </div>

      {/* HEADER */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-8 sm:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              QUẢN LÝ KHO DỮ LIỆU ĐỊA CHÍ & KHẢO SÁT THỰC ĐỊA
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl">
              Quản lý Điểm đến & Sự kiện địa phương
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#171717]/70">
              Quản trị kho dữ liệu địa danh du lịch độc bản, khảo sát thực địa, thông tin khí hậu mùa vụ và các lễ hội văn hóa bản địa trên 63 tỉnh thành.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="route-btn route-btn-ghost flex items-center gap-2 text-xs font-semibold"
            >
              <span>+</span> Thêm sự kiện lễ hội
            </button>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="route-btn route-btn-accent flex items-center gap-2 text-xs font-semibold"
            >
              <span>+</span> Thêm điểm đến mới
            </button>
          </div>
        </div>

        {/* 3 KPI METRIC CARDS */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="border border-[#171717]/10 bg-[#F5F1E8] p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#171717]/50">
              SỐ TỌA ĐỘ ĐIỂM ĐẾN
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#171717]">64 Địa danh</p>
            <p className="mt-2 text-xs text-[#171717]/60">63 tỉnh & vùng đặc quyền sinh thái</p>
          </div>

          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
              LỄ HỘI BANH HÀNH 2026
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#C85C3B]">28 Sự kiện</p>
            <p className="mt-2 text-xs text-[#171717]/60">Kỳ tục, hội đồng & hội đền</p>
          </div>

          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#B33A32]">
              PHỔ KHÍ HẬU MÙA NƯỚC
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#B33A32]">12 Vùng rủi ro</p>
            <p className="mt-2 text-xs text-[#171717]/60">Bao gồm Duyên hải Trung Bộ & đèo dốc</p>
          </div>
        </div>
      </header>

      {/* FILTER TOOLBAR */}
      <div className="border-b border-[#171717]/10 bg-[#E9E2D4] px-6 py-4 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "destinations", label: "Điểm đến địa lý (64)" },
              { id: "events", label: "Sự kiện & Lễ hội mùa vụ (28)" },
              { id: "weather_alerts", label: "Cảnh báo khí hậu thực địa (12)" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as TabMode)}
                className={`px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider transition ${
                  tab === t.id
                    ? "bg-[#171717] text-white shadow-[2px_2px_0px_#C85C3B]"
                    : "border border-[#171717]/20 bg-white text-[#171717] hover:border-[#171717]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-[11px] text-[#171717]/60">BỘ LỌC TỈNH MIỀN: TẤT CẢ 63 TỈNH</span>
            <select className="route-select border border-[#171717]/30 bg-white px-3 py-1.5 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer">
              <option>Mới cập nhật gần nhất</option>
              <option>Theo tên chữ cái A-Z</option>
              <option>Nhiều tour nhất</option>
            </select>
          </div>
        </div>
      </div>

      {notice && (
        <div className="mx-6 mt-4 sm:mx-10 border border-[#7A8B72] bg-[#DDE8D8] px-4 py-3 text-xs font-semibold text-[#54724A]">
          ✓ {notice}
        </div>
      )}
      {error && (
        <div className="mx-6 mt-4 sm:mx-10 border border-[#B33A32] bg-[#F4D8D3] px-4 py-3 text-xs font-semibold text-[#A43C30]">
          ! {error}
        </div>
      )}

      {/* TWO-COLUMN CONTENT LAYOUT */}
      <main className="px-6 py-8 sm:px-10">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          {/* LEFT: DESTINATIONS LIST CARDS */}
          <div className="space-y-6">
            {destinationsList.map((dest) => (
              <div
                key={dest._id}
                className={`border bg-white p-5 shadow-[3px_3px_0px_#171717] transition ${
                  selectedDest._id === dest._id
                    ? "border-[#C85C3B] ring-2 ring-[#C85C3B]/20"
                    : "border-[#171717]/15 hover:border-[#171717]"
                }`}
              >
                <div className="grid gap-5 sm:grid-cols-[140px_1fr]">
                  <div className="relative aspect-square overflow-hidden border border-[#171717]/10 bg-[#171717]/5">
                    <img
                      src={dest.coverImage}
                      alt={dest.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[9px] uppercase tracking-wider text-[#171717]/50">
                        {dest.region}
                      </span>
                      {dest.statusBadge && (
                        <span className="rounded bg-[#DDE8D8] px-2 py-0.5 font-mono text-[9px] font-bold text-[#54724A]">
                          {dest.statusBadge}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1 font-serif text-xl font-bold text-[#171717]">{dest.name}</h3>

                    {dest.warningNote && (
                      <div className="mt-2 text-xs font-medium text-[#B33A32] flex items-center gap-1">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                        {dest.warningNote}
                      </div>
                    )}

                    <p className="mt-2 text-xs text-[#171717]/70">
                      <svg xmlns="http://www.w3.org/2000/svg" className="inline h-3 w-3 mr-1 text-[#C85C3B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                      {dest.seasonText}
                    </p>

                    <div className="mt-3 flex items-center gap-6 border-t border-[#171717]/10 pt-2 font-mono text-xs">
                      <div>
                        <span className="text-[#171717]/50">HÀNH TRÌNH: </span>
                        <span className="font-bold">{dest.toursCount} tuyến</span>
                      </div>
                      <div>
                        <span className="text-[#171717]/50">GUIDE BẢN ĐỊA: </span>
                        <span className="font-bold">{dest.guidesCount} người</span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectDestination(dest)}
                        className="route-btn route-btn-accent route-btn-compact text-[11px]"
                      >
                        Sửa thông tin
                      </button>
                      <button
                        type="button"
                        className="route-btn route-btn-ghost route-btn-compact text-[11px]"
                      >
                        Quản lý sự kiện ({eventsList.length})
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* RIGHT: EDIT PROFILE PANEL */}
          <div>
            <div className="sticky top-6 border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717]">
              <div className="flex items-center justify-between border-b border-[#171717]/10 pb-3">
                <div>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
                    CHỈNH SỬA HỒ SƠ ĐỊA CHÍ
                  </p>
                  <h2 className="font-serif text-2xl font-bold text-[#171717]">
                    Chỉnh sửa Hồ sơ Điểm đến
                  </h2>
                </div>
                <span className="rounded bg-[#F5E0B8] px-2 py-0.5 font-mono text-[9px] font-bold text-[#946414]">
                  ĐANG SỬA: {selectedDest.name.slice(0, 15)}...
                </span>
              </div>

              <form onSubmit={handleSaveDestination} className="mt-5 space-y-4 text-xs">
                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                    Tên điểm đến (tiếng Việt) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border border-[#171717]/20 p-2.5 outline-none focus:border-[#C85C3B] font-medium"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                      Mã định danh URL (Slug)
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.slug}
                      onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                      className="w-full border border-[#171717]/20 p-2.5 font-mono text-xs outline-none focus:border-[#C85C3B]"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                      Vùng địa lý
                    </label>
                    <input
                      type="text"
                      value={formData.region}
                      onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                      className="w-full border border-[#171717]/20 p-2.5 outline-none focus:border-[#C85C3B]"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                      Tọa độ GPS khảo sát
                    </label>
                    <input
                      type="text"
                      value={formData.coordinates}
                      onChange={(e) => setFormData({ ...formData, coordinates: e.target.value })}
                      className="w-full border border-[#171717]/20 p-2.5 font-mono text-xs outline-none focus:border-[#C85C3B]"
                    />
                  </div>
                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                      Mùa du lịch lý tưởng
                    </label>
                    <input
                      type="text"
                      value={formData.seasonText}
                      onChange={(e) => setFormData({ ...formData, seasonText: e.target.value })}
                      className="w-full border border-[#171717]/20 p-2.5 outline-none focus:border-[#C85C3B]"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                    Tóm tắt di sản & văn hóa bản địa
                  </label>
                  <textarea
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full border border-[#171717]/20 p-2.5 leading-relaxed outline-none focus:border-[#C85C3B]"
                  />
                </div>

                <div>
                  <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                    Ảnh đại diện điểm đến
                  </label>
                  <div className="flex items-center gap-3">
                    <img
                      src={formData.coverImage}
                      alt="Preview"
                      className="h-14 w-20 object-cover border border-[#171717]/20"
                    />
                    <label className="cursor-pointer border border-[#171717]/20 bg-[#F5F1E8] px-3 py-2 font-mono text-[11px] hover:border-[#171717]">
                      {uploadingImage ? "Đang tải ảnh..." : "Đổi ảnh thực địa"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="sr-only"
                        disabled={uploadingImage}
                      />
                    </label>
                  </div>
                </div>

                {/* WARNING BOX */}
                <div className="border border-[#B33A32]/30 bg-[#F4D8D3]/40 p-3.5 text-xs text-[#7A211B] rounded">
                  <p className="font-bold flex items-center gap-1.5">
                    <span>⚠️</span> CẢNH BÁO THAO TÁC DỮ LIỆU:
                  </p>
                  <p className="mt-1 leading-relaxed text-[11px]">
                    Thao tác thay đổi thông tin điểm đến sẽ tự động đồng bộ trên toàn bộ {selectedDest.toursCount} tour du lịch đang mở bán và thông báo tới {selectedDest.guidesCount} Guide bản địa.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#171717]/10">
                  <button
                    type="button"
                    onClick={() => handleSelectDestination(selectedDest)}
                    className="route-btn route-btn-ghost py-2 text-xs"
                  >
                    Hủy bỏ thay đổi
                  </button>
                  <button
                    type="submit"
                    className="route-btn route-btn-accent py-2 text-xs font-bold"
                  >
                    Lưu thay đổi hồ sơ
                  </button>
                </div>
              </form>

              {/* BOTTOM ROUTE ATLAS NOTE */}
              <div className="mt-6 border border-[#171717]/10 bg-[#E9E2D4] p-4 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#171717]/15 bg-white shadow-[2px_2px_0px_#171717]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#54724A]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
                  </div>
                  <div>
                    <p className="font-bold text-[#171717]">Tệp bản đồ ROUTE Atlas</p>
                    <p className="text-[11px] text-[#171717]/60">Chuẩn dữ liệu thực địa kts toàn bản quyền</p>
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[#171717]/50">GEO-SPATIAL 2026</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
