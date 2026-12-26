import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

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
    <div className={`flex flex-col items-center justify-center text-center py-8 px-5 ${className}`}>
      {Icon && <Icon className="mb-3 size-6 text-muted-foreground" strokeWidth={1.5} />}
      {title && <h3 className="font-serif text-lg font-medium leading-relaxed text-foreground">{title}</h3>}
      {description && <p className="mt-1.5 max-w-sm text-[15px] leading-[1.8] text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}