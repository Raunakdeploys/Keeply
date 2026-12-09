import { useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";

export default function LegalModal({ mode, onClose }) {
  const [analyticsConsent, setAnalyticsConsent] = useState(() => {
    try {
      return window.localStorage.getItem("keeply_optional_analytics") === "true";
    } catch {
      return false;
    }
  });
  const [contactSent, setContactSent] = useState(false);

  if (!mode) return null;

  const updateConsent = (accepted) => {
    setAnalyticsConsent(accepted);
    try {
      window.localStorage.setItem("keeply_optional_analytics", accepted ? "true" : "false");
    } catch {
      // ignore storage failure
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] pb-4">
          <div>
            <p className="text-xs font-medium text-[#6e6e73]">Draft notice for review</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#1d1d1f]">
              {mode === "privacy"
                ? "Privacy & India DPDP Notice"
                : mode === "terms"
                ? "Terms of Service"
                : mode === "cookies"
                ? "Cookie Preferences"
                : "Contact & Support"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {mode === "privacy" ? (
          <div className="mt-5 space-y-3 text-xs leading-relaxed text-[#6e6e73]">
            <p className="font-medium text-[#1d1d1f]">
              Draft notice — subject to lawyer review prior to public launch.
            </p>
            <p>
              Keeply collects only the purchase metadata, uploaded invoice images/PDFs, and reminder preferences you explicitly provide. Uploaded photos have EXIF location metadata stripped before archival.
            </p>
            <p>
              Under India’s Digital Personal Data Protection (DPDP) framework, you may inspect, export (JSON/CSV), or permanently delete your ownership vault and uploaded files at any time.
            </p>
          </div>
        ) : null}

        {mode === "terms" ? (
          <div className="mt-5 space-y-3 text-xs leading-relaxed text-[#6e6e73]">
            <p className="font-medium text-[#1d1d1f]">
              Draft terms — subject to lawyer review prior to public launch.
            </p>
            <p>
              Keeply helps you organize purchase receipts and track warranty/return dates. Final warranty eligibility remains governed by the retailer and manufacturer’s official invoice terms.
            </p>
          </div>
        ) : null}

        {mode === "cookies" ? (
          <div className="mt-5 space-y-4 text-xs leading-relaxed text-[#6e6e73]">
            <div className="rounded-2xl bg-[#f5f5f7] p-4">
              <div className="flex items-center justify-between font-medium text-[#1d1d1f]">
                <span>Essential cookies</span>
                <span>Always active</span>
              </div>
              <p className="mt-1">Session protection and CSRF tokens. Never stores session secrets in browser storage.</p>
            </div>

            <div className="rounded-2xl border border-black/[0.08] p-4">
              <div className="flex items-center justify-between font-medium text-[#1d1d1f]">
                <span>Optional diagnostics</span>
                <span>{analyticsConsent ? "Enabled" : "Off"}</span>
              </div>
              <p className="mt-1">Anonymous page load timing checks to keep dashboard responses fast.</p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button size="sm" variant="outline" onClick={() => updateConsent(false)}>
                Reject optional
              </Button>
              <Button size="sm" variant="primary" onClick={() => updateConsent(true)}>
                Accept optional
              </Button>
            </div>
          </div>
        ) : null}

        {mode === "support" ? (
          <div className="mt-5 space-y-4 text-xs leading-relaxed text-[#6e6e73]">
            <p>Questions about a receipt scan or security report? Reach our support desk below.</p>
            {contactSent ? (
              <div className="rounded-2xl bg-[#f0fdf4] p-4 font-medium text-[#16a34a]">
                Message recorded. Our team responds within one business day.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="space-y-3"
              >
                <input
                  required
                  type="email"
                  placeholder="Your email"
                  className="h-10 w-full rounded-xl border border-black/10 px-3.5 text-sm text-[#1d1d1f]"
                />
                <textarea
                  required
                  rows={3}
                  placeholder="How can we help?"
                  className="w-full rounded-xl border border-black/10 px-3.5 py-2.5 text-sm text-[#1d1d1f]"
                />
                <Button type="submit" size="sm" variant="primary">
                  Send message
                </Button>
              </form>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
