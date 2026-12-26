import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/site/BrandLogo";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className = "",
}: {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center justify-center text-center py-12 px-6 ${className}`}>
      {Icon && (
        // الرمز نفسه واقف على خطه، والأيقونة داخل بابه
        <div dir="ltr" className="settle-in relative mb-6 border-b border-border px-9">
          <BrandMark className="h-28 w-auto text-foreground" />
          <Icon className="absolute left-[calc(2.25rem+34px)] top-[70px] h-[18px] w-[18px] -translate-x-1/2 text-[#2E2622]" strokeWidth={1.5} />
        </div>
      )}
      {title && <h3 className="font-serif text-xl text-foreground">{title}</h3>}
      {description && <p className="mt-2 text-sm text-muted-foreground max-w-md leading-relaxed">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}