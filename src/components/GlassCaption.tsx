import { useEffect, useState, type ReactNode } from "react";
import type { GlassCard } from "@/components/liquid-glass/glass-card";

/**
 * تجربة liquid-glass: بطاقة زجاجية فوق صورة الغلاف. المحرّك يُحمَّل على الشاشات
 * الكبيرة فقط، وقبل تحميله تظهر البطاقة العادية.
 * لا تضف elastic-* على هذا العنصر: الزجاج له حركته الخاصة.
 */
export function GlassCaption({ children }: { children: ReactNode }) {
  const [Card, setCard] = useState<typeof GlassCard | null>(null);

  useEffect(() => {
    if (!window.matchMedia("(min-width: 640px)").matches) return;
    let alive = true;
    // بعد انتهاء حركة دخول الغلاف (0.9s) حتى لا يُصوَّر الخلف وهو يتحرك
    const timer = window.setTimeout(() => {
      import("@/components/liquid-glass/glass-card").then((m) => {
        if (alive) setCard(() => m.GlassCard);
      });
    }, 1000);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);

  if (!Card) {
    return (
      <div className="bg-ivory/95 text-charcoal backdrop-blur-sm border border-border rounded-sm p-4 shadow-elegant">
        {children}
      </div>
    );
  }
  return (
    <Card tint={0.55} blur={6} className="relative rounded-2xl p-4">
      {children}
    </Card>
  );
}
