import { PackingGroup } from "../model/tripTools";

export default function PackingListPanel({ packing }: { packing: PackingGroup[] }) {
  return <section className="border border-[#171717]/10 bg-white p-6 lg:col-span-2"><p className="font-mono text-[10px] uppercase tracking-widest text-[#C85C3B]">Danh sách hành lý</p><div className="mt-5 grid gap-6 sm:grid-cols-2">{packing.map((group) => <div key={group.group}><h2 className="font-serif text-2xl">{group.group}</h2><ul className="mt-3 space-y-2 text-sm text-[#171717]/70">{group.items.map((item) => <li key={item}>□ {item}</li>)}</ul></div>)}</div></section>;
}
