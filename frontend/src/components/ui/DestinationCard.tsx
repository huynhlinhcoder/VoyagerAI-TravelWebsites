import { Link } from "react-router-dom";
import { formatVndLabel } from "../../lib/format";
import { normalizeDisplayText } from "../../lib/text";

interface DestinationCardProps {
  slug: string;
  name: string;
  country: string;
  days: string;
  budget: number;
  image: string;
}

export default function DestinationCard({
  slug,
  name,
  country,
  days,
  budget,
  image,
}: DestinationCardProps) {
  const displayName = normalizeDisplayText(name);
  const displayCountry = normalizeDisplayText(country);
  const fallbackImage = "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80";

  return (
    <Link
      to={`/destinations/${slug}`}
      className="group block overflow-hidden border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] transition duration-300 hover:-translate-y-1 hover:border-[#C85C3B] hover:shadow-[4px_4px_0px_#C85C3B]"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#171717]/10">
        <img
          src={image || fallbackImage}
          alt={displayName}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          onError={(event) => {
            if (event.currentTarget.src !== fallbackImage) event.currentTarget.src = fallbackImage;
          }}
        />
        <span className="absolute left-3 top-3 bg-[#171717]/80 px-2 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-white">
          {displayCountry}
        </span>
      </div>

      <div className="p-5">
        <h3 className="font-serif text-xl font-bold leading-snug text-[#171717] transition-colors group-hover:text-[#C85C3B]">
          {displayName}
        </h3>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#171717]/10 pt-3 font-mono text-[10px] uppercase tracking-wider text-[#171717]/60">
          <span>{days !== "—" ? `${days} DAYS` : "—"}</span>
          {budget > 0 ? (
            <span className="font-bold text-[#171717]">{formatVndLabel(budget)}</span>
          ) : null}
          <span className="ml-auto font-bold text-[#C85C3B]">KHÁM PHÁ →</span>
        </div>
      </div>
    </Link>
  );
}