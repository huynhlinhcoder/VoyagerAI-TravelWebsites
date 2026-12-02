import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import { destinationsApi } from "../../lib/api";

type Destination = { 
  name: string; 
  country?: string; 
  region?: string; 
  description?: string; 
  coverImage?: string 
};

const fallbackImage = "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1600&q=80";

export default function DestinationDetailPage() {
  const { slug } = useParams(); 
  const [destination, setDestination] = useState<Destination | null>(null); 
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { 
    if (!slug) return; 
    
    let active = true;
    setIsLoading(true);

    destinationsApi.get(slug)
      .then(({ destination: item }) => {
        if (active) setDestination(item as Destination);
      })
      .catch((err) => {
        if (active) setError(err.message || "Không tìm thấy điểm đến.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => { active = false; };
  }, [slug]);

  // TRẠNG THÁI LỖI
  if (error) {
    return (
      <section className="flex min-h-[60vh] flex-col items-center justify-center bg-[#F5F1E8] px-6 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#B33A32]/10 text-[#B33A32]">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-8 w-8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="font-serif text-3xl text-[#171717]">{error}</h2>
        <Link to="/destinations" className="mt-6 font-mono text-[11px] font-bold uppercase tracking-widest text-[#C85C3B] hover:underline underline-offset-4">
          ← Quay lại danh sách
        </Link>
      </section>
    );
  }

  // TRẠNG THÁI LOADING (Skeleton)
  if (isLoading || !destination) {
    return (
      <section className="relative min-h-[80vh] w-full animate-pulse overflow-hidden bg-[#171717]">
        <div className="absolute inset-0 bg-[#171717]/80" />
        <div className="relative mx-auto flex h-full min-h-[80vh] max-w-7xl flex-col justify-end pb-24 px-6 lg:px-10">
          <div className="h-4 w-32 rounded bg-white/20 mb-6" />
          <div className="h-16 w-3/4 max-w-2xl rounded bg-white/30 mb-6 sm:h-24" />
          <div className="h-4 w-2/3 max-w-xl rounded bg-white/20 mb-3" />
          <div className="h-4 w-1/2 max-w-md rounded bg-white/20" />
        </div>
      </section>
    );
  }

  // TRẠNG THÁI HIỂN THỊ CHI TIẾT
  return (
    <>
      {/* HERO SECTION (Ảnh bìa) */}
      <section className="relative min-h-[80vh] overflow-hidden bg-[#171717] px-6 text-white lg:px-10 flex flex-col justify-end pb-20 sm:pb-32 animate-in fade-in duration-1000">
        
        {/* Ảnh nền */}
        <img 
          src={destination.coverImage || fallbackImage} 
          alt={destination.name} 
          className="absolute inset-0 h-full w-full object-cover opacity-50 transition-transform duration-[20s] ease-out hover:scale-105" 
          onError={(e) => { if (e.currentTarget.src !== fallbackImage) e.currentTarget.src = fallbackImage; }}
        />
        
        {/* Lớp gradient che phủ */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-[#171717]/40 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#171717]/80 via-transparent to-transparent" />

        {/* Cụm thông tin Header */}
        <div className="relative z-10 mx-auto w-full max-w-7xl">
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-1000 ease-out fill-mode-both" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.25em] text-[#E6AD93]">
              <span className="h-px w-6 bg-[#E6AD93]"></span>
              <p>
                {destination.region || "Khu vực"} <span className="mx-2 opacity-50">/</span> {destination.country || "Quốc gia"}
              </p>
            </div>
            
            <h1 className="mt-6 font-serif text-6xl font-medium tracking-[-0.04em] sm:text-7xl lg:text-[7.5rem] drop-shadow-sm">
              {destination.name}.
            </h1>
            
            <p className="mt-8 max-w-2xl text-[15px] leading-relaxed text-white/75 sm:text-base">
              {destination.description || "Một điểm đến tuyệt vời, nơi những câu chuyện cũ hòa quyện với nhịp sống hiện đại. Khám phá thành phố này theo cách của riêng bạn."}
            </p>
          </div>
        </div>
      </section>

      {/* CALL TO ACTION (Lên kế hoạch) */}
      <section className="bg-[#F5F1E8] px-6 py-24 lg:px-10">
        <div className="mx-auto max-w-4xl border-[1.5px] border-dashed border-[#171717]/15 bg-white p-10 sm:p-16 shadow-[0_20px_50px_rgba(23,23,23,0.03)] relative overflow-hidden rounded-xl animate-in fade-in slide-in-from-bottom-8 duration-700 ease-out fill-mode-both" style={{ animationDelay: '600ms' }}>
          
          {/* Cắt góc tạo hình vé */}
          <div className="absolute -left-4 -top-4 h-8 w-8 rounded-full bg-[#F5F1E8] border-r-[1.5px] border-b-[1.5px] border-dashed border-[#171717]/15"></div>
          <div className="absolute -right-4 -bottom-4 h-8 w-8 rounded-full bg-[#F5F1E8] border-l-[1.5px] border-t-[1.5px] border-dashed border-[#171717]/15"></div>
          
          <div className="text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-10">
            <div className="flex-1">
              <PageHeader 
                eyebrow="Plan your route" 
                title={<>Go at your <i className="text-[#C85C3B] pr-1">pace.</i></>} 
                description={`Tạo ngay một hành trình cá nhân hóa đến ${destination.name}. Chọn số ngày, đặt ngân sách và để ROUTE gợi ý phần còn lại.`} 
              />
            </div>
            
            <Link 
              to={`/trips/new?destinationSlug=${slug}`} 
              className="group flex flex-none items-center gap-3 bg-[#171717] px-8 py-5 text-[13px] font-semibold text-white transition-all duration-300 hover:bg-[#C85C3B] hover:shadow-lg hover:shadow-[#C85C3B]/20 whitespace-nowrap"
            >
              <span className="uppercase tracking-[0.15em]">Tạo hành trình</span>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1.5">
                <path fillRule="evenodd" d="M16.28 11.47a.75.75 0 010 1.06l-7.5 7.5a.75.75 0 01-1.06-1.06L14.69 12 7.72 5.03a.75.75 0 011.06-1.06l7.5 7.5z" clipRule="evenodd" />
              </svg>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}