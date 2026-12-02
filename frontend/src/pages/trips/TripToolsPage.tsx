import { Link, useParams } from "react-router-dom";
import { useTripTools } from "../../features/trips/hooks/useTripTools";
import { useAuth } from "../../store/auth";
import { formatVndLabel } from "../../lib/format";
import { expenseCategories } from "../../features/trips/model/tripTools";
import WeatherPanel from "../../features/trips/components/WeatherPanel";
import PackingListPanel from "../../features/trips/components/PackingListPanel";
import EmergencyPanel from "../../features/trips/components/EmergencyPanel";

export default function TripToolsPage() {
  const { id } = useParams();
  const user = useAuth((state) => state.user);
  const tools = useTripTools(id);


  if (!user) {
    return (
      <section className="bg-[#F5F1E8] px-6 py-28 text-center text-[#171717]">
        <span className="font-mono text-xs uppercase tracking-widest text-[#C85C3B]">YÊU CẦU XÁC THỰC</span>
        <h1 className="mt-3 font-serif text-5xl font-semibold">Đăng nhập để xem công cụ chuyến đi.</h1>
        <p className="mt-4 text-[#171717]/70">Sổ tay thực địa chỉ dành cho chủ nhân của hành trình.</p>
        <Link to="/login" className="route-btn route-btn-accent mt-8 px-6 py-3.5 font-mono text-xs uppercase">
          Đăng nhập ngay →
        </Link>
      </section>
    );
  }

  if (!id) {
    return (
      <section className="bg-[#F5F1E8] px-6 py-28 text-center text-[#B33A32]">
        <h1 className="font-serif text-4xl">Không tìm thấy mã hành trình.</h1>
        <Link to="/trips/mine" className="mt-6 inline-block font-mono text-xs underline">
          Quay lại danh sách hành trình của tôi
        </Link>
      </section>
    );
  }


  const budget = tools.budget || 0;
  const total = tools.total || 0;
  const spentPercent = Math.min(100, Math.round((total / budget) * 100));

  return (
    <div className="bg-[#F5F1E8] text-[#171717]">
      {/* 1. TOP HEADER & METADATA */}
      <section className="border-b border-[#171717]/15 px-6 pb-12 pt-10 lg:px-10 lg:pb-16 lg:pt-14">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/15 pb-4 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#C85C3B]" />
              MÃ SỐ BẢN ĐỒ // MAP-ID: {id.slice(-6).toUpperCase()} · CÔNG CỤ THỰC ĐỊA
            </div>
            <div className="text-[#171717]/50 font-medium">BẢN QUYỀN HÀNH TRÌNH ROUTE</div>
          </div>

          <div className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
                Bộ công cụ thực địa & Quản lý chuyến đi
              </h1>
              <p className="mt-4 max-w-2xl text-base text-[#171717]/75">
                Đồng bộ hóa sổ tay chi tiêu thực tế, kiểm soát tải trọng hành lý dã ngoại, nắm chắc tình hình khí tượng đèo cao và liên lạc khẩn cấp dọc tuyến đường.
              </p>
            </div>

            {/* Top action buttons */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => alert("Đã lưu dữ liệu hành trình offline vào bộ nhớ trình duyệt.")}
                className="border border-[#171717]/20 bg-white px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717] shadow-[2px_2px_0px_#171717] hover:bg-[#F5F1E8]"
              >
                LƯU NGOẠI TUYẾN (OFFLINE)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="border border-[#171717]/20 bg-white px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717] shadow-[2px_2px_0px_#171717] hover:bg-[#F5F1E8]"
              >
                XUẤT SỔ TAY (PDF)
              </button>
              <button
                type="button"
                className="route-btn route-btn-accent px-5 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider shadow-[2.5px_2.5px_0px_#171717]"
              >
                TẢI GÓI PACK THỰC ĐỊA
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. MAIN 2x2 TOOL GRID */}
      <section className="px-6 py-12 lg:px-10 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-2">
          
          {/* CARD 1: KIỂM SOÁT NGÂN SÁCH & SỔ THU CHI */}
          <div className="flex flex-col justify-between border border-[#171717]/20 bg-white p-6 shadow-[3px_3px_0px_#171717] sm:p-8">
            <div>
              <div className="flex items-start justify-between border-b border-dashed border-[#171717]/15 pb-4">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                    MỤC QUẢN LÝ 01 // TIỀN TỆ & QUỸ CHI
                  </span>
                  <h2 className="mt-1 font-serif text-2xl font-bold">Kiểm soát Ngân sách & Sổ thu chi</h2>
                </div>
                <span className="rounded border border-[#171717]/20 bg-[#F5F1E8] px-2 py-0.5 font-mono text-[9px] uppercase">
                  VND
                </span>
              </div>

              {/* Progress bar ngân sách */}
              <div className="mt-6">
                <div className="flex items-baseline justify-between font-mono">
                  <div>
                    <span className="text-[10px] uppercase text-[#171717]/50 block">ĐÃ GIẢI NGÂN (THỰC TẾ)</span>
                    <span className="text-3xl font-bold text-[#171717]">{formatVndLabel(total)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase text-[#171717]/50 block">HẠN MỨC DỰ TOÁN</span>
                    <span className="text-xl font-medium text-[#171717]/70">{formatVndLabel(budget)}</span>
                  </div>
                </div>

                <div className="mt-3 h-3 w-full border border-[#171717] bg-[#F5F1E8] p-0.5">
                  <div
                    className={`h-full transition-all duration-500 ${spentPercent > 90 ? "bg-[#B33A32]" : "bg-[#C85C3B]"}`}
                    style={{ width: `${spentPercent}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between font-mono text-[10px] text-[#171717]/60">
                  <span>Tiến độ chi: {spentPercent}%</span>
                  <span>Còn lại: {formatVndLabel(Math.max(0, budget - total))}</span>
                </div>
              </div>

              {/* Form thêm chi tiêu */}
              <form onSubmit={tools.addExpense} className="mt-8 border-t border-dashed border-[#171717]/20 pt-6">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C85C3B]">
                  + GHI NHẬN KHOẢN CHI MỚI
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <select
                    value={tools.form.category}
                    onChange={(e) => tools.setForm({ ...tools.form, category: e.target.value })}
                    className="route-select border border-[#171717]/30 bg-[#F5F1E8] px-3 py-2 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
                  >
                    {expenseCategories.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    required
                    type="number"
                    min="1"
                    placeholder="Số tiền VND"
                    value={tools.form.amount}
                    onChange={(e) => tools.setForm({ ...tools.form, amount: e.target.value })}
                    className="border border-[#171717]/20 bg-[#F5F1E8] px-3 py-2 font-mono text-xs outline-none"
                  />
                  <input
                    placeholder="Mục chi (ví dụ: Xăng, Vé)"
                    value={tools.form.description}
                    onChange={(e) => tools.setForm({ ...tools.form, description: e.target.value })}
                    className="border border-[#171717]/20 bg-[#F5F1E8] px-3 py-2 text-xs outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={tools.saving}
                  className="route-btn route-btn-primary mt-3 w-full py-2.5 font-mono text-[10px] font-bold uppercase"
                >
                  {tools.saving ? "Đang lưu..." : "Xác nhận ghi chép vào sổ"}
                </button>
              </form>

              {/* Danh sách khoản chi gần nhất */}
              <div className="mt-6 border-t border-[#171717]/15 pt-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/50">
                  NHẬT KÝ THU CHI GẦN NHẤT ({tools.expenses.length})
                </p>
                <div className="mt-3 max-h-56 divide-y divide-[#171717]/10 overflow-y-auto">
                  {tools.expenses.length === 0 ? (
                    <p className="py-4 text-center font-mono text-xs text-[#171717]/40">
                      Chưa có khoản chi nào được ghi nhận.
                    </p>
                  ) : (
                    tools.expenses.map((expense) => (
                      <div key={expense._id} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <p className="font-medium text-[#171717]">{expense.description || expense.category}</p>
                          <p className="font-mono text-[10px] text-[#171717]/40">
                            {expense.category} · {expense.date ? new Date(expense.date).toLocaleDateString("vi-VN") : "Hôm nay"}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold">{formatVndLabel(expense.amount)}</span>
                          <button
                            type="button"
                            onClick={() => tools.removeExpense(expense._id)}
                            className="font-mono text-[10px] text-[#B33A32] underline hover:text-black"
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <WeatherPanel forecast={tools.forecast} message={tools.weatherMessage} />
          <PackingListPanel packing={tools.packing} />
          <EmergencyPanel emergency={tools.emergency} />
        </div>

        {/* 3. BOTTOM CONCIERGE BANNER */}
        <div className="mx-auto mt-12 max-w-7xl border border-[#171717]/20 bg-[#E9E2D4] p-6 shadow-[3px_3px_0px_#171717]">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#171717] bg-[#C85C3B] font-mono text-lg font-bold text-white">
                R
              </div>
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                  LOCAL CONCIERGE ACTIVE // CỐ VẤN THỰC ĐỊA
                </p>
                <h4 className="font-serif text-lg font-bold text-[#171717]">
                  Đường dây hỗ trợ trực tiếp chuyến đi #{id.slice(-6).toUpperCase()}
                </h4>
                <p className="text-xs text-[#171717]/70">
                  Tất cả yêu cầu cứu trợ, kiểm tra lịch trình hoặc phản hồi từ Guide được điều phối trực tiếp bởi trạm hỗ trợ ROUTE.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to={`/trips/${id}`}
                className="border border-[#171717]/30 bg-white px-4 py-2 font-mono text-xs font-bold uppercase text-[#171717] hover:border-[#171717]"
              >
                Xem chi tiết lịch trình
              </Link>
              <Link
                to="/trips/mine"
                className="route-btn route-btn-primary px-4 py-2 font-mono text-xs font-bold uppercase"
              >
                Về sổ hành trình
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
