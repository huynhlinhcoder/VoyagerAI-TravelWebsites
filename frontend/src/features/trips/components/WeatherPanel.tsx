import { Forecast } from "../model/tripTools";

export default function WeatherPanel({ forecast, message }: { forecast: Forecast[]; message?: string | null }) {
  return <section className="border border-[#171717]/10 bg-[#E9E2D4] p-6"><p className="font-mono text-[10px] uppercase tracking-widest text-[#C85C3B]">Thời tiết</p>{message && !forecast.length ? <p className="mt-5 text-sm text-[#171717]/55">{message}</p> : null}<div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{forecast.slice(0, 8).map((day) => <div key={day.date} className="border border-[#171717]/10 bg-[#F5F1E8] p-3"><p className="font-mono text-[10px]">{day.date.slice(5)}</p><p className="mt-3 font-serif text-2xl">{Math.round(day.tempMax || 0)}°</p><p className="mt-1 text-xs text-[#171717]/55">{day.condition || "—"}</p></div>)}</div></section>;
}
