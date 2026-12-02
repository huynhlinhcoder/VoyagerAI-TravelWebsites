import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GuideDashboard, guideApi, guideBookingsApi } from "../../lib/api";
import { formatDate, formatVndLabel, statusLabel } from "../../lib/format";
import { ROUTER } from "../../routes/paths";
import { useAuth } from "../../store/auth";
import { useGuideHeaderAction } from "../theme/guides/chrome";
import { askDeclineReason, destinationLabel, personName, tripTitle } from "./guideShared";

const emptyDashboard: GuideDashboard = {
  profile: { _id: "" },
  bookings: { pending: [], accepted: [], past: [] },
  tours: [],
  pendingMessages: [],
  rating: { avg: 0, count: 0, responseRate: null },
};

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-[#FEF3C7] text-[#92400E]",
    accepted: "bg-[#DDE8D8] text-[#54724A]",
    completed: "bg-[#F5F1E8] text-[#171717]/60",
    declined: "bg-[#F4D8D3] text-[#B33A32]",
    published: "bg-[#DDE8D8] text-[#54724A]",
    draft: "bg-[#F5F1E8] text-[#171717]/55",
  };
  const cls = map[status] ?? "bg-[#F5F1E8] text-[#171717]/55";
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${cls}`}>
      {statusLabel(status)}
    </span>
  );
}

export default function GuideDashBoard() {
  const user = useAuth((state) => state.user);
  const [data, setData] = useState<GuideDashboard | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [replyId, setReplyId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");

  const load = async () => {
    setError("");
    setLoading(true);
    try {
      setData(await guideApi.dashboard());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải bảng điều khiển.");
    } finally {
      setLoading(false);
    }
  };

  const run = async (id: string, task: () => Promise<unknown>, ok: string) => {
    setError("");
    setNotice("");
    setBusyId(id);
    try {
      await task();
      setNotice(ok);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật.");
    } finally {
      setBusyId(null);
    }
  };

  const decline = (id: string) => {
    const reason = askDeclineReason();
    if (!reason) return;
    void run(id, () => guideBookingsApi.respond(id, "decline", reason), "Đã từ chối yêu cầu.");
  };

  const reply = async (event: FormEvent) => {
    event.preventDefault();
    if (!replyId || !answer.trim()) return;
    setError("");
    setNotice("");
    setBusyId(replyId);
    try {
      await guideApi.replyMessage(replyId, answer.trim());
      setReplyId(null);
      setAnswer("");
      setNotice("Đã gửi câu trả lời.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi trả lời.");
    } finally {
      setBusyId(null);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useGuideHeaderAction(
    <button type="button" onClick={() => void load()} disabled={loading} className="route-btn route-btn-ghost route-btn-compact">
      {loading ? "Đang làm mới…" : "Làm mới"}
    </button>,
    [loading],
  );

  const dashboard = data || emptyDashboard;
  const pending = dashboard.bookings.pending;
  const upcoming = dashboard.bookings.accepted;
  const past = dashboard.bookings.past;
  const publishedTours = dashboard.tours.filter((tour) => tour.status === "published").length;
  const greeting = user?.name ? user.name.split(" ")[0] : "bạn";
  const publicProfile = user?.id ? `${ROUTER.USER.guides}/${user.id}` : ROUTER.USER.guides;
  const todoCount = pending.length + dashboard.pendingMessages.length;

  const kpiCards = [
    { label: "Yêu cầu chờ duyệt", value: pending.length, note: "Đặt chỗ riêng tư", to: ROUTER.GUIDE.bookings, accent: pending.length > 0 },
    { label: "Lịch đã nhận", value: upcoming.length, note: "Sắp đồng hành", to: ROUTER.GUIDE.bookings, accent: false },
    { label: "Tours công khai", value: publishedTours, note: `${dashboard.tours.length} tour đã tạo`, to: ROUTER.GUIDE.tours, accent: false },
    {
      label: "Tin nhắn chờ",
      value: dashboard.pendingMessages.length,
      note: dashboard.rating.responseRate == null ? "Chưa có tỷ lệ phản hồi" : `${dashboard.rating.responseRate}% phản hồi`,
      to: ROUTER.GUIDE.messages,
      accent: dashboard.pendingMessages.length > 0,
    },
  ];

  const shortcuts = [
    { label: "Xử lý đặt chỗ", to: ROUTER.GUIDE.bookings, hint: pending.length ? `${pending.length} chờ duyệt` : "Xem lịch", hot: pending.length > 0 },
    { label: "Quản lý tours", to: ROUTER.GUIDE.tours, hint: publishedTours ? `${publishedTours} đang công khai` : "Tạo tour mới", hot: false },
    { label: "Trả lời tin nhắn", to: ROUTER.GUIDE.messages, hint: dashboard.pendingMessages.length ? `${dashboard.pendingMessages.length} chưa trả lời` : "Hộp thư", hot: dashboard.pendingMessages.length > 0 },
    { label: "Chỉnh hồ sơ HDV", to: ROUTER.GUIDE.profile, hint: "Giá, ngôn ngữ, bio", hot: false },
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
            Guide Workspace · {new Date().toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" })}
          </span>
          {todoCount > 0 && (
            <span className="ml-2 rounded bg-[#C85C3B] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
              {todoCount} việc cần xử lý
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

        {/* Welcome banner */}
        <section className="grid gap-4 border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717] lg:grid-cols-[1.4fr_.8fr] lg:items-end">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              Chào buổi sáng, {greeting}
            </p>
            <h1 className="mt-2 font-serif text-3xl tracking-[-0.04em] sm:text-4xl">
              Giữ lịch gọn, trả lời nhanh.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#171717]/60">
              {todoCount
                ? `Bạn có ${todoCount} việc cần xử lý hôm nay — đặt chỗ chờ duyệt và tin nhắn từ du khách.`
                : "Không có việc gấp. Kiểm tra tour công khai và hồ sơ để giữ lịch trình sẵn sàng."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Link to={ROUTER.GUIDE.bookings} className="route-btn route-btn-accent">
              Đặt chỗ →
            </Link>
            <Link to={ROUTER.GUIDE.tours} className="route-btn route-btn-ghost">
              Tours của tôi
            </Link>
          </div>
        </section>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpiCards.map((card) => (
            <Link
              key={card.label}
              to={card.to}
              className={`group border bg-white p-5 shadow-[2px_2px_0px_#171717] transition hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#C85C3B] ${card.accent ? "border-[#C85C3B]/40" : "border-[#171717]/10"}`}
            >
              <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">{card.label}</p>
              <p className={`mt-4 font-sans text-4xl font-semibold tracking-[-0.04em] ${card.accent ? "text-[#C85C3B]" : ""}`}>
                {data ? card.value.toLocaleString("vi-VN") : "—"}
              </p>
              <p className="mt-3 text-xs text-[#171717]/50">
                {card.note}{" "}
                <span className="opacity-0 transition group-hover:opacity-100">→</span>
              </p>
            </Link>
          ))}
        </div>

        {/* Quick actions */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`flex items-center justify-between gap-3 border px-4 py-3 text-sm transition hover:border-[#C85C3B] hover:bg-white ${item.hot ? "border-[#C85C3B]/30 bg-[#F9E4DC]" : "border-[#171717]/10 bg-[#F5F1E8]"}`}
            >
              <span>
                <span className="block font-medium">{item.label}</span>
                <span className="mt-0.5 block text-xs text-[#171717]/45">{item.hint}</span>
              </span>
              <span className="text-[#C85C3B]">→</span>
            </Link>
          ))}
        </div>

        {/* Main grid: booking requests + profile card */}
        <div className="grid gap-7 xl:grid-cols-[1.2fr_.8fr]">
          {/* Pending bookings table */}
          <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
            <div className="flex items-center justify-between border-b border-[#171717]/10 px-5 py-4">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Yêu cầu đặt chỗ mới</p>
                <p className="mt-0.5 text-xs text-[#171717]/50">{pending.length} yêu cầu chờ duyệt</p>
              </div>
              <Link to={ROUTER.GUIDE.bookings} className="font-mono text-[10px] uppercase tracking-widest text-[#C85C3B] hover:underline">
                Xem tất cả →
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] text-left">
                <thead className="bg-[#F5F1E8] font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">
                  <tr>
                    <th className="px-5 py-3">Du khách</th>
                    <th className="px-5 py-3">Hành trình</th>
                    <th className="px-5 py-3">Ngày</th>
                    <th className="px-5 py-3">Phí</th>
                    <th className="px-5 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#171717]/10">
                  {pending.length ? (
                    pending.slice(0, 5).map((booking) => {
                      const busy = busyId === booking._id;
                      return (
                        <tr key={booking._id} className="hover:bg-[#F5F1E8]/50">
                          <td className="px-5 py-4">
                            <p className="text-sm font-medium">{personName(booking.user)}</p>
                            {booking.message ? <p className="mt-1 text-xs text-[#171717]/45">{booking.message}</p> : null}
                          </td>
                          <td className="px-5 py-4 text-sm text-[#171717]/70">
                            {tripTitle(booking.trip)}
                            {destinationLabel(booking.trip?.destination) ? (
                              <small className="mt-1 block text-xs text-[#171717]/45">{destinationLabel(booking.trip?.destination)}</small>
                            ) : null}
                          </td>
                          <td className="px-5 py-4 text-sm text-[#171717]/70">{formatDate(booking.startDate)}</td>
                          <td className="px-5 py-4 text-sm font-medium">{formatVndLabel(booking.totalCostVnd)}</td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void run(booking._id, () => guideBookingsApi.respond(booking._id, "accept"), "Đã nhận đặt chỗ.")}
                                className="route-btn route-btn-accent route-btn-compact"
                              >
                                Nhận
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => decline(booking._id)}
                                className="route-btn route-btn-danger route-btn-compact"
                              >
                                Từ chối
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#171717]/40">
                        {data ? "Chưa có yêu cầu mới." : "Đang tải…"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Profile dark card */}
          <section className="border border-[#171717] bg-[#171717] p-6 text-white shadow-[3px_3px_0px_#C85C3B]">
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#E6AD93]">Hồ sơ của bạn</p>
            <h2 className="mt-3 font-serif text-3xl leading-tight">Hiện diện công khai.</h2>
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs text-white/50">Đánh giá</span>
                <span className="font-semibold">
                  {dashboard.rating.count
                    ? `${dashboard.rating.avg.toFixed(1)} ★ · ${dashboard.rating.count}`
                    : "Chưa có"}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs text-white/50">Ngôn ngữ</span>
                <span className="text-sm">
                  {dashboard.profile.languages?.length ? dashboard.profile.languages.join(" · ") : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs text-white/50">Giá / ngày</span>
                <span className="text-sm font-medium">
                  {dashboard.profile.pricePerDayVnd != null ? formatVndLabel(dashboard.profile.pricePerDayVnd) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/50">Đặt chỗ xong</span>
                <span className="text-sm">{past.length} chuyến</span>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to={ROUTER.GUIDE.profile} className="route-btn route-btn-accent">
                Chỉnh hồ sơ →
              </Link>
              <Link
                to={publicProfile}
                className="route-btn border-white/20 bg-transparent text-white hover:border-white hover:bg-white hover:text-[#171717]"
              >
                Xem trang công khai
              </Link>
            </div>
          </section>
        </div>

        {/* Bottom grid: upcoming + tours */}
        <div className="grid gap-7 xl:grid-cols-2">
          {/* Upcoming bookings */}
          <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
            <div className="flex items-center justify-between border-b border-[#171717]/10 px-5 py-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Lịch sắp tới</p>
              <Link to={ROUTER.GUIDE.bookings} className="font-mono text-[10px] uppercase tracking-widest text-[#C85C3B] hover:underline">
                Đặt chỗ →
              </Link>
            </div>
            <div className="divide-y divide-[#171717]/10">
              {upcoming.length ? (
                upcoming.slice(0, 4).map((booking) => (
                  <Link
                    key={booking._id}
                    to={ROUTER.GUIDE.bookings}
                    className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-[#F5F1E8]"
                  >
                    <div>
                      <p className="text-sm font-medium">{personName(booking.user)}</p>
                      <p className="mt-1 text-xs text-[#171717]/50">
                        {tripTitle(booking.trip)} · {formatDate(booking.startDate)}
                      </p>
                    </div>
                    <StatusPill status={booking.status} />
                  </Link>
                ))
              ) : (
                <p className="px-5 py-10 text-sm text-[#171717]/40">{data ? "Chưa có lịch đã nhận." : "Đang tải…"}</p>
              )}
            </div>
          </section>

          {/* My tours */}
          <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
            <div className="flex items-center justify-between border-b border-[#171717]/10 px-5 py-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Tours của tôi</p>
              <Link to={ROUTER.GUIDE.tours} className="font-mono text-[10px] uppercase tracking-widest text-[#C85C3B] hover:underline">
                Quản lý →
              </Link>
            </div>
            <div className="divide-y divide-[#171717]/10">
              {dashboard.tours.length ? (
                dashboard.tours.slice(0, 4).map((tour) => (
                  <Link
                    key={tour._id}
                    to={`${ROUTER.GUIDE.tours}/${tour._id}`}
                    className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-[#F5F1E8]"
                  >
                    <div>
                      <p className="text-sm font-medium">{tour.title}</p>
                      <p className="mt-1 text-xs text-[#171717]/50">
                        {tour.destinationSlug || "Chưa có điểm đến"} · {tour.durationDays} ngày
                        {tour.status === "draft" && !(tour.scheduledDates || []).length ? " · cần ngày khởi hành" : ""}
                      </p>
                    </div>
                    <StatusPill status={tour.status} />
                  </Link>
                ))
              ) : (
                <p className="px-5 py-10 text-sm text-[#171717]/40">
                  {data ? (
                    <>
                      Chưa có tour.{" "}
                      <Link to={ROUTER.GUIDE.tours} className="text-[#C85C3B] hover:underline">
                        Tạo tour đầu tiên →
                      </Link>
                    </>
                  ) : (
                    "Đang tải…"
                  )}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Pending messages Q&A */}
        <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
          <div className="flex items-center justify-between border-b border-[#171717]/10 px-5 py-4">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Câu hỏi đang chờ</p>
              <p className="mt-0.5 text-xs text-[#171717]/50">Hỏi đáp từ du khách</p>
            </div>
            <Link to={ROUTER.GUIDE.messages} className="font-mono text-[10px] uppercase tracking-widest text-[#C85C3B] hover:underline">
              Trả lời →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-left">
              <thead className="bg-[#F5F1E8] font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">
                <tr>
                  <th className="px-5 py-3">Người gửi</th>
                  <th className="px-5 py-3">Hành trình</th>
                  <th className="px-5 py-3">Câu hỏi</th>
                  <th className="px-5 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171717]/10">
                {dashboard.pendingMessages.length ? (
                  dashboard.pendingMessages.slice(0, 5).map((message) => (
                    <tr key={message._id} className="hover:bg-[#F5F1E8]/50">
                      <td className="px-5 py-4 text-sm font-medium">{personName(message.fromUser)}</td>
                      <td className="px-5 py-4 text-sm text-[#171717]/70">{tripTitle(message.trip)}</td>
                      <td className="px-5 py-4 text-sm text-[#171717]/70">{message.question}</td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setReplyId(message._id);
                            setAnswer("");
                          }}
                          className="route-btn route-btn-accent route-btn-compact"
                        >
                          Trả lời
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-sm text-[#171717]/40">
                      {data ? "Không có tin nhắn chờ trả lời." : "Đang tải…"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {replyId ? (
            <form onSubmit={reply} className="space-y-4 border-t border-[#171717]/10 p-5">
              <textarea
                required
                rows={3}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className="w-full border border-[#171717]/20 bg-[#F5F1E8] p-3 text-sm outline-none focus:border-[#C85C3B]"
                placeholder="Câu trả lời cho du khách…"
              />
              <div className="flex gap-3">
                <button type="submit" disabled={busyId === replyId} className="route-btn route-btn-accent">
                  {busyId === replyId ? "Đang gửi…" : "Gửi trả lời"}
                </button>
                <button type="button" onClick={() => setReplyId(null)} className="route-btn route-btn-ghost">
                  Hủy
                </button>
              </div>
            </form>
          ) : null}
        </section>
      </div>
    </div>
  );
}
