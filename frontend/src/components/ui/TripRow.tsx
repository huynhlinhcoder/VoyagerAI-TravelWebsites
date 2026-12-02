import { Link } from "react-router-dom";
import { formatVndLabel, padDay } from "../../lib/format";

interface TripRowProps {
  index: number;
  to: string;
  destination: string;
  title: string;
  meta?: string;
  days: number;
  budget: number;
  status?: string;
}

export default function TripRow({
  index,
  to,
  destination,
  title,
  meta,
  days,
  budget,
  status,
}: TripRowProps) {
  return (
    <Link
      to={to}
      className="group grid gap-4 py-7 transition hover:px-3 md:grid-cols-[80px_1fr_auto_auto_auto] md:items-center"
    >
      <span className="font-mono text-xs text-[#171717]/40">
        {padDay(index + 1)}
      </span>

      <div>
        <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#C85C3B]">
          {destination}
        </p>
        <h3 className="mt-2 font-sans text-xl font-semibold tracking-[-0.025em]">{title}</h3>
        {meta ? <p className="mt-1 text-sm text-[#171717]/50">{meta}</p> : null}
      </div>

      <span className="font-mono text-xs">{padDay(days)} DAYS</span>
      <span className="font-mono text-xs md:text-right">{formatVndLabel(budget)}</span>

      <div className="flex items-center justify-between gap-6">
        {status ? (
          <span className="font-mono text-[9px] uppercase tracking-widest text-[#171717]/40">
            {status}
          </span>
        ) : null}
        <span className="hidden text-xl transition group-hover:translate-x-1 md:block">
          →
        </span>
      </div>
    </Link>
  );
}
