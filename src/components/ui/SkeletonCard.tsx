import { cn } from "@/lib/utils";

/** A photographer on the way: her door fills with light until the photo arrives. */
export function SkeletonCard({ delay = 0, className }: { delay?: number; className?: string }) {
  return (
    <div className={className}>
      <div className="light-door aspect-[3/4] w-full" style={{ animationDelay: `${delay}s` }} />
      <div className="space-y-2.5 pt-4">
        <div className="skeleton h-3.5 w-3/4 rounded-full" />
        <div className="skeleton h-3.5 w-1/2 rounded-full" />
      </div>
    </div>
  );
}

/** A booking on the way: a small door and two lines. */
export function SkeletonRow({ delay = 0, className }: { delay?: number; className?: string }) {
  return (
    <div className={cn("flex items-end gap-4 rounded-2xl border border-border bg-card px-4 pt-4", className)}>
      <span className="light-door h-[72px] w-[48px] shrink-0" style={{ animationDelay: `${delay}s` }} />
      <div className="flex-1 space-y-2.5 pb-4">
        <div className="skeleton h-4 w-3/4 rounded-full" />
        <div className="skeleton h-3 w-1/2 rounded-full" />
      </div>
    </div>
  );
}
