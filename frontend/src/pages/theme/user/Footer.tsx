import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-[#171717]/20 bg-[#171717] text-white">
      {/* TOP DESK INFO STRIP */}
      <div className="border-b border-white/10 px-6 py-10 sm:px-10 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr]">
            {/* BRAND IDENT */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="font-serif text-2xl font-bold tracking-tight text-white">
                  ROUTE
                </span>
                <span className="font-mono text-[9px] uppercase tracking-widest text-[#C85C3B] bg-[#C85C3B]/10 px-2 py-0.5 rounded border border-[#C85C3B]/30">
                  OFFICIAL ARCHIVE
                </span>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-white/60">
                A curated transit publication and booking folio for overland rail, coastal ferry, and bespoke passage across Indochina and Southeast Asia.
              </p>
              <div className="pt-2 font-mono text-[10px] uppercase tracking-wider text-white/40">
                <span>EST. 1994</span> · <span>DISPATCH OFFICE CENTRAL</span>
              </div>
            </div>

            {/* TRANSIT DESKS */}
            <div className="space-y-3 font-mono text-xs">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#E6AD93]">
                TRANSIT DESKS
              </p>
              <ul className="space-y-2 text-white/60 text-[11px]">
                <li className="hover:text-white transition">Hanoi Central Station, Platform 01</li>
                <li className="hover:text-white transition">Da Nang Coastal Junction, Quayside B</li>
                <li className="hover:text-white transition">Saigon Colonial Terminal, Concourse C</li>
                <li className="hover:text-white transition">Dong Van High Plateau Outpost, Kilometre 0</li>
              </ul>
            </div>

            {/* STATION REGISTERS */}
            <div className="space-y-3 font-mono text-xs">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#E6AD93]">
                STATION REGISTERS
              </p>
              <ul className="space-y-2 text-white/60 text-[11px]">
                <li>
                  <Link to="/trips/public" className="hover:text-white transition">
                    Archival Index (Hành trình)
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-white transition">
                    Tariff & Timetables (Bảng giá)
                  </Link>
                </li>
                <li>
                  <Link to="/tours" className="hover:text-white transition">
                    Passage Folio (Tours độc bản)
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="hover:text-white transition">
                    Local Calendar (Sự kiện)
                  </Link>
                </li>
                <li>
                  <Link to="/destinations" className="hover:text-white transition">
                    Topographic Maps (Điểm đến)
                  </Link>
                </li>
                <li>
                  <Link to="/become-guide" className="hover:text-white transition">
                    Guide Dispatch Register (Gia nhập)
                  </Link>
                </li>
              </ul>
            </div>

            {/* DISPATCH TELETYPE NEWSLETTER */}
            <div className="space-y-3">
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#E6AD93]">
                DISPATCH TELEGRAPH
              </p>
              <p className="text-xs text-white/60 leading-relaxed">
                Nhận công điện thông báo các tuyến tàu đêm, vé phà biển và mùa hoa vùng cao trước 48h.
              </p>
              <form onSubmit={(e) => { e.preventDefault(); alert("Đã ghi danh nhận bản tin lữ hành."); }} className="mt-3 flex">
                <input
                  type="email"
                  required
                  placeholder="thu-ky@domain.vn"
                  className="w-full border border-white/20 bg-white/5 px-3 py-2 text-xs text-white placeholder-white/40 outline-none focus:border-[#C85C3B]"
                />
                <button
                  type="submit"
                  className="bg-[#C85C3B] px-4 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-[#b33a32] transition"
                >
                  GHI DANH
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM LEGAL AND FORM NUMBER */}
      <div className="px-6 py-6 sm:px-10 lg:px-12">
        <div className="mx-auto max-w-7xl flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between font-mono text-[10px] text-white/40">
          <div className="flex flex-wrap items-center gap-4">
            <span>© ROUTE Travel Pass Archive. All rights reserved.</span>
            <span>·</span>
            <Link to="/terms" className="hover:text-white transition">
              Khế ước vận hành
            </Link>
            <span>·</span>
            <Link to="/privacy" className="hover:text-white transition">
              Bảo mật điện tín
            </Link>
          </div>
          <div className="flex items-center gap-4 text-white/50">
            <span>STATION CALL: +84 (0) 24 3824 1956</span>
            <span className="font-bold text-[#E6AD93]">
              FORM NO. 104-X // NON-TRANSFERABLE
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}