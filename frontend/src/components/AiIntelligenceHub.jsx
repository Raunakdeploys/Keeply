import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Scale,
  ScanSearch,
  ShieldAlert,
  Sparkles,
  Upload,
} from "lucide-react";
import { apiPost, fileToInlinePayload } from "@/lib/api.js";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";

const SAMPLE_CLAUSE = `1-Year Limited Manufacturer Warranty covers internal hardware faults during normal residential use in India. Display burn-in, cosmetic scratches, voltage surge damage without a stabiliser, consumables, and accessories (remote control, cables) are excluded. Warranty is void if serviced by an unauthorised technician or if the serial sticker is altered. Returns are accepted within 7 days only for unopened boxes or DOA verified by an authorised service engineer.`;

export default function AiIntelligenceHub({ purchases = [], initialDraft = null, onOpenReceipt }) {
  const [tab, setTab] = useState("clauses"); // clauses | deal

  // Clause & PDF Reader state
  const [clauseItemName, setClauseItemName] = useState("");
  const [clauseSeller, setClauseSeller] = useState("");
  const [clauseText, setClauseText] = useState("");
  const [clauseFile, setClauseFile] = useState(null);
  const [clauseLoading, setClauseLoading] = useState(false);
  const [clauseError, setClauseError] = useState("");
  const [clauseResult, setClauseResult] = useState(null);

  // Deal & Protection Scanner state
  const [dealQuery, setDealQuery] = useState("");
  const [dealPrice, setDealPrice] = useState("");
  const [dealSeller, setDealSeller] = useState("");
  const [protectionPrice, setProtectionPrice] = useState("");
  const [protectionYears, setProtectionYears] = useState("2");
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [dealFile, setDealFile] = useState(null);
  const [dealLoading, setDealLoading] = useState(false);
  const [dealError, setDealError] = useState("");
  const [dealResult, setDealResult] = useState(null);

  useEffect(() => {
    if (!initialDraft) return;
    if (initialDraft.tab) setTab(initialDraft.tab);
    if (initialDraft.tab === "deal") {
      setDealQuery(initialDraft.queryText || "");
      setDealPrice(initialDraft.askingPriceInr ? String(initialDraft.askingPriceInr) : "");
      setDealSeller(initialDraft.seller || "");
      setDealResult(null);
      setDealError("");
    } else {
      setClauseItemName(initialDraft.itemName || "");
      setClauseSeller(initialDraft.seller || "");
      setClauseText(initialDraft.clauseText || "");
      setClauseResult(null);
      setClauseError("");
    }
  }, [initialDraft]);

  const handleLoadPurchaseContext = (purchaseId) => {
    const found = purchases.find((p) => p.id === purchaseId);
    if (!found) return;
    const item = found.items?.[0];
    setClauseItemName(item?.name || "");
    setClauseSeller(found.seller || "");
    const warrantyLines = (item?.warranties || [])
      .map((w) => `${w.type} warranty (${w.duration_months} mo): ${w.notes || "Standard coverage"}`)
      .join("\n");
    setClauseText(
      [found.notes, warrantyLines].filter(Boolean).join("\n")
    );
  };

  const handleClauseFileSelect = async (picked) => {
    if (!picked) return;
    setClauseError("");
    try {
      const payload = await fileToInlinePayload(picked);
      setClauseFile(payload);
    } catch (err) {
      setClauseError(err?.message || "Invalid file selected.");
    }
  };

  const handleDealFileSelect = async (picked) => {
    if (!picked) return;
    setDealError("");
    try {
      const payload = await fileToInlinePayload(picked);
      setDealFile(payload);
    } catch (err) {
      setDealError(err?.message || "Invalid file selected.");
    }
  };

  const runClauseAnalysis = async (e) => {
    e.preventDefault();
    setClauseError("");
    setClauseLoading(true);
    try {
      const data = await apiPost("/v1/ai/explain-clauses", {
        itemName: clauseItemName,
        seller: clauseSeller,
        clauseText,
        mimeType: clauseFile?.mimeType,
        base64Data: clauseFile?.base64Data,
      });
      setClauseResult(data);
    } catch (err) {
      setClauseError(err?.message || "Clause analysis failed.");
    } finally {
      setClauseLoading(false);
    }
  };

  const runDealScan = async (e) => {
    e.preventDefault();
    setDealError("");
    setDealLoading(true);
    try {
      const data = await apiPost("/v1/ai/scan-deal", {
        queryText: dealQuery,
        askingPriceInr: dealPrice ? Number(dealPrice) : undefined,
        seller: dealSeller,
        protectionPriceInr: protectionPrice ? Number(protectionPrice) : undefined,
        protectionYears: protectionYears ? Number(protectionYears) : 2,
        useWebSearch,
        mimeType: dealFile?.mimeType,
        base64Data: dealFile?.base64Data,
      });
      setDealResult(data);
    } catch (err) {
      setDealError(err?.message || "Deal scan failed.");
    } finally {
      setDealLoading(false);
    }
  };

  const riskColor = {
    low: "text-[#16a34a]",
    moderate: "text-[#d97706]",
    high: "text-[#dc2626]",
  };

  return (
    <section data-testid="ai-scanner-view" className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0071e3]">Keeply Intelligence</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-[#1d1d1f]">
            AI Scanner &amp; Clause Reader
          </h1>
          <p className="mt-1 text-sm text-[#6e6e73]">
            Read dense warranty PDFs in plain English, extract invoices with OCR, and check deals before paying.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={onOpenReceipt}>
          <Upload size={14} />
          OCR scan receipt / PDF
        </Button>
      </div>

      {/* Clean Apple Segmented Control */}
      <div className="inline-flex items-center rounded-full bg-[#e8e8ed] p-1">
        <button
          type="button"
          data-testid="ai-tab-clauses"
          onClick={() => setTab("clauses")}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
            tab === "clauses" ? "bg-white text-[#1d1d1f] shadow-xs" : "text-[#6e6e73] hover:text-[#1d1d1f]"
          }`}
        >
          <FileText size={14} />
          PDF &amp; Clause Understander
        </button>
        <button
          type="button"
          data-testid="ai-tab-deal"
          onClick={() => setTab("deal")}
          className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
            tab === "deal" ? "bg-white text-[#1d1d1f] shadow-xs" : "text-[#6e6e73] hover:text-[#1d1d1f]"
          }`}
        >
          <ScanSearch size={14} />
          Deal &amp; Value Scanner
        </button>
      </div>

      {/* TAB 1: PDF & CLAUSE UNDERSTANDER */}
      {tab === "clauses" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={runClauseAnalysis}
            className="space-y-4 rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)] lg:col-span-5 sm:p-7"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#1d1d1f]">Warranty or return terms</h2>
              {purchases.length ? (
                <select
                  aria-label="Prefill from saved purchase"
                  defaultValue=""
                  onChange={(e) => handleLoadPurchaseContext(e.target.value)}
                  className="h-8 max-w-[175px] rounded-full border border-black/10 bg-[#f5f5f7] px-3 text-[11px] font-medium text-[#1d1d1f]"
                >
                  <option value="" disabled>
                    Load saved item…
                  </option>
                  {purchases.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.items?.[0]?.name || p.seller}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-[#6e6e73]">
                Product
                <Input
                  placeholder='e.g. Samsung 55" Frame TV'
                  value={clauseItemName}
                  onChange={(e) => setClauseItemName(e.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-xs font-medium text-[#6e6e73]">
                Seller / Brand
                <Input
                  placeholder="e.g. Croma / Samsung"
                  value={clauseSeller}
                  onChange={(e) => setClauseSeller(e.target.value)}
                  className="mt-1"
                />
              </label>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-black/15 bg-[#f5f5f7]/70 px-4 py-3.5 transition-colors hover:bg-[#f5f5f7]">
              <input
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                className="hidden"
                onChange={(e) => handleClauseFileSelect(e.target.files?.[0])}
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-[#1d1d1f]">
                  {clauseFile ? clauseFile.filename : "Attach warranty card PDF or photo (optional)"}
                </div>
                <div className="text-[11px] text-[#6e6e73]">
                  {clauseFile
                    ? `${Math.max(1, Math.round(clauseFile.size / 1024))} KB attached`
                    : "JPG, PNG, or PDF · up to 10 MB"}
                </div>
              </div>
              {clauseFile ? (
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.preventDefault();
                    setClauseFile(null);
                  }}
                  className="text-xs font-medium text-[#dc2626] hover:underline"
                >
                  Clear
                </button>
              ) : (
                <Upload size={16} className="shrink-0 text-[#0071e3]" />
              )}
            </label>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="clause-text-area" className="text-xs font-medium text-[#6e6e73]">
                  Paste fine print or policy link text
                </label>
                <button
                  type="button"
                  onClick={() => setClauseText(SAMPLE_CLAUSE)}
                  className="text-[11px] font-medium text-[#0071e3] hover:underline cursor-pointer"
                >
                  Insert sample TV clause
                </button>
              </div>
              <textarea
                id="clause-text-area"
                data-testid="clause-text-input"
                rows={6}
                placeholder="Paste warranty card exclusions, return rules, or protection plan terms…"
                value={clauseText}
                onChange={(e) => setClauseText(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-black/10 bg-[#f5f5f7]/70 p-3.5 text-sm text-[#1d1d1f] outline-none focus:border-[#0071e3] focus:bg-white"
              />
            </div>

            {clauseError ? (
              <div data-testid="clause-error-banner" className="rounded-xl bg-[#fef2f2] px-4 py-3 text-xs font-medium text-[#dc2626]">
                {clauseError}
              </div>
            ) : null}

            <Button
              data-testid="analyze-clauses-button"
              type="submit"
              variant="primary"
              disabled={clauseLoading}
              className="w-full"
            >
              <Sparkles size={14} />
              {clauseLoading ? "Reading clauses…" : "Explain clauses in plain English"}
            </Button>
          </form>

          <div className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)] lg:col-span-7 sm:p-8">
            {clauseResult ? (
              <div data-testid="clause-result-panel" className="space-y-6">
                <div className="border-b border-black/[0.06] pb-5">
                  <div className={`text-xs font-semibold uppercase tracking-[0.14em] ${riskColor[clauseResult.risk_level] || "text-[#1d1d1f]"}`}>
                    {clauseResult.risk_level} fine-print risk
                  </div>
                  <h3 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#1d1d1f]">
                    {clauseResult.headline}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#6e6e73]">
                    {clauseResult.plain_summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="rounded-2xl bg-[#f5f5f7]/70 p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#16a34a]">
                      <CheckCircle2 size={15} />
                      What is covered
                    </div>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#1d1d1f]">
                      {(clauseResult.covered_items || []).map((item, idx) => (
                        <li key={idx}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl bg-[#fffbeb]/75 p-5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#d97706]">
                      <ShieldAlert size={15} />
                      Hidden traps &amp; exclusions
                    </div>
                    <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#1d1d1f]">
                      {(clauseResult.hidden_traps || []).map((item, idx) => (
                        <li key={idx}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {clauseResult.return_rules ? (
                  <div className="rounded-2xl border border-black/[0.06] p-5">
                    <div className="text-xs font-semibold text-[#1d1d1f]">Return &amp; replacement window</div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">
                      {clauseResult.return_rules}
                    </p>
                  </div>
                ) : null}

                {(clauseResult.claim_steps || []).length ? (
                  <div>
                    <div className="text-xs font-semibold text-[#1d1d1f]">Recommended claim steps</div>
                    <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#6e6e73]">
                      {clauseResult.claim_steps.map((step, idx) => (
                        <li key={idx} className="flex gap-2.5">
                          <span className="font-semibold text-[#0071e3] tabular-nums">{idx + 1}.</span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex h-full min-h-[340px] flex-col items-start justify-center space-y-3">
                <Scale size={28} className="text-[#0071e3]" />
                <h3 className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
                  Translate fine print before you claim
                </h3>
                <p className="max-w-md text-sm leading-relaxed text-[#6e6e73]">
                  Upload a PDF warranty booklet, snap a receipt back, or paste a store return policy. Keeply highlights
                  void triggers, burn-in exclusions, and exact claim prep steps.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* TAB 2: DEAL & PROTECTION VALUE SCANNER */}
      {tab === "deal" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={runDealScan}
            className="space-y-4 rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)] lg:col-span-5 sm:p-7"
          >
            <h2 className="text-base font-semibold text-[#1d1d1f]">Offer &amp; protection check</h2>

            <div>
              <label htmlFor="deal-query-input" className="block text-xs font-medium text-[#6e6e73]">
                Product name, model, or offer details
              </label>
              <textarea
                id="deal-query-input"
                data-testid="deal-query-input"
                rows={4}
                placeholder='e.g. LG C4 55" OLED with HDFC no-cost EMI + ₹14,999 store 2-year burn-in protection plan'
                value={dealQuery}
                onChange={(e) => setDealQuery(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-black/10 bg-[#f5f5f7]/70 p-3.5 text-sm text-[#1d1d1f] outline-none focus:border-[#0071e3] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-[#6e6e73]">
                Quoted price (₹)
                <Input
                  type="number"
                  placeholder="109990"
                  value={dealPrice}
                  onChange={(e) => setDealPrice(e.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-xs font-medium text-[#6e6e73]">
                Retailer / Seller
                <Input
                  placeholder="Croma / Amazon / Seller name"
                  value={dealSeller}
                  onChange={(e) => setDealSeller(e.target.value)}
                  className="mt-1"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-medium text-[#6e6e73]">
                Extended plan cost (₹, opt.)
                <Input
                  type="number"
                  placeholder="9990"
                  value={protectionPrice}
                  onChange={(e) => setProtectionPrice(e.target.value)}
                  className="mt-1"
                />
              </label>
              <label className="block text-xs font-medium text-[#6e6e73]">
                Extra warranty years
                <Input
                  type="number"
                  min="1"
                  max="5"
                  value={protectionYears}
                  onChange={(e) => setProtectionYears(e.target.value)}
                  className="mt-1"
                />
              </label>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-dashed border-black/15 bg-[#f5f5f7]/70 px-4 py-3 transition-colors hover:bg-[#f5f5f7]">
              <input
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                className="hidden"
                onChange={(e) => handleDealFileSelect(e.target.files?.[0])}
              />
              <span className="truncate text-xs font-medium text-[#1d1d1f]">
                {dealFile ? dealFile.filename : "Attach offer screenshot or quote PDF (optional)"}
              </span>
              {dealFile ? (
                <button
                  type="button"
                  onClick={(ev) => {
                    ev.preventDefault();
                    setDealFile(null);
                  }}
                  className="ml-2 text-xs font-medium text-[#dc2626] hover:underline"
                >
                  Clear
                </button>
              ) : (
                <Upload size={15} className="shrink-0 text-[#0071e3]" />
              )}
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs text-[#6e6e73]">
              <input
                type="checkbox"
                checked={useWebSearch}
                onChange={(e) => setUseWebSearch(e.target.checked)}
                className="h-4 w-4 accent-[#0071e3]"
              />
              Compare against live Indian retail prices via Google Search
            </label>

            {dealError ? (
              <div data-testid="deal-error-banner" className="rounded-xl bg-[#fef2f2] px-4 py-3 text-xs font-medium text-[#dc2626]">
                {dealError}
              </div>
            ) : null}

            <Button
              data-testid="scan-deal-button"
              type="submit"
              variant="primary"
              disabled={dealLoading}
              className="w-full"
            >
              <ScanSearch size={14} />
              {dealLoading ? "Scanning pricing & traps…" : "Scan deal & protection value"}
            </Button>
          </form>

          <div className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)] lg:col-span-7 sm:p-8">
            {dealResult ? (
              <div data-testid="deal-result-panel" className="space-y-6">
                <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-black/[0.06] pb-5">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#0071e3]">
                      Deal verdict
                    </div>
                    <h3 className="mt-1 text-2xl font-semibold tracking-tight text-[#1d1d1f]">
                      {dealResult.verdict}
                    </h3>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#6e6e73]">Typical India range</div>
                    <div className="mt-0.5 text-sm font-semibold text-[#1d1d1f] tabular-nums">
                      {dealResult.fair_price_range_inr} · {dealResult.deal_score}/100
                    </div>
                  </div>
                </div>

                {dealResult.summary ? (
                  <p className="text-sm leading-relaxed text-[#6e6e73]">{dealResult.summary}</p>
                ) : null}

                {dealResult.warranty_roi_verdict ? (
                  <div className="rounded-2xl bg-[#f5f5f7] p-5">
                    <div className="text-xs font-semibold text-[#1d1d1f]">Extended protection ROI</div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">
                      {dealResult.warranty_roi_verdict}
                    </p>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#d97706]">
                      <AlertTriangle size={14} />
                      Watch out before paying
                    </div>
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#1d1d1f]">
                      {(dealResult.hidden_traps || []).map((t, idx) => (
                        <li key={idx}>• {t}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#16a34a]">
                      <CheckCircle2 size={14} />
                      Pre-checkout checklist
                    </div>
                    <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-[#1d1d1f]">
                      {(dealResult.buyer_checklist || []).map((c, idx) => (
                        <li key={idx}>• {c}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {(dealResult.sources || []).length ? (
                  <div className="border-t border-black/[0.06] pt-4">
                    <div className="text-xs font-semibold text-[#6e6e73]">Verified web pricing sources</div>
                    <div className="mt-2 space-y-1.5">
                      {dealResult.sources.map((src, idx) => (
                        <a
                          key={idx}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between gap-2 text-xs text-[#0071e3] hover:underline"
                        >
                          <span className="truncate">{src.title}</span>
                          <ArrowUpRight size={13} className="shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex h-full min-h-[340px] flex-col items-start justify-center space-y-3">
                <ScanSearch size={28} className="text-[#0071e3]" />
                <h3 className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
                  Verify street price &amp; protection traps
                </h3>
                <p className="max-w-md text-sm leading-relaxed text-[#6e6e73]">
                  Check whether a discount is genuine against current Indian retail pricing, catch no-cost EMI interest
                  &amp; non-GST seller risks, and judge if an extended warranty add-on actually pays off.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
