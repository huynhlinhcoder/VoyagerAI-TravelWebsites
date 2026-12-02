export const normalizeDisplayText = (value?: string | null) =>
  typeof value === "string" ? value.normalize("NFC") : "";

export const normalizeFormValue = (value: FormDataEntryValue | null) =>
  typeof value === "string" ? value.trim().normalize("NFC") : "";
