import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { tripsApi } from "../../lib/api";
import { useAuth } from "../../store/auth";
import { formatVndLabel } from "../../lib/format";

type Stop = {
  name?: string;
  startTime?: string;
  endTime?: string;
  estimatedCost?: number;
  travelCostFromPrev?: number;
  notes?: string;
};

type Day = {
  day: number;
  title?: string;
  date?: string;
  dayCost: number;
  stops: Stop[];
  weatherAlert?: string;
};

type Trip = {
  _id: string;
  title: string;
  budget: number;
  numDays: number;
  status: "draft" | "generating" | "planned" | "completed" | "cancelled";
  startDate?: string;
  estimatedCost?: number;
  destination?: { name: string; slug?: string; coverImage?: string };
  warnings?: string[];
  itinerary?: Day[];
};

const emptyStop = (): Stop => ({
  name: "",
  startTime: "",
  endTime: "",
  estimatedCost: 0,
  travelCostFromPrev: 0,
  notes: "",
});

const normalize = (itinerary: Day[] = []): Day[] => itinerary.map((day, index) => ({
  ...day,
  day: index + 1,
  title: day.title || `Ngày ${index + 1}`,
  stops: day.stops || [],
}));

export default function TripDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useAuth((state) => state.user);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [draft, setDraft] = useState<Trip | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  // Members of a shared trip can view it and use its tools, but only the owner edits/deletes.
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    if (!user || !id) return;
    tripsApi
      .get<Trip>(id)
      .then(({ trip: loaded, access }) => {
        setIsOwner(access !== "member");
        setTrip(loaded);
        setDraft({ ...loaded, itinerary: normalize(loaded.itinerary) });
      })
      .catch((err) => setError(err.message));
  }, [id, user]);

  const updateDay = (dayIndex: number, updater: (day: Day) => Day) =>
    setDraft((current) =>
      current
        ? {
            ...current,
            itinerary: (current.itinerary || []).map((day, index) =>
              index === dayIndex ? updater(day) : day
            ),
          }
        : current
    );

  const updateStop = (
    dayIndex: number,
    stopIndex: number,
    field: keyof Stop,
    value: string | number
  ) =>
    updateDay(dayIndex, (day) => ({
      ...day,
      stops: day.stops.map((stop, index) =>
        index === stopIndex ? { ...stop, [field]: value } : stop
      ),
    }));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!id || !draft) return;
    setSaving(true);
    setError("");
    try {
      const itinerary = (draft.itinerary || []).map((day) => ({
        ...day,
        dayCost: day.stops.reduce(
          (total, stop) =>
            total + Number(stop.estimatedCost || 0) + Number(stop.travelCostFromPrev || 0),
          0
        ),
      }));
      const { trip: saved } = await tripsApi.update<Trip>(id, {
        title: draft.title.trim(),
        startDate: draft.startDate || null,
        status: draft.status,
        itinerary,
      });
      setTrip(saved);
      setDraft({ ...saved, itinerary: normalize(saved.itinerary) });
      setEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu hành trình.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!id || !window.confirm("Xóa hành trình này? Thao tác này không thể hoàn tác.")) return;
    setDeleting(true);
    setError("");
    try {
      await tripsApi.remove(id);
      navigate("/trips/mine", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa hành trình.");
      setDeleting(false);
    }
  };

  if (!user) {
    return (
      <section className="min-h-[60vh] bg-[#F5F1E8] px-6 py-24 text-center text-[#171717]">
        <h1 className="font-serif text-5xl">Đăng nhập để xem sổ tay lữ hành.</h1>
        <Link to="/login" className="route-btn route-btn-accent mt-6 inline-block">
          Đăng nhập ngay →
        </Link>
      </section>
    );
  }

  if (!trip && !draft) {
    return (
      <section className="min-h-[60vh] bg-[#F5F1E8] px-6 py-24 text-center font-mono text-[#171717]/60">
        {error || "Đang tải sổ tay hành trình thực địa..."}
      </section>
    );
  }

  const data = editing && draft ? draft : trip || draft!;
  const daysList = normalize(data.itinerary);
  const totalCostEstimate = daysList.reduce((acc, d) => acc + d.dayCost, 0);

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP NOTIFICATION BAR */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>DISPATCH LOG // SỔ TAY LỮ HÀNH ĐỘC BẢN // ARCHIVE PASS NO. 042-HG</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
              ĐÃ ĐỒNG BỘ THIẾT BỊ NGOẠI TUYẾN
            </span>
          </div>
        </div>
      </div>

      {/* HEADER SECTION */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-8 sm:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                HỒ SƠ HÀNH TRÌNH ĐỘC BẢN // {data.destination?.name?.toUpperCase() || "HÀ GIANG SECTOR"}
              </p>
              <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#171717] sm:text-5xl">
                {data.title}
              </h1>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#171717]/70">
                Lộ trình khám phá {data.numDays} ngày tự túc. Tối ưu thời gian ngắm cảnh thực địa, tránh giờ cao điểm và kết nối sâu sắc với đời sống bà con địa phương.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to={`/trips/${id}/tools`}
                className="route-btn route-btn-accent flex items-center gap-2 text-xs font-semibold"
              >
                <span><svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></span> CÔNG CỤ CHUYẾN ĐI
              </Link>
              {isOwner ? (
              <>
              <button
                type="button"
                onClick={() => {
                  setDraft({ ...trip!, itinerary: normalize(trip!.itinerary) });
                  setEditing(!editing);
                  setError("");
                }}
                className="route-btn route-btn-ghost flex items-center gap-2 text-xs font-semibold"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
                </svg>
                <span>{editing ? "HỦY SỬA" : "CHỈNH SỬA LỘ TRÌNH"}</span>
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={deleting}
                className="route-btn route-btn-danger flex items-center gap-2 text-xs font-semibold"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18"/>
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
                </svg>
                <span>{deleting ? "ĐANG XÓA..." : "XÓA"}</span>
              </button>
              </>
              ) : (
                <span className="flex items-center border border-[#171717]/15 bg-[#F5F1E8] px-3 font-mono text-[10px] uppercase tracking-wider text-[#171717]/55">
                  Thành viên · chỉ xem
                </span>
              )}
            </div>
          </div>

          {/* META KPI STRIP */}
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-[#171717]/10 pt-6 sm:grid-cols-4 font-mono text-xs">
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">VÙNG ĐỊA LÝ</span>
              <span className="font-bold text-[#171717] text-sm">
                {data.destination?.name || "Cao nguyên đá Đồng Văn"}
              </span>
            </div>
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">THỜI LƯỢNG LỘ TRÌNH</span>
              <span className="font-bold text-[#171717] text-sm">{data.numDays} Ngày</span>
            </div>
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">DỰ TOÁN NGÂN SÁCH</span>
              <span className="font-bold text-[#171717] text-sm">{formatVndLabel(data.budget)}</span>
            </div>
            <div>
              <span className="text-[#171717]/50 block text-[10px] uppercase">TRẠNG THÁI</span>
              <span className="font-bold text-[#54724A] text-sm uppercase">
                {data.status === "planned"
                  ? "ĐÃ LÊN KẾ HOẠCH"
                  : data.status === "completed"
                  ? "HOÀN THÀNH"
                  : "BẢN NHÁP"}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* HERO IMAGES BANNER */}
      <div className="mx-auto max-w-7xl px-6 py-8 sm:px-10">
        <div className="grid gap-4 lg:grid-cols-[1.8fr_1fr]">
          <div className="relative aspect-[16/8] overflow-hidden border border-[#171717]/15 bg-[#171717]/10 shadow-[3px_3px_0px_#171717]">
            <img
              src={trip.destination?.coverImage || ""}
              alt={trip.destination?.name || ""}
              className="h-full w-full object-cover"
            />
            <div className="absolute bottom-4 left-4 rounded bg-[#171717]/80 px-3 py-1 font-mono text-xs text-white">
              {trip.destination?.name}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
            <div className="relative aspect-[16/7] overflow-hidden border border-[#171717]/15 bg-[#171717]/10 shadow-[2px_2px_0px_#171717]">
              <img
                src={trip.destination?.coverImage || ""}
                alt={trip.destination?.name || ""}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-2 left-2 rounded bg-[#171717]/80 px-2 py-0.5 font-mono text-[9px] text-white">
                {trip.destination?.name}
              </span>
            </div>
            <div className="relative aspect-[16/7] overflow-hidden border border-[#171717]/15 bg-[#171717]/10 shadow-[2px_2px_0px_#171717]">
              <img
                src={trip.destination?.coverImage || ""}
                alt={trip.destination?.name || ""}
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-2 left-2 rounded bg-[#171717]/80 px-2 py-0.5 font-mono text-[9px] text-white">
                {trip.destination?.name}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* MAIN TWO-COLUMN CONTENT */}
      <main className="mx-auto max-w-7xl px-6 sm:px-10">
        <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
          {/* LEFT: TIMELINE & EDIT FORM */}
          <div>
            {editing && draft ? (
              <form onSubmit={save} className="border border-[#171717]/15 bg-white p-8 shadow-[3px_3px_0px_#171717] space-y-6">
                <h2 className="font-serif text-2xl font-bold text-[#171717]">
                  Chỉnh sửa thông tin hành trình
                </h2>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                      Tên hành trình *
                    </label>
                    <input
                      required
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full border border-[#171717]/20 p-2.5 outline-none focus:border-[#C85C3B] font-medium text-sm"
                    />
                  </div>

                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                      Ngày khởi hành
                    </label>
                    <input
                      type="date"
                      value={draft.startDate ? draft.startDate.slice(0, 10) : ""}
                      onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                      className="w-full border border-[#171717]/20 p-2.5 font-mono text-xs outline-none focus:border-[#C85C3B]"
                    />
                  </div>

                  <div>
                    <label className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60 block mb-1">
                      Trạng thái hành trình
                    </label>
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDraft({ ...draft, status: e.target.value as Trip["status"] })
                      }
                      className="route-select w-full border border-[#171717]/30 bg-white p-2.5 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
                    >
                      <option value="draft">Bản nháp</option>
                      <option value="planned">Đã lên kế hoạch</option>
                      <option value="completed">Đã hoàn thành</option>
                      <option value="cancelled">Đã hủy</option>
                    </select>
                  </div>
                </div>

                <div className="border-t border-[#171717]/10 pt-6 space-y-8">
                  {draft.itinerary?.map((day, dayIndex) => (
                    <div key={dayIndex} className="border border-[#171717]/10 bg-[#F5F1E8]/40 p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-[#171717]/10 pb-3">
                        <span className="font-serif text-lg font-bold">
                          Ngày {dayIndex + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              itinerary: (draft.itinerary || []).filter(
                                (_, idx) => idx !== dayIndex
                              ),
                            })
                          }
                          className="font-mono text-xs text-[#B33A32] underline"
                        >
                          Xóa ngày này
                        </button>
                      </div>

                      <div className="space-y-3">
                        {day.stops.map((stop, stopIndex) => (
                          <div
                            key={stopIndex}
                            className="grid gap-2 sm:grid-cols-[1.5fr_100px_100px_120px_auto] text-xs items-center"
                          >
                            <input
                              placeholder="Điểm dừng / Hoạt động"
                              value={stop.name || ""}
                              onChange={(e) =>
                                updateStop(dayIndex, stopIndex, "name", e.target.value)
                              }
                              className="border border-[#171717]/20 p-2 bg-white outline-none"
                            />
                            <input
                              type="time"
                              value={stop.startTime || ""}
                              onChange={(e) =>
                                updateStop(dayIndex, stopIndex, "startTime", e.target.value)
                              }
                              className="border border-[#171717]/20 p-2 bg-white font-mono"
                            />
                            <input
                              type="time"
                              value={stop.endTime || ""}
                              onChange={(e) =>
                                updateStop(dayIndex, stopIndex, "endTime", e.target.value)
                              }
                              className="border border-[#171717]/20 p-2 bg-white font-mono"
                            />
                            <input
                              type="number"
                              placeholder="Chi phí"
                              value={stop.estimatedCost || ""}
                              onChange={(e) =>
                                updateStop(dayIndex, stopIndex, "estimatedCost", Number(e.target.value))
                              }
                              className="border border-[#171717]/20 p-2 bg-white font-mono"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateDay(dayIndex, (curr) => ({
                                  ...curr,
                                  stops: curr.stops.filter((_, idx) => idx !== stopIndex),
                                }))
                              }
                              className="text-[#B33A32] p-1 font-bold"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          updateDay(dayIndex, (curr) => ({
                            ...curr,
                            stops: [...curr.stops, emptyStop()],
                          }))
                        }
                        className="route-btn route-btn-ghost py-1.5 px-3 text-[11px]"
                      >
                        + Thêm điểm dừng
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-[#171717]/10 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        itinerary: [
                          ...(draft.itinerary || []),
                          { day: (draft.itinerary?.length || 0) + 1, dayCost: 0, stops: [emptyStop()] },
                        ],
                      })
                    }
                    className="route-btn route-btn-ghost py-2 px-4 text-xs"
                  >
                    + Thêm một ngày mới
                  </button>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="route-btn route-btn-ghost py-2 px-4 text-xs"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="route-btn route-btn-accent py-2 px-6 text-xs font-bold"
                    >
                      {saving ? "ĐANG LƯU..." : "LƯU THAY ĐỔI"}
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              /* VIEW MODE: POSTAL TIMELINE CARDS */
              <div className="space-y-8">
                {daysList.map((day) => (
                  <div
                    key={day.day}
                    className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]"
                  >
                    {/* DAY HEADER */}
                    <div className="flex flex-wrap items-center justify-between border-b border-[#171717]/10 bg-[#F5F1E8] px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="rounded bg-[#C85C3B] px-2.5 py-1 font-mono text-xs font-bold text-white">
                          NGÀY 0{day.day}
                        </span>
                        <h3 className="font-serif text-lg font-bold text-[#171717]">
                          {day.title || `Hành trình Ngày ${day.day}`}
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#171717]/60">
                        Chi phí dự kiến: {formatVndLabel(day.dayCost)}
                      </span>
                    </div>

                    {/* STOPS LIST */}
                    <div className="divide-y divide-[#171717]/10 p-6 space-y-4">
                      {day.stops.map((stop, idx) => (
                        <div key={idx} className="pt-4 first:pt-0">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-4">
                              <span className="font-mono text-xs font-bold text-[#C85C3B] bg-[#C85C3B]/10 px-2 py-0.5 rounded shrink-0">
                                {stop.startTime || "08:00"}
                              </span>
                              <div>
                                <p className="font-serif text-base font-bold text-[#171717]">
                                  {stop.name}
                                </p>
                                {stop.notes && (
                                  <p className="mt-1 text-xs text-[#171717]/65 leading-relaxed">
                                    {stop.notes}
                                  </p>
                                )}
                              </div>
                            </div>
                            {stop.estimatedCost ? (
                              <span className="font-mono text-xs font-bold text-[#171717] shrink-0">
                                {formatVndLabel(stop.estimatedCost)}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* WEATHER ALERT IF AVAILABLE */}
                    {day.weatherAlert && (
                      <div className="border-t border-[#B33A32]/20 bg-[#F4D8D3]/30 px-6 py-3 text-xs text-[#7A211B] flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0 text-[#B33A32]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                          <line x1="12" y1="9" x2="12" y2="13" />
                          <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                        <span>{day.weatherAlert}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: BUDGET & EMERGENCY CARDS */}
          <div className="space-y-6">
            {/* BUDGET BREAKDOWN CARD */}
            <div className="border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717]">
              <div className="border-b border-[#171717]/10 pb-4">
                <span className="font-mono text-[10px] uppercase text-[#171717]/50 block">
                  BÁO CÁO TÀI CHÍNH HÀNH TRÌNH
                </span>
                <div className="mt-1 flex items-baseline justify-between">
                  <h4 className="font-serif text-xl font-bold text-[#171717]">Dự toán chi phí</h4>
                  <span className="font-mono text-xl font-bold text-[#C85C3B]">
                    {formatVndLabel(data.budget)}
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between font-mono text-[10px] text-[#171717]/60">
                  <span>ĐÃ HẠCH TOÁN CHI TIẾT</span>
                  <span>{formatVndLabel(totalCostEstimate)}</span>
                </div>
                <div className="mt-1 h-2 w-full bg-[#171717]/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#7A8B72] rounded-full"
                    style={{
                      width: `${Math.min(100, Math.round((totalCostEstimate / data.budget) * 100))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-[#171717]/10">
                <Link
                  to={`/trips/${id}/tools`}
                  className="route-btn route-btn-accent w-full text-center py-2 text-xs font-bold block"
                >
                  MỞ SỔ THU CHI CHI TIẾT →
                </Link>
              </div>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
