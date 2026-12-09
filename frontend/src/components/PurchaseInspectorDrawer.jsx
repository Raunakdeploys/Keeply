import { useEffect, useState } from "react";
import { FileText, Plus, ScanSearch, Sparkles, Trash2, Wrench, X } from "lucide-react";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";

export default function PurchaseInspectorDrawer({
  purchase,
  money,
  dateLabel,
  onClose,
  onAnalyzeAi,
  onSaveNotes,
  onAddServiceRecord,
  onDelete,
  isSavingNotes,
  isAddingService,
  isDeleting,
}) {
  const [noteDraft, setNoteDraft] = useState("");
  const [serviceOpen, setServiceOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    provider: "",
    problem: "",
    costRupees: "0",
    outcome: "Completed",
  });

  useEffect(() => {
    if (purchase) {
      setNoteDraft(purchase.notes || "");
      setServiceOpen(false);
      setConfirmDelete(false);
    }
  }, [purchase]);

  if (!purchase) return null;

  const statusColor = {
    active: "text-[#16a34a]",
    expiring: "text-[#d97706]",
    expired: "text-[#dc2626]",
    unknown: "text-[#6e6e73]",
  };

  const handleServiceSubmit = (e) => {
    e.preventDefault();
    if (!serviceForm.provider || !serviceForm.problem) return;
    onAddServiceRecord({
      purchaseId: purchase.id,
      date: serviceForm.date,
      provider: serviceForm.provider,
      problem: serviceForm.problem,
      cost_minor: Math.round(Number(serviceForm.costRupees || 0) * 100),
      outcome: serviceForm.outcome || "Completed",
    });
    setServiceForm({
      date: new Date().toISOString().slice(0, 10),
      provider: "",
      problem: "",
      costRupees: "0",
      outcome: "Completed",
    });
    setServiceOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Purchase details"
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white p-7 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] pb-4">
          <div>
            <p className="text-xs font-medium text-[#6e6e73]">
              {purchase.invoice_number || "Archive Record"}
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#1d1d1f]">
              {purchase.seller}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {purchase.image_url ? (
          <div className="mt-5 aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#f5f5f7]">
            <img
              src={purchase.image_url}
              alt={purchase.items?.[0]?.name || purchase.seller}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}

        <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl bg-[#f5f5f7] p-4 text-xs">
          <div>
            <span className="text-[#6e6e73]">Purchase date</span>
            <div className="mt-1 font-semibold text-[#1d1d1f] tabular-nums">
              {dateLabel(purchase.purchase_date)}
            </div>
          </div>
          <div>
            <span className="text-[#6e6e73]">Total paid</span>
            <div className="mt-1 font-semibold text-[#1d1d1f] tabular-nums">
              {money(purchase.total?.amount_minor)}
            </div>
          </div>
          <div>
            <span className="text-[#6e6e73]">GST included</span>
            <div className="mt-1 font-semibold text-[#1d1d1f] tabular-nums">
              {purchase.tax?.amount_minor ? money(purchase.tax.amount_minor) : "—"}
            </div>
          </div>
        </div>

        {/* Items & Multi-Warranty Calculation Rules (§8) */}
        <div className="mt-6 space-y-3">
          <div className="text-xs font-medium text-[#6e6e73]">Items &amp; coverage breakdown</div>
          {(purchase.items || []).map((item) => (
            <div key={item.id} className="rounded-2xl border border-black/[0.06] bg-[#fbfbfd] p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="text-sm font-semibold text-[#1d1d1f]">{item.name}</div>
                <span className={`text-xs font-medium ${statusColor[item.coverage_status] || "text-[#6e6e73]"}`}>
                  {item.coverage_status === "active"
                    ? "Covered"
                    : item.coverage_status === "expiring"
                    ? "Expiring soon"
                    : item.coverage_status === "expired"
                    ? "Expired"
                    : "No warranty"}
                </span>
              </div>
              <div className="mt-1 text-xs text-[#6e6e73]">
                {[item.brand, item.model, item.serial_number ? `S/N ${item.serial_number}` : null, item.category]
                  .filter(Boolean)
                  .join(" · ") || "Standard item"}
              </div>

              {(item.warranties || []).map((w) => (
                <div key={w.id} className="mt-3 border-t border-black/[0.05] pt-2.5 text-xs">
                  <div className="flex items-center justify-between font-medium text-[#1d1d1f]">
                    <span className="capitalize">{w.type} warranty ({w.duration_months} mo)</span>
                    <span className="tabular-nums">Ends {dateLabel(w.end_date)}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#6e6e73]">
                    {w.end_date_source === "invoice"
                      ? `From printed invoice date · Started ${dateLabel(w.start_date)}`
                      : `Calculated from ${dateLabel(w.start_date)} + ${w.duration_months} months`}
                  </div>
                </div>
              ))}

              {item.return_deadline ? (
                <div className="mt-2.5 text-xs font-medium text-[#d97706] tabular-nums">
                  Return window closes {dateLabel(item.return_deadline)}
                </div>
              ) : null}
            </div>
          ))}
        </div>

        {/* Attached Files */}
        {purchase.files?.length ? (
          <div className="mt-5">
            <div className="text-xs font-medium text-[#6e6e73]">Attached files</div>
            <div className="mt-2 space-y-1.5">
              {purchase.files.map((f, i) => (
                <div key={i} className="flex items-center justify-between rounded-xl bg-[#f5f5f7] px-3.5 py-2 text-xs">
                  <span className="flex items-center gap-2 truncate font-medium text-[#1d1d1f]">
                    <FileText size={13} className="text-[#0071e3]" />
                    {f.name}
                  </span>
                  <span className="shrink-0 text-[#6e6e73] tabular-nums">
                    {f.size_bytes ? `${Math.round(f.size_bytes / 1024)} KB` : "Stored"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Service History Log (§3 & §4) */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#6e6e73]">Service history</span>
            <button
              type="button"
              onClick={() => setServiceOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0071e3] hover:underline cursor-pointer"
            >
              <Plus size={13} />
              {serviceOpen ? "Cancel" : "Log service visit"}
            </button>
          </div>

          {serviceOpen ? (
            <form onSubmit={handleServiceSubmit} className="mt-3 space-y-2.5 rounded-2xl bg-[#f5f5f7] p-4">
              <div className="grid grid-cols-2 gap-2.5">
                <Input
                  type="date"
                  value={serviceForm.date}
                  onChange={(e) => setServiceForm({ ...serviceForm, date: e.target.value })}
                />
                <Input
                  type="number"
                  placeholder="Cost ₹"
                  value={serviceForm.costRupees}
                  onChange={(e) => setServiceForm({ ...serviceForm, costRupees: e.target.value })}
                />
              </div>
              <Input
                placeholder="Service provider (e.g. Samsung Authorised)"
                value={serviceForm.provider}
                onChange={(e) => setServiceForm({ ...serviceForm, provider: e.target.value })}
              />
              <Input
                placeholder="Issue & outcome"
                value={serviceForm.problem}
                onChange={(e) => setServiceForm({ ...serviceForm, problem: e.target.value })}
              />
              <Button type="submit" size="sm" variant="primary" disabled={isAddingService}>
                Save service record
              </Button>
            </form>
          ) : null}

          <div className="mt-2.5 space-y-2">
            {(purchase.service_records || []).length ? (
              purchase.service_records.map((rec) => (
                <div key={rec.id} className="flex items-start gap-3 rounded-xl border border-black/[0.06] p-3.5 text-xs">
                  <Wrench size={14} className="mt-0.5 shrink-0 text-[#6e6e73]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#1d1d1f]">{rec.provider}</span>
                      <span className="shrink-0 text-[#6e6e73] tabular-nums">{dateLabel(rec.date)}</span>
                    </div>
                    <p className="mt-0.5 text-[#6e6e73]">{rec.problem}</p>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#86868b]">
                      <span>{rec.outcome}</span>
                      <span className="tabular-nums">{rec.cost_minor ? money(rec.cost_minor) : "Covered (₹0)"}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#86868b]">No service visits recorded yet.</p>
            )}
          </div>
        </div>

        {/* Quick AI Intelligence Actions */}
        {onAnalyzeAi ? (
          <div className="mt-6 flex flex-wrap gap-2.5 border-t border-black/[0.06] pt-5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const firstItem = purchase.items?.[0];
                const warrantyText = (firstItem?.warranties || [])
                  .map((w) => `${w.type} (${w.duration_months} mo): ${w.notes || ""}`)
                  .join("\n");
                onAnalyzeAi({
                  tab: "clauses",
                  itemName: firstItem?.name || "",
                  seller: purchase.seller || "",
                  clauseText: [purchase.notes, warrantyText].filter(Boolean).join("\n"),
                });
              }}
            >
              <Sparkles size={13} />
              Explain warranty clauses
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                const firstItem = purchase.items?.[0];
                onAnalyzeAi({
                  tab: "deal",
                  queryText: [firstItem?.name, firstItem?.model].filter(Boolean).join(" "),
                  askingPriceInr: Math.round((purchase.total?.amount_minor || 0) / 100),
                  seller: purchase.seller || "",
                });
              }}
            >
              <ScanSearch size={13} />
              Verify deal value
            </Button>
          </div>
        ) : null}

        {/* Record Notes */}
        <div className="mt-6 space-y-2">
          <label className="block text-xs font-medium text-[#6e6e73]">
            Record notes
            <textarea
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              rows={2}
              className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#f5f5f7]/70 px-3.5 py-2 text-sm text-[#1d1d1f] outline-none focus:bg-white focus:border-[#0071e3]"
            />
          </label>
          <Button
            size="sm"
            variant="outline"
            disabled={isSavingNotes}
            onClick={() =>
              onSaveNotes({
                id: purchase.id,
                version: purchase.version,
                notes: noteDraft,
              })
            }
          >
            Save note
          </Button>
        </div>

        {/* Destructive Action with Inline Confirm (§9B) */}
        <div className="mt-8 border-t border-black/[0.06] pt-5">
          {!confirmDelete ? (
            <Button variant="destructive" size="sm" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={14} />
              Remove record
            </Button>
          ) : (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#fef2f2] p-3">
              <span className="text-xs font-medium text-[#dc2626]">Permanently remove this record?</span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  disabled={isDeleting}
                  onClick={() => onDelete(purchase.id)}
                >
                  Confirm delete
                </Button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
