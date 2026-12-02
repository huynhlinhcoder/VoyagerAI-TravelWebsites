import { FormEvent, useEffect, useState } from "react";
import { GuideMessageItem, guideApi } from "../../lib/api";
import { formatDate, statusLabel } from "../../lib/format";
import { personName, tripTitle } from "./guideShared";

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending: "bg-[#FEF3C7] text-[#92400E]",
    answered: "bg-[#DDE8D8] text-[#54724A]",
    closed: "bg-[#F5F1E8] text-[#171717]/55",
  };
  const cls = map[status] ?? "bg-[#F5F1E8] text-[#171717]/55";
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${cls}`}>
      {statusLabel(status)}
    </span>
  );
}

type ConvoItem = GuideMessageItem & { expanded?: boolean };

export default function GuideMessagesPage() {
  const [messages, setMessages] = useState<ConvoItem[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [replyId, setReplyId] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const load = () =>
    guideApi
      .messages()
      .then(({ messages: items }) => setMessages(items))
      .catch((err) => setError(err instanceof Error ? err.message : "Không thể tải tin nhắn."));

  useEffect(() => {
    void load();
  }, []);

  const reply = async (event: FormEvent) => {
    event.preventDefault();
    if (!replyId || !answer.trim()) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await guideApi.replyMessage(replyId, answer.trim());
      setReplyId(null);
      setAnswer("");
      setNotice("Đã gửi câu trả lời.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi trả lời.");
    } finally {
      setBusy(false);
    }
  };

  const pendingCount = messages.filter((m) => m.status === "pending").length;
  const answeredCount = messages.filter((m) => m.status === "answered").length;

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
            Tin nhắn & Giải đáp du khách
          </span>
          {pendingCount > 0 && (
            <span className="ml-2 rounded bg-[#C85C3B] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
              {pendingCount} chưa trả lời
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

        {/* Stats header */}
        <section className="grid gap-0 border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] sm:grid-cols-3">
          {[
            { label: "Tổng tin nhắn", value: messages.length, color: "" },
            { label: "Chờ trả lời", value: pendingCount, color: pendingCount > 0 ? "text-[#C85C3B]" : "" },
            { label: "Đã giải đáp", value: answeredCount, color: "text-[#54724A]" },
          ].map((kpi, i) => (
            <div key={kpi.label} className={`p-5 ${i > 0 ? "border-t border-[#171717]/10 sm:border-l sm:border-t-0" : ""}`}>
              <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">{kpi.label}</p>
              <p className={`mt-3 font-serif text-4xl ${kpi.color}`}>{kpi.value}</p>
            </div>
          ))}
        </section>

        {/* Messages list — split panel style */}
        <div className="grid gap-5 xl:grid-cols-[1fr_380px]">
          {/* Left: conversations list */}
          <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
            <div className="border-b border-[#171717]/10 px-5 py-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Hộp thư đến</p>
              <p className="mt-0.5 text-xs text-[#171717]/50">Phản hồi hỏi đáp hành trình từ du khách</p>
            </div>
            <div className="divide-y divide-[#171717]/10">
              {messages.length ? (
                messages.map((message) => {
                  const isActive = activeId === message._id;
                  return (
                    <button
                      key={message._id}
                      type="button"
                      onClick={() => setActiveId(isActive ? null : message._id)}
                      className={`w-full border-l-4 px-5 py-4 text-left transition ${
                        message.status === "pending"
                          ? "border-l-[#C85C3B] bg-[#FFF8F6]"
                          : isActive
                          ? "border-l-[#C85C3B] bg-[#F5F1E8]"
                          : "border-l-transparent hover:bg-[#F5F1E8]/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold">{personName(message.fromUser)}</p>
                            {message.status === "pending" && (
                              <span className="shrink-0 rounded bg-[#C85C3B] px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase text-white">
                                Mới
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs text-[#171717]/50">
                            {tripTitle(message.trip)} · {formatDate(message.createdAt)}
                          </p>
                          <p className="mt-2 line-clamp-2 text-sm text-[#171717]/70">{message.question}</p>
                          {message.answer && (
                            <p className="mt-2 line-clamp-1 text-xs text-[#54724A]">✓ {message.answer}</p>
                          )}
                        </div>
                        <StatusPill status={message.status} />
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="px-5 py-12 text-center">
                  <p className="text-sm text-[#171717]/40">Chưa có tin nhắn.</p>
                  <p className="mt-1 text-xs text-[#171717]/30">Câu hỏi từ du khách sẽ xuất hiện ở đây.</p>
                </div>
              )}
            </div>
          </section>

          {/* Right: detail + reply panel */}
          <div className="space-y-5">
            {activeId ? (
              (() => {
                const msg = messages.find((m) => m._id === activeId);
                if (!msg) return null;
                return (
                  <>
                    {/* Message detail */}
                    <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
                      <div className="border-b border-[#171717]/10 px-5 py-3">
                        <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#C85C3B]">Chi tiết tin nhắn</p>
                      </div>
                      <div className="p-5 space-y-4">
                        <div>
                          <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/40">Người gửi</p>
                          <p className="mt-1 text-sm font-medium">{personName(msg.fromUser)}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/40">Hành trình</p>
                          <p className="mt-1 text-sm text-[#171717]/70">{tripTitle(msg.trip)}</p>
                        </div>
                        <div>
                          <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/40">Câu hỏi</p>
                          <p className="mt-2 text-sm leading-6 text-[#171717]/80">{msg.question}</p>
                        </div>
                        {msg.answer && (
                          <div className="border-l-2 border-[#54724A] bg-[#DDE8D8]/30 pl-4 py-2">
                            <p className="font-mono text-[9px] uppercase tracking-widest text-[#54724A]">Câu trả lời của bạn</p>
                            <p className="mt-1 text-sm text-[#171717]/70">{msg.answer}</p>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-widest text-[#171717]/35">
                          <span>{formatDate(msg.createdAt)}</span>
                          <StatusPill status={msg.status} />
                        </div>
                      </div>
                    </section>

                    {/* Reply form */}
                    {msg.status === "pending" ? (
                      <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
                        <div className="border-b border-[#171717]/10 px-5 py-3">
                          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#C85C3B]">Soạn trả lời</p>
                        </div>
                        <form
                          onSubmit={(e) => {
                            setReplyId(msg._id);
                            void reply(e);
                          }}
                          className="space-y-4 p-5"
                        >
                          <textarea
                            required
                            rows={5}
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                            className="w-full border border-[#171717]/20 bg-[#F5F1E8] p-3 text-sm outline-none focus:border-[#C85C3B]"
                            placeholder="Câu trả lời cho du khách…"
                          />
                          <div className="flex gap-3">
                            <button type="submit" disabled={busy} className="route-btn route-btn-accent">
                              {busy ? "Đang gửi…" : "Gửi trả lời"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyId(null);
                                setAnswer("");
                              }}
                              className="route-btn route-btn-ghost"
                            >
                              Hủy
                            </button>
                          </div>
                        </form>
                      </section>
                    ) : (
                      <div className="border border-[#DDE8D8] bg-[#DDE8D8]/40 p-4">
                        <p className="text-xs text-[#54724A]">✓ Tin nhắn này đã được trả lời.</p>
                      </div>
                    )}
                  </>
                );
              })()
            ) : (
              <div className="flex h-48 items-center justify-center border border-dashed border-[#171717]/15 bg-[#F5F1E8]">
                <p className="text-sm text-[#171717]/35">Chọn một tin nhắn để xem chi tiết</p>
              </div>
            )}

            {/* Tip */}
            <div className="border border-[#171717]/15 bg-white p-5 shadow-[2px_2px_0px_#171717]">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Mẹo tăng tỷ lệ đặt chỗ</p>
              <p className="mt-2 text-xs text-[#171717]/60 leading-5">
                Phản hồi câu hỏi trong vòng 24 giờ giúp tăng thứ hạng hồ sơ và tỷ lệ chuyển đổi đặt chỗ lên đến 40%.
              </p>
            </div>
          </div>
        </div>

        {/* Boilerplate response guide */}
        <div className="border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717]">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Đoàn hỗ trợ đặt cọc chuyến thực tế</p>
          <p className="mt-3 text-sm text-[#171717]/60 leading-6">
            Khi du khách đồng ý điều khoản và thực hiện đặt cọc, hệ thống ROUTE sẽ tự động gửi xác nhận và thông tin liên lạc của bạn.
            Đảm bảo hồ sơ HDV có đủ thông tin để du khách tin tưởng và đặt cọc sớm.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="border border-[#171717]/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-[#171717]/50">
              □ Phản hồi trong 24h
            </span>
            <span className="border border-[#171717]/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-widest text-[#171717]/50">
              □ Đề nghị đặt cọc sớm để giữ slot
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
