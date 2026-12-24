import { useEffect, useRef } from "react";

// تركيز لوحة المفاتيح في النوافذ: يدخل النافذة، يبقى فيها، ويرجع للزر الذي فتحها.

const TABBABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), iframe, [tabindex="0"]:not([data-focus-end])';

/** العنصر الذي فتح النافذة. إن فُتحت من قائمة منسدلة فالقائمة ستختفي، فنأخذ زرّها. */
function currentOpener(): HTMLElement | null {
  const el = document.activeElement as HTMLElement | null;
  const menu = el?.closest('[role="menu"][aria-labelledby]');
  if (menu) return document.getElementById(menu.getAttribute("aria-labelledby")!);
  return el === document.body ? null : el;
}

function returnFocus(el: HTMLElement) {
  if (!el.matches(":disabled")) return el.focus({ preventScroll: true });
  // «موافقة» يتعطّل أثناء الإرسال: نرجع إليه حين يعود، إلا إن انتقل التركيز لمكان آخر
  const wait = new MutationObserver(() => {
    if (el.matches(":disabled")) return;
    wait.disconnect();
    if (document.activeElement === document.body) el.focus({ preventScroll: true });
  });
  wait.observe(el, { attributes: true, attributeFilter: ["disabled"] });
}

/** للنوافذ المكتوبة يدوياً: ضع ref على صندوق النافذة. busy: لا يغلقها Escape أثناء الإرسال. */
export function useDialogFocus<T extends HTMLElement = HTMLDivElement>(open: boolean, onClose: () => void, busy = false) {
  const box = useRef<T>(null);
  const live = useRef({ onClose, busy });
  live.current = { onClose, busy };
  // نلتقط الزر أثناء الرسم: autoFocus داخل النافذة يسبق useEffect
  const opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (open !== wasOpen.current) {
    if (open) opener.current = currentOpener();
    wasOpen.current = open;
  }

  useEffect(() => {
    const el = box.current;
    if (!open || !el) return;
    // التركيز على الصندوق نفسه لا على أول حقل، حتى لا تفتح لوحة مفاتيح الهاتف
    el.tabIndex = -1;
    el.style.outline = "none";
    if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      const at = document.activeElement;
      // نافذة أخرى فوق هذه تدير مفاتيحها بنفسها
      if (e.defaultPrevented || (at && at !== document.body && !el.contains(at))) return;
      if (e.key === "Escape" && !e.isComposing) {
        if (live.current.busy) return;
        e.preventDefault();
        live.current.onClose();
      } else if (e.key === "Tab") {
        const all = [...el.querySelectorAll<HTMLElement>(TABBABLE)].filter((x) => x.getClientRects().length > 0);
        const first = all[0] ?? el, last = all[all.length - 1] ?? el;
        const lost = !at || at === document.body || at === el;
        if (e.shiftKey ? lost || at === first : lost || at === last) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const at = document.activeElement;
      if (opener.current?.isConnected && (!at || at === document.body || el.contains(at))) returnFocus(opener.current);
    };
  }, [open]);

  return box;
}

type AutoFocus = { onOpenAutoFocus?: (e: Event) => void; onCloseAutoFocus?: (e: Event) => void };

/** لنوافذ Radix: بدون Trigger لا تعرف لمن ترجع التركيز، فيضيع على body. */
export function useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus }: AutoFocus): Required<AutoFocus> {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: (e) => {
      const el = currentOpener();
      opener.current = el && !(e.currentTarget as Node).contains(el) ? el : null;
      onOpenAutoFocus?.(e);
    },
    onCloseAutoFocus: (e) => {
      onCloseAutoFocus?.(e);
      if (e.defaultPrevented || !opener.current?.isConnected) return;
      e.preventDefault();
      returnFocus(opener.current);
    },
  };
}
