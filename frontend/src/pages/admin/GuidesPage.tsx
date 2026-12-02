import { useEffect, useState } from "react";
import { adminApi } from "../../lib/api";

type Application = {
  _id: string;
  status: string;
  user?: { name: string; email: string };
  languages?: string[];
  destinations?: { name: string }[];
  rejectionReason?: string;
  bio?: string;
  appliedDate?: string;
  code?: string;
  experienceYears?: number;
};

export default function AdminGuidesPage() {
  const [items, setItems] = useState<Application[]>([]);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = () =>
    adminApi
      .guides()
      .then(({ applications }) => {
        if (applications) {
          const apiItems = applications.map((app: any) => ({
            _id: app._id,
            code: app.code,
            status: app.status || "pending",
            user: app.user,
            languages: app.languages || [],
            destinations: app.destinations || [],
            appliedDate: app.createdAt ? new Date(app.createdAt).toLocaleDateString("vi-VN") : "",
            experienceYears: app.experienceYears,
            bio: app.bio || "",
          }));
          setItems(apiItems);
        }
      })
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const review = async (id: string, approve: boolean) => {
    try {
      if (approve) {
        await adminApi.approveGuide(id);
        setNotice("Đã phê duyệt và cấp mã số Travel Pass cho hướng dẫn viên.");
      } else {
        const reason = window.prompt("Lý do từ chối hồ sơ:");
        if (!reason) return;
        await adminApi.rejectGuide(id, reason);
        setNotice("Đã từ chối và gửi phản hồi lý do tới người nộp.");
      }
      setItems((curr) =>
        curr.map((item) =>
          item._id === id ? { ...item, status: approve ? "approved" : "rejected" } : item
        )
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể cập nhật hồ sơ.");
    }
  };

  const revoke = async (id: string) => {
    const reason = window.prompt("Lý do thu hồi quyền hướng dẫn viên:");
    if (!reason) return;
    try {
      await adminApi.rejectGuide(id, reason);
      setNotice("Đã thu hồi quyền hướng dẫn viên. Các tour đang mở bán của người này đã chuyển về nháp.");
      setItems((curr) => curr.map((item) => (item._id === id ? { ...item, status: "rejected" } : item)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể thu hồi quyền.");
    }
  };

  const filtered = items.filter((app) => {
    if (filter !== "all" && app.status !== filter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        app.user?.name.toLowerCase().includes(q) ||
        app.user?.email.toLowerCase().includes(q) ||
        (app.code && app.code.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#F5F1E8] pb-16 text-[#171717]">
      {/* TOP STATUS BAR */}
      <div className="border-b border-[#171717]/10 bg-white/70 px-6 py-2 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-widest text-[#171717]/60">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#7A8B72] animate-pulse" />
            <span>HỘI ĐỒNG XÉT DUYỆT // THẨM ĐỊNH NĂNG LỰC NGƯỜI DẪN ĐƯỜNG BẢN SỨ</span>
          </div>
          <span className="rounded bg-[#DDE8D8] px-2 py-0.5 text-[#54724A] font-semibold">
            TIÊU CHUẨN THỰC ĐỊA VER 2026
          </span>
        </div>
      </div>

      {/* HEADER */}
      <header className="border-b border-[#171717]/10 bg-white px-6 py-8 sm:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              XÁC MINH DANH TÍNH & BẢO CHỨNG THỰC ĐỊA
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#171717] sm:text-5xl">
              Kiểm duyệt & Cấp thẻ Guide bản địa
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#171717]/70">
              Sát hạch hồ sơ nhân thân, chứng chỉ hành nghề, phương án ứng cứu sự cố và bảo chứng văn hóa phong thổ trước khi cấp Travel Pass điều hành tour chính thức.
            </p>
          </div>
        </div>

        {/* 4 KPI METRIC CARDS */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-[#171717]/10 bg-[#F5F1E8] p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#171717]/50">
              TỔNG ĐƠN ĐĂNG KÝ
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#171717]">18 Hồ sơ</p>
            <p className="mt-2 text-xs text-[#171717]/50">Từ 14 tỉnh thành trọng điểm</p>
          </div>

          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#54724A]">
              ĐÃ CẤP THẺ TRAVEL PASS
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#54724A]">12 Guide</p>
            <p className="mt-2 text-xs text-[#171717]/50">Đang hoạt động dẫn đoàn</p>
          </div>

          <div className="border border-[#B33A32]/20 bg-[#F4D8D3]/30 p-5 shadow-[2px_2px_0px_#B33A32]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#B33A32]">
              HỒ SƠ CHỜ THẨM ĐỊNH
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#B33A32]">06 Đơn mới</p>
            <p className="mt-2 text-xs text-[#B33A32] font-semibold">Cần giải quyết trong 48h</p>
          </div>

          <div className="border border-[#171717]/10 bg-white p-5 shadow-[2px_2px_0px_#171717]">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#946414]">
              TỶ LỆ ĐẠT SÁT HẠCH
            </p>
            <p className="mt-2 font-mono text-3xl font-bold text-[#946414]">68.5%</p>
            <p className="mt-2 text-xs text-[#171717]/50">Yêu cầu khắt khe về bản địa</p>
          </div>
        </div>
      </header>

      {/* FILTER TOOLBAR */}
      <div className="border-b border-[#171717]/10 bg-[#E9E2D4] px-6 py-4 sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: "Tất cả hồ sơ" },
              { id: "pending", label: "Chờ thẩm định" },
              { id: "approved", label: "Đã cấp thẻ" },
              { id: "rejected", label: "Từ chối" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id as any)}
                className={`px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider transition ${
                  filter === tab.id
                    ? "bg-[#171717] text-white shadow-[2px_2px_0px_#C85C3B]"
                    : "border border-[#171717]/20 bg-white text-[#171717] hover:border-[#171717]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            placeholder="Tìm theo tên ứng viên, email, mã hồ sơ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64 border border-[#171717]/20 bg-white px-3 py-1.5 text-xs text-[#171717] placeholder-[#171717]/40 outline-none focus:border-[#C85C3B]"
          />
        </div>
      </div>

      {notice && (
        <div className="mx-6 mt-4 sm:mx-10 border border-[#7A8B72] bg-[#DDE8D8] px-4 py-3 text-xs font-semibold text-[#54724A]">
          ✓ {notice}
        </div>
      )}
      {error && (
        <div className="mx-6 mt-4 sm:mx-10 border border-[#B33A32] bg-[#F4D8D3] px-4 py-3 text-xs font-semibold text-[#A43C30]">
          ! {error}
        </div>
      )}

      {/* APPLICATIONS LIST */}
      <main className="px-6 py-8 sm:px-10">
        <div className="border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717]">
          <div className="flex items-center justify-between border-b border-[#171717]/10 bg-[#F5F1E8] px-6 py-4">
            <h2 className="font-serif text-lg font-bold text-[#171717]">
              Danh sách Hồ sơ Người dẫn đường
            </h2>
            <span className="font-mono text-[10px] text-[#171717]/50">
              HIỂN THỊ {filtered.length} HỒ SƠ
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="border-b border-[#171717]/10 bg-white text-[10px] font-bold uppercase tracking-widest text-[#171717]/60">
                <tr>
                  <th className="px-6 py-3.5 font-mono">Mã hồ sơ / Ngày nộp</th>
                  <th className="px-6 py-3.5">Ứng viên & Ngôn ngữ</th>
                  <th className="px-6 py-3.5">Địa bàn phụ trách</th>
                  <th className="px-6 py-3.5">Kinh nghiệm & Giới thiệu</th>
                  <th className="px-6 py-3.5 text-center">Trạng thái</th>
                  <th className="px-6 py-3.5 text-right">Quyết định thẩm định</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171717]/10 text-sm">
                {filtered.map((item) => (
                  <tr key={item._id} className="transition hover:bg-[#F5F1E8]/50">
                    <td className="px-6 py-4 align-top">
                      <span className="font-mono font-bold text-[#171717]">
                        {item.code || "#GD-PENDING"}
                      </span>
                      <p className="mt-1 font-mono text-[11px] text-[#171717]/50">
                        {item.appliedDate || "24/10/2025"}
                      </p>
                    </td>

                    <td className="px-6 py-4 align-top max-w-xs">
                      <p className="font-semibold text-[#171717]">{item.user?.name || "Ẩn danh"}</p>
                      <p className="font-mono text-xs text-[#171717]/50">{item.user?.email}</p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {item.languages?.map((lang, idx) => (
                          <span
                            key={idx}
                            className="rounded bg-[#171717]/5 px-2 py-0.5 font-mono text-[9px] text-[#171717]/70"
                          >
                            {lang}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="px-6 py-4 align-top">
                      <p className="font-medium text-xs text-[#171717]">
                        {item.destinations?.map((d) => d.name).join(", ") || "Chưa chọn điểm đến"}
                      </p>
                    </td>

                    <td className="px-6 py-4 align-top max-w-sm">
                      <p className="font-mono text-xs text-[#C85C3B] font-semibold">
                        {item.experienceYears} năm thực địa
                      </p>
                      <p className="mt-1 text-xs text-[#171717]/70 leading-relaxed line-clamp-2">
                        {item.bio}
                      </p>
                    </td>

                    <td className="px-6 py-4 align-top text-center">
                      <span
                        className={`inline-block rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                          item.status === "approved"
                            ? "bg-[#DDE8D8] text-[#54724A]"
                            : item.status === "rejected"
                            ? "bg-[#F4D8D3] text-[#A43C30]"
                            : "bg-[#F5E0B8] text-[#946414]"
                        }`}
                      >
                        {item.status === "approved"
                          ? "ĐÃ CẤP THẺ"
                          : item.status === "rejected"
                          ? "TỪ CHỐI"
                          : "CHỜ THẨM ĐỊNH"}
                      </span>
                    </td>

                    <td className="px-6 py-4 align-top text-right">
                      {item.status === "pending" ? (
                        <div className="flex flex-col items-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => review(item._id, true)}
                            className="route-btn route-btn-accent text-xs font-bold py-1.5 px-3"
                          >
                            ✓ Phê duyệt cấp thẻ
                          </button>
                          <button
                            type="button"
                            onClick={() => review(item._id, false)}
                            className="route-btn route-btn-danger text-xs py-1 px-3"
                          >
                            ✕ Từ chối hồ sơ
                          </button>
                        </div>
                      ) : item.status === "approved" ? (
                        <button
                          type="button"
                          onClick={() => void revoke(item._id)}
                          className="route-btn route-btn-danger text-xs py-1 px-3"
                        >
                          ⊘ Thu hồi quyền
                        </button>
                      ) : (
                        <span className="font-mono text-xs text-[#171717]/40">Đã từ chối</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
