import { useEffect, useState } from "react";
import { toastEvent } from "../lib/toast";

const toneClass = {
  info: "border-[#171717]/10 bg-[#171717] text-white",
  success: "border-[#7a8b72]/30 bg-[#7a8b72] text-white",
  warning: "border-[#c85c3b]/30 bg-[#c85c3b] text-white",
  error: "border-[#b33a32]/30 bg-[#b33a32] text-white",
};

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handleToast = (event) => {
      const { title, message, type = "info", duration = 4000 } = event.detail || {};
      const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
      const nextToast = { id, title, message, type, duration };

      setToasts((current) => [...current, nextToast]);

      window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
      }, duration);
    };

    toastEvent.addEventListener("voyager-toast", handleToast);
    return () => toastEvent.removeEventListener("voyager-toast", handleToast);
  }, []);

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-2xl border px-4 py-3 shadow-xl backdrop-blur-sm ${toneClass[toast.type] || toneClass.info}`}
          role="status"
          aria-live="polite"
        >
          {toast.title ? <div className="text-sm font-semibold">{toast.title}</div> : null}
          {toast.message ? <div className="mt-1 text-sm/5 text-white/90">{toast.message}</div> : null}
        </div>
      ))}
    </div>
  );
}
