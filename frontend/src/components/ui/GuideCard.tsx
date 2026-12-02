import { Link } from "react-router-dom";
import { formatVndLabel } from "../../lib/format";

interface GuideCardProps {
  id: string;
  name: string;
  city: string;
  languages: string[];
  pricePerDay: number;
  rating: number;
  reviews: number;
  verified: boolean;
  image: string;
}

export default function GuideCard({
  id,
  name,
  city,
  languages,
  pricePerDay,
  rating,
  reviews,
  verified,
  image,
}: GuideCardProps) {
  return (
    <Link
      to={`/guides/${id}`}
      className="group grid overflow-hidden border border-[#171717]/15 bg-white shadow-[3px_3px_0px_#171717] transition duration-300 hover:-translate-y-1 hover:border-[#C85C3B] hover:shadow-[4px_4px_0px_#C85C3B] md:grid-cols-[180px_1fr]"
    >
      <div className="relative h-56 overflow-hidden bg-[#171717]/10 md:h-full md:min-h-56">
        <img
          src={image}
          alt={name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#C85C3B]">
                {city}
              </p>
              <h3 className="mt-2 font-sans text-2xl font-semibold tracking-[-0.025em]">{name}</h3>
            </div>
            {verified ? (
              <span className="border border-[#7A8B72]/40 bg-[#DDE8D8] px-2 py-1 font-mono text-[8px] font-bold uppercase tracking-widest text-[#54724A]">
                Đã xác thực
              </span>
            ) : null}
          </div>

          <p className="mt-3 text-sm text-[#171717]/50">{languages.join(" · ")}</p>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-[#171717]/10 pt-4 font-mono text-[10px] uppercase tracking-widest">
          <span>
            {rating.toFixed(1)} ★ · {reviews}
          </span>
          <span>{formatVndLabel(pricePerDay)} / day</span>
        </div>
      </div>
    </Link>
  );
}
