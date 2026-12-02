import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ApiUser, usersApi } from "../../lib/api";
import { toAuthUser, useAuth } from "../../store/auth";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;

export default function ProfilePage() {
  const sessionUser = useAuth((state) => state.user);
  const updateSessionUser = useAuth((state) => state.login);
  const clearSession = useAuth((state) => state.clearSession);
  const navigate = useNavigate();
  const [user, setUser] = useState<ApiUser | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sessionUser) {
      setLoading(false);
      return;
    }
    usersApi.me()
      .then((current) => {
        setUser(current);
        setName(current.name);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Không thể tải hồ sơ."))
      .finally(() => setLoading(false));
  }, [sessionUser]);

  const syncUser = (updated: ApiUser) => {
    setUser(updated);
    setName(updated.name);
    updateSessionUser(toAuthUser(updated));
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    setError("");
    setNotice("");
    setSaving(true);
    try {
      syncUser(await usersApi.update({ name: name.trim() }));
      setNotice("Đã lưu thông tin hồ sơ thành công.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể lưu hồ sơ.");
    } finally {
      setSaving(false);
    }
  };

  const changeAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
      setError("Ảnh đại diện phải là JPG, PNG hoặc WEBP.");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setError("Ảnh đại diện không được vượt quá 5 MB.");
      return;
    }
    setError("");
    setNotice("");
    setUploading(true);
    try {
      syncUser(await usersApi.updateAvatar(file));
      setNotice("Đã cập nhật ảnh đại diện.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải ảnh đại diện.");
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    navigate("/login");
  };

  if (!sessionUser) {
    return (
      <section className="min-h-[60vh] bg-[#F5F1E8] px-6 py-24 text-center text-[#171717]">
        <h1 className="font-serif text-4xl sm:text-5xl">Đăng nhập để xem hồ sơ.</h1>
        <Link to="/login" className="route-btn route-btn-accent mt-6 inline-block">Đăng nhập ngay →</Link>
      </section>
    );
  }

  const displayName = user?.name || sessionUser.name;
  const displayEmail = user?.email || sessionUser.email;

  return (
    <div className="min-h-[60vh] bg-[#F5F1E8] px-6 py-12 text-[#171717] sm:px-10">
      <div className="mx-auto max-w-3xl">
        <header className="flex flex-wrap items-end justify-between gap-5 border-b border-[#171717]/15 pb-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[.2em] text-[#C85C3B]">Tài khoản</p>
            <h1 className="mt-2 font-serif text-4xl font-semibold">Hồ sơ cá nhân</h1>
          </div>
          <div className="flex gap-3">
            <Link to="/trips/mine" className="route-btn route-btn-ghost text-xs">Hành trình của tôi</Link>
            <button type="button" onClick={handleLogout} className="route-btn route-btn-danger text-xs">Đăng xuất</button>
          </div>
        </header>

        {loading ? <p className="py-10 text-sm text-[#171717]/60">Đang tải hồ sơ…</p> : (
          <div className="mt-8 grid gap-8 sm:grid-cols-[180px_1fr]">
            <div className="space-y-4">
              <div className="h-32 w-32 overflow-hidden rounded border border-[#171717]/20 bg-white">
                {user?.avatarUrl ? <img src={user.avatarUrl} alt={displayName} className="h-full w-full object-cover" /> : (
                  <div className="flex h-full w-full items-center justify-center font-serif text-5xl">{displayName.charAt(0).toUpperCase()}</div>
                )}
              </div>
              <label className={`route-btn route-btn-ghost inline-block cursor-pointer text-center text-xs ${uploading ? "pointer-events-none opacity-50" : ""}`}>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={changeAvatar} className="sr-only" disabled={uploading} />
                {uploading ? "Đang tải ảnh…" : "Đổi ảnh đại diện"}
              </label>
            </div>

            <form onSubmit={saveProfile} className="space-y-5">
              {notice && <p role="status" className="border border-[#7A8B72] bg-[#DDE8D8] p-3 text-sm text-[#54724A]">{notice}</p>}
              {error && <p role="alert" className="border border-[#B33A32] bg-[#F4D8D3] p-3 text-sm text-[#A43C30]">{error}</p>}
              <label className="block text-sm">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#171717]/60">Họ và tên</span>
                <input required value={name} onChange={(event) => setName(event.target.value)} className="w-full border border-[#171717]/20 bg-white p-3 outline-none focus:border-[#C85C3B]" />
              </label>
              <div className="block text-sm">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#171717]/60">Email</span>
                <p className="border border-[#171717]/10 bg-white p-3">{displayEmail}</p>
              </div>
              <button type="submit" disabled={saving || !name.trim()} className="route-btn route-btn-accent px-6 py-3 text-xs font-bold disabled:opacity-50">
                {saving ? "Đang lưu…" : "Lưu hồ sơ"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
