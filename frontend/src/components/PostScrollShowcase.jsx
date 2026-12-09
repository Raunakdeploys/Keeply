import { useEffect, useRef, useState } from "react";
import { ArrowRight, FileCheck2, Lock, Mail, MessageSquare, Receipt, ShieldCheck, Upload } from "lucide-react";

const SCATTER_SOURCES = [
  {
    id: "mail",
    icon: Mail,
    source: "Email thread",
    detail: "Order #CR-240918 PDF buried 6 months back",
    offsetX: -28,
    offsetY: -14,
  },
  {
    id: "slip",
    icon: Receipt,
    source: "Paper thermal slip",
    detail: "Faded ink inside a kitchen drawer",
    offsetX: 24,
    offsetY: -10,
  },
  {
    id: "chat",
    icon: MessageSquare,
    source: "Forwarded photo",
    detail: "Screenshot without model or serial number",
    offsetX: -18,
    offsetY: 16,
  },
];

const TIMELINE_BEATS = [
  {
    threshold: 0.15,
    when: "Day 0",
    title: "Receipt verified",
    detail: "Seller, invoice ID, price, tax, and serial number saved.",
  },
  {
    threshold: 0.42,
    when: "2 days before cutoff",
    title: "Return window nudge",
    detail: "Alert arrives before a 14-day store return closes.",
  },
  {
    threshold: 0.72,
    when: "30d & 7d before expiry",
    title: "Warranty reminders",
    detail: "Scheduled digests warn you ahead of manufacturer expiry.",
  },
  {
    threshold: 0.92,
    when: "Anytime later",
    title: "Claim & service ready",
    detail: "Warranty calculation, repair log, and proof in one click.",
  },
];

