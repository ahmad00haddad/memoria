import { useState } from "react";
import { toast } from "sonner";
import { Flag, X } from "lucide-react";
import { useDialogFocus } from "@/hooks/use-dialog-focus";
import { t as tr } from "@/i18n";

// رابط هادئ تحت المحادثة: "إبلاغ عن إساءة" — يصل للإدارة فوراً، والطرف الآخر لا يعرف
export function ChatReport({ send, label }: { send: (details: string) => Promise<unknown>; label?: string }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useDialogFocus(open, () => setOpen(false), busy);
  const submit = async () => {
    setBusy(true);
    try { await send(text); setDone(true); }
    catch (e: any) { toast.error(e?.message || tr("تعذّر الإرسال")); }
    finally { setBusy(false); }
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="relative after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-[''] mt-3 inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
        <Flag className="h-3 w-3" /> {label ?? tr("إبلاغ عن إساءة")}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setOpen(false)}>
          <div ref={box} role="dialog" aria-modal="true" aria-label={tr("إبلاغ عن إساءة")} onClick={(e) => e.stopPropagation()} className="elastic-modal relative w-full max-w-md rounded-xl border border-border bg-background p-6 shadow-elegant">
            <button onClick={() => setOpen(false)} aria-label={tr("إغلاق")} className="absolute end-3 top-3 text-muted-foreground"><X className="h-5 w-5" /></button>
            {done ? (
              <div className="py-4 text-center">
                <h2 className="font-serif text-xl">{tr("وصلنا بلاغكِ")}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{tr("فريق ميموريا يراجعه ويتواصل معكِ. الطرف الآخر لا يعرف بالبلاغ.")}</p>
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="font-serif text-xl">{tr("إبلاغ عن إساءة")}</h2>
                <p className="text-xs text-muted-foreground">{tr("كلام مسيء، ضغط أو تهديد، طلب دفع خارج المنصّة، أو رابط مشبوه. الرسائل محفوظة عندنا، فاكتبي باختصار ماذا حدث.")}</p>
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={2000} placeholder={tr("ماذا حدث؟")}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
                <button onClick={submit} disabled={busy || text.trim().length < 5} className="w-full rounded-full bg-charcoal py-2.5 text-sm text-ivory dark:ring-1 dark:ring-gold/40 disabled:opacity-50">{tr("إرسال البلاغ")}</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
