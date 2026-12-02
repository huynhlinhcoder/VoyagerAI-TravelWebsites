import { useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { authApi } from "../../lib/api";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountType, setAccountType] = useState<"user" | "guide">("user");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const passwordStrength = useMemo(() => {
    if (!password) return { label: "Chưa nhập", width: "0%", color: "bg-transparent" };
    let score = 0;
    if (password.length >= 6) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;

    if (score <= 1) return { label: "Yếu", width: "25%", color: "bg-[#B33A32]" };
    if (score === 2) return { label: "Trung bình", width: "50%", color: "bg-[#E6AD93]" };
    if (score === 3) return { label: "Tốt", width: "75%", color: "bg-[#C85C3B]" };
    return { label: "Rất mạnh", width: "100%", color: "bg-[#54724A]" };
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!termsAccepted) {
      setError("Vui lòng đồng ý với Điều khoản dịch vụ và Chính sách bảo vệ dữ liệu.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Xác nhận khóa bảo mật không khớp.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const { user, accessToken } = await authApi.register(name, email, password, accountType);
      sessionStorage.setItem("route-pending-verification", JSON.stringify({ user, accessToken }));
      navigate("/verify-email");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo tài khoản lúc này.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F1EA] p-4 sm:p-6 lg:p-10 font-sans">
      {/* KHUNG GỌN GÀNG TẬP TRUNG TẠI TRUNG TÂM (MAX-W-5XL HOẶC 1060PX) */}
      <div className="flex w-full max-w-5xl overflow-hidden border border-[#171717]/15 bg-white shadow-[0_20px_50px_rgba(23,23,23,0.12),3px_3px_0px_#171717]">
        {/* CỘT TRÁI: CRAFTSMAN POSTAL ARCHIVE VISUAL (45%) */}
        <div className="relative hidden w-[45%] flex-col justify-between overflow-hidden bg-[#1E1C1A] p-8 text-white lg:flex xl:p-10">
          {/* Background photo of craftsman weaving */}
          <img
            src="https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1600&q=85"
            alt="Người nghệ nhân dệt vải bản xứ"
            className="absolute inset-0 h-full w-full object-cover opacity-45 mix-blend-luminosity filter contrast-125"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141210] via-black/40 to-black/60" />

          {/* Top Header Label */}
          <div className="relative z-10 flex items-center justify-between text-xs">
            <div>
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#C85C3B] font-bold block">
                ■ ROUTE INDEX // FIELD PASS
              </span>
              <span className="font-mono text-[8px] uppercase tracking-widest text-white/50 block mt-0.5">
                SERIES NO. VN-2025/EXPD
              </span>
            </div>

            <div className="border border-[#C85C3B]/60 bg-[#C85C3B]/20 px-2.5 py-0.5 text-center font-mono text-[8px] uppercase tracking-widest text-[#E6AD93]">
              ARCHIVAL DISPATCH
              <br />
              <span className="text-[7px] text-white/60">VALIDATED 2026</span>
            </div>
          </div>

          {/* Center Editorial Quote */}
          <div className="relative z-10 my-auto py-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="h-0.5 w-5 bg-[#C85C3B]" />
              <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#E6AD93]">
                DI SẢN BẢN ĐỊA
              </span>
            </div>

            <h2 className="font-serif text-3xl xl:text-4xl font-medium leading-[1.2] text-white">
              Mỗi bước chân là một bản ghi chép di sản.
            </h2>

            <p className="mt-3 text-xs leading-relaxed text-white/70 font-sans font-light">
              Hành trình vượt khỏi những tấm bản đồ thông thường. Khám phá phong thổ, tôn kính cội nguồn và bảo tồn tri thức địa phương cùng cộng đồng người bản quán.
            </p>

            {/* 3 Metric boxes */}
            <div className="mt-6 grid grid-cols-3 gap-2 border-t border-white/20 pt-4 font-mono">
              <div className="bg-white/5 p-2 backdrop-blur-sm border border-white/10">
                <span className="text-[8px] uppercase tracking-wider text-white/50 block">TỌA ĐỘ</span>
                <span className="font-bold text-white text-[11px] mt-0.5 block leading-tight">63 TỈNH</span>
              </div>
              <div className="bg-white/5 p-2 backdrop-blur-sm border border-white/10">
                <span className="text-[8px] uppercase tracking-wider text-white/50 block">NGƯỜI DẪN BẢN ĐỊA</span>
                <span className="font-bold text-white text-[11px] mt-0.5 block leading-tight">CỘNG ĐỒNG BẢN ĐỊA</span>
              </div>
              <div className="bg-white/5 p-2 backdrop-blur-sm border border-white/10">
                <span className="text-[8px] uppercase tracking-wider text-white/50 block">NGUYÊN TẮC</span>
                <span className="font-bold text-[#E6AD93] text-[11px] mt-0.5 block leading-tight">ZERO FOOTPRINT</span>
              </div>
            </div>
          </div>

          {/* Bottom strip */}
          <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[9px] uppercase tracking-wider text-white/40">
            <span>© ROUTE ARCHIVAL JOURNAL</span>
            <span>TIÊU CHUẨN DI SẢN</span>
          </div>
        </div>

        {/* CỘT PHẢI: FORM ĐĂNG KÝ GỌN GÀNG (55%) */}
        <div className="relative flex w-full flex-col justify-between overflow-y-auto p-6 sm:p-8 lg:w-[55%] xl:p-10">
          <div>
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#A83822]">
              KHỞI TẠO HỒ SƠ LỮ HÀNH // VÉ ĐỊNH DANH 2026
            </p>
            <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#171717]">
              Tạo tài khoản ROUTE
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[#171717]/60">
              Gia nhập cộng đồng người lữ hành tôn trọng văn hóa bản địa và tiếp cận các tuyến hành trình chuyên sâu.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {/* Phân loại hồ sơ (2 Tabs xám) */}
              <div>
                <label className="font-mono text-[8px] font-semibold uppercase tracking-wider text-[#171717]/55 block mb-1">
                  CHỌN TƯ CÁCH THÀNH VIÊN (PHÂN LOẠI HỒ SƠ)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAccountType("user")}
                    className={`p-2.5 text-left border transition ${
                      accountType === "user"
                        ? "border-[#171717] bg-[#F7F5F2] shadow-sm"
                        : "border-[#171717]/10 bg-[#FAF9F7] opacity-70 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-[#A83822] text-xs">⊙</span>
                      <span className="font-sans text-xs font-bold text-[#171717]">
                        DU KHÁCH KHÁM PHÁ
                      </span>
                    </div>
                    <p className="mt-0.5 text-[8.5px] text-[#171717]/60 leading-tight">
                      Lập hành trình cá nhân & lưu nhật ký di sản.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAccountType("guide")}
                    className={`p-2.5 text-left border transition ${
                      accountType === "guide"
                        ? "border-[#171717] bg-[#F7F5F2] shadow-sm"
                        : "border-[#171717]/10 bg-[#FAF9F7] opacity-70 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs">⌂</span>
                      <span className="font-sans text-xs font-bold text-[#171717]">
                        GUIDE BẢN ĐỊA
                      </span>
                    </div>
                    <p className="mt-0.5 text-[8.5px] text-[#171717]/60 leading-tight">
                      Mở tuyến tour, chia sẻ tri thức xứ sở.
                    </p>
                  </button>
                </div>
              </div>

              {/* Field 01: Họ và tên */}
              <div>
                <label className="font-mono text-[8.5px] font-semibold uppercase tracking-wider text-[#171717]/55 block mb-0.5">
                  01. HỌ VÀ TÊN LỮ HÀNH (THEO GIẤY TỜ TÙY THÂN)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nguyễn Hoàng Nam"
                    className="w-full border border-[#171717]/15 bg-[#FAF9F7] py-1.5 px-3 pr-7 text-xs text-[#171717] placeholder-[#171717]/35 outline-none focus:border-[#A83822] focus:bg-white"
                  />
                  <span className="absolute right-2.5 top-2 text-[#171717]/30">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  </span>
                </div>
              </div>

              {/* Field 02 & 03: Email & Phone */}
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label className="font-mono text-[8.5px] font-semibold uppercase tracking-wider text-[#171717]/55 block mb-0.5">
                    02. ĐỊA CHỈ HÒM THƯ (EMAIL ĐỊNH DANH)
                  </label>
                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nam.nguyen@domain.vn"
                      className="w-full border border-[#171717]/15 bg-[#FAF9F7] py-1.5 px-3 pr-7 text-xs text-[#171717] placeholder-[#171717]/35 outline-none focus:border-[#A83822] focus:bg-white"
                    />
                    <span className="absolute right-2.5 top-2 text-xs text-[#171717]/30">@</span>
                  </div>
                </div>

                <div>
                  <label className="font-mono text-[8.5px] font-semibold uppercase tracking-wider text-[#171717]/55 block mb-0.5">
                    03. ĐIỆN THOẠI LIÊN LẠC (+84)
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+84 912 345 678"
                      className="w-full border border-[#171717]/15 bg-[#FAF9F7] py-1.5 px-3 pr-7 text-xs text-[#171717] placeholder-[#171717]/35 outline-none focus:border-[#A83822] focus:bg-white"
                    />
                    <span className="absolute right-2.5 top-2 text-[#171717]/30">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.23h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.82A16 16 0 0 0 16 16.91l1.86-1.86a2 2 0 0 1 2.11-.45c.907.34 1.85.573 2.81.7A2 2 0 0 1 24 17.92z"/></svg>
                    </span>
                  </div>
                </div>
              </div>

              {/* Field 04: Password */}
              <div>
                <div className="flex justify-between font-mono text-[8.5px] uppercase tracking-wider text-[#171717]/55 mb-0.5">
                  <span>04. KHÓA BẢO MẬT (TỐI THIỂU 6 KÝ TỰ)</span>
                  <span className="text-[#A83822] font-semibold">ĐỘ MẠNH: {passwordStrength.label}</span>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full border border-[#171717]/15 bg-[#FAF9F7] py-1.5 px-3 pr-7 font-mono text-xs text-[#171717] placeholder-[#171717]/35 outline-none focus:border-[#A83822] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1.5 text-xs text-[#171717]/40 hover:text-[#171717]"
                  >
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    )}
                  </button>
                </div>

                {/* Strength Meter lines */}
                <div className="mt-1 grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-0.5 rounded-full transition-all duration-300 ${
                        password.length >= step * 2 ? "bg-[#A83822]" : "bg-[#171717]/10"
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Field 05: Confirm Password */}
              <div>
                <label className="font-mono text-[8.5px] font-semibold uppercase tracking-wider text-[#171717]/55 block mb-0.5">
                  05. XÁC NHẬN KHÓA BẢO MẬT
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full border border-[#171717]/15 bg-[#FAF9F7] py-1.5 px-3 pr-7 font-mono text-xs text-[#171717] placeholder-[#171717]/35 outline-none focus:border-[#A83822] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-2.5 top-1.5 text-xs text-[#171717]/40 hover:text-[#171717]"
                  >
                    {showConfirmPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Terms checkbox */}
              <div className="pt-0.5">
                <label className="flex items-start gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 h-3.5 w-3.5 accent-[#A83822]"
                  />
                  <span className="text-[10px] text-[#171717]/70 leading-relaxed font-sans">
                    Đồng ý với{" "}
                    <Link to="/terms" className="text-[#A83822] underline font-medium">
                      Điều khoản
                    </Link>{" "}
                    và{" "}
                    <Link to="/privacy" className="text-[#A83822] underline font-medium">
                      Chính sách bảo vệ dữ liệu
                    </Link>{" "}
                    của ROUTE.
                  </span>
                </label>
              </div>

              {error && (
                <div className="border border-[#B33A32]/30 bg-[#F4D8D3]/40 p-2 text-xs text-[#7A211B]">
                  ! {error}
                </div>
              )}

              {/* Red Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-[#A83822] py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-white shadow-sm transition hover:bg-[#8F2F1B] active:translate-y-0.5 disabled:opacity-50"
              >
                {submitting ? "ĐANG KHỞI TẠO..." : "TẠO TÀI KHOẢN & NHẬN TRAVEL PASS →"}
              </button>
            </form>
          </div>

          {/* Bottom Card: Đã có tài khoản */}
          <div className="mt-4 border border-[#171717]/10 bg-[#FAF9F7] p-2.5 flex items-center justify-between text-xs">
            <span className="font-mono text-[9px] text-[#171717]/60 flex items-center gap-1">
              <span>⊙</span> ĐÃ CÓ TÀI KHOẢN?
            </span>
            <Link
              to="/login"
              className="font-mono text-[10px] font-bold text-[#A83822] hover:underline"
            >
              ĐĂNG NHẬP NGAY ↗
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
