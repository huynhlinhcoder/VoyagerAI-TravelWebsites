export function personName(value: unknown, fallback = "Du khách") {
  if (value && typeof value === "object" && "name" in value) {
    const name = (value as { name?: string }).name;
    if (name) return name;
  }
  return fallback;
}

export function personEmail(value: unknown) {
  if (value && typeof value === "object" && "email" in value) {
    const email = (value as { email?: string }).email;
    if (email) return email;
  }
  return "";
}

export function askDeclineReason() {
  const reason = window.prompt("Lý do từ chối yêu cầu này?");
  const trimmed = reason?.trim();
  return trimmed || null;
}

export function tripTitle(value: unknown, fallback = "Hành trình") {
  if (value && typeof value === "object" && "title" in value) {
    const title = (value as { title?: string }).title;
    if (title) return title;
  }
  return fallback;
}

export function destinationLabel(value: unknown) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "name" in value) {
    return String((value as { name?: string }).name || "");
  }
  return "";
}

export function idOf(value: unknown) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "_id" in value) return String((value as { _id: unknown })._id);
  return "";
}
