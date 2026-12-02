import { Link } from "react-router-dom";
import { formatVndLabel } from "../../lib/format";

interface TourCardProps {
  id: string;
  title: string;
  destination: string;
  durationDays: number;
  pricePerPerson: number;
  seatsLeft: number;
  rating: number;
  cover: string;
}

export default function TourCard({
  id,
  title,
  destination,
  durationDays,
  pricePerPerson,
  seatsLeft,
  rating,
  cover,
}: TourCardProps) {
  return (
    <Link
      to={`/tours/${id}`}
      className="group block overflow-hidden border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] transition duration-300 hover:-translate-y-1 hover:border-[#C85C3B] hover:shadow-[4px_4px_0px_#C85C3B]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#171717]/10">
        <img
          src={cover}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 bg-[#171717]/80 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
          {destination}
        </div>
      </div>

      <div className="p-5">
        <h3 className="font-serif text-xl font-bold leading-snug text-[#171717] transition-colors group-hover:text-[#C85C3B]">{title}</h3>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#171717]/10 pt-4 font-mono text-[10px] uppercase tracking-wider text-[#171717]/60">
          <span>{String(durationDays).padStart(2, "0")} days</span>
          <span>{rating.toFixed(1)} ★</span>
          <span>{seatsLeft} seats</span>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#171717]/10 pt-3">
          <span className="font-mono text-sm font-bold text-[#171717]">{formatVndLabel(pricePerPerson)}</span>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C85C3B] transition group-hover:translate-x-1">
            XEM TOUR →
          </span>
        </div>
      </div>
    </Link>
  );
}
