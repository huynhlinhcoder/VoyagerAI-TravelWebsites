import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { guidesApi, reviewsApi } from "../../lib/api";
import { useAuth } from "../../store/auth";

type Guide = {
  _id: string;
  bio?: string;
  languages?: string[];
  pricePerDayVnd?: number;
  status?: string;
  user?: { name?: string; avatarUrl?: string };
  destinations?: { name?: string }[];
  stats?: { avgRating?: number; reviewCount?: number };
};
type Review = { _id: string; rating: number; comment: string; user?: { name?: string }; createdAt?: string };

const FALLBACK_AVATAR = "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=80";

export default function GuideDetailPage() {
  const { id } = useParams();
  const user = useAuth((state) => state.user);
  const [guide, setGuide] = useState<Guide | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const [saving, setSaving] = useState(false);
  const [reviewError, setReviewError] = useState("");

  useEffect(() => {
    if (!id) return;
    guidesApi
      .get(id)
      .then(({ profile }) => setGuide(profile as Guide))
      .catch((err) => setError(err instanceof Error ? err.message : "Không tìm thấy hướng dẫn viên."));
    reviewsApi
      .list("guide", id)
      .then(({ reviews: items }) => setReviews(items as Review[]))
      .catch(() => undefined);
  }, [id]);

  const submitReview = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id || !comment.trim()) return;
    setSaving(true);
    setReviewError("");
    try {
      const { review } = await reviewsApi.create({
        targetType: "guide",
        targetId: id,
        rating,
        comment: comment.trim(),
      });
      setReviews((current) => [review as Review, ...current]);
      setComment("");
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : "Không thể gửi đánh giá.");
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <section className="flex min-h-[60vh] flex-col items-center justify-center bg-[#F5F1E8] px-6 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B33A32]">Lỗi tải trang</p>
        <h2 className="mt-4 font-serif text-3xl">{error}</h2>
        <Link
          to="/guides"
          className="mt-6 font-mono text-[10px] uppercase tracking-widest text-[#C85C3B] hover:underline"
        >
          ← Quay lại danh sách HDV
        </Link>
      </section>
    );
  }

  if (!guide) {
    return (
      <section className="flex min-h-[60vh] items-center justify-center bg-[#F5F1E8]">
        <div className="text-center">
          <span className="relative flex h-3 w-3 mx-auto">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#C85C3B] opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-[#C85C3B]" />
          </span>
          <p className="mt-4 font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">
            Đang tải hồ sơ…
          </p>
        </div>
      </section>
    );
  }

  const avgRating = guide.stats?.avgRating ?? 0;
  const reviewCount = guide.stats?.reviewCount ?? 0;
  const locationName = guide.destinations?.[0]?.name ?? "Việt Nam";

  return (
    <>
      {/* Hero section */}
      <section className="grid bg-[#F5F1E8] lg:grid-cols-[.65fr_1fr]">
        {/* Photo */}
        <div className="relative h-[420px] overflow-hidden bg-[#D8C9AD] lg:h-full lg:min-h-[600px]">
          <img
            src={guide.user?.avatarUrl || FALLBACK_AVATAR}
            alt={guide.user?.name ?? "Guide"}
            className="h-full w-full object-cover object-top"
          />
          {/* Dispatch overlay */}
          <div className="absolute left-0 top-0 border-b border-r border-[#171717]/20 bg-[#171717]/80 px-4 py-2">
            <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#E6AD93]">
              ROUTE · Hướng dẫn viên
            </p>
          </div>
        </div>

        {/* Info panel */}
        <div className="flex flex-col justify-center border-l border-[#171717]/10 px-8 py-12 lg:px-12">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
            {locationName}
          </p>
          <h1 className="mt-4 font-serif text-5xl tracking-[-0.04em] sm:text-6xl lg:text-7xl">
            {guide.user?.name ?? "Hướng dẫn viên"}.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#171717]/65">
            {guide.bio ?? "Hướng dẫn viên địa phương trên ROUTE, người đồng hành đáng tin cậy cho những hành trình không có trên bản đồ du lịch thông thường."}
          </p>

          {/* Stats row */}
          <div className="mt-8 flex flex-wrap gap-6 border-y border-[#171717]/10 py-5 font-mono text-[10px] uppercase tracking-widest text-[#171717]/55">
            <span>
              {avgRating.toFixed(1)} ★ · {reviewCount} đánh giá
            </span>
            {guide.languages?.length ? (
              <span>{guide.languages.join(" · ")}</span>
            ) : null}
            {guide.pricePerDayVnd != null ? (
              <span>
                {guide.pricePerDayVnd.toLocaleString("vi-VN")} ₫ / ngày
              </span>
            ) : null}
          </div>

          {/* Badges */}
          <div className="mt-5 flex flex-wrap gap-2">
            {guide.status === "approved" && (
              <span className="border border-[#7A8B72]/40 bg-[#DDE8D8] px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-widest text-[#54724A]">
                ✓ Đã xác thực
              </span>
            )}
            {guide.languages?.map((lang) => (
              <span
                key={lang}
                className="border border-[#171717]/10 bg-white px-2 py-1 font-mono text-[9px] uppercase tracking-wider text-[#171717]/60"
              >
                {lang}
              </span>
            ))}
          </div>

          {/* CTA */}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/trips/new"
              className="route-btn route-btn-accent"
            >
              Tạo hành trình →
            </Link>
            <Link
              to="/guides"
              className="route-btn route-btn-ghost"
            >
              ← Xem HDV khác
            </Link>
          </div>
        </div>
      </section>

      {/* Reviews + form */}
      <section className="bg-[#E9E2D4] px-6 py-16 lg:px-10">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_.6fr]">
          {/* Reviews list */}
          <div>
            <div className="flex items-center gap-3 border-b border-[#171717]/15 pb-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                Đánh giá từ du khách
              </p>
              <span className="font-mono text-[9px] text-[#171717]/40">
                {reviewCount} đánh giá
              </span>
            </div>
            <div className="mt-5 divide-y divide-[#171717]/10">
              {reviews.length ? (
                reviews.map((review) => (
                  <article key={review._id} className="py-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">{review.user?.name ?? "Du khách"}</p>
                      <p className="font-mono text-[10px] text-[#C85C3B]">
                        {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                      </p>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-[#171717]/70">{review.comment}</p>
                    {review.createdAt && (
                      <p className="mt-2 font-mono text-[8px] uppercase tracking-widest text-[#171717]/35">
                        {new Date(review.createdAt).toLocaleDateString("vi-VN")}
                      </p>
                    )}
                  </article>
                ))
              ) : (
                <p className="py-10 text-sm text-[#171717]/45">
                  Chưa có đánh giá. Hãy là người đầu tiên chia sẻ trải nghiệm.
                </p>
              )}
            </div>
          </div>

          {/* Review form */}
          <div>
            {user ? (
              <form
                onSubmit={submitReview}
                className="border border-[#171717]/15 bg-[#F5F1E8] p-6 shadow-[3px_3px_0px_#171717]"
              >
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                  Chia sẻ trải nghiệm
                </p>
                <p className="mt-1 text-xs text-[#171717]/50">
                  Đánh giá giúp cộng đồng ROUTE tìm được người đồng hành phù hợp.
                </p>
                <div className="mt-5">
                  <label className="block font-mono text-[9px] uppercase tracking-widest text-[#171717]/55">
                    Điểm đánh giá
                  </label>
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="route-select mt-1.5 w-full border border-[#171717]/30 bg-white p-2.5 font-mono text-xs text-[#171717] transition-all hover:border-[#171717] focus:border-[#C85C3B] focus:shadow-[2px_2px_0px_#171717] cursor-pointer"
                  >
                    <option value="5">5 sao — Xuất sắc</option>
                    <option value="4">4 sao — Tốt</option>
                    <option value="3">3 sao — Ổn</option>
                    <option value="2">2 sao — Dưới kỳ vọng</option>
                    <option value="1">1 sao — Không hài lòng</option>
                  </select>
                </div>
                <div className="mt-4">
                  <label className="block font-mono text-[9px] uppercase tracking-widest text-[#171717]/55">
                    Nhận xét
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Viết nhận xét của bạn về hướng dẫn viên này…"
                    className="mt-1.5 w-full border border-[#171717]/20 bg-white p-3 text-sm outline-none focus:border-[#C85C3B]"
                  />
                </div>
                {reviewError ? (
                  <p className="mt-2 text-xs text-[#B33A32]">{reviewError}</p>
                ) : null}
                <button
                  type="submit"
                  disabled={saving}
                  className="route-btn route-btn-accent mt-4 w-full"
                >
                  {saving ? "Đang gửi…" : "Gửi đánh giá"}
                </button>
              </form>
            ) : (
              <div className="border border-[#171717]/15 bg-[#F5F1E8] p-6 text-center shadow-[3px_3px_0px_#171717]">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C85C3B]">Gửi đánh giá</p>
                <p className="mt-3 text-sm text-[#171717]/60">
                  Đăng nhập để chia sẻ trải nghiệm của bạn với cộng đồng ROUTE.
                </p>
                <Link to="/login" className="route-btn route-btn-accent mt-4 block text-center">
                  Đăng nhập →
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
