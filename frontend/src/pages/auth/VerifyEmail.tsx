import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../store/auth";

type VerificationState = "loading" | "success" | "error" | "missing";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function VerifyEmailPage() {
  // Bỏ qua lấy token từ fragment hash
  const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
  const [state, setState] = useState<VerificationState>(token ? "loading" : "missing");
  const [message, setMessage] = useState("");
  const navigate = useNavigate();
  const setSession = useAuth((store) => store.setSession);

  useEffect(() => {
    if (!token) return;
    let active = true;

    // Xóa token khỏi URL history để bảo mật
    window.history.replaceState(null, "", window.location.pathname);

    fetch(`${API_URL}/auth/verify-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || "Xác thực thất bại");
        if (active) {
          const pending = sessionStorage.getItem("route-pending-verification");
          if (pending) {
            const { accessToken } = JSON.parse(pending);
            const user = body.user;
            setSession(
              {
                id: user._id,
                name: user.name,
                email: user.email,
                avatarUrl: user.avatarUrl,
                role: user.role,
                emailVerified: true,
              },
              accessToken,
              false
            );
            sessionStorage.removeItem("route-pending-verification");
          }
          setState("success");
          setMessage(body.message || "Xác thực email thành công.");
        }
      })
      .catch((error: Error) => {
        if (active) {
          setState("error");
          setMessage(error.message || "Tem xác nhận này không hợp lệ hoặc đã hết hạn.");
        }
      });

    return () => {
      active = false;
    };
  }, [token, setSession]);

  // Copywriting mang phong cách "Travel / Boarding"
  const content = {
    loading: ["Đang kiểm tra hộ chiếu...", "Vui lòng đợi trong giây lát, hệ thống hải quan đang xác thực thông tin của bạn."],
    success: ["Xác thực thành công.", message || "Hộ chiếu của bạn đã sẵn sàng. Chào mừng gia nhập cộng đồng ROUTE."],
    error: ["Liên kết đã hết hạn.", message],
    missing: ["Không tìm thấy tem xác nhận.", "Vui lòng kiểm tra lại và mở liên kết xác nhận mới nhất trong hòm thư của bạn."],
  }[state];

  // Icon tương ứng cho từng trạng thái
  const StateIcon = () => {
    if (state === "loading") {
      return (
        <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#C85C3B]/10">
          <div className="absolute h-full w-full animate-spin rounded-full border-2 border-transparent border-t-[#C85C3B] opacity-50"></div>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6 text-[#C85C3B] animate-pulse">
            <path d="M3.478 2.404a.75.75 0 00-.926.941l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.404z" />
          </svg>
        </div>
      );
    }
    if (state === "success") {
      return (
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#C85C3B]/10 text-[#C85C3B]">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8">
            <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.5 2.5a.75.75 0 001.137-.089l4.5-6.5z" clipRule="evenodd" />
          </svg>
        </div>
      );
    }
    return (
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#B33A32]/10 text-[#B33A32]">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8">
          <path fillRule="evenodd" d="M9.401 3.003c1.155-2 4.043-2 5.197 0l7.355 12.748c1.154 2-.29 4.5-2.599 4.5H4.645c-2.309 0-3.752-2.5-2.598-4.5L9.4 3.003zM12 8.25a.75.75 0 01.75.75v3.75a.75.75 0 01-1.5 0V9a.75.75 0 01.75-.75zm0 8.25a.75.75 0 100-1.5.75.75 0 000 1.5z" clipRule="evenodd" />
        </svg>
      </div>
    );
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F1E8] px-6 text-[#171717] overflow-hidden relative">
      
      {/* Khối sáng nền (Ambient Light) */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#C85C3B] opacity-[0.03] blur-[80px]"></div>

      <section className="relative z-10 w-full max-w-lg animate-in fade-in slide-in-from-bottom-6 duration-700 ease-out">
        
        {/* Khung form mô phỏng "Boarding Pass" */}
        <div className="relative overflow-hidden border-[1.5px] border-dashed border-[#171717]/15 bg-white p-8 shadow-[0_20px_60px_rgba(23,23,23,.05)] sm:p-12 rounded-2xl">
          
          {/* Cắt góc trang trí */}
          <div className="absolute -left-4 -top-4 h-8 w-8 rounded-full bg-[#F5F1E8] border-r-[1.5px] border-b-[1.5px] border-dashed border-[#171717]/15"></div>
          <div className="absolute -right-4 -bottom-4 h-8 w-8 rounded-full bg-[#F5F1E8] border-l-[1.5px] border-t-[1.5px] border-dashed border-[#171717]/15"></div>
          <div className="absolute -left-4 -bottom-4 h-8 w-8 rounded-full bg-[#F5F1E8] border-r-[1.5px] border-t-[1.5px] border-dashed border-[#171717]/15"></div>
          <div className="absolute -right-4 -top-4 h-8 w-8 rounded-full bg-[#F5F1E8] border-l-[1.5px] border-b-[1.5px] border-dashed border-[#171717]/15"></div>

          {/* Header Card */}
          <div className="flex items-start justify-between border-b border-[#171717]/10 pb-6">
            <Link to="/" className="text-xl font-bold tracking-tight">ROUTE<span className="text-[#C85C3B]">/</span></Link>
            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-[#C85C3B]">Passport Check</p>
          </div>

          {/* Nội dung trạng thái */}
          <div className="mt-10 flex flex-col items-center text-center">
            <StateIcon />
            
            <h1 className="mt-8 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
              {content[0]}
            </h1>
            <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-[#171717]/60">
              {content[1]}
            </p>

            {/* Hành động (Nút bấm hoặc thanh loading) */}
            <div className="mt-10 w-full">
              {state === "loading" ? (
                <div className="relative h-[1.5px] w-full overflow-hidden bg-[#171717]/10">
                  <div className="absolute inset-y-0 w-1/2 bg-[#C85C3B] animate-[slide_1.5s_ease-in-out_infinite]" />
                </div>
              ) : state === "success" ? (
                <button
                  onClick={() => {
                    const role = useAuth.getState().user?.role;
                    navigate(role === "guide" ? "/guide" : role === "admin" ? "/admin" : "/trips/mine");
                  }}
                  className="group relative flex w-full items-center justify-center gap-3 overflow-hidden bg-[#171717] px-6 py-4 font-semibold text-white transition-all duration-300 hover:bg-[#C85C3B] hover:shadow-lg hover:shadow-[#C85C3B]/20"
                >
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em]">Bắt đầu khám phá</span>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 transition-transform duration-500 group-hover:-translate-y-1 group-hover:translate-x-1.5">
                    <path d="M3.478 2.404a.75.75 0 00-.926.941l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.404z" />
                  </svg>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="group flex w-full items-center justify-center gap-3 border border-[#171717]/20 bg-transparent px-6 py-4 font-semibold text-[#171717] transition-all hover:border-[#171717] hover:bg-[#171717]/5"
                >
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em]">Đến trang đăng nhập</span>
                  <span className="text-lg transition-transform duration-300 group-hover:translate-x-1">→</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <style>{`
        @keyframes slide {
          0% { left: -50%; }
          100% { left: 150%; }
        }
      `}</style>
    </main>
  );
}