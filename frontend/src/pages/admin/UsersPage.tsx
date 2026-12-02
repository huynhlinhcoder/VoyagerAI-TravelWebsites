import { useEffect, useState } from "react";
import { adminApi } from "../../lib/api";
import { useAuth } from "../../store/auth";

type Role = "user" | "guide" | "admin" | "locked";
type User = { _id: string; name: string; email: string; role: Role; createdAt: string };

const roleLabel: Record<Role, string> = {
  user: "Người dùng",
  guide: "Hướng dẫn viên",
  admin: "Quản trị viên",
  locked: "Đã khóa",
};

function RoleBadge({ role }: { role: Role }) {
  const map: Record<Role, string> = {
    user: "border-[#171717]/10 bg-[#F5F1E8] text-[#171717]/60",
    guide: "border-[#54724A]/30 bg-[#DDE8D8] text-[#54724A]",
    admin: "border-[#C85C3B]/35 bg-[#F9E4DC] text-[#A44A30]",
    locked: "border-[#B33A32]/30 bg-[#F4D8D3] text-[#A43C30]",
  };
  return (
    <span
      className={`inline-flex border px-2 py-1 font-mono text-[9px] uppercase tracking-wider ${map[role]}`}
    >
      {roleLabel[role]}
    </span>
  );
}

export default function AdminUsersPage() {
  const currentUserId = useAuth((state) => state.user?.id);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const load = () =>
    adminApi
      .users()
      .then(({ users: loaded }) => setUsers(loaded as User[]))
      .catch((err) => setError(err instanceof Error ? err.message : "Không thể tải danh sách."));

  useEffect(() => {
    void load();
  }, []);

  const toggleLock = async (user: User) => {
    setError("");
    setNotice("");
    setBusyId(user._id);
    try {
      if (user.role === "locked") await adminApi.unlockUser(user._id);
      else await adminApi.lockUser(user._id);
      setNotice(user.role === "locked" ? "Đã mở khóa tài khoản." : "Đã khóa tài khoản.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật tài khoản.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (user: User) => {
    if (
      !window.confirm(
        `Xóa vĩnh viễn tài khoản "${user.name}" (${user.email})?\n\n` +
          "Sẽ xóa: hành trình, hồ sơ & tour hướng dẫn viên, đánh giá, thông báo của người này.\n" +
          "Giữ lại để đối soát: giao dịch, lịch sử booking và đăng ký tour.\n" +
          "Nếu còn booking/đăng ký tour đang mở, hệ thống sẽ từ chối — khi đó hãy khóa tài khoản."
      )
    )
      return;
    setError("");
    setNotice("");
    setBusyId(user._id);
    try {
      await adminApi.deleteUser(user._id);
      setUsers((current) => current.filter((item) => item._id !== user._id));
      setNotice("Đã xóa tài khoản.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xóa tài khoản.");
    } finally {
      setBusyId(null);
    }
  };

  const filtered = search.trim()
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(search.toLowerCase()) ||
          u.email.toLowerCase().includes(search.toLowerCase()),
      )
    : users;

  const userCount = users.filter((u) => u.role === "user").length;
  const guideCount = users.filter((u) => u.role === "guide").length;
  const lockedCount = users.filter((u) => u.role === "locked").length;

  return (
    <div className="space-y-0">
      {/* Page header */}
      <header className="border-b border-[#171717]/10 px-6 py-8 lg:px-10">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
          Accounts &amp; Access
        </p>
        <h1 className="mt-2 font-serif text-5xl tracking-[-0.04em]">Người dùng.</h1>
        <p className="mt-3 max-w-2xl text-sm text-[#171717]/55">
          Khóa, mở khóa hoặc xóa tài khoản. Quyền hướng dẫn viên được cấp/thu hồi tại trang Hướng dẫn viên.
        </p>
      </header>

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

        {/* KPI Row */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Tổng tài khoản", value: users.length, color: "" },
            { label: "Người dùng", value: userCount, color: "" },
            { label: "Hướng dẫn viên", value: guideCount, color: "text-[#54724A]" },
            { label: "Đã khóa", value: lockedCount, color: lockedCount > 0 ? "text-[#B33A32]" : "" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]"
            >
              <p className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">{kpi.label}</p>
              <p className={`mt-4 font-serif text-4xl ${kpi.color}`}>{kpi.value}</p>
            </div>
          ))}
        </div>

        {/* Search bar */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-[#171717]/35">
              ⌕
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc email…"
              className="w-full border border-[#171717]/20 bg-white py-2.5 pl-8 pr-4 text-sm outline-none focus:border-[#C85C3B]"
            />
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="route-btn route-btn-ghost"
          >
            Làm mới
          </button>
        </div>

        {/* Users table */}
        <section className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
          <div className="border-b border-[#171717]/10 px-5 py-4">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              Danh sách tài khoản ({filtered.length})
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[940px] text-left">
              <thead className="bg-[#F5F1E8] font-mono text-[9px] uppercase tracking-widest text-[#171717]/45">
                <tr>
                  <th className="px-5 py-3">Người dùng</th>
                  <th className="px-5 py-3">Quyền hiện tại</th>
                  <th className="px-5 py-3">Ngày tạo</th>
                  <th className="px-5 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171717]/10">
                {filtered.length ? (
                  filtered.map((user) => {
                    const isSelf = user._id === currentUserId;
                    const isLocked = user.role === "locked";
                    const busy = busyId === user._id;

                    return (
                      <tr key={user._id} className="hover:bg-[#F5F1E8]/50">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center bg-[#D8C9AD] font-semibold text-sm">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-sm font-medium">
                                {user.name}
                                {isSelf && (
                                  <span className="ml-2 font-mono text-[8px] uppercase tracking-wider text-[#C85C3B]">
                                    (bạn)
                                  </span>
                                )}
                              </p>
                              <p className="mt-0.5 text-xs text-[#171717]/50">{user.email}</p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <RoleBadge role={user.role} />
                        </td>

                        <td className="px-5 py-4 text-sm text-[#171717]/55">
                          {new Date(user.createdAt).toLocaleDateString("vi-VN")}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            {!isSelf ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void toggleLock(user)}
                                className={`route-btn route-btn-compact ${
                                  isLocked ? "route-btn-primary" : "route-btn-ghost"
                                }`}
                              >
                                {busy ? "Đang xử lý…" : isLocked ? "↗ Mở khóa" : "⊘ Khóa"}
                              </button>
                            ) : (
                              <span className="px-2 py-2 font-mono text-[9px] uppercase tracking-wider text-[#171717]/30">
                                Tài khoản hiện tại
                              </span>
                            )}
                            {!isSelf && user.role !== "admin" ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void remove(user)}
                                className="route-btn route-btn-danger route-btn-compact"
                              >
                                × Xóa
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={4} className="px-5 py-12 text-center text-sm text-[#171717]/40">
                      {search ? `Không tìm thấy tài khoản nào khớp với "${search}".` : "Chưa có tài khoản nào."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Warning note */}
        <div className="border border-[#B33A32]/20 bg-[#F4D8D3]/50 p-5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#B33A32] flex items-center gap-1.5">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            Cảnh báo phân quyền
          </p>
          <p className="mt-2 text-sm text-[#171717]/60 leading-6">
            Quyền hướng dẫn viên chỉ được cấp hoặc thu hồi qua trang{" "}
            <strong>Hướng dẫn viên</strong> (gắn với hồ sơ đã duyệt). Quyền quản trị viên không được cấp qua giao diện.
          </p>
        </div>
      </div>
    </div>
  );
}