export default function PostScrollShowcase({ onOpenReceipt, onOpenLegal, onJumpToWorkspace }) {
  const gatherRef = useRef(null);
  const timelineRef = useRef(null);
  const [gatherProgress, setGatherProgress] = useState(0);
  const [timelineProgress, setTimelineProgress] = useState(0);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduced) {
      setGatherProgress(1);
      setTimelineProgress(1);
      return;
    }

    const onScroll = () => {
      const vh = window.innerHeight || 800;

      if (gatherRef.current) {
        const rect = gatherRef.current.getBoundingClientRect();
        const raw = (vh * 0.85 - rect.top) / (vh * 0.55);
        setGatherProgress(Math.max(0, Math.min(1, raw)));
      }

      if (timelineRef.current) {
        const rect = timelineRef.current.getBoundingClientRect();
        const raw = (vh * 0.82 - rect.top) / (vh * 0.55);
        setTimelineProgress(Math.max(0, Math.min(1, raw)));
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const scatterFactor = 1 - gatherProgress;

  return (
    <div className="bg-[#f5f5f7] text-[#1d1d1f]">
      {/* Section 1: Problem -> Gathering Drift Showcase (§11A Item 2) */}
      <section
        ref={gatherRef}
        className="mx-auto max-w-[1280px] px-6 pt-20 pb-16 lg:px-10 lg:pt-28 lg:pb-24"
      >
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-[#0071e3]">Why receipts vanish</p>
            <h2 className="mt-3 text-[clamp(1.85rem,3.4vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.035em] text-[#1d1d1f] text-balance">
              Scattered proof, gathered into one calm record.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[#6e6e73]">
              Store receipts live across email threads, faded thermal slips, and phone camera rolls. Keeply pulls every detail into a single searchable ownership file.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onOpenReceipt}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#1d1d1f] px-5 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-black cursor-pointer"
              >
                <Upload size={15} />
                Try split-pane review
              </button>
              <button
                type="button"
                onClick={onJumpToWorkspace}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0071e3] hover:underline cursor-pointer whitespace-nowrap"
              >
                Open live workspace
                <ArrowRight size={14} />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Three scattered inputs that converge smoothly on scroll */}
              <div className="space-y-4">
                {SCATTER_SOURCES.map((src) => {
                  const Icon = src.icon;
                  return (
                    <div
                      key={src.id}
                      style={{
                        transform: `translate3d(${(src.offsetX * scatterFactor).toFixed(1)}px, ${(
                          src.offsetY * scatterFactor
                        ).toFixed(1)}px, 0)`,
                        opacity: 0.45 + gatherProgress * 0.55,
                      }}
                      className="flex items-start gap-3.5 rounded-2xl bg-white p-5 shadow-[0_2px_14px_rgba(0,0,0,0.04)] will-change-transform"
                    >
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f5f5f7] text-[#1d1d1f]">
                        <Icon size={16} />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#1d1d1f]">{src.source}</div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#6e6e73]">{src.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Unified Keeply Output Card */}
              <div
                style={{
                  transform: `translate3d(0, ${(18 * scatterFactor).toFixed(1)}px, 0) scale(${
                    0.96 + gatherProgress * 0.04
                  })`,
                }}
                className="flex flex-col justify-between rounded-3xl bg-[#0a0a0d] p-7 text-white shadow-[0_20px_48px_rgba(0,0,0,0.12)] will-change-transform"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-[#8e8e93]">
                    <span>Keeply record</span>
                    <FileCheck2 size={16} className="text-[#30d158]" />
                  </div>
                  <h3 className="mt-4 text-xl font-semibold tracking-tight text-white">
                    Samsung 55&quot; Frame TV
                  </h3>
                  <p className="mt-1 text-xs text-[#a1a1a6]">
                    Croma · Indiranagar · CR-240918-4821
                  </p>
                </div>

                <div className="mt-8 space-y-3 border-t border-white/10 pt-5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8e8e93]">Serial</span>
                    <span className="font-medium text-white tabular-nums">SN-LS03-88412</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#8e8e93]">Total paid</span>
                    <span className="font-medium text-white tabular-nums">₹1,24,990</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#8e8e93]">Coverage</span>
                    <span className="font-semibold text-[#ff9f0a] tabular-nums">18 days left</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Warranty Timeline that Fills as You Scroll (§11A Item 4) */}
      <section ref={timelineRef} className="mx-auto max-w-[1280px] px-6 py-10 lg:px-10 lg:py-14">
        <div className="rounded-3xl bg-white p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)] sm:p-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#0071e3]">Continuous tracking</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] sm:text-3xl">
                A warranty timeline that watches the calendar for you.
              </h2>
            </div>
            <span className="text-xs font-medium text-[#6e6e73] tabular-nums">
              {Math.round(timelineProgress * 100)}% lifecycle tracked
            </span>
          </div>

          {/* Scroll-Filling Bar */}
          <div className="mt-8 h-2 w-full overflow-hidden rounded-full bg-[#f5f5f7]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0071e3] via-[#2997ff] to-[#ff9f0a] transition-[width] duration-150"
              style={{ width: `${Math.max(6, Math.round(timelineProgress * 100))}%` }}
            />
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {TIMELINE_BEATS.map((beat) => {
              const reached = timelineProgress >= beat.threshold;
              return (
                <div
                  key={beat.when}
                  className={`transition-opacity duration-300 ${reached ? "opacity-100" : "opacity-45"}`}
                >
                  <div className="text-xs font-semibold text-[#0071e3]">{beat.when}</div>
                  <h3 className="mt-1.5 text-base font-semibold text-[#1d1d1f]">{beat.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">{beat.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Honest Privacy & Control Strip (§11A Item 5 & §10) */}
      <section className="mx-auto max-w-[1280px] px-6 py-10 lg:px-10 lg:py-12">
        <div className="grid grid-cols-1 items-center justify-between gap-6 rounded-3xl bg-[#ffffff] p-8 shadow-[0_2px_16px_rgba(0,0,0,0.04)] sm:p-10 lg:grid-cols-12">
          <div className="flex items-start gap-4 lg:col-span-8">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#f5f5f7] text-[#1d1d1f]">
              <Lock size={18} />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#1d1d1f]">
                Private ownership records, built around clear consent.
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#6e6e73]">
                Invoices stay under your account only, location EXIF metadata is stripped on upload, and you can export JSON or CSV backups or erase everything anytime.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 lg:col-span-4 lg:justify-end">
            <button
              type="button"
              onClick={() => onOpenLegal("privacy")}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1d1d1f] hover:text-[#0071e3] cursor-pointer"
            >
              <ShieldCheck size={14} />
              Privacy & DPDP draft
            </button>
            <button
              type="button"
              onClick={() => onOpenLegal("cookies")}
              className="text-xs font-medium text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
            >
              Cookie choices
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
