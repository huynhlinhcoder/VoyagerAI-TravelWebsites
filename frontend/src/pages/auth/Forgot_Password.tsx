import { useState } from "react";
import { Link } from "react-router-dom";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitted(true);
    }, 1000);
  };

  return (
    <main className="min-h-screen bg-[#F5F1E8] text-[#171717]">
      <div className="grid min-h-screen lg:grid-cols-[0.9fr_1.1fr]">
        {/* LEFT — POSTAL MOUNTAIN VISUAL */}
        <section className="relative hidden overflow-hidden bg-[#171717] lg:block">
          <img
            src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1800&q=85"
            alt="Đèo mờ sương"
            className="absolute inset-0 h-full w-full object-cover opacity-60 filter brightness-90"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/60" />

          <div className="relative z-10 flex h-full flex-col justify-between p-12 text-white">
            <div className="flex items-center justify-between">
              <span className="rounded bg-white/10 px-3 py-1 font-mono text-[9px] uppercase tracking-widest text-white/70">
                DISPATCH NO. 048-VN
              </span>
            </div>

            {/* EMBLEM STAMP */}
            <div className="my-auto max-w-md">
              <div className="mx-auto mb-8 flex h-32 w-32 items-center justify-center rounded-full border border-dashed border-white/30 text-center font-mono text-[9px] uppercase tracking-wider text-white/50">
                ARCHIVAL BUREAU
                <br />
                LOST PASSPORT RESCUE
              </div>

              <span className="rounded bg-[#C85C3B] px-2.5 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-white">
                TÁI HÀNH TRÌNH // ARCHIVE PASS
              </span>

              <h2 className="mt-6 font-serif text-4xl leading-tight font-medium text-white">
                “Tìm lại dấu vết hành trình của bạn.”
              </h2>

              <p className="mt-4 text-xs sm:text-sm leading-relaxed text-white/70 font-sans">
                Hồ sơ lữ hành miền di sản Đông Dương. Mỗi chặng đường đã qua đều được ghi nhận vĩnh viễn trên hải đồ hệ thống.
              </p>

              <div className="mt-8 flex justify-between border-t border-white/20 pt-4 font-mono text-xs text-white/50">
                <span>TỌA ĐỘ: 22°01'40"N 105°31'08"E</span>
                <span>TẬP TIN: SEC-1972</span>
              </div>
            </div>

            <div className="border-t border-white/10 pt-4 font-mono text-[9px] uppercase text-white/40">
              TRẠM ĐIỀU VẬN QUỐC TẾ // VIỆT NAM SECTOR
            </div>
          </div>
        </section>

        {/* RIGHT — RECOVERY FORM */}
        <section className="flex min-h-screen flex-col justify-between p-6 sm:p-12 lg:p-16">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <span className="rounded bg-[#C85C3B] px-2 py-1 font-mono text-xs font-bold text-white">
                R
              </span>
              <span className="font-serif text-xl font-bold tracking-tight text-[#171717]">
                ROUTE
              </span>
            </Link>
            <span className="font-mono text-[9px] text-[#171717]/50">
              SEC_ID: REC-2026-X9
            </span>
          </div>

          <div className="my-auto mx-auto w-full max-w-md py-8">
            <div className="mb-6">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                KHÔI PHỤC QUYỀN TRUY CẬP // SECURITY RECOVERY
              </p>
              <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-[#171717]">
                Quên mật khẩu?
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#171717]/60">
                Nhập email đã đăng ký tài khoản ROUTE. Chúng tôi sẽ gửi mã bảo mật khôi phục hành trình trong 60 giây.
              </p>
            </div>

            <div className="border border-[#171717]/15 bg-white p-6 sm:p-8 shadow-[3px_3px_0px_#171717]">
              {!submitted ? (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <div className="flex justify-between font-mono text-[10px] uppercase text-[#171717]/60 mb-1">
                      <span>ĐỊA CHỈ EMAIL ĐÃ ĐĂNG KÝ</span>
                      <span className="text-[#54724A] font-bold">VERIFIED</span>
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-[#171717]/40">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="2" y="4" width="20" height="16" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </svg>
                      </span>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tenban@email.com"
                        className="w-full border border-[#171717]/20 bg-[#F5F1E8]/40 p-2.5 pl-9 text-xs sm:text-sm outline-none focus:border-[#C85C3B] focus:bg-white"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="route-btn route-btn-accent w-full py-3 text-xs font-bold shadow-sm uppercase tracking-wider flex items-center justify-center gap-2"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="22" y1="2" x2="11" y2="13" />
                      <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                    <span>{isSubmitting ? "ĐANG GỬI TÍN HIỆU..." : "GỬI ĐƯỜNG DẪN KHÔI PHỤC →"}</span>
                  </button>
                </form>
              ) : (
                <div className="text-center py-4 space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#54724A] bg-[#DDE8D8] text-[#54724A] shadow-[2px_2px_0px_#54724A]">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#171717]">
                    Tín hiệu đã được gửi!
                  </h3>
                  <p className="text-xs text-[#171717]/70 leading-relaxed">
                    Đã chuyển mã xác thực đến hòm thư <strong>{email}</strong>. Vui lòng kiểm tra hộp thư đến hoặc mục thư rác.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="route-btn route-btn-ghost text-xs py-2 px-4 mt-2"
                  >
                    Gửi lại tín hiệu khác
                  </button>
                </div>
              )}

              {/* 3 STEPS INSTRUCTIONS */}
              <div className="mt-8 border-t border-[#171717]/10 pt-5">
                <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-[#C85C3B] font-bold mb-3">
                  <span>HƯỚNG DẪN CÁC BƯỚC TIẾP THEO</span>
                  <span>3 BƯỚC</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10px] font-mono border border-[#171717]/10 bg-[#F5F1E8]/50 p-2.5">
                  <div>
                    <span className="font-bold text-[#171717] block">01 // MỞ THƯ</span>
                    <span className="text-[#171717]/60">Tìm thư từ ROUTE Archive.</span>
                  </div>
                  <div className="border-x border-[#171717]/10 px-2">
                    <span className="font-bold text-[#171717] block">02 // XÁC NHẬN</span>
                    <span className="text-[#171717]/60">Nhấp vào liên kết mã hóa.</span>
                  </div>
                  <div>
                    <span className="font-bold text-[#171717] block">03 // ĐẶT LẠI</span>
                    <span className="text-[#171717]/60">Tạo mật khẩu mới và đi tiếp.</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECURITY ADVISORY */}
            <div className="mt-5 border border-[#171717]/10 bg-[#E9E2D4] p-3.5 text-xs text-[#171717]/70 flex items-start gap-2.5">
              <span>ℹ️</span>
              <p className="text-[11px] leading-relaxed">
                <strong>Lưu ý bảo mật:</strong> Nếu không tìm thấy thư, vui lòng kiểm tra hộp thư rác (Spam) hoặc liên hệ Tổng đài khẩn cấp (+84 901 888 ROUTE).
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#171717]/10 pt-6 font-mono text-xs">
            <Link to="/login" className="font-bold text-[#C85C3B] hover:underline">
              ← Quay lại Đăng nhập
            </Link>
            <span className="text-[10px] text-[#171717]/50">PASSPORT OPS · VER 2.4</span>
          </div>
        </section>
      </div>
    </main>
  );
}