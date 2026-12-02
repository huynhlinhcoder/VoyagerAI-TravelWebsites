import { EmergencyInfo } from "../model/tripTools";

const emergencyKeys = ["police", "fire", "ambulance", "tourist_hotline"];

export default function EmergencyPanel({ emergency }: { emergency: EmergencyInfo | null }) {
  return <section className="border border-[#B33A32]/25 bg-[#F4D8D3] p-6"><p className="font-mono text-[10px] uppercase tracking-widest text-[#A43C30]">Emergency</p><h2 className="mt-3 font-serif text-3xl">Need help?</h2><div className="mt-5 space-y-2 text-sm">{Object.entries(emergency?.numbers || {}).filter(([key]) => emergencyKeys.includes(key)).map(([key, value]) => <p key={key} className="flex justify-between gap-3"><span className="capitalize">{key.replace("_", " ")}</span><a className="font-mono font-semibold underline" href={`tel:${String(value)}`}>{String(value)}</a></p>)}</div></section>;
}
