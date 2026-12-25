import { motion, AnimatePresence } from "framer-motion";
import { getLang, dirOf } from "@/i18n";
import { g } from "@/hooks/use-gender";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageLoader } from "@/components/ui/loading";
import { useEffect, useMemo, useRef, useState } from "react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CheckCircle2, XCircle, ScrollText, Copy, Clock, Lock, EyeOff, Eye, Banknote, Camera, Image as ImageIcon, Edit3, Send, Upload, Trash2, ImagePlus, Star, Info, MoreHorizontal, ArrowLeft, ArrowRight, MessageSquare, ListChecks, LayoutGrid, Lightbulb, X, ChevronDown } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { ensureGallery, addGalleryPhoto, deleteGalleryPhoto, updateGallery, getGalleryForPhotographer } from "@/lib/gallery.functions";
import { buildClientWhatsAppMessage } from "@/components/dashboard/ManualBookingSheet";
import { confirmBookingAfterDeposit, softDeleteBooking, regenerateBookingToken
} from "@/lib/booking.functions";
import { createContractForBooking } from "@/lib/contracts.functions";
import { cancelBooking } from "@/lib/cancellation.functions";
import { approveBookingRequest, rejectBookingRequest, rejectDepositProof, markRefundSent } from "@/lib/approval.functions";
import { WhatsAppQuickSend } from "@/components/WhatsAppQuickSend";
import { ShotList } from "@/components/ShotList";
import { watermarkImageFile } from "@/lib/watermark";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { CopyButton } from "@/components/ui/copy-button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { hapticVibrate } from "@/lib/utils";
import { daysFromToday, relativeDay, ageLabel } from "@/components/dashboard/focus";
// استبدال الكتابات المباشرة بـ server functions آمنة (لها audit trail + تحقق ملكية)
import {
  updateProductionStage,
  markFinalPaymentReceived,
  updateBookingStatus,
  saveBookingSelectionLink,
  saveDeliveryLink,
} from "@/lib/production.functions";
import { AlertTriangle } from "lucide-react";
import { locale } from "@/i18n";
import { DoorSteps, bookingStages } from "@/components/DoorSteps";
import { t as tr, tx } from "@/i18n";
import { usePlan } from "@/hooks/use-plan";
import { BookingExtrasPanel, ClientHistory } from "@/components/BookingExtras";
import { externalHosts } from "@/lib/chat-links";
import { ChatReport } from "@/components/ChatReport";
import { reportChatAsPhotographer } from "@/lib/profile-reports.functions";
import { PackageFacts, hasFacts } from "@/components/PackageFacts";

export const Route = createFileRoute("/_authenticated/dashboard/bookings/$id")({
  component: BookingDetail,
  errorComponent: BookingDetailError,
});

function BookingDetailError({ error, reset }: any) {
  // A stale deploy chunk failed to load: reload into the new build instead of showing an error
  if (typeof window !== "undefined") (window as any).__memoriaChunkReload?.(error);
  return _BookingDetailErrorBody(reset);
}

const statusLabels: Record<string, string> = {
  quote: "عرض سعر",
  pending_deposit: "بانتظار العربون",
  confirmed: "مؤكّد",
  completed: "مكتمل",
  cancelled: "ملغى",
};

const statusTone: Record<string, string> = {
  quote: "bg-secondary text-muted-foreground",
  pending_deposit: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  confirmed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  completed: "bg-gold/15 text-gold",
  cancelled: "bg-destructive/10 text-destructive",
};

function _BookingDetailErrorBody(reset: () => void) {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center space-y-6">
      <div className="h-16 w-16 bg-destructive/10 rounded-full flex items-center justify-center">
        <AlertTriangle className="h-8 w-8 text-destructive" />
      </div>
      <div className="space-y-2 max-w-md">
        <h1 className="font-serif text-2xl">{tr("عذراً! حدث خطأ أثناء تحميل الحجز")}</h1>
        <p className="text-muted-foreground text-sm">{tr("بيانات هذا الحجز قد تكون غير مكتملة أو تم حذفها.")}</p>
      </div>
      <button onClick={reset} className="bg-charcoal text-ivory dark:bg-gold dark:text-charcoal px-6 py-2 rounded-full hover:opacity-90 transition text-sm active:scale-95 transition-transform duration-200">
        {tr("إعادة المحاولة")}
      </button>
    </div>
  );
}

type TabKey = "overview" | "chat" | "production" | "gallery";

function normalizeWa(phone?: string | null) {
  if (!phone) return "";
  let p = phone.replace(/[^\d]/g, "");
  if (p.startsWith("00")) p = p.slice(2);
  if (p.startsWith("0")) p = "962" + p.slice(1);
  return p;
}

