import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { paymentsApi } from "../../lib/api";
import { formatVndLabel } from "../../lib/format";

type Plan = {
  price: number;
  label: string;
  tripsPerMonth?: number;
  features?: string[];
};

export default function PricingPage() {
  const [plans, setPlans] = useState<Array<[string, Plan]>>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState("");

  useEffect(() => {
    paymentsApi.plans()
      .then(({ plans: data }) => {
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Dữ liệu gói dịch vụ không hợp lệ.");
        }
        setPlans(Object.entries(data as Record<string, Plan>));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Không thể tải gói dịch vụ."));
  }, []);

  const choose = async (planId: string) => {
    setError("");
    setLoading(planId);
    try {
      const { redirectUrl } = await paymentsApi.create(planId);
      if (redirectUrl) window.location.assign(redirectUrl);
      else setError("Không nhận được liên kết thanh toán.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo thanh toán.");
    } finally {
      setLoading("");
    }
  };

  return (
    <main className="min-h-[60vh] bg-[#F5F1E8] px-6 py-14 text-[#171717] lg:px-10">
      <div className="mx-auto max-w-7xl">
        <header className="border-b border-[#171717]/15 pb-8">
          <p className="font-mono text-[10px] uppercase tracking-[.2em] text-[#C85C3B]">ROUTE / dịch vụ</p>
          <h1 className="mt-3 font-serif text-5xl font-semibold">Gói dịch vụ</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-[#171717]/65">Thông tin giá và giới hạn sử dụng được tải từ dịch vụ thanh toán.</p>
        </header>

        {error && <p role="alert" className="mt-6 border border-[#B33A32]/30 bg-[#B33A32]/10 p-4 text-sm text-[#B33A32]">{error}</p>}
        {!plans.length && !error && <p className="py-12 text-center text-sm text-[#171717]/55">Đang tải gói dịch vụ…</p>}
        {error && !plans.length && <p className="py-8 text-center text-sm text-[#171717]/55">Chưa thể hiển thị gói dịch vụ.</p>}

        {!!plans.length && (
          <section className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {plans.map(([id, plan]) => (
              <article key={id} className="flex flex-col border border-[#171717]/15 bg-white p-7 shadow-[3px_3px_0px_#171717]">
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#C85C3B]">{id}</p>
                <h2 className="mt-3 font-serif text-3xl font-semibold">{plan.label}</h2>
                <p className="mt-6 font-mono text-3xl font-bold">{formatVndLabel(plan.price)}</p>
                {typeof plan.tripsPerMonth === "number" && (
                  <p className="mt-3 text-sm text-[#171717]/65">
                    {plan.tripsPerMonth < 0 ? "Không giới hạn hành trình mỗi tháng" : `${plan.tripsPerMonth} hành trình mỗi tháng`}
                  </p>
                )}
                {plan.features?.length ? (
                  <ul className="mt-6 space-y-2 border-t border-[#171717]/10 pt-5 text-sm text-[#171717]/70">
                    {plan.features.map((feature) => <li key={feature}>— {feature}</li>)}
                  </ul>
                ) : null}
                <button type="button" onClick={() => void choose(id)} disabled={loading === id} className="route-btn route-btn-accent mt-auto w-full py-3 text-xs font-bold disabled:opacity-50">
                  {loading === id ? "Đang xử lý…" : "Chọn gói"}
                </button>
              </article>
            ))}
          </section>
        )}

        <p className="mt-8 text-sm text-[#171717]/60">Cần tạo tài khoản trước khi mua gói? <Link to="/register" className="underline underline-offset-4">Đăng ký</Link></p>
      </div>
    </main>
  );
}
