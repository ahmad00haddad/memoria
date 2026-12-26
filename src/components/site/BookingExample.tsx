import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { t as tr } from "@/i18n";

export function BookingExample() {
  const days = [
    tr("سبت"), tr("أحد"), tr("إثنين"), tr("ثلاثاء"), tr("أربعاء"), tr("خميس"), tr("جمعة"),
  ];

  return (
    <section className="container-editorial grid items-center gap-7 py-12 sm:py-20 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-5">
        <h2 className="site-section text-balance">{tr("هكذا ترى العروس صفحتكِ")}</h2>
        <p className="site-copy mt-4 max-w-sm text-muted-foreground">
          {tr("تعرف العروس ما تشمله باقتكِ وكم ستدفع عربونًا قبل أن تطلب الحجز.")}
        </p>
        <Link
          to="/photographers/$username"
          params={{ username: "layla-demo" }}
          className="site-action mt-3 inline-flex min-h-11 items-center gap-3 text-foreground underline decoration-foreground/30 underline-offset-8"
        >
          {tr("شاهدي مثالاً")} <ArrowLeft aria-hidden className="size-4 ltr:rotate-180" />
        </Link>
      </div>

      <p className="sr-only">
        {tr("مثال لحجز باقة الزفاف: 4 ساعات تصوير و50 صورة معدّلة مقابل 320 دينارًا أردنيًا، بعربون 25% يعادل 80 دينارًا، مع اختيار الجمعة 18 حزيران وعدم توفّر الثلاثاء 15 حزيران.")}
      </p>
      <div aria-hidden="true" className="min-w-0 rounded-2xl border border-border bg-card px-4 py-6 text-sm text-foreground sm:p-10 lg:col-span-7">
        <div className="flex items-center gap-4">
          <span className="site-meta rounded-full bg-secondary px-3 py-1 text-[13px] text-muted-foreground">
            {tr("مثال")}
          </span>
          <span className="h-px flex-1 bg-border" />
          <span className="text-muted-foreground">{tr("تصوير الأعراس")}</span>
        </div>
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="site-title">{tr("باقة الزفاف")}</h3>
          <span className="whitespace-nowrap">
            <span className="font-serif text-4xl tabular-nums">320</span> {tr("د.أ")}
          </span>
        </div>
        <p className="mt-2 text-muted-foreground">{tr("4 ساعات تصوير و50 صورة معدّلة")}</p>

        <div className="my-6 border-y border-border py-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="site-action">{tr("تاريخ العرس")}</span>
            <span className="text-muted-foreground">{tr("حزيران 2027")}</span>
          </div>
          <div className="grid grid-cols-7 text-center tabular-nums">
            {days.map((day, index) => {
              const date = 12 + index;
              return (
                <div key={date} className="flex flex-col items-center gap-2">
                  <span className="text-[13px] text-muted-foreground">{day}</span>
                  <span className={`grid size-8 place-items-center rounded-full sm:size-10 ${
                    date === 18 ? "bg-foreground text-background"
                      : date === 15 ? "text-muted-foreground line-through" : ""
                  }`}>
                    {date}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex w-full items-baseline justify-between gap-2 sm:w-auto sm:flex-col sm:gap-1">
            <span className="text-muted-foreground">{tr("العربون (25%)")}</span>
            <span className="text-lg font-medium">{tr("80 د.أ")}</span>
          </div>
          <span className="site-action w-full rounded-full bg-foreground px-7 py-3 text-center text-background sm:w-auto">
            {tr("أرسلي طلب الحجز")}
          </span>
        </div>
      </div>
    </section>
  );
}