function BookingDetail() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const confirm = useConfirm();
  const [uid, setUid] = useState("");
  const [b, setB] = useState<any>(null);
  const [approvalHours, setApprovalHours] = useState(24);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [proofOpen, setProofOpen] = useState(false);
  const [msgs, setMsgs] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const draftKey = `memoria:draft:${id}`;
  const [text, setText] = useState(() => {
    try { return typeof window !== "undefined" ? localStorage.getItem(`memoria:draft:${id}`) ?? "" : ""; } catch { return ""; }
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [contract, setContract] = useState<any>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [tab, setTab] = useState<TabKey>("overview");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [proofRejectOpen, setProofRejectOpen] = useState(false);
  const [proofRejectReason, setProofRejectReason] = useState("");
  // التلميحات المُغلقة تُحفظ لكل حجز حتى لا تعود للظهور في كل زيارة
  const hintsKey = `memoria.dismissed-hints.${id}`;
  const [dismissedHints, setDismissedHints] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(hintsKey) || "[]"); } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(hintsKey, JSON.stringify(dismissedHints)); } catch { /* ignore */ }
  }, [hintsKey, dismissedHints]);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const confirmFn = useServerFn(confirmBookingAfterDeposit);
  const softDeleteFn = useServerFn(softDeleteBooking);
  const regenTokenFn = useServerFn(regenerateBookingToken);
  const cancelFn = useServerFn(cancelBooking);
  const approveFn = useServerFn(approveBookingRequest);
  const reportChatFn = useServerFn(reportChatAsPhotographer);
  const rejectFn = useServerFn(rejectBookingRequest);
  const rejectProofFn = useServerFn(rejectDepositProof);
  const refundSentFn = useServerFn(markRefundSent);
  const createContractFn = useServerFn(createContractForBooking);
  const { isBasic } = usePlan();
  // Server functions آمنة بديلاً عن الكتابة المباشرة
  const updateStageFn = useServerFn(updateProductionStage);
  const markFinalPaidFn = useServerFn(markFinalPaymentReceived);
  const updateStatusFn = useServerFn(updateBookingStatus);
  const saveSelectionFn = useServerFn(saveBookingSelectionLink);
  const saveDeliveryFn = useServerFn(saveDeliveryLink);

  const load = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return nav({ to: "/login" });
    setUid(session.user.id);
    const [{ data: bk }, { data: m }, { data: ct }, { data: tpl }] = await Promise.all([
      (supabase.from("bookings") as any).select("id, created_at, photographer_id, client_name, client_email, client_phone, event_date, start_time, end_time, venue_name, venue_address, client_notes, privacy_level, status, service, addons, base_price, travel_fee, total_price, deposit_amount, overtime_fee_per_hour, delivery_days_promised, delivery_due_at, delivered_at, production_stage, selection_link, delivery_link, client_tracking_token, deposit_proof_url, deposit_sent_at, final_paid_at, final_paid_amount, refund_amount, refund_status, cancellation_reason, cancelled_at, deleted_at, needs_approval, approved_at, phone_verified_at, package_snapshot, ready_confirmed_at, event_day_info, photos_promised").eq("id", id).maybeSingle(),
      supabase.from("messages").select("id, created_at, booking_id, sender_id, sender_name, body, read_at").eq("booking_id", id).order("created_at"),
      supabase.from("contracts").select("id, status, sign_token, signed_at, client_name").eq("booking_id", id).maybeSingle(),
      supabase.from("contract_templates").select("*").order("created_at", { ascending: false }),
    ]);
    try {
      const { data: ps } = await (supabase as any).from("profiles").select("page_settings").eq("id", session.user.id).maybeSingle();
      const h = Number(ps?.page_settings?.approval_hours);
      setApprovalHours([24, 48, 72].includes(h) ? h : 24);
    } catch { /* ignore */ }
    setB(bk); setMsgs(m ?? []); setContract(ct); setTemplates(tpl ?? []);
    if (bk) {
      try { localStorage.setItem("memoria:last-booking", JSON.stringify({ id: bk.id, name: bk.client_name })); } catch { /* ignore */ }
    }
    setUnread((m ?? []).filter((x: any) => x.sender_id !== session.user.id && !x.read_at).length);
    if (bk?.deposit_proof_url) {
      const { data } = await supabase.storage.from("deposit-proofs").createSignedUrl(bk.deposit_proof_url, 3600);
      setProofUrl(data?.signedUrl ?? null);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  // Realtime: استقبال الرسائل الجديدة فوراً + تعليم رسائلي كمقروءة
  useEffect(() => {
    if (!id || !uid) return;
    const ch = supabase.channel(`messages-${id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `booking_id=eq.${id}` },
        (payload) => setMsgs((prev) => {
          const n = payload.new as any;
          // استبدال الرسالة المتفائلة بالحقيقية بدل تكرارها
          const withoutTmp = prev.filter((x) => !(String(x.id).startsWith("tmp-") && x.body === n.body && x.sender_id === n.sender_id));
          return withoutTmp.some((x) => x.id === n.id) ? withoutTmp : [...withoutTmp, n];
        }))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id, uid]);

  // تعليم رسائل الطرف الآخر كمقروءة عند فتح تبويب المحادثة
  useEffect(() => {
    if (tab !== "chat" || !uid) return;
    setUnread(0);
    supabase.from("messages").update({ read_at: new Date().toISOString() })
      .eq("booking_id", id).is("read_at", null).neq("sender_id", uid).then(() => {});
    requestAnimationFrame(() => chatEndRef.current?.scrollIntoView({ block: "end" }));
  }, [tab, uid, id]);

  useEffect(() => {
    if (tab === "chat") chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs.length]);

  // حفظ مسودة الرسالة تلقائياً
  useEffect(() => {
    try { text ? localStorage.setItem(draftKey, text) : localStorage.removeItem(draftKey); } catch { /* ignore */ }
  }, [text, draftKey]);

  // ✅ آمن: server fn تتحقق من الملكية + تسجّل في audit_logs + ترسل إيميل التسليم
  const setStage = async (stage: string) => {
    if (actionLoading === "stage") return;
    setActionLoading("stage");
    const prev = b?.production_stage;
    setB((x: any) => ({ ...x, production_stage: stage })); // تحديث متفائل
    try {
      await updateStageFn({ data: { booking_id: id, stage } });
      hapticVibrate("success");
      toast.success(tr("المرحلة الآن: {0}", [STAGES.find((s) => s.key === stage)?.label ?? stage]), { id: "stage" });
      load();
    } catch (e: any) {
      setB((x: any) => ({ ...x, production_stage: prev }));
      hapticVibrate("error");
      toast.error(e?.message || tr("تعذّر تحديث المرحلة"));
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ آمن: server fn تتحقق من الملكية + تُشعر العميل بالرابط
  const saveExternalDelivery = async (link: string) => {
    if (actionLoading === "link") return;
    setActionLoading("link");
    try {
      await saveDeliveryFn({ data: { booking_id: id, link } });
      toast.success(tr("حُفظ الرابط، ويظهر للعميلة في صفحة متابعة حجزها"));
      load();
    } catch (e: any) {
      toast.error(e.message || tr("فشل حفظ الرابط"));
    } finally {
      setActionLoading(null);
    }
  };

  const saveSelectionLink = async (link: string) => {
    if (actionLoading === "link") return;
    setActionLoading("link");
    try {
      await saveSelectionFn({ data: { booking_id: id, link } });
      toast.success(tr("حُفظ الرابط ووصل إشعار للعميلة"));
      load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّر حفظ الرابط"));
    } finally {
      setActionLoading(null);
    }
  };

  const setStatus = async (status: "quote" | "pending_deposit" | "confirmed" | "completed" | "cancelled") => {
    if (actionLoading === "status") return;
    setActionLoading("status");
    if (status === "confirmed") {
      // Server fn تتطلب إثبات العربون — لا تغيير
      try { await confirmFn({ data: { booking_id: id } }); }
      catch (e: any) { setActionLoading(null); hapticVibrate("error"); return toast.error(e?.message || tr("تعذّر التأكيد")); }
      hapticVibrate("success");
      toast.success(tr("حجز جديد مؤكَّد 🎉 أبلغنا العميلة"));
      await load();
      const { data: existing } = await supabase.from("contracts").select("id").eq("booking_id", id).maybeSingle();
      if (!existing && !isBasic) {
        await generateContract();
      }
      setActionLoading(null);
      return;
    }
    // ✅ آمن: server fn بدلاً من الكتابة المباشرة
    try {
      await updateStatusFn({ data: { booking_id: id, status: status as any } });
      toast.success(tr("تم تحديث الحالة"));
      await load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّر تحديث الحالة"));
    } finally {
      setActionLoading(null);
    }
  };

  // ✅ آمن: server fn تتحقق من الملكية + تسجّل في audit_logs
  const markFinalPaid = async () => {
    if (actionLoading === "final") return;
    // تسجيل الدفعة يفتح الصور الكاملة للعروس — لا يُسجَّل قبل التأكد من البنك
    const rest = Math.max(0, Number(b?.total_price || 0) - Number(b?.deposit_amount || 0));
    if (!(await confirm({
      title: tr("تسجيل استلام المتبقي"),
      description: g(tr("تأكّدتِ من تطبيق البنك أن {0} د.أ وصلت فعلاً؟ بعد التسجيل تُفتح الصور الكاملة للعروس.", [rest]), tr("تأكّدت من تطبيق البنك أن {0} د.أ وصلت فعلاً؟ بعد التسجيل تُفتح الصور الكاملة للعروس.", [rest])),
      confirmText: tr("نعم، وصل"),
    }))) return;
    setActionLoading("final");
    try {
      await markFinalPaidFn({ data: { booking_id: id } });
      hapticVibrate("success");
      toast.success(tr("سُجّلت الدفعة النهائية — الصور الكاملة متاحة للعميلة الآن"));
      load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّر تسجيل الدفعة"));
    } finally {
      setActionLoading(null);
    }
  };

  const markDelivered = async () => {
    if (!(await confirm({ title: tr("تسليم الصور وإنهاء الحجز"), description: tr("ستصل للعميلة رسالة بأن صورها جاهزة مع طلب تقييم."), confirmText: tr("سلّمي الصور") }))) return;
    await setStage("delivered");
  };

  const doApprove = async () => {
    if (actionLoading || !b) return;
    const ok = await confirm({
      title: tr("الموافقة على طلب {0}؟", [b.client_name]),
      description: tr("{0} · من {1} إلى {2}. بعد الموافقة يصل للعروس رقمكِ وطرق الدفع، ويبقى التاريخ محجوزاً لها حتى تؤكّد وصول العربون أو تلغي الطلب.", [b.event_date, b.start_time?.slice(0, 5) ?? "", b.end_time?.slice(0, 5) ?? ""]),
      confirmText: tr("موافقة"),
    });
    if (!ok) return;
    setActionLoading("approve");
    try {
      await approveFn({ data: { booking_id: id } });
      hapticVibrate("success");
      toast.success(g(tr("وافقتِ على الطلب — أبلغنا العروس لتحوّل العربون خلال 48 ساعة"), tr("وافقت على الطلب — أبلغنا العروس لتحوّل العربون خلال 48 ساعة")));
      await load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّرت الموافقة"));
    } finally {
      setActionLoading(null);
    }
  };

  const doRejectProof = async () => {
    setActionLoading("proofreject");
    try {
      await rejectProofFn({ data: { booking_id: id, reason: proofRejectReason.trim() } });
      setProofRejectOpen(false);
      setProofRejectReason("");
      toast.success(tr("رُفض الإيصال وأبلغنا العروس بالسبب"));
      await load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّر رفض الإيصال"));
    } finally {
      setActionLoading(null);
    }
  };

  const doReject = async () => {
    setActionLoading("reject");
    try {
      await rejectFn({ data: { booking_id: id, reason: rejectReason.trim() } });
      setRejectOpen(false);
      setRejectReason("");
      toast.success(tr("رُفض الطلب وأبلغنا العروس بالسبب"));
      await load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّر الرفض"));
    } finally {
      setActionLoading(null);
    }
  };

  const doRefundSent = async () => {
    if (!(await confirm({ title: tr("تأكيد إرجاع المبلغ"), description: tr("أكّدي فقط إذا حوّلتِ {0} د.أ للعروس فعلاً. ستصلها رسالة بذلك.", [b.refund_amount]), confirmText: tr("نعم، أرجعت المبلغ") }))) return;
    setActionLoading("refundsent");
    try {
      await refundSentFn({ data: { booking_id: id } });
      toast.success(tr("سُجّل الإرجاع وأبلغنا العروس"));
      await load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّر التسجيل"));
    } finally {
      setActionLoading(null);
    }
  };

  const doCancel = async () => {
    setCancelOpen(false);
    setActionLoading("cancel");
    try {
      const res: any = await cancelFn({ data: { booking_id: id, reason: cancelReason.trim() } });
      if (Number(res?.refund_amount) > 0) {
        toast.success(b.status === "confirmed"
          ? tr("أُلغي الحجز. أرجعي العربون للعروس مباشرة: {0} د.أ", [res.refund_amount])
          : tr("أُلغي الحجز. إن كان العربون ({0} د.أ) وصلكِ فأرجعيه للعروس.", [res.refund_amount]));
      } else {
        toast.success(tr("أُلغي الحجز"));
      }
      setCancelReason("");
      await load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّر الإلغاء"));
    } finally {
      setActionLoading(null);
    }
  };

  const send = async () => {
    if (!text.trim() || actionLoading === "send") return;
    const body = text.trim();
    setText("");
    setActionLoading("send");
    // Optimistic: realtime channel will reconcile, but show immediately.
    const optimistic = { id: `tmp-${Date.now()}`, sender_id: uid, sender_name: tr("المصوّر"), body, created_at: new Date().toISOString(), read_at: null };
    setMsgs((prev) => [...prev, optimistic]);
    const { error } = await supabase.from("messages").insert({ booking_id: id, body, sender_id: uid, sender_name: tr("المصوّر") });
    if (error) {
      toast.error(tr("لم تُرسل الرسالة — أعدنا النص إلى الحقل"));
      setMsgs((prev) => prev.filter((m) => m.id !== optimistic.id));
      setText(body);
    }
    setActionLoading(null);
  };

  const generateContract = async (templateId?: string) => {
    if (!b || actionLoading === "contract") return;
    setActionLoading("contract");
    const tpl = templates.find((t) => t.id === templateId);
    // بند العربون من سياسة المصوّرة الفعلية — نفس النص الذي وافقت عليه العروس قبل التحويل
    const { data: pol } = await (supabase as any).from("profiles")
      .select("display_name, gender, deposit_refund_policy, deposit_refund_percent, team_gender").eq("id", b.photographer_id).maybeSingle();
    // صيغة الطرف الأول حسب المصوّر/ة، والعقد بالعربية دائماً (نص قانوني)
    const male = (pol as any)?.gender === "male";
    const P = male ? "المصوّر" : "المصوّرة";
    const privacyLabels: Record<string, string> = {
      public: `عام — يحق ${male ? "للمصوّر" : "للمصوّرة"} استخدام لقطات للترويج`,
      no_publish: "بإذن العميلة فقط — لا تُنشر أي صورة قبل موافقتها عليها",
      private_only: (pol as any)?.team_gender === "female"
        ? "خصوصية تامة — فريق نسائي فقط، لا مشاركة مع طرف ثالث"
        : "خصوصية تامة — لا نشر ولا مشاركة مع طرف ثالث",
    };
    const depositClause = (pol as any)?.deposit_refund_policy === "full"
      ? "إذا ألغت العميلة بعد دفع العربون يُرجَع لها كاملاً"
      : (pol as any)?.deposit_refund_policy === "partial"
        ? `إذا ألغت العميلة بعد دفع العربون يُرجَع لها ${Number((pol as any)?.deposit_refund_percent || 0)}% منه`
        : "إذا ألغت العميلة بعد دفع العربون لا يُرجَع";
    const depositTerms = `${depositClause}. إذا ألغى ${P} الحجز يُرجَع العربون كاملاً. العربون يُحوَّل مباشرة ${male ? "للمصوّر" : "للمصوّرة"} والمنصّة ليست طرفاً فيه. تغيير الموعد يعني إلغاء الحجز، إلا إذا وافق ${P} على نقل العربون.`.replace("إذا ألغى المصوّرة", "إذا ألغت المصوّرة").replace("إلا إذا وافق المصوّرة", "إلا إذا وافقت المصوّرة");
    const place = b.venue_name || b.venue_address || "—";
    const snap: any = (b as any).package_snapshot ?? null;
    const mainItem = Array.isArray(b.addons) ? b.addons.find((x: any) => x.kind === "main") : null;
    const pkgLabel = snap?.label || mainItem?.label || (b.service === "cinematic_video" ? "فيديو" : "تصوير");
    const extras = Array.isArray(b.addons) ? b.addons.filter((x: any) => x.kind === "addon").map((x: any) => x.label) : [];
    const remaining = Math.max(0, Number(b.total_price || 0) - Number(b.deposit_amount || 0));
    const overtime = Number(b.overtime_fee_per_hour || 0) > 0
      ? `${b.overtime_fee_per_hour} د.أ لكل ساعة بعد الوقت المتفق عليه`
      : "أي تمديد بعد الوقت المتفق عليه يُتفق عليه بين الطرفين قبل حدوثه";
    const deliveryDays = snap?.delivery_days ?? null;
    const delivery = deliveryDays
      ? `خلال ${deliveryDays} يوماً من تاريخ المناسبة`
      : "حسب ما يتفق عليه الطرفان، دون تأخير غير مبرَّر";
    const fallback = [
      `${b.service === "cinematic_video" ? "عقد تصوير فيديو" : "عقد تصوير فوتوغرافي"}`,
      ``,
      `الطرف الأول: ${P} ${(pol as any)?.display_name ?? ""}`.trim(),
      `الطرف الثاني: ${b.client_name}`,
      ``,
      `الباقة: ${pkgLabel}${extras.length ? ` + ${extras.join("، ")}` : ""}`,
      `التاريخ: ${b.event_date} · من ${b.start_time?.slice(0, 5) ?? ""} إلى ${b.end_time?.slice(0, 5) ?? ""}`,
      `المكان: ${place}`,
      `المجموع: ${b.total_price} د.أ — العربون ${b.deposit_amount} د.أ، والمتبقي ${remaining} د.أ يُسدَّد بعد الحفل وقبل تسليم ${b.service === "cinematic_video" ? "الفيديو" : "الصور"}.`,
      `الوقت الإضافي: ${overtime}.`,
      `التسليم: ${delivery}.`,
      `الخصوصية: ${privacyLabels[b.privacy_level || "public"]}. صور القاعة النسائية وصور الأطفال لا تُنشر أبداً، ولا صور الضيوف الذين طلبوا عدم الظهور.`,
      `العربون والإلغاء: ${depositTerms}`,
      `لا يحق للعميلة نشر المواد الخام (RAW) أو إزالة شعار ${P}.`,
      `أي اتفاق إضافي (خدمة أو مبلغ أو تغيير) لا يُعتدّ به إلا إذا أُضيف كملحق على هالِس ووافقت عليه العميلة.`,
    ].join("\n");
    const baseBody = tpl?.body ?? fallback;
    const body = baseBody
      .replace(/\[اسم العميل\]/g, b.client_name)
      .replace(/\[التاريخ\]/g, b.event_date)
      .replace(/\[الموقع\]/g, place)
      .replace(/\[البداية\]/g, b.start_time?.slice(0,5) ?? "")
      .replace(/\[النهاية\]/g, b.end_time?.slice(0,5) ?? "")
      .replace(/\[المجموع\]/g, String(b.total_price))
      .replace(/\[العربون\]/g, String(b.deposit_amount))
      .replace(/\[رسوم الساعة الإضافية\]/g, Number(b.overtime_fee_per_hour || 0) > 0 ? String(b.overtime_fee_per_hour) : "حسب الاتفاق")
      .replace(/\[مستوى الخصوصية\]/g, privacyLabels[b.privacy_level || 'public'])
      .replace(/\[سياسة العربون\]/g, depositTerms);
    try {
      await createContractFn({ data: { booking_id: id, body, client_name: b.client_name } });
      toast.success(tr("أُنشئ العقد")); load();
    } catch (e: any) {
      toast.error(e?.message || tr("تعذّر إنشاء العقد"));
    } finally {
      setActionLoading(null);
    }
  };

  const openWhatsApp = (message: string) => {
    const phone = normalizeWa(b?.client_phone);
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank");
  };

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const trackUrl = b?.client_tracking_token ? `${origin}/track/${b.client_tracking_token}` : "";

  // ── الخطوة التالية: إجراء واحد واضح حسب حالة الحجز ──
  const next = useMemo(() => {
    if (!b) return null;
    const stage = b.production_stage || "awaiting";
    const eventIn = b.event_date ? daysFromToday(b.event_date) : null;
    if (b.status === "cancelled") return null;
    if (b.needs_approval && !b.approved_at && (b.status === "pending_deposit" || b.status === "quote")) {
      if (!b.phone_verified_at) {
        return { title: tr("بانتظار تأكيد العروس لطلبها"), detail: tr("يصلك إشعار فور تأكيدها"), cta: tr("تحديث"), icon: <Clock className="h-4 w-4" />, run: load };
      }
      const left = Math.max(0, Math.ceil((new Date(b.phone_verified_at).getTime() + approvalHours * 3600_000 - Date.now()) / 3600_000));
      return { title: tr("طلب جديد بانتظار موافقتك"), detail: tr("باقي {0} ساعة — بعدها يُلغى تلقائياً ويُفتح التاريخ", [left]), cta: tr("موافقة"), icon: <CheckCircle2 className="h-4 w-4" />, run: doApprove, busy: actionLoading === "approve", secondary: { label: tr("رفض"), run: () => setRejectOpen(true) } };
    }
    if (b.status === "pending_deposit" && (b.deposit_proof_url || b.deposit_sent_at)) {
      return { title: g(tr("العربون وصل — راجعيه وأكّدي"), tr("العربون وصل — راجعه وأكّد")), detail: g(tr("تأكّدي من تطبيق البنك أن {0} د.أ وصلت فعلاً — لا تعتمدي على صورة الإيصال", [b.deposit_amount]), tr("تأكّد من تطبيق البنك أن {0} د.أ وصلت فعلاً — لا تعتمد على صورة الإيصال", [b.deposit_amount])), cta: tr("تأكيد العربون"), icon: <CheckCircle2 className="h-4 w-4" />, run: () => setStatus("confirmed"), busy: actionLoading === "status", secondary: { label: tr("الإيصال غير صحيح"), run: () => setProofRejectOpen(true) } };
    }
    if (b.status === "quote" || b.status === "pending_deposit") {
      // حدّ أعلى 48: ساعة الجهاز قد تتأخر قليلاً عن الخادم فتظهر «49 ساعة» بعد الموافقة مباشرة
      const depositLeft = Math.min(48, Math.max(0, Math.ceil((new Date(b.approved_at || b.created_at).getTime() + 48 * 3600_000 - Date.now()) / 3600_000)));
      return { title: tr("بانتظار العربون من العميلة"), detail: depositLeft > 0 ? tr("باقي {0} ساعة من المهلة المتّفق عليها للتحويل", [depositLeft]) : g(tr("مرّت المهلة: افحصي حسابكِ، أو راسليها، أو ألغي لتفتحي التاريخ"), tr("مرّت المهلة: افحص حسابك، أو راسلها، أو ألغِ لتفتح التاريخ")), cta: tr("ذكّريها بواتساب"), icon: <MessageSquare className="h-4 w-4" />, run: () => openWhatsApp(tr("مرحباً {0} 🤍 لتثبيت موعدك بتاريخ {1} يرجى إرسال العربون ({2} د.أ) ورفع الإثبات من هنا: {3}", [b.client_name, new Date(b.event_date).toLocaleDateString(locale("ar-JO")), b.deposit_amount, trackUrl])) };
    }
    if (stage !== "delivered" && eventIn !== null && eventIn >= 0) {
      return { title: tr("التصوير {0}", [relativeDay(eventIn)]), detail: b.client_notes ? g(tr("راجعي ملاحظات العميلة وقائمة اللقطات"), tr("راجع ملاحظات العميلة وقائمة اللقطات")) : g(tr("جهّزي قائمة اللقطات"), tr("جهّز قائمة اللقطات")), cta: tr("قائمة اللقطات"), icon: <ListChecks className="h-4 w-4" />, run: () => setTab("production") };
    }
    if (stage !== "delivered") {
      const label = STAGES.find((s) => s.key === stage)?.label ?? "";
      return { title: tr("المرحلة الحالية: {0}", [label]), detail: b.delivery_due_at ? tr("التسليم {0}", [relativeDay(daysFromToday(b.delivery_due_at))]) : g(tr("حدّثي المرحلة لتعرف العميلة أين وصلت صورها"), tr("حدّث المرحلة لتعرف العميلة أين وصلت صورها")), cta: g(tr("حدّثي الإنتاج"), tr("حدّث الإنتاج")), icon: <Edit3 className="h-4 w-4" />, run: () => setTab("production") };
    }
    if (!b.final_paid_at && Number(b.total_price) - Number(b.deposit_amount || 0) > 0) {
      return { title: tr("سُلّمت الصور — الدفعة النهائية لم تصل"), detail: tr("المتبقي {0} د.أ", [Number(b.total_price) - Number(b.deposit_amount || 0)]), cta: g(tr("سجّلي استلام الدفعة"), tr("سجّل استلام الدفعة")), icon: <Banknote className="h-4 w-4" />, run: markFinalPaid, busy: actionLoading === "final" };
    }
    return { title: tr("اكتمل الحجز"), detail: tr("رأي العميلة يساعد العرائس الأخريات على اختيارك"), cta: g(tr("اطلبي تقييماً"), tr("اطلب تقييماً")), icon: <Star className="h-4 w-4" />, run: () => openWhatsApp(tr("مرحباً {0} 🤍 أتمنى أن تكون الصور قد نالت إعجابك! يسعدني سماع رأيك هنا: {1}/review/{2} شكراً لكِ!", [b.client_name, origin, b.client_tracking_token])) };
  }, [b, actionLoading, trackUrl, approvalHours]);

  // ── تلميحات سياقية مرتبطة بهذا الحجز ──
  const hints = useMemo(() => {
    if (!b) return [] as { key: string; text: string; action?: { label: string; run: () => void } }[];
    const list: { key: string; text: string; action?: { label: string; run: () => void } }[] = [];
    const eventIn = b.event_date ? daysFromToday(b.event_date) : null;
    if (b.client_notes && eventIn !== null && eventIn >= 0 && eventIn <= 2) {
      list.push({ key: "notes", text: tr("ملاحظة العميلة قبل التصوير: «{0}»", [b.client_notes]) });
    }
    if (contract && contract.status !== "signed" && b.status !== "cancelled") {
      list.push({ key: "contract", text: tr("العقد لم يُوقَّع بعد."), action: { label: g(tr("أرسلي تذكيراً"), tr("أرسل تذكيراً")), run: () => openWhatsApp(tr("مرحباً {0} 🤍 يرجى مراجعة العقد وتوقيعه من هنا: {1}/contracts/{2}", [b.client_name, origin, contract.sign_token])) } });
    }
    const mine = msgs.filter((m) => m.sender_id === uid);
    const theirs = msgs.filter((m) => m.sender_id !== uid);
    const lastTheirs = theirs[theirs.length - 1];
    const lastMine = mine[mine.length - 1];
    if (lastTheirs && (!lastMine || new Date(lastTheirs.created_at) > new Date(lastMine.created_at))) {
      list.push({ key: "reply", text: g(tr("العميلة كتبت لكِ {0} ولم تردّي بعد.", [ageLabel(lastTheirs.created_at)]), tr("العميلة كتبت لك {0} ولم تردّ بعد.", [ageLabel(lastTheirs.created_at)])), action: { label: g(tr("افتحي المحادثة"), tr("افتح المحادثة")), run: () => setTab("chat") } });
    }
    const remainingDue = Number(b.total_price || 0) - Number(b.deposit_amount || 0);
    if (b.production_stage !== "delivered" && !b.final_paid_at && remainingDue > 0 && eventIn !== null && eventIn < 0 && b.status !== "cancelled") {
      list.push({
        key: "balance",
        text: g(
          tr("العروس لم تحوّل باقي المبلغ بعد ({0} د.أ). ننصحكِ بانتظار وصوله وتذكيرها قبل تسليم الصور، لضمان حقّكِ.", [remainingDue]),
          tr("العروس لم تحوّل باقي المبلغ بعد ({0} د.أ). ننصحك بانتظار وصوله وتذكيرها قبل تسليم الصور، لضمان حقّك.", [remainingDue]),
        ),
        action: { label: g(tr("ذكّريها بواتساب"), tr("ذكّرها بواتساب")), run: () => openWhatsApp(tr("مرحباً {0} 🤍 ألف مبروك! باقي مبلغ التصوير {1} د.أ — يرجى تحويله حتى أسلّمك الصور. التفاصيل هنا: {2}", [b.client_name, remainingDue, trackUrl])) },
      });
    }
    if (b.production_stage === "delivered" && !b.final_paid_at && remainingDue > 0 && b.status !== "cancelled") {
      list.push({ key: "watermark", text: g(tr("صور المعرض تظهر للعميلة بعلامة مائية حتى تسجّلي الدفعة النهائية."), tr("صور المعرض تظهر للعميلة بعلامة مائية حتى تسجّل الدفعة النهائية.")) });
    }
    return list.filter((h) => !dismissedHints.includes(h.key));
  }, [b, contract, msgs, uid, dismissedHints, trackUrl]);

  if (loading || !b) return <PageLoader />;

  const remaining = Number(b.total_price) - Number(b.deposit_amount || 0);
  const eventIn = b.event_date ? daysFromToday(b.event_date) : null;
  const TABS: { key: TabKey; label: string; icon: React.ReactNode; badge?: number }[] = [
    { key: "overview", label: tr("نظرة عامة"), icon: <LayoutGrid className="h-4 w-4" /> },
    { key: "chat", label: tr("المحادثة"), icon: <MessageSquare className="h-4 w-4" />, badge: unread },
    { key: "production", label: tr("الإنتاج"), icon: <ListChecks className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <section className="container-editorial pt-4 sm:pt-8 pb-16 max-w-4xl">
        <Link to="/dashboard/bookings" className="hidden sm:inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-gold transition-colors group">
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />{" "}{tr("الحجوزات")}
        </Link>

        {/* ── الرأس: الاسم والحالة والتاريخ ── */}
        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-serif text-3xl sm:text-4xl leading-tight">{tx(b.client_name)}</h1>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={b.status}
                  initial={{ scale: 0.92, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  transition={{ opacity: { duration: 0.2 }, scale: { type: "spring", stiffness: 420, damping: 22 } }}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${statusTone[b.status] ?? "bg-secondary"}`}
                >
                  {b.needs_approval && !b.approved_at && b.status === "pending_deposit" ? tr("بانتظار موافقتك") : statusLabels[b.status] ?? b.status}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="mt-1.5 text-sm text-muted-foreground">
              {b.service === "photo_video" ? tr("صور + فيديو") : b.service === "cinematic_video" ? tr("فيديو سينمائي") : tr("تصوير فوتوغرافي")} · {new Date(b.event_date).toLocaleDateString(locale("ar-JO"), { weekday: "long", day: "numeric", month: "long" })}
              {eventIn !== null && eventIn >= 0 && eventIn <= 30 && <span className="text-gold"> ({relativeDay(eventIn)})</span>}
              {" "}· {b.start_time?.slice(0,5)}–{b.end_time?.slice(0,5)}
            </div>
            {/* المال بنظرة: كم بقي (أو مدفوع بالكامل) دون فتح «المبالغ» */}
            {b.status !== "cancelled" && Number(b.total_price) > 0 && (
              <div className="mt-1.5 text-sm">
                {b.final_paid_at || remaining <= 0
                  ? <span className="text-emerald-800 dark:text-emerald-300">{tr("مدفوع بالكامل · {0} د.أ", [Number(b.total_price).toLocaleString(locale("ar-JO"))])}</span>
                  : <span><span className="text-muted-foreground">{tr("المتبقي")}</span>{" "}<strong className="font-serif text-base tabular-nums">{tr("{0} د.أ", [remaining.toLocaleString(locale("ar-JO"))])}</strong>{" "}<span className="text-muted-foreground">{tr("من {0}", [Number(b.total_price).toLocaleString(locale("ar-JO"))])}</span></span>}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <WhatsAppQuickSend booking={b} />
            <DropdownMenu>
              <DropdownMenuTrigger className="grid h-9 w-9 place-items-center rounded-full border border-border hover:bg-secondary transition-colors" aria-label={tr("إجراءات أخرى")}>
                <MoreHorizontal className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52" style={{ direction: "rtl" }}>
                {trackUrl && (
                  <DropdownMenuItem onClick={() => window.open(trackUrl, "_blank")}>
                    <Eye className="h-4 w-4 me-2" />{" "}{tr("ماذا ترى العميلة الآن")}
                  </DropdownMenuItem>
                )}
                {trackUrl && (
                  <DropdownMenuItem onClick={async () => { await navigator.clipboard.writeText(trackUrl).catch(() => {}); toast.success(tr("نُسخ رابط متابعة العروس")); }}>
                    <Copy className="h-4 w-4 me-2" />{" "}{tr("نسخ رابط متابعة العروس")}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={async () => {
                  if (!(await confirm({ title: tr("تجديد رابط متابعة العروس"), description: g(tr("الرابط القديم سيتوقف عن العمل، وستحتاجين لإرسال الرابط الجديد للعميلة."), tr("الرابط القديم سيتوقف عن العمل، وستحتاج لإرسال الرابط الجديد للعميلة.")), confirmText: tr("تجديد") }))) return;
                  try { await regenTokenFn({ data: { booking_id: id } }); toast.success(tr("جُدّد الرابط")); await load(); }
                  catch (e: any) { toast.error(e?.message || tr("تعذّر التجديد")); }
                }}>
                  <Clock className="h-4 w-4 me-2" />{" "}{tr("تجديد رابط متابعة العروس")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {b.status !== "cancelled" && b.status !== "completed" && (
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setCancelOpen(true)}>
                    <XCircle className="h-4 w-4 me-2" />{" "}{tr("إلغاء الحجز")}
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={async () => {
                  if (!(await confirm({ title: tr("حذف الحجز"), description: tr("سيُنقل للمحذوفات، ويمكن استرجاعه لاحقاً عبر الدعم."), confirmText: tr("حذف"), destructive: true }))) return;
                  try { await softDeleteFn({ data: { booking_id: id } }); toast.success(tr("حُذف الحجز")); nav({ to: "/dashboard/bookings" }); }
                  catch (e: any) { toast.error(e?.message || tr("تعذّر الحذف")); }
                }}>
                  <Trash2 className="h-4 w-4 me-2" />{" "}{tr("حذف الحجز")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {b.status !== "cancelled" && <DoorSteps stages={bookingStages(b, tr("موافقتك"))} className="mt-7" />}

        {/* ── شريط الخطوة التالية (ثابت أثناء التمرير) ── */}
        {next && (
          <div className="sm:sticky top-[calc(env(safe-area-inset-top,0px)+4rem)] z-20 -mx-4 mt-6 px-4 py-2 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
            <motion.div
              layout
              className="flex flex-col gap-3 rounded-xl bg-charcoal p-4 ps-5 text-ivory sm:flex-row sm:items-center sm:justify-between dark:bg-card dark:text-foreground dark:ring-1 dark:ring-gold/30"
            >
              <div className="min-w-0">
                <div className="text-[11px] tracking-wide rtl:tracking-normal text-gold">{tr("الخطوة التالية")}</div>
                <div className="font-medium">{tx(next.title)}</div>
                <div className="text-xs text-ivory/60 dark:text-muted-foreground">{tx(next.detail)}</div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
              {next.secondary && (
                <button
                  onClick={next.secondary.run}
                  className="inline-flex min-h-11 min-w-min flex-1 sm:flex-none items-center justify-center rounded-full border border-ivory/30 px-5 py-2.5 text-sm transition-transform active:scale-95 dark:border-border"
                >
                  {tx(next.secondary.label)}
                </button>
              )}
              <button
                onClick={next.run}
                disabled={next.busy}
                className="inline-flex min-h-11 min-w-min flex-1 sm:flex-none shrink-0 items-center justify-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-medium text-charcoal transition-transform active:scale-95 disabled:opacity-60"
              >
                {next.busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-charcoal/30 border-t-charcoal" /> : next.icon}
                {tx(next.cta)}
              </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* ── تلميحات خاصة بهذا الحجز ── */}
        <AnimatePresence initial={false}>
          {hints.map((h, hi) => (
            <motion.div
              key={h.key}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }} transition={{ height: { type: "spring", stiffness: 320, damping: 30 }, opacity: { duration: 0.2 } }}
              exit={{ opacity: 0, height: 0 }}
              className={`overflow-hidden ${hi > 0 ? "hidden sm:block" : ""}`}
            >
              <div className="mt-3 flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 px-4 py-3 text-sm">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span className="flex-1">{tx(h.text)}</span>
                {h.action && (
                  <button onClick={h.action.run} className="relative after:absolute after:-inset-x-1 after:-inset-y-1.5 after:content-[''] shrink-0 text-xs font-medium text-gold hover:underline">{tx(h.action.label)}</button>
                )}
                <button onClick={() => setDismissedHints((d) => [...d, h.key])} className="shrink-0 text-muted-foreground hover:text-foreground" aria-label={tr("إخفاء التلميح")}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* ── التبويبات ── */}
        <div role="tablist" aria-label={tr("أقسام الحجز")} className="sticky top-12 z-20 -mx-4 mt-6 flex gap-1 overflow-x-auto scrollbar-none h-scroll-strip border-b border-border bg-background/95 px-4 backdrop-blur sm:static sm:mx-0 sm:mt-8 sm:px-0 sm:bg-transparent sm:backdrop-blur-none">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => { setTab(t.key); hapticVibrate("light"); }}
              className={`elastic-press relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-sm transition-colors ${tab === t.key ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              {tx(t.icon)}
              {tx(t.label)}
              {!!t.badge && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[10px] font-bold text-charcoal tabular-nums">{tx(t.badge)}</span>
              )}
              {tab === t.key && (
                <motion.span layoutId="booking-tab-indicator" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-gold" transition={{ type: "spring", stiffness: 520, damping: 22 }} />
              )}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ opacity: { duration: 0.2 }, y: { type: "spring", stiffness: 380, damping: 26 } }}
            className="pt-8"
          >
            {tab === "overview" && (
              <div className="grid gap-6 lg:grid-cols-5">
                <div className="space-y-6 lg:col-span-3">
                  <div className="rounded-xl border border-border bg-card p-4 sm:p-6 space-y-3 text-sm">
                    <h2 className="font-serif text-xl mb-1">{tr("العميلة والمكان")}</h2>
                    <Row k={tr("الهاتف")} v={b.client_phone && (
                      <span className="inline-flex flex-wrap items-center gap-2"><span dir="ltr">{tx(b.client_phone)}</span><CopyButton value={b.client_phone} iconOnly label={tr("نسخ الرقم")} className="px-2" />
                        <button
                          onClick={() => openWhatsApp(buildClientWhatsAppMessage({
                            clientName: b.client_name, photographerName: "", eventDate: b.event_date,
                            total: Number(b.total_price ?? 0), deposit: Number(b.deposit_amount ?? 0),
                            confirmed: b.status === "confirmed" || b.status === "completed", trackUrl,
                            contractUrl: contract?.sign_token && contract?.status !== "signed" ? `${origin}/contracts/${contract.sign_token}` : null,
                          }))}
                          className="inline-flex items-center gap-1 rounded-full bg-[#25D366] px-3 py-1 text-xs font-medium text-white hover:opacity-90"
                        >{tr("رابط المتابعة على واتساب")}</button>
                      </span>
                    )} />
                    <Row k={tr("البريد")} v={b.client_email && (
                      <span className="inline-flex items-center gap-2"><span className="truncate max-w-[calc(196px-1rem)]" dir="ltr">{tx(b.client_email)}</span><CopyButton value={b.client_email} iconOnly label={tr("نسخ البريد")} className="px-2" /></span>
                    )} />
                    <Row k={tr("المكان")} v={b.venue_name} />
                    <Row k={tr("العنوان")} v={b.venue_address} />
                    {Array.isArray(b.addons) && b.addons.length > 0 && (
                      <div className="rounded-xl border border-gold/30 p-3">
                        <div className="text-xs text-muted-foreground mb-1">{tr("ما طلبته العروس")}</div>
                        <ul className="space-y-1">
                          {b.addons.map((it: any, i: number) => (
                            <li key={i} className="flex justify-between gap-3">
                              <span className={it.kind === "main" ? "font-medium" : ""}>{tx(it.label)}{it.qty > 1 ? ` × ${it.qty}` : ""}</span>
                              <span className="tabular-nums text-muted-foreground">{tr("{0} د.أ", [Number(it.price * (it.qty || 1)).toLocaleString(locale("ar-JO"))])}</span>
                            </li>
                          ))}
                        </ul>
                        {b.package_snapshot && hasFacts(b.package_snapshot) && <PackageFacts d={b.package_snapshot} compact gender={b.package_snapshot.gender} className="mt-2 border-t border-border pt-2" />}
                      </div>
                    )}
                    {b.client_notes && (
                      <div className="rounded-xl bg-secondary/50 p-3">
                        <div className="text-xs text-muted-foreground mb-1">{tr("ملاحظات العميلة")}</div>
                        <p className="whitespace-pre-wrap leading-relaxed">{tx(b.client_notes)}</p>
                      </div>
                    )}
                    <ClientHistory bookingId={b.id} />
                    <div className="pt-1"><PrivacyBadge level={b.privacy_level} /></div>
                    <p className="text-xs text-muted-foreground">{tr("صور القاعة النسائية وصور الأطفال لا تُنشر أبداً.")}</p>
                  </div>

                  <MobileCollapse label={tr("الإضافات")}>
                    <BookingExtrasPanel booking={b} onChange={load} />
                  </MobileCollapse>

                  <MobileCollapse label={tr("العقد")}>
                    <ContractCard contract={contract} templates={templates} busy={actionLoading === "contract"} onGenerate={generateContract} isBasic={isBasic} />
                  </MobileCollapse>
                </div>

                <div className="space-y-6 lg:col-span-2">
                  <div className="rounded-xl border border-border bg-card p-4 sm:p-6 space-y-3 text-sm">
                    <h2 className="font-serif text-xl mb-1">{tr("المبالغ")}</h2>
                    <Row k={tr("السعر الأساسي")} v={tr("{0} د.أ", [b.base_price ?? 0])} />
                    {Number(b.travel_fee) > 0 && <Row k={tr("رسوم التنقّل")} v={tr("{0} د.أ", [b.travel_fee])} />}
                    <Row k={tr("الإجمالي")} v={tr("{0} د.أ", [b.total_price])} bold />
                    <hr className="border-border" />
                    <Row k={tr("العربون")} v={
                      <span className="inline-flex items-center gap-1.5">
                        {b.status === "confirmed" || b.status === "completed" ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <Clock className="h-3.5 w-3.5 text-amber-600" />}
                        {tr("{0} د.أ", [b.deposit_amount])}</span>
                    } />
                    <Row k={tr("المتبقي")} v={
                      <span className="inline-flex items-center gap-1.5">
                        {b.final_paid_at ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : null}
                        {tr("{0} د.أ", [remaining.toLocaleString(locale("ar-JO"))])}</span>
                    } bold />
                    {b.final_paid_at && <div className="text-xs text-emerald-800 dark:text-emerald-300">{tr("استُلم المتبقي في {0}", [new Date(b.final_paid_at).toLocaleDateString(locale("ar-JO"))])}</div>}
                    {!b.final_paid_at && remaining > 0 && (b.status === "confirmed" || b.status === "completed") && (
                      <button onClick={markFinalPaid} disabled={actionLoading === "final"} className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-2 text-sm hover:border-gold/50 hover:text-gold transition-colors active:scale-95 disabled:opacity-60">
                        <Banknote className="h-4 w-4" />{" "}{tr("تسجيل استلام المتبقي (تحويل أو كاش)")}
                      </button>
                    )}
                  </div>

                  {b.status === "pending_deposit" && !proofUrl && !b.deposit_sent_at && Number(b.deposit_amount || 0) > 0 && (!b.needs_approval || b.approved_at) && (
                    <div className="rounded-xl border border-border bg-card p-5 text-sm">
                      <div className="font-medium">{g(tr("وصلكِ التحويل بدون إيصال؟"), tr("وصلك التحويل بدون إيصال؟"))}</div>
                      <p className="mt-1 text-xs text-muted-foreground">{g(tr("العروس أحياناً تنسى رفع الإيصال. إذا رأيتِ {0} د.أ في حسابكِ منها، ثبّتي الحجز مباشرة.", [b.deposit_amount]), tr("العروس أحياناً تنسى رفع الإيصال. إذا رأيت {0} د.أ في حسابك منها، ثبّت الحجز مباشرة.", [b.deposit_amount]))}</p>
                      <button onClick={async () => {
                        const ok = await confirm({ title: tr("وصل العربون لحسابك؟"), description: g(tr("تأكّدي من تطبيق البنك أن {0} د.أ وصلت فعلاً من {1}.", [b.deposit_amount, b.client_name]), tr("تأكّد من تطبيق البنك أن {0} د.أ وصلت فعلاً من {1}.", [b.deposit_amount, b.client_name])), confirmText: tr("نعم، وصلني") });
                        if (ok) setStatus("confirmed");
                      }} disabled={actionLoading === "status"} className="mt-3 rounded-full bg-charcoal dark:bg-gold px-5 py-2 text-xs text-ivory dark:text-charcoal disabled:opacity-50">{tr("وصلني العربون")}</button>
                    </div>
                  )}

                  {(proofUrl || (b.status === "pending_deposit" && b.deposit_sent_at)) && (
                    <MobileCollapse label={tr("إثبات العربون")} disabled={b.status === "pending_deposit"}>
                    <div className="rounded-xl border border-border bg-card p-6 text-sm">
                      <h2 className="font-serif text-xl mb-1">{tr("إثبات العربون")}</h2>
                      {b.status === "pending_deposit" && (
                        <p className="mb-3 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/20 dark:text-amber-300">
                          <strong>{g(tr("لا تعتمدي على صورة الإيصال."), tr("لا تعتمد على صورة الإيصال."))}</strong> {g(tr("الصور سهلة التزوير — افتحي تطبيق البنك وتأكّدي أن مبلغ"), tr("الصور سهلة التزوير — افتح تطبيق البنك وتأكّد أن مبلغ"))} <strong>{tr("{0} د.أ", [b.deposit_amount])}</strong>{" "}{tr("وصل فعلاً لحسابك قبل الضغط على التأكيد.")}
                        </p>
                      )}
                      {(() => {
                        const lines = String(b.client_notes ?? "").split(/\r?\n/).filter((l) => /^(رقم العملية|اسم المحوِّل):/.test(l));
                        return lines.length > 0 && (
                          <div className="mb-3 space-y-1 rounded-xl bg-secondary/60 p-3 text-xs">
                            {lines.slice(-2).map((l, i) => <div key={i} className="font-medium">{tx(l)}</div>)}
                          </div>
                        );
                      })()}
                      {proofUrl ? (
                        <button onClick={() => setProofOpen(true)} className="block w-full overflow-hidden rounded-xl border border-border bg-secondary transition-transform active:scale-[0.98]">
                          <motion.img layoutId="proof-image" src={proofUrl} alt={tr("إثبات تحويل العربون")} className="max-h-60 w-full object-contain" />
                        </button>
                      ) : (
                        <p className="rounded-xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-950/20 dark:text-amber-300">{g(tr("أشارت العميلة إلى التحويل بدون إيصال. تحقّقي من حسابك قبل التأكيد."), tr("أشارت العميلة إلى التحويل بدون إيصال. تحقّق من حسابك قبل التأكيد."))}</p>
                      )}
                    </div>
                    </MobileCollapse>
                  )}

                  <DeliveryCountdown b={b} />

                  {b.status === "cancelled" && (
                    <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5 text-sm">
                      <div className="font-medium text-destructive mb-1">{tr("حجز ملغى")}</div>
                      {b.cancelled_at && <div className="text-xs text-muted-foreground">{tr("بتاريخ {0}", [new Date(b.cancelled_at).toLocaleString(locale("ar-JO"))])}</div>}
                      {b.cancellation_reason && <div className="mt-1">{tr("السبب: {0}", [b.cancellation_reason])}</div>}
                      {Number(b.refund_amount || 0) > 0 && (
                        <div className="mt-1">{tr("استرداد:")}{" "}<strong>{tr("{0} د.أ", [b.refund_amount])}</strong> — {b.refund_status === "pending" ? tr("قيد المعالجة") : b.refund_status === "refunded" ? tr("تم الردّ") : b.refund_status}</div>
                      )}
                      {Number(b.refund_amount || 0) > 0 && b.refund_status === "pending" && (
                        <button onClick={doRefundSent} disabled={actionLoading === "refundsent"} className="mt-3 rounded-full bg-gold px-5 py-2 text-sm font-medium text-charcoal disabled:opacity-50">{tr("أرجعت المبلغ")}</button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "chat" && (
              <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
                <div className="space-y-3 max-h-[60vh] overflow-y-auto mb-4 px-1">
                  {msgs.length === 0 && (
                    <div className="py-10 text-center text-sm text-muted-foreground">
                      {g(tr("لا رسائل بعد. اكتبي أول رسالة — تصل للعميلة في صفحة التتبّع."), tr("لا رسائل بعد. اكتب أول رسالة — تصل للعميلة في صفحة التتبّع."))}
                    </div>
                  )}
                  <AnimatePresence initial={false}>
                    {msgs.map((m) => {
                      const mine = m.sender_id === uid;
                      const pending = String(m.id).startsWith("tmp-");
                      return (
                        <motion.div
                          key={m.id}
                          layout
                          initial={{ opacity: 0, y: 12, scale: 0.97 }}
                          animate={{ opacity: pending ? 0.7 : 1, y: 0, scale: 1 }}
                          className={`max-w-[85%] rounded-2xl p-3 ${mine ? "ms-auto bg-charcoal text-ivory rounded-ee-sm dark:bg-gold/20 dark:text-foreground" : "me-auto bg-secondary rounded-es-sm"}`}
                        >
                          <div className="text-sm whitespace-pre-wrap leading-relaxed">{tx(m.body)}</div>
                          {!mine && externalHosts(m.body).length > 0 && (
                            <div className="mt-1.5 text-[11px] text-amber-800 dark:text-amber-300">{tr("رابط خارجي ({0}). لا تفتحيه إن لم تتوقّعيه، ولا تدخلي فيه أي كلمة سر.", [externalHosts(m.body).join("، ")])}</div>
                          )}
                          <div className="mt-1 flex items-center gap-1.5 text-[10px] opacity-80">
                            <span>{new Date(m.created_at).toLocaleString(locale("ar-JO"), { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" })}</span>
                            {mine && <span title={m.read_at ? tr("قرأتها") : pending ? tr("يُرسل…") : tr("أُرسلت")}>{pending ? "…" : m.read_at ? tr("✓✓ قرأتها") : "✓"}</span>}
                            {!pending && (b.status === "confirmed" || b.status === "completed") && (
                              <button type="button" onClick={() => {
                                (window as any).__memoriaPrefillAddendum = m.body;
                                setTab("overview");
                              }} className="ms-auto underline underline-offset-2 hover:opacity-100">{g(tr("حوّليها لملحق"), tr("حوّلها لملحق"))}</button>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  <div ref={chatEndRef} />
                </div>
                <div className="flex items-end gap-2">
                  <div className="relative flex-1">
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
                      rows={1}
                      placeholder={g(tr("اكتبي رسالة… (Shift+Enter لسطر جديد)"), tr("اكتب رسالة… (Shift+Enter لسطر جديد)"))}
                      className="w-full resize-none rounded-md border border-border bg-background px-4 py-2.5 text-sm focus:border-gold/60 focus:outline-none"
                    />
                    {text && <span className="absolute -top-5 start-2 text-[10px] text-muted-foreground">{tr("المسودة محفوظة")}</span>}
                  </div>
                  <button onClick={send} disabled={!text.trim()} aria-label={tr("إرسال")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-charcoal text-ivory transition-transform active:scale-90 disabled:opacity-40 dark:bg-gold dark:text-charcoal">
                    <Send className="h-4 w-4 -scale-x-100" />
                  </button>
                </div>
                <ChatReport label={g(tr("إبلاغ الإدارة عن إساءة من العميلة"), tr("إبلاغ الإدارة عن إساءة من العميلة"))} send={(details) => reportChatFn({ data: { booking_id: id, details } })} />
              </div>
            )}

            {tab === "production" && (
              <div className="space-y-8">
                <ProductionPanel b={b} busy={actionLoading === "stage"} onSetStage={setStage} onDeliver={markDelivered} onSaveLink={saveSelectionLink} onSaveDeliveryLink={saveExternalDelivery} />
                <ShotList bookingId={id} service={b.service} />
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </section>

      {/* إثبات العربون بحجم كامل — يكبر من مكانه */}
      <AnimatePresence>
        {proofOpen && proofUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProofOpen(false)}
            className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <motion.img layoutId="proof-image" src={proofUrl} alt={tr("إثبات تحويل العربون")} className="max-h-[85vh] max-w-full rounded-xl object-contain" />
            {b.status === "pending_deposit" && (
              <p className="absolute top-6 inset-x-4 mx-auto max-w-md rounded-xl bg-amber-500/90 px-4 py-2 text-center text-xs text-charcoal" onClick={(e) => e.stopPropagation()}>
                {g(tr("تأكّدي من تطبيق البنك أن المبلغ وصل فعلاً — الإيصال وحده لا يكفي."), tr("تأكّد من تطبيق البنك أن المبلغ وصل فعلاً — الإيصال وحده لا يكفي."))}
              </p>
            )}
            <div className="absolute bottom-6 inset-x-0 flex justify-center gap-3" onClick={(e) => e.stopPropagation()}>
              <a href={proofUrl} target="_blank" rel="noreferrer" className="rounded-full bg-white/10 px-4 py-2 text-sm text-white backdrop-blur hover:bg-white/20">{tr("فتح في نافذة")}</a>
              {b.status === "pending_deposit" && (
                <button onClick={() => { setProofOpen(false); setStatus("confirmed"); }} className="rounded-full bg-gold px-5 py-2 text-sm font-medium text-charcoal">{tr("تأكيد العربون")}</button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* نافذة الإلغاء بدل window.prompt */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent dir={dirOf(getLang())}>
          <DialogHeader>
            <DialogTitle>{tr("إلغاء حجز {0}", [b.client_name])}</DialogTitle>
            <DialogDescription>
              {Number(b.deposit_amount || 0) <= 0 || (b.status !== "confirmed" && !b.deposit_sent_at)
                ? tr("ستصل للعميلة رسالة بالإلغاء.")
                : b.status === "confirmed"
                  ? tr("بما أن الإلغاء منكِ، عليكِ إرجاع العربون كاملاً للعروس مباشرة.")
                  : tr("العروس رفعت إيصال عربون لم تؤكّدي وصوله. إن كان وصلكِ فعليكِ إرجاعه كاملاً؛ إن لم يصل فلا شيء عليكِ.")}
            </DialogDescription>
          </DialogHeader>
          <label htmlFor="cancel-reason" className="text-sm">{tr("السبب")}{" "}<span className="text-muted-foreground">{tr("(إلزامي — يصل للعروس)")}</span></label>
          <textarea id="cancel-reason" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} rows={3} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setCancelOpen(false)} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary">{tr("تراجع")}</button>
            <button onClick={doCancel} disabled={cancelReason.trim().length < 3} className="rounded-full bg-destructive px-4 py-2 text-sm text-destructive-foreground dark:text-charcoal hover:bg-destructive/90 disabled:opacity-50">{tr("إلغاء الحجز")}</button>
          </div>
        </DialogContent>
      </Dialog>

      {/* رفض طلب الحجز — السبب يصل للعروس */}
      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent dir={dirOf(getLang())}>
          <DialogHeader>
            <DialogTitle>{tr("رفض طلب {0}", [b.client_name])}</DialogTitle>
            <DialogDescription>{tr("لم يُدفع أي مبلغ. ستصل للعروس رسالة بالسبب ورابط لمصوّرات متاحات بنفس التاريخ، ويُفتح التاريخ فوراً.")}</DialogDescription>
          </DialogHeader>
          <label htmlFor="reject-reason" className="text-sm">{tr("السبب")}{" "}<span className="text-muted-foreground">{tr("(إلزامي — يصل للعروس)")}</span></label>
          <textarea id="reject-reason" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={3} placeholder={tr("مثلاً: عندي التزام آخر بهذا التاريخ")} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setRejectOpen(false)} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary">{tr("تراجع")}</button>
            <button onClick={doReject} disabled={rejectReason.trim().length < 3 || actionLoading === "reject"} className="rounded-full bg-destructive px-4 py-2 text-sm text-destructive-foreground dark:text-charcoal hover:bg-destructive/90 disabled:opacity-50">{tr("رفض الطلب")}</button>
          </div>
        </DialogContent>
      </Dialog>
      {/* رفض إيصال العربون — الحجز يبقى والسبب يصل للعروس */}
      <Dialog open={proofRejectOpen} onOpenChange={setProofRejectOpen}>
        <DialogContent dir={dirOf(getLang())}>
          <DialogHeader>
            <DialogTitle>{tr("رفض إيصال {0}", [b.client_name])}</DialogTitle>
            <DialogDescription>{tr("الحجز يبقى محفوظاً ولا يُلغى. ستصل للعروس رسالة بالسبب لترفع إيصالاً صحيحاً.")}</DialogDescription>
          </DialogHeader>
          <label htmlFor="proof-reject-reason" className="text-sm">{tr("السبب")}{" "}<span className="text-muted-foreground">{tr("(إلزامي — يصل للعروس)")}</span></label>
          <textarea id="proof-reject-reason" value={proofRejectReason} onChange={(e) => setProofRejectReason(e.target.value)} rows={3} placeholder={tr("مثلاً: المبلغ لم يصل إلى حسابي بعد")} className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <button onClick={() => setProofRejectOpen(false)} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary">{tr("تراجع")}</button>
            <button onClick={doRejectProof} disabled={proofRejectReason.trim().length < 3 || actionLoading === "proofreject"} className="rounded-full bg-destructive px-4 py-2 text-sm text-destructive-foreground dark:text-charcoal hover:bg-destructive/90 disabled:opacity-50">{tr("رفض الإيصال")}</button>
          </div>
        </DialogContent>
      </Dialog>
      <Footer />
    </div>
  );
}

// على الهاتف: عنوان قابل للنقر يفتح المحتوى. على الشاشات الكبيرة الغلاف يختفي (display: contents) فيبقى التخطيط كما هو.
// disabled: يبقى مفتوحاً دائماً (مثلاً إثبات عربون ينتظر قراراً)
function MobileCollapse({ label, disabled, children }: { label: string; disabled?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  if (disabled) return <>{children}</>;
  return (
    <div className="sm:contents">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="sm:hidden flex w-full items-center justify-between rounded-xl border border-border bg-card px-4 py-3.5 text-sm"
      >
        <span className="font-serif text-lg">{label}</span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      <div className={`${open ? "mt-3 block" : "hidden"} sm:contents`}>{children}</div>
    </div>
  );
}

function ContractCard({ contract, templates, busy, onGenerate, isBasic }: { contract: any; templates: any[]; busy: boolean; onGenerate: (id?: string) => void; isBasic?: boolean }) {
  const url = contract && typeof window !== "undefined" ? `${window.location.origin}/contracts/${contract.sign_token}` : "";
  return (
    <div className="rounded-xl border border-border bg-card p-6 text-sm">
      <h2 className="font-serif text-xl mb-3 flex items-center gap-2"><ScrollText className="h-5 w-5 text-gold" />{" "}{tr("العقد")}</h2>
      {contract ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            {contract.status === "signed"
              ? <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" />{" "}{tr("موقَّع")}</span>
              : <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"><Clock className="h-3.5 w-3.5" />{" "}{tr("بانتظار توقيع العميلة")}</span>}
          </div>
          {contract.status === "signed" && contract.signed_at && (
            <div className="text-muted-foreground">{tr("وقّعته {0} في {1}", [contract.client_name, new Date(contract.signed_at).toLocaleString(locale("ar-JO"))])}</div>
          )}
          <div className="flex flex-wrap gap-2">
            <CopyButton value={url} label={tr("نسخ رابط العقد")} className="px-4 py-2 text-sm" />
            <Link to="/contracts/$token" params={{ token: String(contract.sign_token) }} className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs hover:bg-secondary">{tr("عرض العقد")}{" "}<ArrowLeft className="h-3.5 w-3.5" /></Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-muted-foreground">{isBasic ? tr("العقود الرقمية تحتاج اشتراكاً فعّالاً.") : g(tr("لا يوجد عقد بعد. يُنشأ تلقائياً عند تأكيد العربون، أو أنشئيه الآن."), tr("لا يوجد عقد بعد. يُنشأ تلقائياً عند تأكيد العربون، أو أنشئه الآن."))}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => onGenerate()} disabled={busy} className="rounded-full bg-charcoal px-4 py-2 text-ivory transition-transform active:scale-95 disabled:opacity-60 dark:bg-gold dark:text-charcoal">{tr("عقد قياسي")}</button>
            {templates.map((t) => (
              <button key={t.id} onClick={() => onGenerate(t.id)} disabled={busy} className="rounded-full border border-border px-4 py-2 hover:bg-secondary transition-transform active:scale-95 disabled:opacity-60">{tr("من قالب: {0}", [t.name])}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


function Row({ k, v, bold }: any) {
  // القيمة تنزل لسطر جديد فقط إذا لم يتّسع لها السطر (خط المتصفح مكبّر)
  return <div className="flex flex-wrap justify-between gap-x-3"><span className="text-muted-foreground">{tx(k)}</span><span className="flex min-w-min grow basis-0 justify-end"><span className={bold ? "font-semibold" : ""}>{v || "—"}</span></span></div>;
}

function PrivacyBadge({ level }: { level?: string }) {
  const map: Record<string, { icon: any; t: string; c: string }> = {
    public: { icon: <Eye className="h-3.5 w-3.5" />, t: tr("نشر ترويجي كامل"), c: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20" },
    no_publish: { icon: <EyeOff className="h-3.5 w-3.5" />, t: tr("النشر بإذنها فقط"), c: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20" },
    private_only: { icon: <Lock className="h-3.5 w-3.5" />, t: tr("خصوصية تامة"), c: "bg-secondary text-foreground border-border" },
  };
  const x = map[level ?? "public"] ?? map.public;
  return <div className={`inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full border ${x.c}`}>{tx(x.icon)} {tx(x.t)}</div>;
}

const STAGES: { key: string; label: string; icon: any }[] = [
  { key: "awaiting", label: "بانتظار الجلسة", icon: <Clock className="h-3.5 w-3.5" /> },
  { key: "shooting", label: "يوم التصوير", icon: <Camera className="h-3.5 w-3.5" /> },
  { key: "selecting", label: "اختيار الصور", icon: <ImageIcon className="h-3.5 w-3.5" /> },
  { key: "editing", label: "قيد التحرير", icon: <Edit3 className="h-3.5 w-3.5" /> },
  { key: "ready", label: "جاهز للتسليم", icon: <Send className="h-3.5 w-3.5" /> },
  { key: "delivered", label: "تم التسليم", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
];

function ProductionPanel({ b, busy, onSetStage, onDeliver, onSaveLink, onSaveDeliveryLink }: { b: any; busy: boolean; onSetStage: (s: string) => void; onDeliver: () => void; onSaveLink: (l: string) => void; onSaveDeliveryLink: (l: string) => void }) {
  const [link, setLink] = useState(b.selection_link ?? "");
  const [dLink, setDLink] = useState(b.delivery_link ?? "");
  const current = b.production_stage || "awaiting";
  const idx = Math.max(0, STAGES.findIndex((s) => s.key === current));
  const nextStage = STAGES[idx + 1];
  const linkChanged = link.trim() !== (b.selection_link ?? "");
  const dLinkChanged = dLink.trim() !== (b.delivery_link ?? "");
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl">{tr("مراحل الإنتاج")}</h2>
        {nextStage && b.status !== "cancelled" && (
          <button
            onClick={() => (nextStage.key === "delivered" ? onDeliver() : onSetStage(nextStage.key))}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-charcoal px-4 py-2 text-sm text-ivory transition-transform active:scale-95 disabled:opacity-60 dark:bg-gold dark:text-charcoal"
          >
            {g(tr("انقلي"), tr("انقل"))}{" "}{tr("إلى «{0}»", [nextStage.label])}{" "}<ArrowLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* خط زمني: المنجز يمتلئ بالذهبي، والحالي ينبض ببطء */}
      <ol className="relative grid grid-cols-6 gap-1">
        <div className="absolute top-4 inset-x-[8%] h-0.5 bg-secondary" aria-hidden />
        <motion.div
          className="absolute top-4 start-[8%] h-0.5 bg-gold origin-right"
          initial={false}
          animate={{ width: `${(idx / (STAGES.length - 1)) * 84}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          aria-hidden
        />
        {STAGES.map((s, i) => {
          const done = i < idx;
          const isCurrent = i === idx;
          return (
            <li key={s.key} className="relative z-10 flex flex-col items-center text-center">
              <button
                onClick={() => (s.key === "delivered" ? onDeliver() : onSetStage(s.key))}
                disabled={busy || isCurrent || b.status === "cancelled"}
                title={isCurrent ? tr("المرحلة الحالية") : g(tr("انقلي إلى {0}", [s.label]), tr("انقل إلى {0}", [s.label]))}
                className={`relative grid h-8 w-8 place-items-center rounded-full border-2 transition-colors duration-300 ${done ? "border-gold bg-gold text-charcoal" : isCurrent ? "border-gold bg-background text-gold" : "border-border bg-background text-muted-foreground hover:border-gold/50"}`}
              >
                {isCurrent && <span className="absolute inset-0 rounded-full border-2 border-gold opacity-30 motion-reduce:hidden" />}
                {done ? <CheckCircle2 className="h-4 w-4" /> : s.icon}
              </button>
              <span className={`mt-2 text-[11px] leading-tight ${isCurrent ? "font-medium text-foreground" : "text-muted-foreground"}`}>{tx(s.label)}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-6 border-t border-border pt-6 sm:grid-cols-2">
        <div>
          <label htmlFor="selection-link" className="text-sm font-medium">{tr("رابط اختيار الصور")}</label>
          <p className="mb-2 text-xs text-muted-foreground">{tr("Pixieset أو Drive — تختار منه العميلة صور الألبوم.")}</p>
          <div className="flex gap-2">
            <input id="selection-link" dir="ltr" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm" />
            <button onClick={() => onSaveLink(link)} disabled={!linkChanged} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary transition-transform active:scale-95 disabled:opacity-40">{tr("حفظ")}</button>
          </div>
          {b.selection_link && <a href={b.selection_link} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-gold hover:underline">{tr("فتح الرابط الحالي")}</a>}
        </div>
        <div>
          <label htmlFor="delivery-link" className="text-sm font-medium">{tr("رابط التسليم النهائي")}</label>
          <p className="mb-2 text-xs text-muted-foreground">{tr("Drive أو WeTransfer — يظهر للعميلة كزر «تحميل الصور».")}</p>
          <div className="flex gap-2">
            <input id="delivery-link" dir="ltr" value={dLink} onChange={(e) => setDLink(e.target.value)} placeholder="https://drive.google.com/…" className="min-w-0 flex-1 rounded-md border border-border bg-background px-3 py-2 text-sm" />
            <button onClick={() => onSaveDeliveryLink(dLink)} disabled={!dLinkChanged} className="rounded-full bg-charcoal px-4 py-2 text-sm text-ivory transition-transform active:scale-95 disabled:opacity-40 dark:bg-gold dark:text-charcoal">{tr("حفظ وإرسال")}</button>
          </div>
          {b.delivery_link && <a href={b.delivery_link} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-gold hover:underline">{tr("فتح الرابط الحالي")}</a>}
        </div>
      </div>
    </div>
  );
}

function DeliveryCountdown({ b }: { b: any }) {
  if (b.delivered_at) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20 flex items-center gap-2">
        <CheckCircle2 className="h-4 w-4" />{" "}{tr("سُلِّمت الصور في {0}", [new Date(b.delivered_at).toLocaleDateString(locale("ar-JO"))])}
      </div>
    );
  }
  if (!b.delivery_due_at || b.status === "cancelled") return null;
  const due = new Date(b.delivery_due_at);
  const days = daysFromToday(b.delivery_due_at);
  const overdue = days < 0;
  return (
    <div className={`rounded-xl border p-4 text-sm flex items-center gap-3 ${overdue ? "border-destructive/40 bg-destructive/10 text-destructive" : days <= 7 ? "border-amber-200 bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20" : "border-border bg-card"}`}>
      <Clock className="h-4 w-4 shrink-0" />
      <div>
        <div className="font-medium">{overdue ? tr("التسليم متأخر {0} {1}", [Math.abs(days), Math.abs(days) === 1 ? "يوماً" : "أيام"]) : tr("التسليم {0}", [relativeDay(days)])}</div>
        <div className="text-xs opacity-80">{tr("الموعد المتّفق عليه {0}", [due.toLocaleDateString(locale("ar-JO"), { day: "numeric", month: "long" })])}{b.photos_promised ? ` · ${tr("المتّفق: {0} صورة معدّلة", [b.photos_promised])}` : ""}</div>
      </div>
    </div>
  );
}

function GalleryPanel({ bookingId, clientToken, b }: { bookingId: string; clientToken: string | null; b: any }) {
  const ensure = useServerFn(ensureGallery);
  const fetchG = useServerFn(getGalleryForPhotographer);
  const add = useServerFn(addGalleryPhoto);
  const del = useServerFn(deleteGalleryPhoto);
  const upd = useServerFn(updateGallery);
  const confirm = useConfirm();
  const [gallery, setGallery] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [hidden, setHidden] = useState<string[]>([]); // صور حُذفت وتنتظر انتهاء مهلة التراجع
  const [busy, setBusy] = useState(false);
  const [watermarkOn, setWatermarkOn] = useState(true);
  const [watermarkText, setWatermarkText] = useState("");

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase.from("profiles").select("display_name,username").eq("id", session.user.id).maybeSingle();
      const dn = (data?.display_name as string | undefined) || (data?.username as string | undefined) || "";
      if (dn) setWatermarkText(`© ${dn}`);
    })();
  }, []);

  const load = async () => {
    const r = await fetchG({ data: { booking_id: bookingId } });
    setGallery(r.gallery); setPhotos(r.photos);
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [bookingId]);

  const create = async () => {
    setBusy(true);
    try { await ensure({ data: { booking_id: bookingId } }); await load(); toast.success(tr("تم إنشاء معرض التسليم")); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // onPick — نظام الرفع الثنائي الحالة (Dual-State Upload)
  // ─────────────────────────────────────────────────────────────────────────
  // عند تفعيل العلامة المائية:
  //   1. يرفع النسخة الأصلية النظيفة إلى مجلد originals/ (محمية بـ RLS)
  //   2. يرفع النسخة بالعلامة المائية  إلى مجلد previews/ (تُعرض للعروس قبل الدفع النهائي)
  //   3. يُسجَّل مسار previews/ في delivery_photos — getGalleryByToken يتولى
  //      التبديل إلى originals/ تلقائياً بعد اكتمال الدفع.
  //
  // بدون العلامة المائية: رفع مباشر في المجلد الجذر (السلوك القديم — غير موصى به).
  // ─────────────────────────────────────────────────────────────────────────
  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length || !gallery) return;
    
    if (files.length > 30) {
      toast.error(g(tr("معرض المعاينة يقبل حتى 30 صورة في المرة. للتسليم الكامل استخدمي رابط التسليم الخارجي (Drive / WeTransfer)."), tr("معرض المعاينة يقبل حتى 30 صورة في المرة. للتسليم الكامل استخدم رابط التسليم الخارجي (Drive / WeTransfer).")));
      return;
    }
    const invalidTypes = files.filter(f => !f.type.startsWith("image/"));
    if (invalidTypes.length > 0) {
      toast.error(tr("يرجى اختيار ملفات صور فقط."));
      return;
    }

    setUploading(true);
    setProgress({ done: 0, total: files.length });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error(tr("جلسة منتهية"));
      const uid = session.user.id;

      for (const [fi, rawFile] of files.entries()) {
        if (fi > 0) setProgress({ done: fi, total: files.length });
        if (rawFile.size > 25 * 1024 * 1024) { toast.error(tr("{0}: أكبر من 25MB", [rawFile.name])); continue; }

        let f = rawFile;
        // Compression to prevent massive files from exhausting storage
        if (rawFile.type.startsWith('image/') && rawFile.type !== 'image/gif' && rawFile.type !== 'image/svg+xml') {
          try {
            f = await (await import("browser-image-compression")).default(rawFile, {
              maxSizeMB: 0.25,
              maxWidthOrHeight: 1600,
              useWebWorker: true,
              fileType: (await import("@/lib/upload")).preferredImageType(),
            });
          } catch (e) {
            console.warn("Gallery image compression failed:", e);
          }
        }

        const fileId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const ext = f.type === "image/webp" ? "webp" : f.type === "image/png" ? "png" : (f.type === "image/jpeg" ? "jpg" : (f.name.split(".").pop()?.toLowerCase() || "jpg"));
        const isImage = f.type.startsWith("image/");

        if (watermarkOn && watermarkText.trim() && isImage) {
          // ── نظام الرفع الثنائي ──────────────────────────────────────────
          // 1) رفع الأصل النظيف في originals/ (لكن بعد ضغطه لتخفيف الحمل)
          const originalPath = `${uid}/${gallery.id}/originals/${fileId}.${ext}`;
          const { error: origErr } = await supabase.storage
            .from("delivery-photos")
            .upload(originalPath, f, { contentType: f.type });
          if (origErr) { toast.error(`${f.name}: ${origErr.message}`); continue; }

          // 2) تطبيق العلامة المائية ورفع النسخة المحمية في previews/
          let watermarked: File = f;
          try {
            watermarked = await watermarkImageFile(f, { text: watermarkText.trim(), mode: "tile" });
          } catch (wErr) {
            console.warn("watermark failed — uploading original as preview", wErr);
          }
          const previewExt = watermarked.type === "image/webp" ? "webp" : watermarked.type === "image/jpeg" ? "jpg" : ext;
          const previewPath = `${uid}/${gallery.id}/previews/${fileId}.${previewExt}`;
          const { error: previewErr } = await supabase.storage
            .from("delivery-photos")
            .upload(previewPath, watermarked, { contentType: watermarked.type });
          if (previewErr) {
            // الأصل مرفوع بنجاح؛ سجّل مسار الأصل كبديل إن فشل المعاينة
            toast.error(tr("{0} (معاينة): {1}", [f.name, previewErr.message]));
            await add({ data: { gallery_id: gallery.id, storage_path: originalPath } });
            continue;
          }

          // 3) تسجيل مسار النسخة المحمية (previews/) في delivery_photos
          //    getGalleryByToken سيتولى التبديل إلى originals/ تلقائياً بعد الدفع
          await add({ data: { gallery_id: gallery.id, storage_path: previewPath } });

        } else {
          // ── رفع مباشر (بدون علامة مائية) ────────────────────────────────
          const path = `${uid}/${gallery.id}/${fileId}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("delivery-photos")
            .upload(path, f, { contentType: f.type });
          if (upErr) { toast.error(`${f.name}: ${upErr.message}`); continue; }
          await add({ data: { gallery_id: gallery.id, storage_path: path } });
        }
      }

      await load();
      hapticVibrate("success");
      toast.success(files.length === 1 ? tr("رُفعت الصورة") : tr("رُفعت {0} صور", [files.length]));
      e.target.value = "";
    } catch (e: any) { toast.error(e.message); }
    finally { setUploading(false); setProgress(null); }
  };

  // حذف مع مهلة تراجع ٥ ثوانٍ بدل نافذة التأكيد
  const remove = (photoId: string) => {
    setHidden((h) => [...h, photoId]);
    let settled = false;
    const commit = async () => {
      if (settled) return;
      settled = true;
      try { await del({ data: { photo_id: photoId } }); await load(); }
      catch (e: any) { toast.error(e.message); }
      finally { setHidden((h) => h.filter((x) => x !== photoId)); }
    };
    toast(tr("حُذفت الصورة"), {
      duration: 5000,
      action: { label: tr("تراجع"), onClick: () => { settled = true; setHidden((h) => h.filter((x) => x !== photoId)); } },
      onAutoClose: commit,
      onDismiss: commit,
    });
  };

  const toggleDownloads = async () => {
    if (!gallery) return;
    try { await upd({ data: { gallery_id: gallery.id, allow_downloads: !gallery.allow_downloads } }); await load(); }
    catch (e: any) { toast.error(e.message); }
  };

  const clientUrl = clientToken && typeof window !== "undefined" ? `${window.location.origin}/track/${clientToken}` : "";
  const visible = photos.filter((p) => !hidden.includes(p.id));

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl flex items-center gap-2"><ImagePlus className="h-5 w-5 text-gold" />{" "}{tr("معرض المعاينة")}</h2>
        {gallery && <span className="text-xs text-muted-foreground tabular-nums">{tr("{0} صورة", [visible.length])}</span>}
      </div>
      {!gallery ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <ImagePlus className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
          <p className="mx-auto mb-4 max-w-sm text-sm text-muted-foreground">{tr("معرض خاص تفتحه العروس من رابط المتابعة لمعاينة الصور المختارة.")}</p>
          <button onClick={create} disabled={busy} className="rounded-full bg-charcoal px-5 py-2 text-sm text-ivory disabled:opacity-60 active:scale-95 transition-transform dark:bg-gold dark:text-charcoal">{tr("إنشاء المعرض")}</button>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <label className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-transform active:scale-95 ${uploading ? "bg-secondary" : "cursor-pointer bg-charcoal text-ivory dark:bg-gold dark:text-charcoal"}`}>
              <Upload className="h-4 w-4" />
              <span className="tabular-nums">{uploading ? (progress ? tr("رفع {0} من {1}…", [progress.done + 1, progress.total]) : tr("جاري الرفع…")) : tr("رفع صور")}</span>
              <input type="file" multiple accept="image/*" className="hidden" onChange={onPick} disabled={uploading} />
            </label>
            <button onClick={toggleDownloads} role="switch" aria-checked={!!gallery.allow_downloads} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary transition-colors">
              <span className={`relative inline-flex h-4 w-7 rounded-full transition-colors ${gallery.allow_downloads ? "bg-gold" : "bg-secondary ring-1 ring-border"}`}>
                <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${gallery.allow_downloads ? "start-[14px]" : "start-0.5"}`} />
              </span>
              {tr("السماح بالتحميل")}
            </button>
            {clientUrl && <CopyButton value={clientUrl} label={tr("رابط العميلة")} className="px-4 py-2 text-sm" />}
          </div>

          {uploading && progress && (
            <div className="mb-4 h-1 overflow-hidden rounded-full bg-secondary">
              <motion.div className="h-full bg-gold" animate={{ width: `${((progress.done + 0.5) / progress.total) * 100}%` }} transition={{ ease: "easeOut" }} />
            </div>
          )}

          <div className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-secondary/30 p-3">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={watermarkOn} onChange={(e) => setWatermarkOn(e.target.checked)} className="accent-[var(--gold)]" />
              <span>{tr("علامة مائية")}</span>
            </label>
            <input
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder={g(tr("© اسم المصوّرة"), tr("© اسم المصوّر"))}
              maxLength={80}
              disabled={!watermarkOn}
              className="min-w-[160px] flex-1 rounded-md border border-input bg-background px-3 py-1.5 text-sm disabled:opacity-50"
            />
            <p className="basis-full text-xs text-muted-foreground">
              {b.final_paid_at ? tr("الدفعة النهائية وصلت — العميلة ترى الصور بدون علامة.") : g(tr("تظهر العلامة للعميلة حتى تسجّلي الدفعة النهائية، ثم تُفتح الصور الأصلية تلقائياً."), tr("تظهر العلامة للعميلة حتى تسجّل الدفعة النهائية، ثم تُفتح الصور الأصلية تلقائياً."))}
              {" "}{g(tr("للتسليم بالحجم الكامل استخدمي «رابط التسليم النهائي» في تبويب الإنتاج."), tr("للتسليم بالحجم الكامل استخدم «رابط التسليم النهائي» في تبويب الإنتاج."))}
            </p>
          </div>

          {visible.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {b.status === "completed" ? g(tr("الحجز مكتمل والمعرض فارغ — العميلة تنتظر صورها. ارفعي دفعة أولى لتشويقها."), tr("الحجز مكتمل والمعرض فارغ — العميلة تنتظر صورها. ارفع دفعة أولى لتشويقها.")) : tr("لم تُرفع صور بعد. يقبل المعرض حتى 30 صورة في كل مرة.")}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              <AnimatePresence initial={false}>
                {visible.map((p) => (
                  <motion.div
                    key={p.id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ duration: 0.2 }}
                    className="relative group aspect-square overflow-hidden rounded-xl bg-secondary"
                  >
                    {p.url && <BlurImage src={p.url} alt={p.caption ?? ""} />}
                    <button onClick={() => remove(p.id)} aria-label={tr("حذف الصورة")} className="absolute top-1.5 start-1.5 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** صورة تظهر ضبابية ثم تتّضح عند اكتمال التحميل. */
function BlurImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      src={src}
      alt={tx(alt)}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      className={`h-full w-full object-cover transition duration-700 ${loaded ? "blur-0 scale-100" : "blur-md scale-105"}`}
    />
  );
}
