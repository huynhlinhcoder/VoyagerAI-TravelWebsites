import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GuideTourItem, guideToursApi } from "../../lib/api";
import { formatVndLabel, statusLabel } from "../../lib/format";

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    published: "bg-[#DDE8D8] text-[#54724A]",
    draft: "bg-[#F5F1E8] text-[#171717]/55",
    pending: "bg-[#FEF3C7] text-[#92400E]",
    rejected: "bg-[#F4D8D3] text-[#B33A32]",
  };
  const cls = map[status] ?? "bg-[#F5F1E8] text-[#171717]/55";
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${cls}`}>
      {statusLabel(status)}
    </span>
  );
}

const fieldCls = "w-full border border-[#171717]/20 bg-[#F5F1E8] p-2.5 text-sm outline-none focus:border-[#C85C3B]";

export default function GuideToursPage() {
  const [tours, setTours] = useState<GuideTourItem[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    destinationSlug: "",
    durationDays: "1",
    pricePerPersonVnd: "",
    maxParticipants: "8",
    description: "",
    itinerary: "",
    dates: [""],
  });

  const resetForm = () =>
    setForm({ title: "", destinationSlug: "", durationDays: "1", pricePerPersonVnd: "", maxParticipants: "8", description: "", itinerary: "", dates: [""] });

  const edit = (tour: GuideTourItem) => {
    setEditingId(tour._id);
    setShowForm(true);
    setForm({
      title: tour.title,
      destinationSlug: tour.destinationSlug || "",
      durationDays: String(tour.durationDays),
      pricePerPersonVnd: String(tour.pricePerPersonVnd),
      maxParticipants: String(tour.maxParticipants),
      description: tour.description || "",
      itinerary: (tour.itineraryOutline || []).join("\n"),
      dates: tour.scheduledDates?.length ? tour.scheduledDates.map((date) => date.date.slice(0, 16)) : [""],
    });
    setError("");
    setNotice("");
  };

  const load = () =>
    guideToursApi
      .mine()
      .then(({ tours: items }) => setTours(items))
      .catch((err) => setError(err instanceof Error ? err.message : "Không thể tải tours."));

  useEffect(() => {
    void load();
  }, []);

  const run = async (id: string, task: () => Promise<unknown>, ok: string) => {
    setError("");
    setNotice("");
    setBusyId(id);
    try {
      await task();
      setNotice(ok);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật tour.");
    } finally {
      setBusyId(null);
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setCreating(true);
    try {
      const payload = {
        title: form.title.trim(),
        destinationSlug: form.destinationSlug.trim().toLowerCase(),
        durationDays: Number(form.durationDays),
        pricePerPersonVnd: Number(form.pricePerPersonVnd),
        maxParticipants: Number(form.maxParticipants),
        description: form.description.trim(),
        itineraryOutline: form.itinerary
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean),
        scheduledDates: form.dates.filter(Boolean).map((date) => ({ date })),
      };
      if (editingId) {
        await guideToursApi.update(editingId, payload);
        setNotice("Đã cập nhật tour.");
      } else {
        await guideToursApi.create(payload);
        setNotice("Đã tạo tour nháp.");
      }
      setEditingId(null);
      setShowForm(false);
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo tour.");
    } finally {
      setCreating(false);
    }
  };

  const publishedCount = tours.filter((t) => t.status === "published").length;
  const draftCount = tours.filter((t) => t.status === "draft").length;

  return (
    <div className="space-y-0">
      {/* Dispatch bar */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2.5">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#54724A] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#54724A]" />
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#171717]/50">
            Quản lý Tour & Lộ trình thực địa
          </span>
          <span className="ml-auto font-mono text-[9px] text-[#171717]/40">
            {publishedCount} công khai · {draftCount} nháp
          </span>
        </div>
      </div>

      <div className="space-y-7 p-6 lg:p-10">
        {error ? (
          <div role="alert" className="border border-[#B33A32]/30 bg-[#F4D8D3] p-4 text-sm text-[#A43C30]">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div role="status" className="border border-[#7A8B72]/30 bg-[#DDE8D8] p-4 text-sm text-[#54724A]">
            {notice}
          </div>
        ) : null}

        {/* Header with stats */}
        <section className="grid gap-4 border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717] sm:grid-cols-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Tour độc bản</p>
            <p className="mt-2 font-serif text-3xl">{tours.length}</p>
            <p className="mt-1 text-xs text-[#171717]/50">Tổng số tour đã tạo</p>
          </div>
          <div className="border-t border-[#171717]/10 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#54724A]">Công khai</p>
            <p className="mt-2 font-serif text-3xl text-[#54724A]">{publishedCount}</p>
            <p className="mt-1 text-xs text-[#171717]/50">Đang hiển thị với khách</p>
          </div>
          <div className="border-t border-[#171717]/10 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#171717]/40">Bản nháp</p>
            <p className="mt-2 font-serif text-3xl text-[#171717]/50">{draftCount}</p>
            <p className="mt-1 text-xs text-[#171717]/50">Chưa được công khai</p>
          </div>
        </section>

        {/* Create / Edit form toggle */}
        {!showForm ? (
          <button
            type="button"
            onClick={() => {
              setShowForm(true);
              setEditingId(null);
              resetForm();
            }}
            className="route-btn route-btn-accent"
          >
            + Tạo tour mới
          </button>
        ) : (
          <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
            <div className="border-b border-[#171717]/10 px-6 py-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                {editingId ? "Chỉnh sửa tour" : "Tạo tour mới"}
              </p>
              <p className="mt-1 text-xs text-[#171717]/50">
                Điền thông tin tour độc bản của bạn. Tour sẽ được lưu nháp trước khi công khai.
              </p>
            </div>
            <form onSubmit={save} className="grid gap-4 p-6 md:grid-cols-2">
              <label className="block text-xs font-medium uppercase tracking-widest text-[#171717]/55">
                Tiêu đề tour
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm((c) => ({ ...c, title: e.target.value }))}
                  className={`${fieldCls} mt-1.5`}
                  placeholder="Khám phá thung lũng đá tai mèo..."
                />
              </label>
              <label className="block text-xs font-medium uppercase tracking-widest text-[#171717]/55">
                Điểm đến (slug)
                <input
                  value={form.destinationSlug}
                  onChange={(e) => setForm((c) => ({ ...c, destinationSlug: e.target.value }))}
                  placeholder="ha-giang"
                  className={`${fieldCls} mt-1.5`}
                />
              </label>
              <label className="block text-xs font-medium uppercase tracking-widest text-[#171717]/55">
                Số ngày
                <input
                  type="number"
                  min={1}
                  required
                  value={form.durationDays}
                  onChange={(e) => setForm((c) => ({ ...c, durationDays: e.target.value }))}
                  className={`${fieldCls} mt-1.5`}
                />
              </label>
              <label className="block text-xs font-medium uppercase tracking-widest text-[#171717]/55">
                Giá / người (₫)
                <input
                  type="number"
                  min={1}
                  required
                  value={form.pricePerPersonVnd}
                  onChange={(e) => setForm((c) => ({ ...c, pricePerPersonVnd: e.target.value }))}
                  className={`${fieldCls} mt-1.5`}
                />
              </label>
              <label className="block text-xs font-medium uppercase tracking-widest text-[#171717]/55">
                Số khách tối đa
                <input
                  type="number"
                  min={1}
                  required
                  value={form.maxParticipants}
                  onChange={(e) => setForm((c) => ({ ...c, maxParticipants: e.target.value }))}
                  className={`${fieldCls} mt-1.5`}
                />
              </label>
              <label className="block text-xs font-medium uppercase tracking-widest text-[#171717]/55 md:col-span-2">
                Mô tả
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((c) => ({ ...c, description: e.target.value }))}
                  className={`${fieldCls} mt-1.5`}
                />
              </label>
              <label className="block text-xs font-medium uppercase tracking-widest text-[#171717]/55 md:col-span-2">
                Lịch trình tóm tắt (mỗi dòng một chặng)
                <textarea
                  rows={4}
                  value={form.itinerary}
                  onChange={(e) => setForm((c) => ({ ...c, itinerary: e.target.value }))}
                  className={`${fieldCls} mt-1.5`}
                  placeholder="Chợ địa phương&#10;Lớp nấu ăn&#10;Hoàng hôn bên sông"
                />
              </label>
              <fieldset className="md:col-span-2">
                <legend className="text-xs font-medium uppercase tracking-widest text-[#171717]/55">Ngày khởi hành</legend>
                <div className="mt-2 space-y-2">
                  {form.dates.map((date, index) => (
                    <div key={`${index}-${date}`} className="flex gap-2">
                      <input
                        type="datetime-local"
                        required
                        value={date}
                        onChange={(e) =>
                          setForm((c) => ({
                            ...c,
                            dates: c.dates.map((item, i) => (i === index ? e.target.value : item)),
                          }))
                        }
                        className={`${fieldCls} flex-1`}
                      />
                      {form.dates.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => setForm((c) => ({ ...c, dates: c.dates.filter((_, i) => i !== index) }))}
                          className="route-btn route-btn-ghost route-btn-compact"
                        >
                          Xóa
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setForm((c) => ({ ...c, dates: [...c.dates, ""] }))}
                  className="route-btn route-btn-ghost route-btn-compact mt-3"
                >
                  + Thêm ngày
                </button>
              </fieldset>
              <div className="flex gap-2 md:col-span-2">
                <button type="submit" disabled={creating} className="route-btn route-btn-accent">
                  {creating ? "Đang lưu…" : editingId ? "Lưu thay đổi" : "Tạo bản nháp"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingId(null);
                    resetForm();
                  }}
                  className="route-btn route-btn-ghost"
                >
                  Hủy
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Tours table */}
        <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
          <div className="border-b border-[#171717]/10 px-6 py-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              Danh sách tour ({tours.length})
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-[#F5F1E8] font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">
                <tr>
                  <th className="px-5 py-3">Tour</th>
                  <th className="px-5 py-3">Điểm đến</th>
                  <th className="px-5 py-3">Giá / Người</th>
                  <th className="px-5 py-3">Ngày khởi hành</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  <th className="px-5 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171717]/10">
                {tours.length ? (
                  tours.map((tour) => {
                    const busy = busyId === tour._id;
                    return (
                      <tr key={tour._id} className="hover:bg-[#F5F1E8]/50">
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium">{tour.title}</p>
                          <p className="mt-1 text-xs text-[#171717]/50">
                            {tour.durationDays} ngày · tối đa {tour.maxParticipants} khách
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-[#171717]/70">{tour.destinationSlug || "—"}</td>
                        <td className="px-5 py-4 text-sm font-medium">{formatVndLabel(tour.pricePerPersonVnd)}</td>
                        <td className="px-5 py-4 text-sm text-[#171717]/60">
                          {tour.scheduledDates?.length
                            ? `${tour.scheduledDates.length} ngày đã đặt`
                            : <span className="text-[#C85C3B]/70">Chưa có ngày</span>}
                        </td>
                        <td className="px-5 py-4">
                          <StatusPill status={tour.status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <Link to={`/tours/${tour._id}`} className="route-btn route-btn-ghost route-btn-compact">
                              Xem
                            </Link>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => edit(tour)}
                              className="route-btn route-btn-ghost route-btn-compact"
                            >
                              Sửa
                            </button>
                            {tour.status === "published" ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void run(tour._id, () => guideToursApi.setStatus(tour._id, "draft"), "Đã ẩn tour.")
                                }
                                className="route-btn route-btn-ghost route-btn-compact"
                              >
                                Ẩn
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void run(
                                    tour._id,
                                    () => guideToursApi.setStatus(tour._id, "published"),
                                    "Đã công khai tour.",
                                  )
                                }
                                className="route-btn route-btn-accent route-btn-compact"
                              >
                                Công khai
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <p className="text-sm text-[#171717]/40">Chưa có tour.</p>
                      <p className="mt-1 text-xs text-[#171717]/30">Tạo bản nháp bằng nút phía trên để bắt đầu.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Tip box */}
        <div className="border border-[#DDE8D8] bg-[#DDE8D8]/40 p-5">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#54724A]">Lưu ý quan trọng</p>
          <p className="mt-2 text-sm text-[#171717]/70">
            Tour cần được admin phê duyệt trước khi hiển thị cho du khách.
            Điền đầy đủ ngày khởi hành, mô tả và lộ trình để tăng tỷ lệ duyệt.
          </p>
        </div>
      </div>
    </div>
  );
}
