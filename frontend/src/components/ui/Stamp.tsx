export default function Stamp({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex h-24 w-24 rotate-[-12deg] items-center justify-center rounded-full border-2 border-[#B33A32]/60 text-center font-mono text-[9px] font-bold uppercase leading-4 tracking-widest text-[#B33A32] ${className}`}
    >
      {children}
    </div>
  );
}
