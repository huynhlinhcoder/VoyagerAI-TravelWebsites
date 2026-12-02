import { useEffect, useState } from "react";
import { GuideBookingItem, guideBookingsApi } from "../../lib/api";
import { formatDate, formatVndLabel, statusLabel } from "../../lib/format";
import { destinationLabel, personName, tripTitle } from "./guideShared";

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-[#FEF3C7] text-[#92400E]",
    accepted: "bg-[#DDE8D8] text-[#54724A]",
    completed: "bg-[#F5F1E8] text-[#171717]/60",
    declined: "bg-[#F4D8D3] text-[#B33A32]",
  };
  const cls = map[status] ?? "bg-[#F5F1E8] text-[#171717]/55";
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${cls}`}>
      {statusLabel(status)}
    </span>
  );
}

type FilterTab = "all" | "pending" | "accepted" | "completed";

export default function GuideBookingsPage() {
  const [bookings, setBookings] = useState<GuideBookingItem[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>("all");

  const load = () =>
    guideBookingsApi
      .incoming()
      .then(({ bookings: items }) => setBookings(items))
      .catch((err) => setError(err instanceof Error ? err.message : "Không thể tải đặt chỗ."));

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
      setError(err instanceof Error ? err.message : "Không thể cập nhật đặt chỗ.");
    } finally {
      setBusyId(null);
    }
  };

  const decline = (booking: GuideBookingItem) => {
    const reason = window.prompt("Lý do từ chối yêu cầu này?");
    if (!reason?.trim()) return;
    void run(booking._id, () => guideBookingsApi.respond(booking._id, "decline", reason.trim()), "Đã từ chối yêu cầu.");
  };

  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const acceptedCount = bookings.filter((b) => b.status === "accepted").length;
  const completedCount = bookings.filter((b) => b.status === "completed").length;

  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  const filterTabs: { key: FilterTab; label: string; count: number }[] = [
    { key: "all", label: "Tất cả", count: bookings.length },
    { key: "pending", label: "Chờ duyệt", count: pendingCount },
    { key: "accepted", label: "Đã nhận", count: acceptedCount },
    { key: "completed", label: "Hoàn tất", count: completedCount },
  ];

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
            Quản lý lịch đặt tour & Đoàn lữ hành
          </span>
          {pendingCount > 0 && (
            <span className="ml-2 rounded bg-[#C85C3B] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
              {pendingCount} chờ phê duyệt
            </span>
          )}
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

        {/* KPI header */}
        <section className="grid gap-0 border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] sm:grid-cols-4">
          {[
            { label: "Tổng đặt chỗ", value: bookings.length, color: "" },
            { label: "Chờ duyệt", value: pendingCount, color: pendingCount > 0 ? "text-[#C85C3B]" : "" },
            { label: "Đã nhận", value: acceptedCount, color: acceptedCount > 0 ? "text-[#54724A]" : "" },
            { label: "Hoàn tất", value: completedCount, color: "text-[#171717]/50" },
          ].map((kpi, i) => (
            <div key={kpi.label} className={`p-5 ${i > 0 ? "border-t border-[#171717]/10 sm:border-l sm:border-t-0" : ""}`}>
              <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">{kpi.label}</p>
              <p className={`mt-3 font-serif text-4xl ${kpi.color}`}>{kpi.value}</p>
            </div>
          ))}
        </section>

        {/* Filter tabs */}
        <div className="flex gap-1 border-b border-[#171717]/10">
          {filterTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 font-mono text-[9px] uppercase tracking-wider transition ${
                filter === tab.key
                  ? "border-[#C85C3B] text-[#C85C3B]"
                  : "border-transparent text-[#171717]/45 hover:text-[#171717]"
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span className={`rounded px-1.5 py-0.5 text-[8px] font-bold ${filter === tab.key ? "bg-[#C85C3B] text-white" : "bg-[#F5F1E8] text-[#171717]/50"}`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Bookings table */}
        <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead className="bg-[#F5F1E8] font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">
                <tr>
                  <th className="px-5 py-3">Du khách</th>
                  <th className="px-5 py-3">Hành trình</th>
                  <th className="px-5 py-3">Thời gian</th>
                  <th className="px-5 py-3">Phí</th>
                  <th className="px-5 py-3">Trạng thái</th>
                  <th className="px-5 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171717]/10">
                {filtered.length ? (
                  filtered.map((booking) => {
                    const busy = busyId === booking._id;
                    return (
                      <tr key={booking._id} className="hover:bg-[#F5F1E8]/50">
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium">{personName(booking.user)}</p>
                          {booking.message ? <p className="mt-1 text-xs text-[#171717]/45 italic">"{booking.message}"</p> : null}
                        </td>
                        <td className="px-5 py-4 text-sm text-[#171717]/70">
                          {tripTitle(booking.trip)}
                          {destinationLabel(booking.trip?.destination) ? (
                            <small className="mt-1 block text-xs text-[#171717]/40">
                              {destinationLabel(booking.trip?.destination)}
                            </small>
                          ) : null}
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm text-[#171717]/70">
                            {formatDate(booking.startDate)} – {formatDate(booking.endDate)}
                          </p>
                          <p className="mt-1 font-mono text-[9px] uppercase text-[#171717]/40">{booking.numDays} ngày</p>
                        </td>
                        <td className="px-5 py-4 text-sm font-medium">{formatVndLabel(booking.totalCostVnd)}</td>
                        <td className="px-5 py-4">
                          <StatusPill status={booking.status} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {booking.status === "pending" ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void run(
                                      booking._id,
                                      () => guideBookingsApi.respond(booking._id, "accept"),
                                      "Đã nhận đặt chỗ.",
                                    )
                                  }
                                  className="route-btn route-btn-accent route-btn-compact"
                                >
                                  {busy ? "Đang xử lý…" : "Nhận"}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => decline(booking)}
                                  className="route-btn route-btn-danger route-btn-compact"
                                >
                                  Từ chối
                                </button>
                              </>
                            ) : booking.status === "accepted" ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void run(
                                    booking._id,
                                    () => guideBookingsApi.complete(booking._id),
                                    "Đã đánh dấu hoàn tất.",
                                  )
                                }
                                className="route-btn route-btn-ghost route-btn-compact"
                              >
                                {busy ? "Đang xử lý…" : "Hoàn tất"}
                              </button>
                            ) : (
                              <span className="font-mono text-[9px] text-[#171717]/30">—</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <p className="text-sm text-[#171717]/40">
                        {filter === "all" ? "Chưa có đặt chỗ nào." : `Không có đặt chỗ ở trạng thái "${filter}".`}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Quy trình card */}
        <div className="border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717]">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Quy trình Hoàn tất & Bảo lãnh</p>
          <p className="mt-3 text-sm text-[#171717]/60 leading-6">
            Phí hướng dẫn viên được giải ngân sau khi đặt chỗ hoàn tất. Nhấn <strong>Hoàn tất</strong> sau khi chuyến đi kết thúc để nhận thanh toán.
            Tỷ lệ phản hồi trong vòng 24h giúp tăng hạng hồ sơ HDV của bạn.
          </p>
        </div>
      </div>
    </div>
  );
}
