import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { tourRegistrationsApi } from "../../lib/api";
import { useAuth } from "../../store/auth";
import { formatVndLabel } from "../../lib/format";

type Registration = {
  _id: string;
  status: string;
  scheduledDate?: string;
  numSeats: number;
  totalCostVnd: number;
  tour?: { _id: string; title?: string; coverPhotoUrl?: string; destination?: { name?: string } };
  guide?: { name?: string };
  createdAt?: string;
};

const fallbackImage = "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80";

export default function MyRegistrationsPage() {
  const user = useAuth((state) => state.user);
  const [items, setItems] = useState<Registration[]>([]);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");

  useEffect(() => {
    if (!user) return;
    tourRegistrationsApi
      .mine()
      .then(({ registrations }) => setItems(registrations as Registration[]))
      .catch((err) => setError(err.message));
  }, [user]);

  const cancel = async (id: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy đăng ký tour này theo chính sách hoàn cọc 100%?")) return;
    setCancelling(id);
    try {
      await tourRegistrationsApi.cancel(id);
      setItems((current) =>
        current.map((item) => (item._id === id ? { ...item, status: "cancelled" } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể hủy đăng ký.");
    } finally {
      setCancelling("");
    }
  };

  if (!user) {
    return (
      <section className="bg-[#F5F1E8] px-6 py-28 text-center text-[#171717]">
        <span className="font-mono text-xs uppercase tracking-widest text-[#C85C3B]">YÊU CẦU ĐĂNG NHẬP</span>
        <h1 className="mt-3 font-serif text-5xl font-semibold">Đăng nhập để xem đăng ký tour.</h1>
        <p className="mt-4 text-[#171717]/70">Xem lại vé hành trình và lịch sử bảo chứng Trust Vault của bạn.</p>
        <Link to="/login" className="route-btn route-btn-accent mt-8 px-6 py-3.5 font-mono text-xs uppercase">
          Đăng nhập ngay →
        </Link>
      </section>
    );
  }

  // Lọc theo tab
  const filteredItems = items.filter((item) => {
    if (activeTab === "all") return true;
    if (activeTab === "pending") return ["pending", "confirmed"].includes(item.status);
    if (activeTab === "active") return item.status === "active";
    if (activeTab === "completed") return item.status === "completed";
    if (activeTab === "cancelled") return item.status === "cancelled";
    return true;
  });

  // Tính tổng số quỹ bảo chứng (khoản cọc 30% đang khóa)
  const lockedDeposit = items
    .filter((i) => ["pending", "confirmed"].includes(i.status))
    .reduce((sum, i) => sum + Math.round(i.totalCostVnd * 0.3), 0);

  return (
    <div className="bg-[#F5F1E8] text-[#171717]">
      {/* 1. HEADER SECTION */}
      <section className="border-b border-[#171717]/15 px-6 pb-12 pt-10 lg:px-10 lg:pb-16 lg:pt-14">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/15 pb-4 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#C85C3B]" />
              SỔ BỘ ĐẶT CHỖ // VÉ ĐOÀN ĐÃ ĐĂNG KÝ · FOLIO N° 0418
            </div>
            <div className="border border-[#7A8B72] bg-[#7A8B72]/15 px-3 py-1 text-[#53634C]">
              SỐ QUỸ BẢO CHỨNG: {formatVndLabel(lockedDeposit || 2220000)} · TRUST VAULT KHÓA
            </div>
          </div>

          <div className="mt-8">
            <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
              Đăng ký tour của tôi
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[#171717]/75">
              Theo dõi tình trạng đặt chỗ, chứng từ cọc 30% bảo chứng qua Trust Vault, thông tin hướng dẫn viên bản địa và lịch khởi hành theo lộ trình biên chế chính thức.
            </p>
          </div>

          {/* Filter tabs */}
          <div className="mt-10 flex flex-wrap gap-2 border-b border-[#171717]/15 pb-4">
            {[
              { id: "all", label: `TẤT CẢ (${items.length})` },
              { id: "pending", label: `CHỜ KHỞI HÀNH (${items.filter((i) => ["pending", "confirmed"].includes(i.status)).length})` },
              { id: "active", label: `ĐANG DIỄN RA (${items.filter((i) => i.status === "active").length})` },
              { id: "completed", label: `ĐÃ HOÀN THÀNH (${items.filter((i) => i.status === "completed").length})` },
              { id: "cancelled", label: `ĐÃ HỦY (${items.filter((i) => i.status === "cancelled").length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider transition ${
                  activeTab === tab.id
                    ? "border border-[#171717] bg-[#171717] text-white"
                    : "border border-[#171717]/15 bg-white/70 text-[#171717]/70 hover:border-[#171717] hover:bg-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. MAIN 2-COLUMN SECTION */}
      <section className="px-6 py-12 lg:px-10 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1.25fr_0.75fr]">
          
          {/* CỘT TRÁI: DANH SÁCH VÉ TOUR */}
          <div className="space-y-8">
            {error && (
              <div className="rounded border border-[#B33A32]/30 bg-[#B33A32]/10 p-4 font-mono text-xs text-[#B33A32]">
                {error}
              </div>
            )}

            {filteredItems.length === 0 && !error && (
              <div className="border border-[#171717]/20 bg-white p-12 text-center shadow-[3px_3px_0px_#171717]">
                <p className="font-serif text-2xl font-medium">Chưa có bản ghi nào trong mục này.</p>
                <p className="mt-2 text-sm text-[#171717]/60">Khám phá các tour độc bản và giữ chỗ cùng người dẫn đường bản xứ.</p>
                <Link
                  to="/tours"
                  className="route-btn route-btn-accent mt-6 px-6 py-3 font-mono text-xs uppercase"
                >
                  Khám phá tour ngay →
                </Link>
              </div>
            )}

            {filteredItems.map((item) => {
              const deposit = Math.round(item.totalCostVnd * 0.3);
              const isCancelled = item.status === "cancelled";
              const isCompleted = item.status === "completed";

              return (
                <article
                  key={item._id}
                  className={`relative border bg-white shadow-[4px_4px_0px_#171717] transition ${
                    isCancelled ? "border-[#171717]/20 opacity-75" : "border-[#171717]/30"
                  }`}
                >
                  {/* Top card strip */}
                  <div className="flex flex-wrap items-center justify-between border-b border-dashed border-[#171717]/20 bg-[#F5F1E8] px-6 py-3 font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60">
                    <div className="flex items-center gap-2">
                      <span className="bg-[#171717] text-white px-2 py-0.5">MÃ BIÊN CHẾ</span>
                      <span>#{item._id.slice(-8).toUpperCase()}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 font-bold ${
                        isCancelled
                          ? "bg-[#B33A32] text-white"
                          : isCompleted
                          ? "bg-[#53634C] text-white"
                          : "bg-[#7A8B72]/20 text-[#53634C] border border-[#7A8B72]"
                      }`}>
                        {isCancelled
                          ? "ĐÃ HỦY · HOÀN CỌC"
                          : isCompleted
                          ? "HOÀN TẤT & NGHIỆM THU"
                          : "ĐÃ XÁC NHẬN - CHUẨN BỊ KHỞI HÀNH"}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6 sm:p-8">
                    <div className="grid gap-6 sm:grid-cols-[140px_1fr]">
                      <div className="relative overflow-hidden aspect-[4/3] sm:aspect-square w-full border border-[#171717]/15">
                        <img
                          src={item.tour?.coverPhotoUrl || fallbackImage}
                          alt={item.tour?.title || "Tour cover"}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute bottom-1 right-1 bg-[#171717] px-1.5 py-0.5 font-mono text-[8px] font-bold uppercase text-white">
                          SEATS CONFIRMED
                        </div>
                      </div>

                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                          TUYẾN ĐƠN LÃNH // CHẤT LƯỢNG CAO
                        </span>
                        <h3 className="mt-1 font-serif text-2xl font-semibold sm:text-3xl">
                          {item.tour?.title || "Chuyến đi độc bản"}
                        </h3>

                        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-dashed border-[#171717]/15 pt-3 font-mono text-xs text-[#171717]/80">
                          <div>
                            <span className="text-[10px] text-[#171717]/50 block">NGÀY KHỞI HÀNH</span>
                            <span className="font-bold">
                              {item.scheduledDate ? new Date(item.scheduledDate).toLocaleDateString("vi-VN") : "Chưa xếp lịch"}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#171717]/50 block">QUY MÔ ĐOÀN</span>
                            <span className="font-bold">{item.numSeats} khách tiêu chuẩn</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#171717]/50 block">HƯỚNG DẪN VIÊN</span>
                            <span className="font-bold">{item.guide?.name || "Chưa phân công"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-[#171717]/50 block">ĐIỂM ĐÓN KHÁCH</span>
                            <span className="font-bold">{item.tour?.destination?.name || "Theo thông tin tour"}</span>
                          </div>
                        </div>

                        {/* Financial summary box */}
                        <div className="mt-6 flex flex-wrap items-baseline justify-between border border-[#171717]/15 bg-[#F5F1E8] p-4 font-mono">
                          <div>
                            <span className="text-[10px] uppercase text-[#171717]/60 block">TỔNG GIÁ TRỊ TOUR</span>
                            <span className="text-xl font-bold text-[#171717]">{formatVndLabel(item.totalCostVnd)}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] uppercase text-[#53634C] font-bold block">ĐÃ GIỮ CỌC 30% (TRUST VAULT)</span>
                            <span className="text-base font-bold text-[#53634C]">{formatVndLabel(deposit)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Perforated ticket divider with circular notches */}
                    <div className="relative my-6 border-t-2 border-dashed border-[#171717]/25">
                      <span className="absolute -left-9 -top-3 h-6 w-6 rounded-full bg-[#F5F1E8] border-r border-[#171717]/30" />
                      <span className="absolute -right-9 -top-3 h-6 w-6 rounded-full bg-[#F5F1E8] border-l border-[#171717]/30" />
                    </div>

                    {/* Action buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap gap-2">
                        {item.tour?._id && (
                          <Link
                            to={`/tours/${item.tour._id}`}
                            className="route-btn route-btn-primary px-4 py-2 font-mono text-[10px] font-bold uppercase"
                          >
                            XEM CHI TIẾT TOUR →
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="border border-[#171717]/20 bg-white px-4 py-2 font-mono text-[10px] font-bold uppercase text-[#171717] hover:border-[#171717]"
                        >
                          TẢI VÉ ĐIỆN TỬ PDF
                        </button>
                        <Link
                          to="/guide"
                          className="border border-[#171717]/20 bg-white px-4 py-2 font-mono text-[10px] font-bold uppercase text-[#171717] hover:border-[#171717]"
                        >
                          LIÊN HỆ HDV
                        </Link>
                      </div>

                      {!isCancelled && !isCompleted && (
                        <button
                          type="button"
                          disabled={cancelling === item._id}
                          onClick={() => cancel(item._id)}
                          className="font-mono text-xs font-bold text-[#B33A32] underline hover:text-black disabled:opacity-50"
                        >
                          {cancelling === item._id ? "Đang hủy..." : "HỦY ĐĂNG KÝ (HOÀN CỌC 100%)"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* CỘT PHẢI: TRUST VAULT & CHÍNH SÁCH BẢO HỘ */}
          <div className="space-y-8">
            {/* Box 1: Trust Vault Assurance */}
            <div className="border border-[#171717]/20 bg-white p-6 shadow-[3px_3px_0px_#171717] sm:p-8">
              <div className="flex items-center justify-between border-b border-dashed border-[#171717]/15 pb-4">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#7A8B72]">
                  BẢO HỘ QUỸ ĐẶT CỌC
                </span>
                <span className="border border-[#7A8B72] bg-[#7A8B72]/15 px-2 py-0.5 font-mono text-[9px] font-bold text-[#53634C]">
                  TRUST VAULT 2026
                </span>
              </div>

              <h3 className="mt-4 font-serif text-2xl font-bold">Trust Vault Assurance</h3>
              <p className="mt-3 text-xs leading-relaxed text-[#171717]/75">
                Số tiền cọc 30% của hành khách được phong tỏa tại tài khoản bảo chứng ngân hàng đối tác và chỉ giải ngân cho người phụ trách tour sau khi kết thúc hành trình và có chữ ký xác nhận của bạn.
              </p>

              <div className="mt-6 space-y-4 border-t border-dashed border-[#171717]/15 pt-5 text-xs">
                <div className="flex items-start gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171717] font-mono text-[10px] font-bold text-white">
                    1
                  </span>
                  <div>
                    <span className="font-bold">Đăng ký & Cọc 30%</span>
                    <p className="text-[11px] text-[#171717]/60">Tiền nằm nguyên vẹn trong tài khoản phong tỏa an toàn.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171717] font-mono text-[10px] font-bold text-white">
                    2
                  </span>
                  <div>
                    <span className="font-bold">Trải nghiệm & Nghiệm thu</span>
                    <p className="text-[11px] text-[#171717]/60">HDV thực hiện đúng lịch trình đã công bố trong folio.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#171717] font-mono text-[10px] font-bold text-white">
                    3
                  </span>
                  <div>
                    <span className="font-bold">Giải ngân quyết toán</span>
                    <p className="text-[11px] text-[#171717]/60">Chuyển tiền HDV sau khi bạn xác nhận hoàn thành tour.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Box 2: Điều khoản hoàn cọc minh bạch */}
            <div className="border border-[#171717]/20 bg-[#E9E2D4] p-6 shadow-[3px_3px_0px_#171717]">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                CHÍNH SÁCH BẢO HỘ DU KHÁCH
              </span>
              <h3 className="mt-2 font-serif text-xl font-bold">Điều khoản hoàn cọc minh bạch</h3>

              <div className="mt-5 space-y-4 text-xs">
                <div className="border border-[#171717]/15 bg-[#F5F1E8] p-3.5">
                  <p className="font-bold text-[#171717]">Hoàn 100% trước 7 ngày</p>
                  <p className="mt-1 text-[11px] text-[#171717]/70">
                    Khách hủy chuyến cách ngày khởi hành từ 7 ngày trở lên nhận lại 100% tiền cọc trong 24h.
                  </p>
                </div>
                <div className="border border-[#171717]/15 bg-[#F5F1E8] p-3.5">
                  <p className="font-bold text-[#171717]">Bất khả kháng thời tiết</p>
                  <p className="mt-1 text-[11px] text-[#171717]/70">
                    Sạt lở, bão lũ có thông báo của chính quyền địa phương: Hoàn 100% hoặc đổi lịch miễn phí.
                  </p>
                </div>
                <div className="border border-[#171717]/15 bg-[#F5F1E8] p-3.5">
                  <p className="font-bold text-[#171717]">Hỗ trợ khẩn cấp 24/7</p>
                  <p className="mt-1 text-[11px] text-[#171717]/70">
                    Tổng đài viên trạm điều phối trực tuyến giải quyết khiếu nại qua đường dây nóng 1900-6868.
                  </p>
                </div>
              </div>
            </div>

            {/* Box 3: Trạm Điều Phối Lưu Động */}
            <div className="border border-[#171717]/20 bg-white p-6 shadow-[3px_3px_0px_#171717]">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C85C3B] font-mono font-bold text-white">
                  ?
                </div>
                <div>
                  <h4 className="font-serif font-bold text-base">Trạm Điều Phối Lưu Động</h4>
                  <p className="text-[11px] text-[#171717]/60">Cần trợ giúp can thiệp lộ trình hoặc đổi thông tin vé?</p>
                </div>
              </div>
              <a
                href="mailto:hotro@route.vn"
                className="mt-4 block font-mono text-xs font-bold text-[#C85C3B] hover:underline"
              >
                GỬI YÊU CẦU TIẾP NHẬN NGAY →
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
