import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authApi } from "../../lib/api";
import { useAuth } from "../../store/auth";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const setSession = useAuth((state) => state.setSession);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const { user, accessToken } = await authApi.login(email, password, rememberMe);
      setSession(
        {
          id: user._id,
          name: user.name,
          email: user.email,
          avatarUrl: user.avatarUrl,
          role: user.role,
          emailVerified: user.emailVerified,
        },
        accessToken,
        rememberMe
      );
      navigate(
        user.role === "admin" ? "/admin" : user.role === "guide" ? "/guide" : "/trips/mine",
        { replace: true }
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Thông tin đăng nhập không chính xác. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F1EA] p-4 sm:p-6 lg:p-10 font-sans">
      {/* KHUNG GỌN GÀNG TẬP TRUNG TẠI TRUNG TÂM (MAX-W-5XL HOẶC 1040PX) */}
      <div className="flex w-full max-w-5xl overflow-hidden border border-[#171717]/15 bg-white shadow-[0_20px_50px_rgba(23,23,23,0.12),3px_3px_0px_#171717]">
        {/* CỘT TRÁI: POSTAL ARCHIVE VISUAL (45%) */}
        <div className="relative hidden w-[45%] flex-col justify-between overflow-hidden bg-[#1C1A17] p-8 text-white lg:flex xl:p-10">
          {/* Background Image */}
          <img
            src="https://images.unsplash.com/photo-1528181304800-259b08848526?auto=format&fit=crop&w=1600&q=85"
            alt="Hà Giang"
            className="absolute inset-0 h-full w-full object-cover opacity-45 mix-blend-luminosity filter contrast-125"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141210] via-black/40 to-black/60" />

          {/* Top bar */}
          <div className="relative z-10 flex items-center justify-between text-xs">
            <Link
              to="/"
              className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-white/80 hover:text-white transition"
            >
              <span>←</span> TRANG CHỦ
            </Link>
            <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-white/70 backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C85C3B]" />
              <span>DISPATCH #4621V</span>
            </div>
          </div>

          {/* Center Editorial Quote */}
          <div className="relative z-10 my-auto py-6">
            <span className="inline-block bg-[#A83822] px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-white">
              ROUTE ARCHIVAL ISSUE // 04-VN
            </span>

            <h2 className="mt-4 font-serif text-3xl xl:text-4xl font-medium leading-[1.2] text-white">
              “Hộ chiếu lữ hành dành cho những tâm hồn tìm kiếm sự nguyên bản.”
            </h2>

            <p className="mt-3 text-xs leading-relaxed text-white/70 font-sans font-light">
              Lưu giữ từng vết mực địa lý, nhịp tàu đêm xuyên Việt và những trạm dừng không hẹn trước trên dặm dài non nước.
            </p>

            {/* 3 Metric boxes */}
            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/20 pt-4 font-mono">
              <div className="bg-white/5 p-2 backdrop-blur-sm border border-white/10">
                <span className="text-[8px] uppercase tracking-wider text-white/50 block">TỌA ĐỘ</span>
                <span className="font-bold text-white text-[11px] mt-0.5 block leading-tight">23°14'N</span>
                <span className="font-bold text-white text-[11px] block leading-tight">105°18'E</span>
              </div>
              <div className="bg-white/5 p-2 backdrop-blur-sm border border-white/10">
                <span className="text-[8px] uppercase tracking-wider text-white/50 block">TRẠM GỐC</span>
                <span className="font-bold text-white text-[11px] mt-0.5 block leading-tight">HÀ NỘI</span>
                <span className="font-bold text-white text-[11px] block leading-tight">(HAN)</span>
              </div>
              <div className="bg-white/5 p-2 backdrop-blur-sm border border-white/10">
                <span className="text-[8px] uppercase tracking-wider text-white/50 block">HỒ SƠ KHÁCH</span>
                <span className="font-bold text-[#8FA584] text-[11px] mt-1 block">ACTIVE</span>
              </div>
            </div>
          </div>

          {/* Bottom strip */}
          <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[9px] uppercase tracking-wider text-white/40">
            <span>SỔ ĐĂNG KÝ VẬN HÀNH</span>
            <span>BẢN ĐỘC QUYỀN VN</span>
          </div>
        </div>

        {/* CỘT PHẢI: FORM GỌN GÀNG (55%) */}
        <div className="relative flex w-full flex-col justify-between p-6 sm:p-8 lg:w-[55%] xl:p-10">
          {/* Top Header: Logo & Vintage Stamp */}
          <div className="flex items-start justify-between">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center bg-[#8B2E1D] font-serif text-sm font-bold text-white shadow-sm">
                R
              </span>
              <div>
                <span className="font-serif text-lg font-bold tracking-tight text-[#171717] block leading-none">
                  ROUTE
                </span>
                <span className="font-mono text-[8px] uppercase tracking-[0.2em] text-[#171717]/45 mt-0.5 block">
                  PASSPORT ARCHIVE // VIỆT NAM
                </span>
              </div>
            </Link>

            {/* Tem dán nghiêng bên góc phải */}
            <div className="rotate-2 border border-dashed border-[#B33A32]/40 bg-[#FBF7F2] p-1.5 px-3 text-center font-mono text-[8px] uppercase tracking-wider text-[#A83822]">
              CỤC HẢI TRÌNH ROUTE
              <br />
              <span className="text-[7px] text-[#171717]/40">SỐ LỆNH 8821</span>
            </div>
          </div>

          {/* Form nội dung */}
          <div className="my-auto py-4">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#A83822]">
              • XÁC THỰC LỮ HÀNH // BẢN LƯU TRỮ ĐIỆN TỬ
            </p>
            <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
              Đăng nhập tài khoản
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#171717]/60">
              Tiếp tục hành trình khám phá các cung đường độc bản và quản lý vé lữ hành của bạn.
            </p>

            {/* Form Card nền #F9F8F6 */}
            <div className="mt-5 bg-[#F9F8F6] p-5 sm:p-6 border border-[#171717]/5 shadow-sm">
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {/* Field 1: Email */}
                <div>
                  <div className="flex justify-between font-mono text-[9px] uppercase tracking-wider text-[#171717]/55 mb-1">
                    <span>EMAIL HOẶC MÃ ĐỊNH DANH DU KHÁCH</span>
                    <span className="text-[#A83822] font-semibold">BẮT BUỘC</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-[#171717]/40">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vidu@route.vn hoặc VN-889021"
                      className="w-full border border-[#171717]/15 bg-white py-2 pl-8 pr-3 text-xs text-[#171717] placeholder-[#171717]/35 outline-none transition focus:border-[#A83822]"
                    />
                  </div>
                </div>

                {/* Field 2: Password */}
                <div>
                  <div className="flex justify-between font-mono text-[9px] uppercase tracking-wider text-[#171717]/55 mb-1">
                    <span>MẬT MÃ THẺ THÔNG HÀNH</span>
                    <Link
                      to="/forgot-password"
                      className="text-[#A83822] font-semibold hover:underline"
                    >
                      Quên mật khẩu?
                    </Link>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-[#171717]/40">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full border border-[#171717]/15 bg-white py-2 pl-8 pr-8 font-mono text-xs text-[#171717] placeholder-[#171717]/35 outline-none transition focus:border-[#A83822]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2 text-[#171717]/40 hover:text-[#171717]"
                    >
                      {showPassword ? (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                      )}
                    </button>
                  </div>
                </div>

                {/* Remember Me */}
                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#A83822]"
                    />
                    <span className="text-[11px] text-[#171717]/70 font-sans">
                      Ghi nhớ trên thiết bị này
                    </span>
                  </label>
                  <span className="font-mono text-[9px] text-[#54724A] font-semibold">
                    • SSL 256-BIT
                  </span>
                </div>

                {error && (
                  <div className="border border-[#B33A32]/30 bg-[#F4D8D3]/40 p-2 text-xs text-[#7A211B]">
                    ! {error}
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#A83822] py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-white shadow-sm transition hover:bg-[#8F2F1B] active:translate-y-0.5 disabled:opacity-50"
                >
                  {submitting ? "ĐANG XÁC THỰC..." : "ĐĂNG NHẬP VÀO ROUTE →"}
                </button>

                {/* Hoặc tiếp tục với */}
                <div className="relative my-3 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#171717]/10" />
                  </div>
                  <span className="relative bg-[#F9F8F6] px-2 font-mono text-[9px] uppercase tracking-wider text-[#171717]/45">
                    HOẶC TIẾP TỤC VỚI
                  </span>
                </div>

                {/* Google / VNeID buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    className="flex items-center justify-center gap-1.5 border border-[#171717]/15 bg-white py-1.5 text-[11px] font-sans font-medium text-[#171717]/80 hover:bg-[#F5F1E8] transition"
                  >
                    <span className="font-bold text-[#EA4335]">G</span>
                    <span>Tài khoản Google</span>
                  </button>
                  <button
                    type="button"
                    className="flex items-center justify-center gap-1.5 border border-[#171717]/15 bg-white py-1.5 text-[11px] font-sans font-medium text-[#171717]/80 hover:bg-[#F5F1E8] transition"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-[#A83822]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                    <span>Định danh VNeID</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Bottom link to Register */}
            <p className="mt-4 text-center text-xs text-[#171717]/60">
              Chưa có tài khoản lữ hành?{" "}
              <Link to="/register" className="font-semibold text-[#A83822] hover:underline">
                Đăng ký hành trình mới →
              </Link>
            </p>
          </div>

          {/* Bottom links */}
          <div className="flex items-center justify-center gap-3 text-center font-mono text-[9px] uppercase tracking-wider text-[#171717]/45 pt-2 border-t border-[#171717]/10">
            <Link to="/terms" className="hover:underline">
              ĐIỀU KHOẢN
            </Link>
            <span>•</span>
            <Link to="/privacy" className="hover:underline">
              BẢO MẬT
            </Link>
            <span>•</span>
            <span>HỖ TRỢ 24/7</span>
          </div>
        </div>
      </div>
    </div>
  );
}