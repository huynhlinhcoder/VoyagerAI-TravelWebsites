import { Link, useNavigate } from "react-router-dom";

export default function ForbiddenPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP STATUS BAR */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#B33A32] animate-ping" />
            <span>ROUTE // DISPATCH ARCHIVE // SECURITY PROTOCOL 403-R // RESTRICTED SECTOR</span>
          </div>
          <span className="rounded bg-[#F4D8D3] px-2 py-0.5 font-bold text-[#A43C30]">
            STATION STATUS: ACCESS DENIED
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-6 py-12 sm:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_0.7fr]">
          {/* LEFT: MAIN NOTICE TICKET CARD */}
          <div className="border border-[#171717]/15 bg-white p-8 sm:p-12 shadow-[4px_4px_0px_#171717]">
            {/* CARD TOP META */}
            <div className="flex items-center justify-between border-b border-[#171717]/10 pb-4 font-mono text-[10px] text-[#171717]/50">
              <div className="flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-[#B33A32]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>KHẾ ƯỚC AN NINH TUYẾN SỐ 403</span>
              </div>
              <span className="rounded bg-[#171717]/5 px-2 py-0.5 font-bold text-[#171717]">
                MÃ BÁO CÁO: ERR-403-VN
              </span>
            </div>

            {/* STAMP WARNING BANNER */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[#B33A32]/30 bg-[#F4D8D3]/30 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#B33A32] bg-[#F4D8D3] shadow-[2px_2px_0px_#B33A32]">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#B33A32]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#B33A32]">
                    QUY CHẾ VẬN HÀNH HÀNH LANG KÍN
                  </p>
                  <p className="font-serif text-base font-bold text-[#171717]">
                    Cương vị hiện thời không nằm trong Danh bạ Điều vận
                  </p>
                </div>
              </div>
              <div className="rotate-[-3deg] border-2 border-dashed border-[#B33A32] bg-white px-3 py-1 font-mono text-[9px] font-bold uppercase text-[#B33A32]">
                403 // TRUY CẬP GIỚI HẠN
                <br />
                CẤP ĐỘ PHÒNG HỘ TOÀN TUYẾN
              </div>
            </div>

            {/* HEADLINE */}
            <div className="mt-8">
              <h1 className="font-serif text-3xl font-bold leading-tight text-[#171717] sm:text-5xl">
                Cung đường này chỉ dành riêng cho Điều hành viên & Quản trị thực địa.
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-[#171717]/70">
                Hồ sơ tài khoản hiện tại của bạn không mang phù hiệu điều phối cho phân khu này. Khu vực{" "}
                <code className="rounded bg-[#171717]/5 px-1.5 py-0.5 font-mono text-xs text-[#C85C3B]">
                  /admin
                </code>{" "}
                và{" "}
                <code className="rounded bg-[#171717]/5 px-1.5 py-0.5 font-mono text-xs text-[#C85C3B]">
                  /guide
                </code>{" "}
                được mã hóa riêng để bảo vệ quyền riêng tư du khách và quy chuẩn vận hành an toàn trên từng chặng hải trình lẫn đường sắt thuộc địa.
              </p>
            </div>

            {/* ACTION TILES */}
            <div className="mt-10">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#171717]/40 mb-3">
                LỐI THOÁT AN TOÀN & KHỞI DỰNG HÀNH TRÌNH:
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Link
                  to="/"
                  className="route-btn route-btn-accent flex flex-col justify-between p-4 text-left"
                >
                  <span className="font-mono text-[9px] uppercase tracking-widest opacity-80">
                    ƯU TIÊN 01
                  </span>
                  <div className="mt-3">
                    <p className="font-serif text-base font-bold">VỀ TRANG CHỦ KHÁM PHÁ</p>
                    <p className="text-[10px] opacity-80 mt-0.5">Cửa ngõ ga trung tâm (/)</p>
                  </div>
                </Link>

                <Link
                  to="/login"
                  className="route-btn route-btn-ghost flex flex-col justify-between p-4 text-left border border-[#171717]/20"
                >
                  <span className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/50">
                    XÁC THỰC LẠI
                  </span>
                  <div className="mt-3">
                    <p className="font-serif text-base font-bold text-[#171717]">TÀI KHOẢN QUẢN TRỊ</p>
                    <p className="text-[10px] text-[#171717]/50 mt-0.5">Đổi tư cách thực địa (/login)</p>
                  </div>
                </Link>

                <Link
                  to="/trips/mine"
                  className="route-btn route-btn-ghost flex flex-col justify-between p-4 text-left border border-[#171717]/20"
                >
                  <span className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/50">
                    HÀNH TRÌNH RIÊNG
                  </span>
                  <div className="mt-3">
                    <p className="font-serif text-base font-bold text-[#171717]">HÀNH TRÌNH CỦA BẠN</p>
                    <p className="text-[10px] text-[#171717]/50 mt-0.5">Xem sổ thông hành (/trips/mine)</p>
                  </div>
                </Link>
              </div>
            </div>

            {/* QUOTE FOOTNOTE */}
            <div className="mt-10 border-t border-[#171717]/10 pt-6">
              <p className="italic text-xs text-[#171717]/60 leading-relaxed">
                “Mỗi chiếc vé tàu đều có số ghế riêng, và mỗi phòng điều phối đều có then cài riêng. Đi lầm khoang là cơ duyên để quay đầu nhìn lại bản đồ.”
              </p>
              <p className="font-mono text-[10px] uppercase text-[#171717]/40 mt-1">
                — TRÍCH SỔ TAY TRƯỞNG GA KHÂM THIÊN, 1968
              </p>
            </div>
          </div>

          {/* RIGHT: VINTAGE TELETYPE / SECURITY CODES */}
          <div className="space-y-6">
            <div className="border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717]">
              <div className="relative aspect-[16/10] overflow-hidden border border-[#171717]/10 mb-4">
                <img
                  src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80"
                  alt="Trạm hải đăng quan sát"
                  className="h-full w-full object-cover filter grayscale"
                />
                <span className="absolute bottom-2 left-2 bg-[#171717]/80 px-2 py-0.5 font-mono text-[9px] text-white">
                  KHU VỰC THÁP TÍN HIỆU 04
                </span>
              </div>
              <p className="text-xs text-[#171717]/70 leading-relaxed">
                Tín hiệu đường sắt duyên hải miền Trung đang ở trạng thái ngừng trệ cho lưu lượng không định danh.
              </p>
            </div>

            {/* TELEGRAPH DEBUG CODES */}
            <div className="border border-[#171717]/15 bg-[#171717] p-6 text-white shadow-[3px_3px_0px_#171717] font-mono text-xs">
              <div className="flex items-center justify-between border-b border-white/10 pb-3 text-[10px] uppercase tracking-wider text-[#E6AD93]">
                <span>MÃ PHIÊN ĐIỀU HƯỚNG</span>
                <span className="h-2 w-2 rounded-full bg-[#B33A32]" />
              </div>
              <div className="mt-4 space-y-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-white/50">ĐỊA CHỈ IP GHI NHẬN:</span>
                  <span>113.161.42.188</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">MÃ GIAO THỨC TRUY CẬP:</span>
                  <span className="text-[#E6AD93]">TK-88402-EXP-VN</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">DẤU THỜI GIAN HỆ THỐNG:</span>
                  <span>18:34:37 ICT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">PHÂN QUYỀN ĐÒI HỎI:</span>
                  <span className="text-[#C85C3B] font-bold">ROLE_DISPATCHER</span>
                </div>
              </div>

              <div className="mt-5 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => alert("Đã sao chép mã phiên hỗ trợ: TK-88402-EXP-VN")}
                  className="route-btn w-full text-center py-2 text-xs border border-white/20 bg-transparent text-white hover:bg-white hover:text-[#171717]"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="inline h-3.5 w-3.5 mr-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  SAO CHÉP MÃ PHIÊN HỖ TRỢ
                </button>
              </div>
            </div>

            {/* CONTACT DISPATCH */}
            <div className="border border-[#171717]/10 bg-[#E9E2D4] p-5 text-xs">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#171717]/60">
                TRẠM THƯ KÝ & TỔNG ĐÀI ĐIỀU VẬN
              </p>
              <p className="mt-2 text-[#171717]/80">
                Email: <strong className="font-mono">thu-ky@route-archive.vn</strong>
                <br />
                Đường dây nóng: <strong className="font-mono">+84 (0) 24 3824 1956</strong>
              </p>
              <p className="mt-2 text-[10px] text-[#171717]/50">
                Thời gian trực ca: 07:00 – 21:00 hàng ngày (Giờ Đông Dương)
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
