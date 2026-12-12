import nexaMark from "@/assets/nexa-mark.png";
import { cn } from "@/lib/utils";

export function BrandMark({ className, size = 28 }: { className?: string; size?: number }) {
  return (
    <img
      src={nexaMark}
      alt="Nexa"
      width={size}
      height={size}
      loading="lazy"
      className={cn("shrink-0 select-none", className)}
      style={{ width: size, height: size }}
    />
  );
}

export function BrandLockup({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BrandMark size={26} />
      <span className="font-display text-[15px] font-semibold tracking-tight">Nexa</span>
    </div>
  );
}
