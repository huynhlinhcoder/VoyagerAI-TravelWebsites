import { useEffect, useState } from "react";
import { adminApi } from "../../lib/api";
import { formatVndLabel } from "../../lib/format";

type TransactionFilter = "all" | "deposit" | "disbursement" | "refund" | "fee";

interface Transaction {
  id: string;
  time: string;
  date: string;
  type: string;
  bookingCode: string;
  tourName: string;
  tourCode: string;
  customerName: string;
  customerPhone?: string;
  beneficiaryName: string;
  beneficiaryRole?: string;
  beneficiaryLocation?: string;
  amount: number;
  amountNote: string;
  status: "secured" | "pending_approval" | "refunded" | "collected" | "locked";
  statusLabel: string;
  statusBadge: string;
  actions: { label: string; primary?: boolean; variant?: "default" | "danger" | "success" }[];
}

export default function AdminTransactionsPage() {
  const [filter, setFilter] = useState<TransactionFilter>("all");
  const [search, setSearch] = useState("");
  const [month, setMonth] = useState("all");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    adminApi.transactions().then(({ transactions: rows, total: count }) => {
      setTotal(count);
      setTransactions((rows as any[]).map((item) => ({
        id: item.gatewayTransactionId || item._id,
        time: new Date(item.createdAt).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
        date: new Date(item.createdAt).toLocaleDateString("vi-VN"),
        type: item.type === "tour" ? "deposit" : "fee",
        bookingCode: item.relatedId || "",
        tourName: item.type === "tour" ? "Thanh toán tour" : `Gói ${item.plan || ""}`,
        tourCode: item.gateway || "",
        customerName: item.user?.name || item.user?.email || "",
        beneficiaryName: item.metadata?.beneficiaryName || "",
        amount: item.amount || 0,
        amountNote: item.currency || "VND",
        status: item.status === "completed" ? "collected" : item.status === "refunded" ? "refunded" : item.status === "pending" ? "pending_approval" : "locked",
        statusLabel: item.status || "",
        statusBadge: item.gateway || "",
        actions: [],
      })));
    }).catch(() => { setTransactions([]); setTotal(0); });
  }, []);

  const filteredTransactions = transactions.filter((tx) => {
    if (filter !== "all" && tx.type !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.customerName.toLowerCase().includes(q) ||
        tx.tourName.toLowerCase().includes(q) ||
        tx.beneficiaryName.toLowerCase().includes(q)
      );
    }
    return true;
  });
  const totalAmount = transactions.reduce((sum, transaction) => sum + transaction.amount, 0);
  const pendingAmount = transactions
    .filter((transaction) => transaction.status === "pending_approval")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const refundedAmount = transactions
    .filter((transaction) => transaction.status === "refunded")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP NOTIFICATION / SYSTEM STATUS */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>HỆ THỐNG ĐỐI SOÁT & KÝ QUỸ // TRUST VAULT LEDGER NO. 1</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
              HỆ THỐNG TRỰC TUYẾN 100%
            </span>
            <span>ĐỒNG BỘ: TECHCOMBANK ESCROW</span>
          </div>
        </div>
      </div>

      {/* HEADER SECTION */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-8 sm:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              HỆ THỐNG BẢO CHỨNG QUỸ TÍN THÁC // TRUST VAULT
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl">
              Quản trị Giao dịch & Quỹ Tín thác
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#171717]/70">
              Giám sát toàn bộ dòng tiền ký quỹ cọc 30%, giải ngân thù lao Guide thực địa sau nghiệm thu, xử lý hoàn tiền điều kiện bất khả kháng và đối soát tài chính minh bạch.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="route-btn route-btn-ghost flex items-center gap-2 text-xs font-semibold"
              onClick={() => window.location.reload()}
            >
              <span>↻</span> Làm mới số dư tài khoản
            </button>
            <button
              type="button"
              className="route-btn route-btn-accent flex items-center gap-2 text-xs font-semibold"
            >
              <span>↓</span> Xuất sổ cái đối soát CSV
            </button>
          </div>
        </div>

        {/* 4 KPI METRIC CARDS */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-[#171717]/10 bg-[#F5F1E8] p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#171717]/50">
              QUY MÔ GIAO DỊCH QUÝ
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#171717] sm:text-3xl">
              {formatVndLabel(totalAmount)}
            </p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] font-semibold text-[#54724A] bg-[#DDE8D8] px-1.5 py-0.5 rounded">
                {total} giao dịch
              </span>
              <span className="text-[#171717]/50">Từ database</span>
            </div>
          </div>

          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#C85C3B]">
              SỐ DƯ ĐANG BẢO CHỨNG
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#C85C3B] sm:text-3xl">
              {formatVndLabel(pendingAmount)}
            </p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] text-[#C85C3B] font-medium">
                Khóa an toàn 30/70
              </span>
                <span className="text-[#171717]/50">{transactions.filter((tx) => tx.status === "pending_approval").length} giao dịch</span>
            </div>
          </div>

          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#54724A]">
              ĐÃ GIẢI NGÂN KHẢ LỤC
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#54724A] sm:text-3xl">
              {formatVndLabel(transactions.filter((tx) => tx.status === "collected").reduce((sum, tx) => sum + tx.amount, 0))}
            </p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] text-[#54724A] font-medium">
                Đã nghiệm thu
              </span>
              <span className="text-[#171717]/50">{transactions.filter((tx) => tx.status === "collected").length} giao dịch</span>
            </div>
          </div>

          <div className="border border-[#B33A32]/20 bg-[#F4D8D3]/30 p-5 shadow-[2px_2px_0px_#B33A32]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#B33A32]">
              CẦN HOÀN CỌC / TRANH CHẤP
            </p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#B33A32] sm:text-3xl">
              {transactions.filter((tx) => tx.status === "refunded").length} giao dịch
            </p>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="font-mono text-[11px] font-bold text-[#B33A32] bg-[#F4D8D3] px-1.5 py-0.5 rounded">
                Hoàn tiền
              </span>
              <span className="text-[#171717]/50">{formatVndLabel(refundedAmount)}</span>
            </div>
          </div>
        </div>
      </header>

      {/* FILTER TOOLBAR */}
      <div className="border-b border-[#171717]/10 bg-[#E9E2D4] px-6 py-4 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* TABS */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "Tất cả giao dịch" },
              { id: "deposit", label: "Ký quỹ cọc (30%)" },
              { id: "disbursement", label: "Giải ngân thù lao" },
              { id: "refund", label: "Hoàn tiền / Miễn trừ" },
              { id: "fee", label: "Phí sàn (8%)" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as TransactionFilter)}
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

          {/* CONTROLS */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="route-select border border-[#171717]/30 bg-white px-3 py-1.5 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
            >
              <option value="all">Tất cả thời gian</option>
            </select>
            <input
              type="text"
              placeholder="Tìm mã GD, du khách, guide..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-56 border border-[#171717]/20 bg-white px-3 py-1.5 text-xs text-[#171717] placeholder-[#171717]/40 outline-none focus:border-[#C85C3B]"
            />
          </div>
        </div>
      </div>

      {/* MAIN TRANSACTION TABLE SECTION */}
      <main className="px-6 py-8 sm:px-10">
        <div className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
          <div className="flex items-center justify-between border-b border-[#171717]/10 bg-[#F5F1E8] px-6 py-4">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#C85C3B]">§</span>
              <h2 className="font-serif text-lg font-bold text-[#171717]">
                Sổ cái kế toán & Dòng lệnh giải ngân thực địa
              </h2>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#171717]/50">
              Hiển thị {filteredTransactions.length} trên tổng số {total} giao dịch
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="border-b border-[#171717]/10 bg-white text-[10px] font-bold uppercase tracking-widest text-[#171717]/60">
                <tr>
                  <th className="px-6 py-3.5 font-mono">Mã GD / Thời gian</th>
                  <th className="px-6 py-3.5">Nghiệp vụ xác nhận & Mã tour</th>
                  <th className="px-6 py-3.5">Bên giao dịch (Hành khách / Guide)</th>
                  <th className="px-6 py-3.5 text-right font-mono">Số tiền (VNĐ)</th>
                  <th className="px-6 py-3.5 text-center">Trạng thái quỹ</th>
                  <th className="px-6 py-3.5 text-right">Hành động điều hành</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171717]/10 text-sm">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="transition hover:bg-[#F5F1E8]/50">
                    {/* MÃ GD / THỜI GIAN */}
                    <td className="px-6 py-4 align-top">
                      <span className="font-mono font-bold text-[#171717]">{tx.id}</span>
                      <div className="mt-1 font-mono text-[11px] text-[#171717]/50">
                        {tx.date} · {tx.time}
                      </div>
                      <span className="mt-1.5 inline-block rounded bg-[#171717]/5 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#171717]/60">
                        {tx.bookingCode}
                      </span>
                    </td>

                    {/* NGHIỆP VỤ & TOUR */}
                    <td className="px-6 py-4 align-top max-w-xs">
                      <p className="font-semibold text-[#171717]">{tx.tourName}</p>
                      <p className="mt-1 text-xs text-[#171717]/60 leading-relaxed">{tx.tourCode}</p>
                    </td>

                    {/* BÊN GIAO DỊCH */}
                    <td className="px-6 py-4 align-top max-w-xs">
                      <div className="text-xs">
                        <span className="font-medium text-[#171717]">{tx.customerName}</span>
                        {tx.customerPhone && (
                          <span className="text-[#171717]/50"> ({tx.customerPhone})</span>
                        )}
                      </div>
                      <div className="mt-1 text-xs text-[#171717]/60">
                        {tx.beneficiaryName}
                      </div>
                    </td>

                    {/* SỐ TIỀN */}
                    <td className="px-6 py-4 align-top text-right">
                      <span className="font-mono text-base font-bold text-[#171717]">
                        {formatVndLabel(tx.amount)}
                      </span>
                      <div className="mt-1 font-mono text-[11px] text-[#171717]/50">
                        {tx.amountNote}
                      </div>
                    </td>

                    {/* TRẠNG THÁI */}
                    <td className="px-6 py-4 align-top text-center">
                      <span
                        className={`inline-block rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                          tx.status === "secured"
                            ? "bg-[#DDE8D8] text-[#54724A]"
                            : tx.status === "pending_approval"
                            ? "bg-[#F5E0B8] text-[#946414]"
                            : tx.status === "refunded"
                            ? "bg-[#F4D8D3] text-[#A43C30]"
                            : tx.status === "collected"
                            ? "bg-[#E9E2D4] text-[#171717]"
                            : "bg-[#171717] text-white"
                        }`}
                      >
                        {tx.statusLabel}
                      </span>
                      <p className="mt-1 text-[11px] text-[#171717]/50">{tx.statusBadge}</p>
                    </td>

                    {/* ACTIONS */}
                    <td className="px-6 py-4 align-top text-right">
                      <div className="flex flex-col items-end gap-1.5">
                        {tx.actions.map((act, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className={`px-3 py-1 font-mono text-[11px] font-semibold transition ${
                              act.variant === "success"
                                ? "bg-[#7A8B72] text-white hover:bg-[#687660]"
                                : act.variant === "danger"
                                ? "border border-[#B33A32]/40 text-[#B33A32] hover:bg-[#B33A32] hover:text-white"
                                : act.primary
                                ? "bg-[#171717] text-white hover:bg-[#C85C3B]"
                                : "border border-[#171717]/20 bg-white text-[#171717]/80 hover:border-[#171717]"
                            }`}
                          >
                            {act.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER PAGINATION */}
          <div className="flex flex-wrap items-center justify-between border-t border-[#171717]/10 bg-[#F5F1E8] px-6 py-3.5">
            <span className="font-mono text-xs text-[#171717]/60">
              Tổng {total} giao dịch
            </span>
          </div>
        </div>

        {/* 3 BOTTOM ASSURANCE & COMPLIANCE CARDS */}
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="border border-[#171717]/15 bg-white p-6 shadow-[2px_2px_0px_#171717]">
            <div className="flex items-center gap-2 text-[#C85C3B]">
              <span className="font-mono text-lg font-bold">⚓</span>
              <h3 className="font-serif text-lg font-bold text-[#171717]">
                Cơ chế Bảo chứng Ký quỹ 30%
              </h3>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#171717]/70">
              Toàn bộ tiền cọc 30% của hành khách được phong tỏa trong Trust Vault Escrow liên kết trực tiếp với ngân hàng đối tác. Quỹ chỉ giải ngân khi khách hoàn thành hành trình và quét mã định danh thực địa của Guide.
            </p>
            <div className="mt-4 flex items-center justify-between font-mono text-[10px] text-[#171717]/50 border-t border-[#171717]/10 pt-3">
              <span>KHUNG THỰC THI: 24/24</span>
              <span className="font-semibold text-[#54724A]">ĐẠT CHUẨN ISO-27001</span>
            </div>
          </div>

          <div className="border border-[#171717]/15 bg-white p-6 shadow-[2px_2px_0px_#171717]">
            <div className="flex items-center gap-2 text-[#54724A]">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="22" x2="21" y2="22"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 2 2 7 22 7"/></svg>
              <h3 className="font-serif text-lg font-bold text-[#171717]">
                Đối Ngân hàng đối tác Lưu ký
              </h3>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#171717]/70">
              Hệ thống tích hợp cổng thanh toán tự động với Vietcombank và Techcombank qua chuẩn API OpenBanking, cam kết tốc độ chuyển tiền tức thì cho Guide địa phương qua mọi số thẻ / tài khoản ngân hàng.
            </p>
            <div className="mt-4 flex items-center justify-between font-mono text-[10px] text-[#171717]/50 border-t border-[#171717]/10 pt-3">
              <span>API V3 TECHCOMBANK</span>
              <span className="font-semibold text-[#171717]">ABCDE-VCB-89-2025</span>
            </div>
          </div>

          <div className="border border-[#171717]/15 bg-white p-6 shadow-[2px_2px_0px_#171717]">
            <div className="flex items-center gap-2 text-[#B33A32]">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <h3 className="font-serif text-lg font-bold text-[#171717]">
                Xử lý Thiên tai Bất khả kháng
              </h3>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#171717]/70">
              Khi có xác nhận thiên tai, sạt lở hoặc bão lũ từ cơ quan chính quyền địa phương, định mức hoàn 100% cọc cho du khách không phạt viện phí. Quỹ Escrow tự động trích bảo hiểm bảo lãnh trợ cấp sinh hoạt cho Guide địa phương.
            </p>
            <div className="mt-4 flex items-center justify-between font-mono text-[10px] text-[#171717]/50 border-t border-[#171717]/10 pt-3">
              <span>QUY CHUẨN: QĐ2-DST</span>
              <span className="font-semibold text-[#B33A32]">HOÀN TRẢ 100%</span>
            </div>
          </div>
        </div>

        {/* BOTTOM ASSURANCE STRIP */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#171717]/10 bg-[#E9E2D4] p-4 text-xs">
          <div className="flex items-center gap-2 text-[#171717]/70">
            <span className="text-[#C85C3B]"><svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg></span>
            <span>
              Cam kết đối soát liên ngân hàng Techcombank / Vietcombank Escrow. Đảm bảo 100% giao dịch an toàn và minh bạch tuyệt đối theo chuẩn bảo chứng ROUTE 2026.
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#171717]/50">
            SEC-LEDGER: #ESC-9048 // 2026-Q4
          </span>
        </div>
      </main>
    </div>
  );
}
