import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { GuideProfileData, guideApi } from "../../lib/api";
import { formatVndLabel, statusLabel } from "../../lib/format";
import { ROUTER } from "../../routes/paths";
import { useAuth } from "../../store/auth";

const fieldCls = "w-full border border-[#171717]/20 bg-[#F5F1E8] p-2.5 text-sm outline-none focus:border-[#C85C3B]";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    approved: "bg-[#DDE8D8] text-[#54724A] border-[#7A8B72]/30",
    pending: "bg-[#FEF3C7] text-[#92400E] border-[#92400E]/20",
    rejected: "bg-[#F4D8D3] text-[#B33A32] border-[#B33A32]/20",
  };
  const cls = map[status] ?? "bg-[#F5F1E8] text-[#171717]/60 border-[#171717]/10";
  return (
    <span className={`inline-flex items-center border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${cls}`}>
      {statusLabel(status)}
    </span>
  );
}

export default function GuideProfilePage() {
  const user = useAuth((state) => state.user);
  const [profile, setProfile] = useState<GuideProfileData | null>(null);
  const [bio, setBio] = useState("");
  const [languages, setLanguages] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    guideApi
      .me()
      .then(({ profile: current }) => {
        setProfile(current);
        setBio(current.bio || "");
        setLanguages((current.languages || []).join(", "));
        setPrice(current.pricePerDayVnd != null ? String(current.pricePerDayVnd) : "");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Không thể tải hồ sơ."));
  }, []);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const { profile: updated } = await guideApi.updateMe({
        bio: bio.trim(),
        languages: languages
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        pricePerDayVnd: Number(price) || 0,
      });
      setProfile(updated);
      setNotice("Đã lưu hồ sơ hướng dẫn viên.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu hồ sơ.");
    } finally {
      setSaving(false);
    }
  };

  const publicProfile = user?.id ? `${ROUTER.USER.guides}/${user.id}` : ROUTER.USER.guides;

  return (
    <div className="space-y-0">
      {/* Dispatch bar */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2.5">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#54724A] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#54724A]" />
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#171717]/50">
            Hồ sơ năng lực & Thông tin xét duyệt
          </span>
          {profile && (
            <span className="ml-auto">
              <StatusBadge status={profile.status} />
            </span>
          )}
        </div>
      </div>

      <div className="space-y-7 p-6 lg:p-10">
        {error ? (
          <div role="alert" className="border border-[#B33A32]/30 bg-[#F4D8D3] p-4 text-sm text-[#A43C30]">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div role="status" className="border border-[#7A8B72]/30 bg-[#DDE8D8] p-4 text-sm text-[#54724A]">
            {notice}
          </div>
        ) : null}

        {/* Main grid */}
        <div className="grid gap-7 xl:grid-cols-[1.2fr_.8fr]">
          {/* Left: edit form */}
          <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
            <div className="border-b border-[#171717]/10 px-6 py-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Thông tin công khai</p>
              <p className="mt-1 text-xs text-[#171717]/50">
                Thông tin này hiển thị với du khách trên trang tìm kiếm hướng dẫn viên.
              </p>
            </div>

            {/* Profile photo preview */}
            <div className="border-b border-[#171717]/10 p-6">
              <div className="flex items-center gap-5">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border-2 border-[#171717] bg-[#D8C9AD]">
                  {user?.avatarUrl ? (
                    <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-serif text-3xl font-bold text-[#171717]/50">
                      {user?.name?.charAt(0).toUpperCase() ?? "?"}
                    </span>
                  )}
                </div>
                <div>
                  <p className="font-serif text-xl font-semibold">{user?.name ?? "—"}</p>
                  <p className="mt-1 text-xs text-[#171717]/50">{user?.email}</p>
                  <Link
                    to={ROUTER.USER.profile}
                    className="mt-2 inline-block font-mono text-[9px] uppercase tracking-widest text-[#C85C3B] hover:underline"
                  >
                    Đổi ảnh đại diện →
                  </Link>
                </div>
              </div>
            </div>

            <form onSubmit={save} className="space-y-5 p-6">
              <label className="block">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#171717]/55">
                  Giới thiệu bản thân
                </span>
                <textarea
                  required
                  rows={5}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className={`${fieldCls} mt-2`}
                  placeholder="Kể về kinh nghiệm, phong cách dẫn tour, và điểm đặc biệt của bạn..."
                />
              </label>
              <label className="block">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#171717]/55">
                  Ngôn ngữ (cách nhau bởi dấu phẩy)
                </span>
                <input
                  required
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="Tiếng Việt, English, 中文"
                  className={`${fieldCls} mt-2`}
                />
              </label>
              <label className="block">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#171717]/55">
                  Giá theo ngày (₫)
                </span>
                <input
                  type="number"
                  min={0}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className={`${fieldCls} mt-2`}
                  placeholder="1500000"
                />
                {price && (
                  <p className="mt-1.5 font-mono text-[9px] text-[#C85C3B]">
                    ≈ {parseInt(price).toLocaleString("vi-VN")} ₫ / ngày
                  </p>
                )}
              </label>
              <button type="submit" disabled={saving} className="route-btn route-btn-accent">
                {saving ? "Đang lưu…" : "Lưu hồ sơ"}
              </button>
            </form>
          </section>

          {/* Right: stats + status */}
          <div className="space-y-5">
            {/* Status card */}
            <section className="border border-[#171717]/15 bg-white p-6 shadow-[3px_3px_0px_#171717]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Trạng thái HDV</p>
              <div className="mt-4 flex items-center gap-3">
                {profile ? <StatusBadge status={profile.status} /> : <span className="text-sm text-[#171717]/40">Đang tải…</span>}
              </div>
              {profile?.status === "pending" && (
                <p className="mt-3 text-xs text-[#171717]/55 leading-5">
                  Hồ sơ của bạn đang chờ admin xét duyệt. Hãy đảm bảo bio và giá đã điền đầy đủ.
                </p>
              )}
              {profile?.status === "approved" && (
                <p className="mt-3 text-xs text-[#54724A] leading-5">
                  Hồ sơ đã được phê duyệt. Tour của bạn có thể được hiển thị với du khách.
                </p>
              )}
              {profile?.status === "rejected" && (
                <p className="mt-3 text-xs text-[#B33A32] leading-5">
                  Hồ sơ chưa được duyệt. Vui lòng cập nhật thông tin và liên hệ bộ phận hỗ trợ.
                </p>
              )}
            </section>

            {/* Stats card */}
            <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
              <div className="border-b border-[#171717]/10 px-5 py-4">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Thống kê hoạt động</p>
              </div>
              <dl className="divide-y divide-[#171717]/10">
                {[
                  {
                    label: "Đánh giá trung bình",
                    value: profile?.stats?.reviewCount
                      ? `${profile.stats.avgRating?.toFixed(1)} ★ · ${profile.stats.reviewCount} đánh giá`
                      : "Chưa có",
                  },
                  { label: "Đặt chỗ hoàn tất", value: profile?.stats?.completedBookings ?? 0 },
                  { label: "Tour hoàn tất", value: profile?.stats?.completedTours ?? 0 },
                  {
                    label: "Giá hiện tại",
                    value: profile?.pricePerDayVnd != null ? formatVndLabel(profile.pricePerDayVnd) + "/ngày" : "—",
                  },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between px-5 py-3.5">
                    <dt className="text-xs text-[#171717]/55">{row.label}</dt>
                    <dd className="text-sm font-medium">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Public profile CTA */}
            <section className="border border-[#171717] bg-[#171717] p-5 text-white shadow-[3px_3px_0px_#C85C3B]">
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#E6AD93]">Trang công khai của bạn</p>
              <p className="mt-2 font-serif text-xl leading-tight">Khám phá cách du khách thấy bạn.</p>
              <Link
                to={publicProfile}
                className="mt-4 inline-block border border-white/30 px-4 py-2 font-mono text-[10px] uppercase tracking-widest text-white transition hover:border-white hover:bg-white hover:text-[#171717]"
              >
                Xem trang công khai →
              </Link>
            </section>

            {/* Phương thức nhận tiền */}
            <section className="border border-[#171717]/15 bg-white p-5 shadow-[2px_2px_0px_#171717]">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">Phương thức nhận thanh toán</p>
              <p className="mt-3 text-xs text-[#171717]/55 leading-5">
                ROUTE thanh toán qua chuyển khoản ngân hàng Việt Nam (Techcombank/Vietcombank).
                Liên hệ support để cập nhật thông tin tài khoản nhận tiền.
              </p>
              <div className="mt-4 border-t border-[#171717]/10 pt-4">
                <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/40">Phí nền tảng</p>
                <p className="mt-1 font-serif text-2xl">5.000.000 ₫</p>
                <p className="text-xs text-[#171717]/45">Phí niêm yết thường niên · Bao gồm Travel Pass</p>
              </div>
              <a
                href="mailto:support@routevietnam.com"
                className="mt-4 inline-block w-full bg-[#C85C3B] py-2.5 text-center font-mono text-[10px] uppercase tracking-widest text-white transition hover:bg-[#A84C2F]"
              >
                Liên hệ hỗ trợ →
              </a>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
