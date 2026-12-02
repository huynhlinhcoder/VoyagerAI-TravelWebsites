export default function Barcode({ bars = 18, className = "" }: { bars?: number; className?: string }) {
  return (
    <div className={`flex gap-[2px] ${className}`}>
      {Array.from({ length: bars }).map((_, index) => (
        <span
          key={index}
          className="h-8 w-[2px] bg-[#171717]/60"
          style={{ opacity: 0.3 + ((index * 7) % 5) / 10 }}
        />
      ))}
    </div>
  );
}
