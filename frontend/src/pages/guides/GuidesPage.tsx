import { useEffect, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import GuideCard from "../../components/ui/GuideCard";
import { guidesApi } from "../../lib/api";

type Guide = {
  _id: string;
  status?: string;
  user?: { name?: string; avatarUrl?: string };
  destinations?: { name?: string }[];
  languages?: string[];
  pricePerDayVnd?: number;
  stats?: { avgRating?: number; reviewCount?: number };
};

export default function GuidesPage() {
  const [items, setItems] = useState<Guide[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    guidesApi
      .list()
      .then(({ guides }) => {
        if (active) setItems(guides as Guide[]);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Không thể tải danh sách hướng dẫn viên.");
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHeader
        eyebrow="HƯỚNG DẪN VIÊN // TRI THỨC BẢN ĐỊA"
        title={<>Gặp người <i className="text-[#C85C3B]">thạo đường.</i></>}
        description="Hướng dẫn viên địa phương cho những trải nghiệm không có trên bản đồ du lịch thông thường."
      />
      <section className="min-h-[60vh] bg-[#F5F1E8] px-6 py-14 sm:px-10">
        <div className="mx-auto max-w-7xl">
          {error ? (
            <div
              role="alert"
              className="border border-[#B33A32]/20 bg-white px-6 py-12 text-center text-sm text-[#B33A32]"
            >
              {error}
            </div>
          ) : null}

          {isLoading && !error ? (
            <div
              aria-label="Đang tải danh sách hướng dẫn viên"
              className="grid gap-5 lg:grid-cols-2"
            >
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="grid min-h-56 animate-pulse overflow-hidden border border-[#171717]/15 bg-white md:grid-cols-[180px_1fr]"
                >
                  <div className="min-h-56 bg-[#171717]/10" />
                  <div className="flex flex-col justify-between gap-4 p-5">
                    <div>
                      <div className="h-3 w-1/3 bg-[#171717]/10" />
                      <div className="mt-4 h-6 w-2/3 bg-[#171717]/15" />
                      <div className="mt-4 h-3 w-1/2 bg-[#171717]/10" />
                    </div>
                    <div className="h-8 border-t border-[#171717]/10 bg-[#171717]/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {!isLoading && !error && items.length === 0 ? (
            <div className="border border-dashed border-[#171717]/20 bg-white px-6 py-20 text-center">
              <p className="font-serif text-2xl font-bold text-[#171717]/80">
                Chưa có hướng dẫn viên phù hợp.
              </p>
              <p className="mt-2 text-sm text-[#171717]/60">
                Hãy quay lại sau để khám phá thêm tri thức bản địa.
              </p>
            </div>
          ) : null}

          {!isLoading && !error && items.length > 0 ? (
            <div className="grid gap-5 lg:grid-cols-2">
              {items.map((guide) => (
                <GuideCard
                  key={guide._id}
                  id={guide._id}
                  name={guide.user?.name || "Guide"}
                  city={guide.destinations?.[0]?.name || "Việt Nam"}
                  languages={guide.languages || []}
                  pricePerDay={guide.pricePerDayVnd || 0}
                  rating={guide.stats?.avgRating || 0}
                  reviews={guide.stats?.reviewCount || 0}
                  verified={guide.status === "approved"}
                  image={guide.user?.avatarUrl || ""}
                />
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </>
  );
}
