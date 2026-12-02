import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { paymentsApi } from "../../lib/api";
import { useAuth } from "../../store/auth";
import { formatVndLabel } from "../../lib/format";

type Transaction = {
  _id: string;
  type?: string;
  amount?: number;
  status?: string;
  gateway?: string;
  createdAt?: string;
};

const STATUS_COLORS: Record<string, string> = {
  completed: "bg-[#DDE8D8] text-[#54724A]",
  success: "bg-[#DDE8D8] text-[#54724A]",
  pending: "bg-[#FEF3C7] text-[#92400E]",
  failed: "bg-[#F4D8D3] text-[#B33A32]",
  refunded: "bg-[#F5F1E8] text-[#171717]/55",
};

function statusLabel(status: string) {
  const map: Record<string, string> = {
    completed: "Hoàn tất",
    success: "Thành công",
    pending: "Đang xử lý",
    failed: "Thất bại",
    refunded: "Hoàn tiền",
  };
  return map[status] ?? status;
}

function typeLabel(type: string) {
  const map: Record<string, string> = {
    booking: "Đặt cọc hành trình",
    tour_booking: "Đặt tour",
    membership: "Hội viên Travel Pass",
    refund: "Hoàn tiền",
  };
  return map[type] ?? type ?? "Thanh toán";
}

export default function TransactionsPage() {
  const user = useAuth((state) => state.user);
  const [items, setItems] = useState<Transaction[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    paymentsApi
      .mine()
      .then(({ transactions }) => setItems(transactions as Transaction[]))
      .catch((err) => setError(err instanceof Error ? err.message : "Không thể tải giao dịch."))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <section className="flex min-h-[60vh] flex-col items-center justify-center bg-[#F5F1E8] px-6 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C85C3B]">Xác thực cần thiết</p>
        <h1 className="mt-4 font-serif text-4xl">Đăng nhập để xem giao dịch.</h1>
        <Link className="route-btn route-btn-accent mt-6" to="/login">
          Đăng nhập →
        </Link>
      </section>
    );
  }

  const totalSpent = items.filter((t) => (t.status === "completed" || t.status === "success") && (t.type !== "refund")).reduce((sum, t) => sum + (t.amount ?? 0), 0);

  return (
    <>
      {/* Page header */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-12 sm:px-10 lg:py-16">
        <div className="mx-auto max-w-5xl">
          <div className="mb-5 flex items-center gap-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            <span className="h-px w-8 bg-[#C85C3B]" />
            Payments &amp; Ledger
          </div>
          <h1 className="font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl lg:text-6xl">
            Giao dịch của bạn.
          </h1>
          <p className="mt-5 text-sm leading-7 text-[#171717]/65">
            Lịch sử thanh toán và trạng thái giao dịch trong tài khoản ROUTE.
          </p>
        </div>
      </header>

      <section className="bg-[#F5F1E8] px-6 py-14 lg:px-10">
        <div className="mx-auto max-w-5xl space-y-7">
          {error ? (
            <div role="alert" className="border border-[#B33A32]/30 bg-[#F4D8D3] p-4 text-sm text-[#A43C30]">
              {error}
            </div>
          ) : null}

          {/* KPI bar */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Tổng giao dịch", value: items.length.toString() },
              { label: "Đã thanh toán", value: items.filter((t) => t.status === "completed" || t.status === "success").length.toString() },
              { label: "Tổng chi tiêu", value: formatVndLabel(totalSpent) },
            ].map((kpi) => (
              <div key={kpi.label} className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
                <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">{kpi.label}</p>
                <p className="mt-3 font-serif text-2xl font-semibold">{kpi.value}</p>
              </div>
            ))}
          </div>

          {/* Transactions table */}
          <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
            <div className="border-b border-[#171717]/10 px-5 py-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                Lịch sử thanh toán
              </p>
            </div>

            {loading ? (
              <div className="px-5 py-12 text-center">
                <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/40">Đang tải…</p>
              </div>
            ) : !items.length ? (
              <div className="border-y border-dashed border-[#171717]/10 px-5 py-16 text-center">
                <p className="font-serif text-xl text-[#171717]/50">Chưa có giao dịch nào.</p>
                <p className="mt-2 text-sm text-[#171717]/35">
                  Đặt tour hoặc nâng cấp Travel Pass để thấy lịch sử thanh toán tại đây.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead className="bg-[#F5F1E8] font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">
                    <tr>
                      <th className="px-5 py-3">Loại giao dịch</th>
                      <th className="px-5 py-3">Phương thức</th>
                      <th className="px-5 py-3">Thời gian</th>
                      <th className="px-5 py-3">Số tiền</th>
                      <th className="px-5 py-3">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#171717]/10">
                    {items.map((item) => {
                      const statusColor = STATUS_COLORS[item.status ?? ""] ?? "bg-[#F5F1E8] text-[#171717]/55";
                      return (
                        <tr key={item._id} className="hover:bg-[#F5F1E8]/50">
                          <td className="px-5 py-4">
                            <p className="text-sm font-medium">{typeLabel(item.type ?? "")}</p>
                            <p className="mt-0.5 font-mono text-[8px] uppercase tracking-wider text-[#171717]/35">
                              #{item._id.slice(-8).toUpperCase()}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-sm text-[#171717]/60">
                            {item.gateway ?? "—"}
                          </td>
                          <td className="px-5 py-4 text-sm text-[#171717]/60">
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleString("vi-VN", {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "—"}
                          </td>
                          <td className="px-5 py-4 text-sm font-semibold">
                            {formatVndLabel(item.amount ?? 0)}
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider ${statusColor}`}
                            >
                              {statusLabel(item.status ?? "")}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Note */}
          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Hỗ trợ thanh toán</p>
            <p className="mt-2 text-sm text-[#171717]/60 leading-6">
              Nếu bạn có thắc mắc về giao dịch, vui lòng liên hệ{" "}
              <a href="mailto:support@routevietnam.com" className="text-[#C85C3B] hover:underline">
                support@routevietnam.com
              </a>{" "}
              kèm mã giao dịch. Hoàn tiền được xử lý trong vòng 5–7 ngày làm việc.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
