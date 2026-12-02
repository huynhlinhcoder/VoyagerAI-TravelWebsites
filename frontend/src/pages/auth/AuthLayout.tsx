import { ReactNode } from "react";
import { Link } from "react-router-dom";

interface AuthLayoutProps {
  children: ReactNode;
  eyebrow?: string;
  title?: string;
  description?: string;
  quote?: string;
  quoteAuthor?: string;
  coordinates?: string;
  stationName?: string;
}

export default function AuthLayout({
  children,
  eyebrow = "XÁC THỰC LỮ HÀNH // BẢN LƯU TRỮ ĐIỆN TỬ",
  title = "Đăng nhập tài khoản",
  description = "Tiếp tục hành trình khám phá các cung đường độc bản và quản lý vé lữ hành của bạn.",
  quote = "“Hộ chiếu lữ hành dành cho những tâm hồn tìm kiếm sự nguyên bản.”",
  quoteAuthor = "Lưu giữ từng vết mực địa lý, nhịp tàu đêm xuyên Việt và những trạm dừng không hẹn trước trên dặm dài non nước.",
  coordinates = "23°14'N // 105°18'E",
  stationName = "HÀ NỘI (HAN)",
}: AuthLayoutProps) {
  return (
    <main className="min-h-screen bg-[#F5F1E8] text-[#171717]">
      <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
        {/* LEFT — POSTAL ARCHIVE VISUAL */}
        <section className="relative hidden overflow-hidden bg-[#171717] lg:block">
          <img
            src="https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=1800&q=85"
            alt="Di sản bản địa"
            className="absolute inset-0 h-full w-full object-cover opacity-60 filter brightness-90"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/60" />

          <div className="relative z-10 flex h-full flex-col justify-between p-12 text-white">
            {/* TOP BAR */}
            <div className="flex items-center justify-between">
              <Link
                to="/"
                className="group flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-white/70 hover:text-white transition"
              >
                <span>←</span> TRỞ VỀ TRANG CHỦ
              </Link>
              <span className="rounded bg-white/10 px-3 py-1 font-mono text-[9px] uppercase tracking-widest text-white/60">
                DISPATCH #4621V
              </span>
            </div>

            {/* QUOTE CENTER */}
            <div className="max-w-md my-auto">
              <span className="rounded bg-[#C85C3B] px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-white">
                ROUTE ARCHIVAL ISSUE // 04-VN
              </span>

              <h2 className="mt-6 font-serif text-4xl sm:text-5xl leading-tight font-medium text-white">
                {quote}
              </h2>

              <p className="mt-4 text-xs sm:text-sm leading-relaxed text-white/70 font-sans">
                {quoteAuthor}
              </p>

              {/* COORDINATES TILES */}
              <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/20 pt-6 font-mono text-xs">
                <div>
                  <span className="text-[9px] uppercase text-white/40 block">TỌA ĐỘ</span>
                  <span className="font-bold text-white text-[11px]">{coordinates}</span>
                </div>
                <div className="border-x border-white/20 px-3">
                  <span className="text-[9px] uppercase text-white/40 block">TRẠM GỐC</span>
                  <span className="font-bold text-white text-[11px]">{stationName}</span>
                </div>
                <div>
                  <span className="text-[9px] uppercase text-white/40 block">HỒ SƠ KHÁCH</span>
                  <span className="font-bold text-[#7A8B72] text-[11px]">ACTIVE</span>
                </div>
              </div>
            </div>

            {/* FOOTER */}
            <div className="flex items-center justify-between border-t border-white/10 pt-4 font-mono text-[9px] uppercase tracking-wider text-white/40">
              <span>SỔ ĐĂNG KÝ VẬN HÀNH TOÀN PHẦN</span>
              <span>ẤN BẢN ĐỘC QUYỀN VN</span>
            </div>
          </div>
        </section>

        {/* RIGHT — AUTH FORM */}
        <section className="flex min-h-screen flex-col justify-between p-6 sm:p-12 lg:p-16">
          {/* TOP LOGO */}
          <div className="flex items-start justify-between">
            <Link to="/" className="flex items-center gap-2">
              <span className="rounded bg-[#C85C3B] px-2 py-1 font-mono text-xs font-bold text-white">
                R
              </span>
              <div>
                <span className="font-serif text-xl font-bold tracking-tight text-[#171717]">
                  ROUTE
                </span>
                <span className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/40 block">
                  PASSPORT ARCHIVE // VIỆT NAM
                </span>
              </div>
            </Link>

            {/* STAMP EMBLEM */}
            <div className="rotate-3 border border-dashed border-[#B33A32]/40 bg-[#F4D8D3]/30 px-3 py-1 text-center font-mono text-[8px] uppercase tracking-wider text-[#B33A32]">
              CỤC HẢI TRÌNH ROUTE
              <br />
              SỐ LỆNH 8821
            </div>
          </div>

          {/* MAIN CHILDREN FORM WRAPPER */}
          <div className="my-auto mx-auto w-full max-w-md py-8">
            <div className="mb-6">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                {eyebrow}
              </p>
              <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-[#171717]">
                {title}
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#171717]/60">
                {description}
              </p>
            </div>

            {children}
          </div>

          {/* FOOTER TERMS */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#171717]/10 pt-6 font-mono text-[9px] text-[#171717]/50">
            <div className="flex items-center gap-4">
              <Link to="/terms" className="hover:underline">
                ĐIỀU KHOẢN DỊCH VỤ
              </Link>
              <span>·</span>
              <Link to="/privacy" className="hover:underline">
                CHÍNH SÁCH BẢO MẬT
              </Link>
              <span>·</span>
              <span className="text-[#171717]/70 font-semibold">HỖ TRỢ 24/7</span>
            </div>
            <span>ROUTE PASSPORT // VER 2.4</span>
          </div>
        </section>
      </div>
    </main>
  );
}