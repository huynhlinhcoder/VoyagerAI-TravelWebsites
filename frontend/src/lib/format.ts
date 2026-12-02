export function formatVnd(value: number | string) {
  const amount = typeof value === "string" ? Number(value.replace(/\D/g, "")) : value;
  if (!amount && amount !== 0) return "";
  return amount.toLocaleString("vi-VN");
}

export function formatVndLabel(value: number | string) {
  return `${formatVnd(value)} ₫`;
}

export function padDay(value: number) {
  return String(value).padStart(2, "0");
}

export function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function toDateInputValue(value?: string | Date) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function tourDateHasPassed(value?: string | Date) {
  if (!value) return false;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  date.setHours(23, 59, 59, 999);
  return Date.now() >= date.getTime();
}

export const ROLE_LABELS: Record<string, string> = {
  user: "Du khách",
  guide: "Hướng dẫn viên",
  admin: "Quản trị",
  locked: "Đã khóa",
};

export function roleLabel(role?: string) {
  if (!role) return "Khách";
  return ROLE_LABELS[role] || role;
}

export const STATUS_LABELS: Record<string, string> = {
  pending: "Chờ xử lý",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  published: "Công khai",
  draft: "Nháp",
  completed: "Hoàn tất",
  confirmed: "Đã xác nhận",
  accepted: "Đã nhận",
  declined: "Từ chối",
  cancelled: "Đã hủy",
  failed: "Thất bại",
  expired: "Hết hạn",
  refunded: "Hoàn tiền",
  active: "Hoạt động",
  attended: "Có mặt",
  no_show: "Vắng mặt",
  answered: "Đã trả lời",
};

export function statusLabel(status?: string) {
  if (!status) return "—";
  return STATUS_LABELS[status] || status;
}
