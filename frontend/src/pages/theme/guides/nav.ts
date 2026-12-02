import { ROUTER } from "../../../routes/paths";

export const GUIDE_NAV = [
  { to: ROUTER.GUIDE.home, label: "Tổng quan", end: true },
  { to: ROUTER.GUIDE.bookings, label: "Đặt chỗ" },
  { to: ROUTER.GUIDE.tours, label: "Tours" },
  { to: ROUTER.GUIDE.messages, label: "Tin nhắn" },
  { to: ROUTER.GUIDE.profile, label: "Hồ sơ HDV" },
] as const;

export const GUIDE_PAGE_META: Record<string, { eyebrow: string; title: string }> = {
  [ROUTER.GUIDE.home]: { eyebrow: "Guide workspace", title: "Tổng quan" },
  [ROUTER.GUIDE.bookings]: { eyebrow: "Private bookings", title: "Đặt chỗ" },
  [ROUTER.GUIDE.tours]: { eyebrow: "Packaged tours", title: "Tours của tôi" },
  [ROUTER.GUIDE.messages]: { eyebrow: "Traveller questions", title: "Tin nhắn" },
  [ROUTER.GUIDE.profile]: { eyebrow: "Public presence", title: "Hồ sơ HDV" },
};

export function guidePageMeta(pathname: string) {
  return GUIDE_PAGE_META[pathname] || { eyebrow: "Guide workspace", title: "Khu vực HDV" };
}
