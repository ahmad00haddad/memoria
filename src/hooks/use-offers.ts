import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getMyOffers, getPublicOffers } from "@/lib/offers.functions";
import { countdown, type OfferView } from "@/lib/promotions";
import type { Period, Tier } from "@/lib/plans";

type State = { offers: OfferView[]; serverNow: string; receivedAt: number };

/**
 * العروض الظاهرة الآن. تُجلب من المتصفح بعد التحميل (لا تدخل HTML المخزَّن).
 * عند الفشل: لا عرض وloaded=false. العدّاد على ساعة الخادم، لا ساعة الجهاز.
 */
export function useOffers(who: "visitor" | "photographer" | null) {
  const publicFn = useServerFn(getPublicOffers);
  const mineFn = useServerFn(getMyOffers);
  const [state, setState] = useState<State | null>(null);
  const [now, setNow] = useState(0);
  // عرض انتهى عدّاده أُعيد الجلب لأجله مرة، حتى لا ندور إن أعاده الخادم.
  const refetched = useRef(new Set<string>());

  const reload = useCallback(async () => {
    if (!who) return;
    try {
      const res = who === "photographer" ? await mineFn() : await publicFn();
      const receivedAt = Date.now();
      setState({ offers: res.offers as OfferView[], serverNow: res.serverNow, receivedAt });
      setNow(receivedAt);
    } catch {
      setState(null);
    }
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [who]);

  useEffect(() => { reload(); }, [reload]);

  // الصفحة لا تُعاد كل ثانية: العدّاد يتحرك داخل البطاقة، وهنا مؤقت واحد لأقرب انتهاء.
  const clock = state && { serverNow: state.serverNow, receivedAt: state.receivedAt };
  const done = (offer: OfferView) => countdown(offer.endsAt, state!.serverNow, state!.receivedAt, now).done;

  useEffect(() => {
    if (!state) return;
    const serverNow = Date.parse(state.serverNow) + (Date.now() - state.receivedAt);
    const waits = state.offers.map((o) => Date.parse(o.endsAt) - serverNow).filter((ms) => ms > 0);
    if (!waits.length) return;
    const id = setTimeout(() => setNow(Date.now()), Math.min(...waits, 2 ** 31 - 100) + 50);
    return () => clearTimeout(id);
  }, [state, now]);

  const ended = state?.offers.find((o) => done(o) && !refetched.current.has(o.endsAt))?.endsAt;
  useEffect(() => {
    if (!ended) return;
    refetched.current.add(ended);
    reload();
  }, [ended, reload]);

  return {
    loaded: state !== null,
    reload,
    offerFor: (tier: Tier, period: Period) => {
      const offer = state?.offers.find((o) => o.tier === tier && o.period === period && !done(o));
      return offer ? { offer, clock: clock! } : null;
    },
  };
}
