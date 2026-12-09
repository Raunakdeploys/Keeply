import { useEffect, useState } from "react";
import { Check, FileText, Sparkles, Upload, X } from "lucide-react";
import { apiPost, fileToInlinePayload } from "@/lib/api.js";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";

const EMPTY_FIELDS = () => ({
  seller: "",
  invoiceNumber: "",
  purchaseDate: new Date().toISOString().slice(0, 10),
  warrantyStartDate: new Date().toISOString().slice(0, 10),
  item: "",
  brand: "",
  model: "",
  serialNumber: "",
  category: "Home electronics",
  total: "",
  taxInr: "",
  warranty: "12",
  returnDate: "",
  notes: "",
});

const VALID_CATEGORIES = new Set([
  "Home electronics",
  "Appliances",
  "Furniture",
  "Personal",
  "Other",
]);

export default function ReceiptReviewModal({ open, onClose, onConfirm, isPending }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [stage, setStage] = useState("upload"); // upload | extracting | review
  const [errorMsg, setErrorMsg] = useState("");
  const [lowConfidence, setLowConfidence] = useState(new Set());
  const [clauseHighlights, setClauseHighlights] = useState([]);
  const [fields, setFields] = useState(EMPTY_FIELDS);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!open) return null;

  const resetAll = () => {
    setFile(null);
    setPreviewUrl(null);
    setStage("upload");
    setErrorMsg("");
    setLowConfidence(new Set());
    setClauseHighlights([]);
    setFields(EMPTY_FIELDS());
  };

  const handleFilePick = async (picked) => {
    if (!picked) return;
    setErrorMsg("");
    setFile(picked);
    setStage("extracting");

    try {
      const payload = await fileToInlinePayload(picked);
      const data = await apiPost("/v1/ai/extract-receipt", payload);
      const today = new Date().toISOString().slice(0, 10);
      const category = VALID_CATEGORIES.has(data?.category) ? data.category : "Home electronics";

      setFields({
        seller: data?.seller || "",
        invoiceNumber: data?.invoice_number || "",
        purchaseDate: data?.purchase_date || today,
        warrantyStartDate: data?.warranty_start_date || data?.purchase_date || today,
        item: data?.item_name || "",
        brand: data?.brand || "",
        model: data?.model || "",
        serialNumber: data?.serial_number || "",
        category,
        total: data?.total_inr != null ? String(Math.round(Number(data.total_inr))) : "",
        taxInr: data?.tax_inr != null ? String(Math.round(Number(data.tax_inr))) : "",
        warranty: data?.warranty_months != null ? String(Number(data.warranty_months)) : "12",
        returnDate: data?.return_deadline || "",
        notes: data?.notes || `Extracted from ${picked.name}`,
      });
      setLowConfidence(new Set(Array.isArray(data?.low_confidence_fields) ? data.low_confidence_fields : []));
      setClauseHighlights(Array.isArray(data?.clause_highlights) ? data.clause_highlights : []);
      setStage("review");
    } catch (err) {
      setStage("upload");
      setFile(null);
      setErrorMsg(err?.message || "Could not scan this receipt with AI.");
    }
  };

  const isFlagged = (key, currentVal) =>
    lowConfidence.has(key) || (key === "serial_number" && !currentVal);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fields.seller || !fields.item || !fields.total) {
      setErrorMsg("Seller, item name, and total paid are required.");
      return;
    }
    const taxNum = Number(fields.taxInr || 0);
    onConfirm({
      seller: fields.seller,
      invoice_number: fields.invoiceNumber || null,
      purchase_date: fields.purchaseDate,
      total: { amount_minor: Math.round(Number(fields.total || 0) * 100), currency: "INR" },
      tax: taxNum > 0 ? { amount_minor: Math.round(taxNum * 100), currency: "INR" } : null,
      notes: fields.notes || null,
      files: file ? [{ name: file.name, size_bytes: file.size }] : [],
      items: [
        {
          name: fields.item,
          brand: fields.brand || null,
          model: fields.model || null,
          serial_number: fields.serialNumber || null,
          category: fields.category,
          warranty_start_date: fields.warrantyStartDate || fields.purchaseDate,
          warranty_months: Number(fields.warranty) || null,
          return_deadline: fields.returnDate || null,
        },
      ],
    });
    resetAll();
  };

  return (
    <div
      data-testid="receipt-upload-modal"
      className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-upload-title"
        className={`max-h-[90vh] w-full overflow-y-auto rounded-3xl bg-white p-7 shadow-2xl transition-all ${
          stage === "review" ? "max-w-4xl" : "max-w-lg"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] pb-4">
          <div>
            <h2 id="receipt-upload-title" data-testid="receipt-upload-title" className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
              {stage === "review" ? "Review extracted invoice" : "AI receipt & PDF reader"}
            </h2>
            <p className="mt-0.5 text-xs text-[#6e6e73]">
              {stage === "review"
                ? "Verify the AI-extracted fields against your original invoice before saving."
                : "Upload a JPG, PNG, or PDF invoice up to 10 MB. Gemini OCR reads items, GST, and warranty terms."}
            </p>
          </div>
          <button
            type="button"
            data-testid="close-receipt-modal-button"
            onClick={onClose}
            aria-label="Close receipt upload"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {errorMsg ? (
          <div data-testid="receipt-error-banner" className="mt-4 rounded-xl bg-[#fef2f2] px-4 py-3 text-xs font-medium text-[#dc2626]">
            {errorMsg}
          </div>
        ) : null}

        {stage === "upload" ? (
          <label
            data-testid="receipt-dropzone"
            className="mt-5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-black/15 bg-[#f5f5f7]/70 p-10 text-center transition-colors hover:bg-[#f5f5f7]"
          >
            <input
              data-testid="receipt-file-input"
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
            <Upload size={22} className="text-[#0071e3]" />
            <span className="text-sm font-medium text-[#1d1d1f]">Choose receipt image or PDF</span>
            <span className="text-xs text-[#6e6e73]">JPG, PNG, or PDF · up to 10 MB</span>
          </label>
        ) : null}

        {stage === "extracting" ? (
          <div data-testid="receipt-extracting-state" className="py-12 text-center">
            <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#e8e8ed] border-t-[#0071e3]" />
            <div className="mt-3 text-sm font-medium text-[#1d1d1f]">Reading {file?.name} with Keeply AI</div>
            <p className="mt-1 text-xs text-[#6e6e73]">Extracting seller, invoice ID, GST total, warranty, and clauses…</p>
          </div>
        ) : null}

        {stage === "review" ? (
          <form data-testid="receipt-review-form" onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Pane: Original Uploaded Invoice Preview + Clause Highlights */}
            <div className="flex flex-col justify-between rounded-2xl bg-[#f5f5f7] p-5 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between text-xs text-[#6e6e73]">
                  <span className="truncate font-medium text-[#1d1d1f]">{file?.name}</span>
                  <span className="shrink-0 font-medium text-[#16a34a]">AI extracted</span>
                </div>
                {previewUrl ? (
                  <div className="mt-4 overflow-hidden rounded-xl bg-white">
                    <img
                      src={previewUrl}
                      alt="Uploaded receipt preview"
                      referrerPolicy="no-referrer"
                      className="max-h-64 w-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="mt-4 flex h-52 flex-col items-center justify-center rounded-xl bg-white p-6 text-center">
                    <FileText size={32} className="text-[#0071e3]" />
                    <p className="mt-3 text-xs font-medium text-[#1d1d1f]">{file?.name}</p>
                    <p className="mt-1 text-xs text-[#6e6e73]">
                      {file ? `${Math.max(1, Math.round(file.size / 1024))} KB PDF document` : "Invoice preview"}
                    </p>
                  </div>
                )}

                {clauseHighlights.length ? (
                  <div className="mt-4 rounded-xl bg-white p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1d1d1f]">
                      <Sparkles size={12} className="text-[#0071e3]" />
                      Clauses detected on receipt
                    </div>
                    <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-[#6e6e73]">
                      {clauseHighlights.slice(0, 4).map((c, idx) => (
                        <li key={idx}>• {c}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              <div className="mt-4 border-t border-black/[0.06] pt-3 text-xs leading-relaxed text-[#6e6e73]">
                Amber-outlined fields were unclear or omitted on the scan. Verify them before saving.
              </div>
            </div>

            {/* Right Pane: Editable Fields */}
            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <label className={`block text-xs font-medium ${isFlagged("seller", fields.seller) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                  Seller
                  <Input
                    data-testid="review-seller-input"
                    value={fields.seller}
                    onChange={(e) => setFields({ ...fields, seller: e.target.value })}
                    className={`mt-1 ${isFlagged("seller", fields.seller) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                  />
                </label>
                <label className={`block text-xs font-medium ${isFlagged("invoice_number", fields.invoiceNumber) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                  Invoice number
                  <Input
                    value={fields.invoiceNumber}
                    onChange={(e) => setFields({ ...fields, invoiceNumber: e.target.value })}
                    className={`mt-1 ${isFlagged("invoice_number", fields.invoiceNumber) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#6e6e73]">
                  Item name
                  <Input
                    data-testid="review-item-input"
                    value={fields.item}
                    onChange={(e) => setFields({ ...fields, item: e.target.value })}
                    className="mt-1"
                  />
                </label>
                <label className={`block text-xs font-medium ${isFlagged("model", fields.model) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                  Brand &amp; Model
                  <Input
                    value={fields.model}
                    onChange={(e) => setFields({ ...fields, model: e.target.value })}
                    placeholder="e.g. 27UP850N"
                    className={`mt-1 ${isFlagged("model", fields.model) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <label className={`block text-xs font-medium ${isFlagged("purchase_date", fields.purchaseDate) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                  Purchase date
                  <Input
                    data-testid="review-date-input"
                    type="date"
                    value={fields.purchaseDate}
                    onChange={(e) => setFields({ ...fields, purchaseDate: e.target.value })}
                    className={`mt-1 ${isFlagged("purchase_date", fields.purchaseDate) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                  />
                </label>
                <label className={`block text-xs font-medium ${isFlagged("warranty_start_date", fields.warrantyStartDate) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                  Warranty start
                  <Input
                    type="date"
                    value={fields.warrantyStartDate}
                    onChange={(e) => setFields({ ...fields, warrantyStartDate: e.target.value })}
                    className={`mt-1 ${isFlagged("warranty_start_date", fields.warrantyStartDate) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <label className={`block text-xs font-medium ${isFlagged("total_inr", fields.total) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                  Total paid (₹)
                  <Input
                    data-testid="review-total-input"
                    type="number"
                    value={fields.total}
                    onChange={(e) => setFields({ ...fields, total: e.target.value })}
                    className={`mt-1 ${isFlagged("total_inr", fields.total) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                  />
                </label>
                <label className={`block text-xs font-medium ${isFlagged("warranty_months", fields.warranty) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                  Warranty (months)
                  <Input
                    data-testid="review-warranty-input"
                    type="number"
                    value={fields.warranty}
                    onChange={(e) => setFields({ ...fields, warranty: e.target.value })}
                    className={`mt-1 ${isFlagged("warranty_months", fields.warranty) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                  />
                </label>
                <label className={`block text-xs font-medium ${isFlagged("return_deadline", fields.returnDate) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                  Return by
                  <Input
                    type="date"
                    value={fields.returnDate}
                    onChange={(e) => setFields({ ...fields, returnDate: e.target.value })}
                    className={`mt-1 ${isFlagged("return_deadline", fields.returnDate) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                  />
                </label>
              </div>

              <label className={`block text-xs font-medium ${isFlagged("serial_number", fields.serialNumber) ? "text-[#d97706]" : "text-[#6e6e73]"}`}>
                Serial number {isFlagged("serial_number", fields.serialNumber) ? "(verify on box)" : ""}
                <Input
                  value={fields.serialNumber}
                  onChange={(e) => setFields({ ...fields, serialNumber: e.target.value })}
                  placeholder="Optional serial number"
                  className={`mt-1 ${isFlagged("serial_number", fields.serialNumber) ? "border-[#d97706]/60 bg-[#fffbeb]" : ""}`}
                />
              </label>

              <div className="flex items-center justify-between border-t border-black/[0.06] pt-4">
                <Button data-testid="replace-receipt-button" type="button" variant="ghost" onClick={resetAll}>
                  Replace file
                </Button>
                <Button data-testid="confirm-receipt-button" type="submit" variant="primary" disabled={isPending}>
                  <Check size={14} />
                  {isPending ? "Saving…" : "Confirm & save"}
                </Button>
              </div>
            </div>
          </form>
        ) : null}
      </section>
    </div>
  );
}
