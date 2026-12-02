import { FormEvent, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { destinationsApi, tripsApi } from "../../lib/api";
import { useAuth } from "../../store/auth";

type Destination = { _id: string; slug: string; name: string };

export default function NewTripPage() {
  const user = useAuth((state) => state.user);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [destinationId, setDestinationId] = useState("");
  const [budget, setBudget] = useState(searchParams.get("budgetVnd") || "");
  const [numDays, setNumDays] = useState(Number(searchParams.get("numDays")) || 1);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    destinationsApi
      .list()
      .then(({ destinations }) => {
        const data = destinations as Destination[];
        setDestinations(data);
        const querySlug = searchParams.get("destinationSlug");
        if (querySlug) {
          const match = data.find((d) => d.slug === querySlug);
          if (match) setDestinationId(match._id);
          else if (data.length > 0) setDestinationId(data[0]._id);
        } else if (data.length > 0) {
          setDestinationId(data[0]._id);
        }
      })
      .catch((err) => setError(err.message));
  }, [searchParams]);

  if (!user) {
    return (
      <section className="bg-[#F5F1E8] px-6 py-28 text-center text-[#171717]">
        <span className="font-mono text-xs uppercase tracking-widest text-[#C85C3B]">YÊU CẦU ĐĂNG NHẬP</span>
        <h1 className="mt-3 font-serif text-5xl font-semibold">Bạn cần đăng nhập để tạo hành trình.</h1>
        <p className="mt-4 text-[#171717]/70">Lưu trữ kế hoạch vào sổ tay Travel Pass cá nhân của bạn.</p>
        <Link to="/login" className="route-btn route-btn-accent mt-8 px-6 py-3.5 font-mono text-xs uppercase">
          Đăng nhập ngay →
        </Link>
      </section>
    );
  }

  const amount = Number(budget || 0);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!destinationId) return setError("Vui lòng chọn điểm đến.");
    if (amount < 100000) return setError("Ngân sách tối thiểu là 100.000 ₫.");

    setSubmitting(true);
    try {
      const { trip } = (await tripsApi.create({
        destinationId,
        budget: amount,
        numDays,
        startDate: new Date().toISOString().slice(0, 10),
      })) as { trip: { _id: string } };
      navigate(`/trips/${trip._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo hành trình.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F5F1E8] text-[#171717]">
      {/* 1. HEADER */}
      <section className="border-b border-[#171717]/15 px-6 pb-12 pt-10 lg:px-10 lg:pb-16 lg:pt-14">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/15 pb-4 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#C85C3B]" />
              KHỞI TẠO HÀNH TRÌNH
            </div>
            <div className="border border-[#171717]/20 bg-white/70 px-3 py-1 text-[#171717]/70">
              BẢO CHỨNG THỰC ĐỊA ROUTE
            </div>
          </div>

          <div className="mt-8">
            <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
              Lên kế hoạch một chuyến đi thực tế & đúng ngân sách.
            </h1>
            <p className="mt-4 max-w-2xl text-base text-[#171717]/75">
              Không rập khuôn mẫu. Hãy chọn điểm đến, ngân sách thực và thời lượng dự tính để ROUTE gợi ý một bảng lộ trình thực địa.
            </p>
          </div>

        </div>
      </section>

      {/* 2. FORM BODY */}
      <section className="px-6 py-12 lg:px-10 lg:py-16">
        <form onSubmit={submit} className="mx-auto max-w-4xl space-y-10">
          
          {/* MỤC 01: ĐIỂM ĐẾN */}
          <div className="border border-[#171717]/20 bg-white p-6 shadow-[3px_3px_0px_#171717] sm:p-8">
            <div className="flex items-center justify-between border-b border-dashed border-[#171717]/15 pb-4">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                01 // ĐIỂM ĐẾN & VÙNG KHẢO SÁT
              </span>
              <span className="font-mono text-[10px] text-[#B33A32] uppercase">BẮT BUỘC</span>
            </div>

            <div className="mt-6">
              <select
                required
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className="route-select w-full border border-[#171717]/30 bg-[#F5F1E8] p-4 font-serif text-lg text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
              >
                <option value="">Chọn điểm đến trên bản đồ</option>
                {destinations.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>

            </div>
          </div>

          {/* MỤC 02: NGÂN SÁCH DỰ KIẾN */}
          <div className="border border-[#171717]/20 bg-white p-6 shadow-[3px_3px_0px_#171717] sm:p-8">
            <div className="flex items-center justify-between border-b border-dashed border-[#171717]/15 pb-4">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                02 // NGÂN SÁCH DỰ KIẾN (VND)
              </span>
              <span className="font-mono text-[10px] text-[#171717]/50 uppercase">TỐI THIỂU: 100.000 đ</span>
            </div>

            <div className="mt-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-baseline">
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#171717]/50 block">HẠN MỨC DỰ TOÁN TOÀN ĐOÀN</span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-4xl font-bold text-[#C85C3B] sm:text-5xl">
                      {amount.toLocaleString("vi-VN")}
                    </span>
                    <span className="font-mono text-lg text-[#171717]/60">₫</span>
                  </div>
                </div>

              </div>

              {/* Slider */}
              <input
                type="range"
                min="500000"
                max="30000000"
                step="500000"
                value={amount}
                onChange={(e) => setBudget(e.target.value)}
                className="mt-6 w-full accent-[#C85C3B]"
              />

            </div>
          </div>

          {/* MỤC 03: THỜI LƯỢNG HÀNH TRÌNH */}
          <div className="border border-[#171717]/20 bg-white p-6 shadow-[3px_3px_0px_#171717] sm:p-8">
            <div className="flex items-center justify-between border-b border-dashed border-[#171717]/15 pb-4">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                03 // THỜI LƯỢNG HÀNH TRÌNH
              </span>
              <span className="font-mono text-[10px] text-[#171717]/50 uppercase">1 - 30 NGÀY KHẢO SÁT</span>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-6">
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "2 Ngày 1 Đêm", d: 2 },
                  { label: "3 Ngày 2 Đêm", d: 3 },
                  { label: "4 Ngày 3 Đêm", d: 4 },
                ].map((item) => (
                  <button
                    key={item.d}
                    type="button"
                    onClick={() => setNumDays(item.d)}
                    className={`border px-4 py-2.5 font-mono text-xs font-semibold uppercase ${
                      numDays === item.d
                        ? "border-[#171717] bg-[#171717] text-white"
                        : "border-[#171717]/15 bg-[#F5F1E8] hover:border-[#171717]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Counter */}
              <div className="flex items-center gap-3 border border-[#171717]/20 bg-[#F5F1E8] px-3 py-1">
                <button
                  type="button"
                  onClick={() => setNumDays(Math.max(1, numDays - 1))}
                  className="font-mono text-lg font-bold hover:text-[#C85C3B]"
                >
                  −
                </button>
                <span className="font-mono text-base font-bold px-2">{String(numDays).padStart(2, "0")} NGÀY</span>
                <button
                  type="button"
                  onClick={() => setNumDays(Math.min(30, numDays + 1))}
                  className="font-mono text-lg font-bold hover:text-[#C85C3B]"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="border border-[#B33A32] bg-[#FFDAD6] p-4 font-mono text-xs text-[#B33A32]">
              {error}
            </div>
          )}

          {/* BOTTOM ACTIONS */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#171717]/20 pt-6">
            <Link
              to="/trips/public"
              className="font-mono text-xs text-[#171717]/60 underline underline-offset-4 hover:text-black"
            >
              ← Hủy & Xem hành trình cộng đồng
            </Link>

            <button
              type="submit"
              disabled={submitting}
              className="route-btn route-btn-accent px-8 py-4 font-mono text-xs font-bold uppercase tracking-widest shadow-[4px_4px_0px_#171717] disabled:opacity-50"
            >
              {submitting ? "ĐANG KHỞI TẠO..." : "KHỞI TẠO PHIẾU HÀNH TRÌNH →"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
