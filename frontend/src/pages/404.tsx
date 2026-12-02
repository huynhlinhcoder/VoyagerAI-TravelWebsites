import { Link, useNavigate } from "react-router-dom";
import { ROUTER } from "../routes/paths";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <section className="relative isolate overflow-hidden px-6 py-20 lg:px-10 lg:py-28">
      <div className="absolute inset-0 -z-10 opacity-45 [background-image:linear-gradient(rgba(23,23,23,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(23,23,23,.08)_1px,transparent_1px)] [background-size:32px_32px]" />
      <div className="absolute -left-24 top-16 -z-10 h-72 w-72 rounded-full border border-[#C85C3B]/25" />
      <div className="absolute -right-16 bottom-10 -z-10 h-64 w-64 rounded-full border border-[#7A8B72]/30" />

      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1fr_.75fr]">
        <div>
          <p className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[.2em] text-[#C85C3B]"><span className="h-px w-8 bg-[#C85C3B]" />Route not found</p>
          <p className="mt-8 font-mono text-8xl font-medium leading-none tracking-[-.1em] text-[#171717] sm:text-9xl">404</p>
          <h1 className="mt-5 max-w-xl font-serif text-5xl leading-[.95] tracking-[-.05em] sm:text-6xl">Bạn vừa rẽ sang một <i>lối không có trên bản đồ.</i></h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-[#171717]/60">Con đường này chưa tồn tại, hoặc đã được đổi hướng. Hãy quay lại điểm xuất phát và tiếp tục lên kế hoạch cho chuyến đi của bạn.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to={ROUTER.USER.home} className="inline-flex items-center gap-3 bg-[#171717] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#C85C3B]">Về trang chủ <span>→</span></Link>
            <Link to={ROUTER.USER.destinations} className="inline-flex items-center gap-3 border border-[#171717]/20 px-5 py-3.5 text-sm font-medium transition hover:border-[#171717]">Khám phá điểm đến</Link>
            <button type="button" onClick={() => navigate(-1)} className="px-3 py-3.5 text-sm text-[#171717]/65 underline underline-offset-4 transition hover:text-[#171717]">Quay lại</button>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm rotate-[2deg] bg-white p-6 shadow-[0_24px_60px_rgba(23,23,23,.12)] sm:p-8">
          <div className="flex items-start justify-between border-b border-dashed border-[#171717]/20 pb-6"><div><p className="font-mono text-[9px] uppercase tracking-[.2em] text-[#171717]/45">Lost route pass</p><p className="mt-2 font-serif text-3xl">No destination.</p></div><span className="flex h-11 w-11 items-center justify-center rounded-full border border-[#171717]/15 font-mono text-xs">404</span></div>
          <div className="relative mx-auto mt-8 grid h-48 w-48 place-items-center rounded-full border border-[#171717]/15 bg-[#F5F1E8]">
            <span className="absolute h-px w-full rotate-45 bg-[#C85C3B]/40" />
            <span className="absolute h-px w-full -rotate-45 bg-[#C85C3B]/40" />
            <span className="absolute h-full w-px rotate-45 bg-[#7A8B72]/30" />
            <span className="absolute left-1/2 top-4 -translate-x-1/2 font-mono text-[10px] text-[#171717]/50">N</span>
            <span className="absolute bottom-4 left-1/2 -translate-x-1/2 font-mono text-[10px] text-[#171717]/50">S</span>
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#171717]/50">W</span>
            <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#171717]/50">E</span>
            <span className="relative z-10 h-0 w-0 border-x-[22px] border-b-[56px] border-x-transparent border-b-[#C85C3B]" />
          </div>
          <div className="mt-8 flex items-center justify-between border-t border-dashed border-[#171717]/20 pt-5 font-mono text-[9px] uppercase tracking-widest text-[#171717]/45"><span>Route / missing</span><span>Find your way</span></div>
        </div>
      </div>
    </section>
  );
}
