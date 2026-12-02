import { useState } from "react";
import { Link } from "react-router-dom";

export default function BecomeGuidePage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: "Tôi là người bản địa nhưng chưa có Thẻ Hướng dẫn viên Tổng cục, liệu có tham gia được không?",
      a: "Có. ROUTE phân chia rõ hai cấp bậc: Hướng dẫn viên chuyên nghiệp (có thẻ Tổng cục/Sở Du lịch) và Người dẫn đường bản địa (Local Expert / Storyteller). Với người bản địa, chúng tôi tập trung thẩm định sự am hiểu văn hoá thực tế, uy tín tại địa phương và kỹ năng an toàn dã ngoại. ROUTE cũng hỗ trợ kết nối bạn với các khoá đào tạo nghiệp vụ chuẩn chỉnh.",
    },
    {
      q: "Thù lao và tiền tip được phân chia và thanh toán như thế nào?",
      a: "Bạn nhận 85% - 92% giá trị tour thực tế. Tiền đặt cọc 30% của du khách được giữ an toàn tại tài khoản bảo chứng Trust Vault và tự động giải ngân về tài khoản ngân hàng của bạn trong vòng 24 giờ sau khi chuyến đi kết thúc tốt đẹp. Tiền tip là 100% của bạn, hệ thống không giữ bất kỳ phần trăm nào.",
    },
    {
      q: "Chính sách hủy tour & hoàn tiền khi thời tiết diễn biến xấu ra sao?",
      a: "Trong trường hợp thiên tai, bão lũ hoặc cảnh báo an toàn từ chính quyền địa phương, chính sách Bất khả kháng của ROUTE được kích hoạt: Du khách được đổi ngày miễn phí hoặc bảo lưu cọc, đồng thời Guide được hỗ trợ một phần chi phí chuẩn bị thực địa đã phát sinh.",
    },
    {
      q: "Tôi có thể tự thiết kế và định giá tour độc bản của mình không?",
      a: "Hoàn toàn có thể! Đây chính là triết lý cốt lõi của ROUTE. Bạn là người quyết định lộ trình, số lượng khách tối đa (thường từ 2-8 người), các trải nghiệm đặc sản và mức giá trên mỗi người. Ban biên tập ROUTE chỉ hỗ trợ trau chuốt hình ảnh và biên tập lời giới thiệu để tôn vinh chuyến đi của bạn.",
    },
  ];

  return (
    <div className="bg-[#F5F1E8] text-[#171717]">
      {/* 1. HERO SECTION */}
      <section className="relative border-b border-[#171717]/15 px-6 pb-20 pt-14 lg:px-10 lg:pb-28 lg:pt-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/15 pb-4">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#C85C3B]" />
              HỒ SƠ GIA NHẬP BẢN ĐỊA // MÃ ĐỊNH DANH GUIDE-HQ-2026
            </div>
            <div className="border border-[#7A8B72] bg-[#7A8B72]/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#53634C]">
              CHỨNG CHỈ TIÊU CHUẨN // QUY CHUẨN 2026
            </div>
          </div>

          <div className="grid items-start gap-12 lg:grid-cols-[1.1fr_0.9fr]">
            {/* Cột trái: Văn bản & Thống kê */}
            <div>
              <h1 className="font-serif text-5xl font-semibold leading-[1.08] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
                Trở thành Người dẫn đường của ROUTE.
              </h1>
              <p className="mt-7 max-w-2xl text-lg leading-relaxed text-[#171717]/75">
                Kết nối sự thấu suốt vùng đất với những cộng đồng nguyên bản. Bạn nắm thông tin một hành trình, hãy biến nó thành một chuyến đi sống trọn vẹn văn hoá địa phương.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  to="/register"
                  className="route-btn route-btn-accent shadow-[3px_3px_0px_#171717] px-6 py-4 text-xs tracking-widest uppercase font-bold"
                >
                  Đăng ký trở thành Hướng dẫn viên →
                </Link>
                <a
                  href="#quy-trinh"
                  className="border border-[#171717]/25 bg-white/70 px-5 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#171717] transition hover:border-[#171717] hover:bg-white"
                >
                  Quy tắc Đạo đức Hướng dẫn viên (PDF)
                </a>
              </div>

              {/* 3 Chỉ số KPI thực địa */}
              <div className="mt-14 grid grid-cols-1 gap-6 border-t border-dashed border-[#171717]/20 pt-8 sm:grid-cols-3">
                <div className="border-l-2 border-[#C85C3B] pl-4">
                  <p className="font-mono text-2xl font-bold text-[#171717]">85% - 92%</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#171717]/60">
                    Lượng nhận thực / Tour
                  </p>
                </div>
                <div className="border-l-2 border-[#7A8B72] pl-4">
                  <p className="font-mono text-2xl font-bold text-[#171717]">TỐI ĐA 100</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#171717]/60">
                    Khách / Mùa tour bảo tồn
                  </p>
                </div>
                <div className="border-l-2 border-[#B33A32] pl-4">
                  <p className="font-mono text-2xl font-bold text-[#171717]">1.450.000.000 đ</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-[#171717]/60">
                    Bảo hiểm trách nhiệm
                  </p>
                </div>
              </div>
            </div>

            {/* Cột phải: Voucher Passport Card phong cách biên tập */}
            <div className="relative">
              <div className="rotate-[1.5deg] border border-[#171717]/20 bg-white p-6 shadow-[4px_4px_0px_#171717] transition-all hover:rotate-0">
                <div className="relative overflow-hidden aspect-[4/3] w-full">
                  <img
                    src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80"
                    alt="Guide thực địa bản Sín Chải"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute right-3 top-3 border border-[#B33A32] bg-[#B33A32] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-white shadow-[2px_2px_0px_rgba(0,0,0,0.5)]">
                    APPROVED GUIDE PASSPORT
                  </div>
                </div>
                <div className="mt-5 border-t border-dashed border-[#171717]/20 pt-4">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#171717]/60">
                    <span>HÀ GIANG // ĐỈNH CHIÊU LẦU THI</span>
                    <span className="text-[#C85C3B] font-bold">THỰC ĐỊA 2026</span>
                  </div>
                  <p className="mt-3 font-serif italic text-sm text-[#171717]/85">
                    "Dẫn một tuyến đường qua bản Sín Chải để du khách ăn bữa cơm ấm cùng người Mông và hiểu về nếp nhà của họ."
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. BA ĐẶC QUYỀN CHỈ CÓ TẠI ROUTE */}
      <section className="border-b border-[#171717]/15 bg-[#E9E2D4] px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
                LỢI THẾ ĐỒNG HÀNH // TIÊU CHUẨN
              </p>
              <h2 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">
                Ba đặc quyền chỉ có tại ROUTE:
              </h2>
            </div>
            <p className="max-w-md text-sm text-[#171717]/70">
              Thiết kế dành cho những người kể chuyện thực thụ, bảo đảm sự tự do sáng tạo và an toàn tài chính trọn vẹn.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {/* Card 1: Terracotta */}
            <div className="relative border border-[#171717]/20 bg-[#F5F1E8] p-8 shadow-[3px_3px_0px_#171717]">
              <div className="flex h-12 w-12 items-center justify-center bg-[#C85C3B] text-white font-mono font-bold text-lg">
                01
              </div>
              <p className="mt-6 font-mono text-[10px] font-bold uppercase tracking-widest text-[#C85C3B]">
                MỨC THU LAO MINH BẠCH
              </p>
              <h3 className="mt-2 font-serif text-2xl font-semibold">
                Bảo chứng thu nhập & 100% Trực Tiếp
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#171717]/75">
                Nhận thù lao trực tiếp từ du khách, giữ lại đến 92% giá trị tour sau thuế và phí bảo chứng. ROUTE không áp mức chiết khấu ẩn, thanh toán được bảo lãnh tự động qua Trust Vault khi tour hoàn tất.
              </p>
              <div className="mt-6 border-t border-dashed border-[#171717]/20 pt-4 font-mono text-[10px] uppercase tracking-wider text-[#171717]/50">
                100% AN TOÀN KÝ QUỸ
              </div>
            </div>

            {/* Card 2: Moss Green */}
            <div className="relative border border-[#171717]/20 bg-[#F5F1E8] p-8 shadow-[3px_3px_0px_#171717]">
              <div className="flex h-12 w-12 items-center justify-center bg-[#53634C] text-white font-mono font-bold text-lg">
                02
              </div>
              <p className="mt-6 font-mono text-[10px] font-bold uppercase tracking-widest text-[#53634C]">
                ĐỘC BẢN & BẢO TỒN
              </p>
              <h3 className="mt-2 font-serif text-2xl font-semibold">
                Khám phá mở & Tự định đoạt
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#171717]/75">
                Tự do thiết kế lịch trình độc bản theo sự am hiểu của riêng bạn: từ trải nghiệm hái chè shan tuyết cổ thụ, cắm trại trên đỉnh Chiêu Lầu Thi đến tìm hiểu phong tục người Dao đỏ. Không rập khuôn theo tour đại trà.
              </p>
              <div className="mt-6 border-t border-dashed border-[#171717]/20 pt-4 font-mono text-[10px] uppercase tracking-wider text-[#171717]/50">
                QUY MÔ NHỎ: TỐI ĐA 8 KHÁCH
              </div>
            </div>

            {/* Card 3: Stamp Red */}
            <div className="relative border border-[#171717]/20 bg-[#F5F1E8] p-8 shadow-[3px_3px_0px_#171717]">
              <div className="flex h-12 w-12 items-center justify-center bg-[#B33A32] text-white font-mono font-bold text-lg">
                03
              </div>
              <p className="mt-6 font-mono text-[10px] font-bold uppercase tracking-widest text-[#B33A32]">
                AN TOÀN HÀNH TRÌNH
              </p>
              <h3 className="mt-2 font-serif text-2xl font-semibold">
                Hỗ trợ y tế & Cứu hộ 24/7 toàn tuyến
              </h3>
              <p className="mt-4 text-sm leading-relaxed text-[#171717]/75">
                Đội ngũ ROUTE kết nối trực tiếp với trung tâm y tế và trạm cứu hộ địa phương trên mọi cung đường. Mọi thành viên trong đoàn và Guide đều được bảo hiểm tai nạn du lịch với hạn mức lên tới 1.45 tỷ đồng.
              </p>
              <div className="mt-6 border-t border-dashed border-[#171717]/20 pt-4 font-mono text-[10px] uppercase tracking-wider text-[#171717]/50">
                BẢO HIỂM TRÁCH NHIỆM 1.45 TỶ
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. QUY TRÌNH 4 BƯỚC */}
      <section id="quy-trinh" className="border-b border-[#171717]/15 px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              STANDARDIZED ONBOARDING // LỘ TRÌNH GIA NHẬP
            </p>
            <h2 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">
              Quy trình 4 bước trở thành Guide chính thức
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base text-[#171717]/70">
              Quy trình kiểm định công phu nhằm giữ gìn bản sắc văn hóa và sự an toàn tuyệt đối cho cả du khách lẫn người dẫn đường.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                badge: "ONLINE DOSSIER",
                title: "Đăng ký & Gửi chứng chỉ",
                desc: "Điền hồ sơ trực tuyến gồm: CCCD, thẻ HDV (nếu có), kinh nghiệm thực tế tại địa bàn và ý tưởng về ít nhất một lộ trình đặc sắc.",
                tag: "THỜI GIAN: 15 PHÚT",
              },
              {
                step: "02",
                badge: "FIELD AUDIT",
                title: "Thẩm định hồ sơ thực địa",
                desc: "Chuyên gia văn hóa và an toàn của ROUTE sẽ đồng hành cùng bạn trên 1 chuyến đi thử nghiệm để đánh giá kiến thức văn hóa và kỹ năng xử lý tình huống.",
                tag: "THỜI GIAN: 02 - 03 NGÀY",
              },
              {
                step: "03",
                badge: "ETHICS SIGNING",
                title: "Ký quỹ tác nhiệm văn hóa",
                desc: "Ký cam kết bảo tồn văn hóa, tôn trọng phong tục tập quán bản địa và nhận bộ quân tư trang Guide chính thức từ ROUTE.",
                tag: "BẢO CHỨNG MINH BẠCH",
              },
              {
                step: "04",
                badge: "FIRST LAUNCH",
                title: "Mở tour & Đón khách đầu tiên",
                desc: "Xuất bản trang tour cá nhân, thiết lập lịch đón khách và nhận các booking đầu tiên được bảo chứng bởi hệ thống ROUTE.",
                tag: "SẴN SÀNG KHỞI HÀNH",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative border border-[#171717]/20 bg-white p-6 shadow-[2.5px_2.5px_0px_#171717]"
              >
                <div className="flex items-center justify-between border-b border-dashed border-[#171717]/15 pb-4">
                  <span className="font-mono text-3xl font-bold text-[#C85C3B]">{item.step}</span>
                  <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#171717]/50">
                    {item.badge}
                  </span>
                </div>
                <h3 className="mt-5 font-serif text-xl font-semibold">{item.title}</h3>
                <p className="mt-3 text-xs leading-relaxed text-[#171717]/70">{item.desc}</p>
                <div className="mt-6 border-t border-dashed border-[#171717]/15 pt-3 font-mono text-[9px] font-bold uppercase tracking-widest text-[#53634C]">
                  {item.tag}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. CÂU HỎI THƯỜNG GẶP */}
      <section className="border-b border-[#171717]/15 px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#C85C3B]">
              HỎI ĐÁP & HỖ TRỢ // FAQ
            </p>
            <h2 className="mt-2 font-serif text-4xl font-semibold sm:text-5xl">
              Câu hỏi thường gặp về vai trò Guide
            </h2>
            <p className="mt-3 text-sm text-[#171717]/65">
              Mọi quy định và điều khoản được giải thích minh bạch để bạn an tâm gắn bó lâu dài cùng ROUTE.
            </p>
          </div>

          <div className="mt-12 space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="border border-[#171717]/20 bg-white transition shadow-[2px_2px_0px_rgba(23,23,23,0.1)]"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between p-6 text-left"
                >
                  <span className="font-serif text-lg font-medium text-[#171717]">{faq.q}</span>
                  <span className="ml-4 font-mono text-xl text-[#C85C3B]">
                    {openFaq === i ? "−" : "+"}
                  </span>
                </button>
                {openFaq === i && (
                  <div className="border-t border-dashed border-[#171717]/15 px-6 pb-6 pt-4 text-sm leading-relaxed text-[#171717]/75">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. BOTTOM CTA CARD */}
      <section className="px-6 py-20 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="relative overflow-hidden border border-[#171717] bg-[#C85C3B] p-10 text-white shadow-[6px_6px_0px_#171717] md:p-16">
            <div className="relative z-10 mx-auto max-w-3xl text-center">
              <span className="inline-block border border-white/30 bg-black/20 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.2em]">
                GIA NHẬP ĐỘI NGŨ GUIDE BẢN ĐỊA
              </span>
              <h2 className="mt-5 font-serif text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
                Nơi vẻ đẹp nguyên bản gặp gỡ những bước chân biết trân quý.
              </h2>
              <p className="mt-6 text-base leading-relaxed text-white/85">
                Gia nhập cộng đồng hơn 120 Nghệ nhân và người dẫn đường có nguyên phong tại địa phương để sẻ chia trọn vẹn nét quyến rũ trong từng góc phố.
              </p>

              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/register"
                  className="border border-[#171717] bg-white px-8 py-4 font-mono text-xs font-bold uppercase tracking-widest text-[#171717] shadow-[3px_3px_0px_#171717] transition hover:bg-[#F5F1E8]"
                >
                  ĐĂNG KÝ HỒ SƠ NGAY →
                </Link>
                <Link
                  to="/terms"
                  className="border border-white/40 bg-black/20 px-6 py-4 font-mono text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-black/30"
                >
                  Quy chế & Tiêu chuẩn Hội viên
                </Link>
              </div>

              <div className="mt-12 flex flex-wrap items-center justify-center gap-6 border-t border-white/20 pt-6 font-mono text-[10px] uppercase tracking-widest text-white/70">
                <span>BẢO HIỂM DU LỊCH // TOÀN TUYẾN</span>
                <span>•</span>
                <span>THANH TOÁN AN TOÀN // TRUST VAULT</span>
                <span>•</span>
                <span>HỖ TRỢ KHẨN CẤP 24/7</span>
              </div>
            </div>

            {/* Decorative background watermark */}
            <div className="pointer-events-none absolute -bottom-10 -right-10 select-none font-serif text-[180px] font-bold leading-none text-white/5">
              ROUTE
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
