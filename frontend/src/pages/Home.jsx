import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { signOut as firebaseSignOut } from "firebase/auth";
import { toast } from "sonner";
import { ChevronRight, Download, LogOut, Menu, Plus, Search, Upload, X } from "lucide-react";
import { auth } from "@/lib/firebase.js";
import { apiDelete, apiGet, apiPatch, apiPost, apiPut, setSessionToken } from "@/lib/api.js";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import ScrollStoryShowcase from "@/components/ScrollStoryShowcase.jsx";
import PostScrollShowcase from "@/components/PostScrollShowcase.jsx";
import ReceiptReviewModal from "@/components/ReceiptReviewModal.jsx";
import PurchaseInspectorDrawer from "@/components/PurchaseInspectorDrawer.jsx";
import LegalModal from "@/components/LegalModal.jsx";
import AiIntelligenceHub from "@/components/AiIntelligenceHub.jsx";
import AuthGatePanel from "@/components/AuthGatePanel.jsx";

const money = (minor) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format((minor || 0) / 100);

// DD MMM YYYY per Master Build Prompt §1
const dateLabel = (value) => {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
};

// Escape CSV formula triggers (=, +, -, @) per §9
const safeCsvCell = (val) => {
  const s = String(val ?? "");
  const escaped = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${escaped.replaceAll('"', '""')}"`;
};

function StatusText({ status }) {
  const map = {
    active: { text: "Covered", cls: "text-[#16a34a]" },
    expiring: { text: "Expiring soon", cls: "text-[#d97706]" },
    expired: { text: "Expired", cls: "text-[#dc2626]" },
    unknown: { text: "No coverage", cls: "text-[#86868b]" },
  };
  const cfg = map[status] || map.unknown;
  return (
    <span
      data-testid={`coverage-status-${status}`}
      className={`text-xs font-medium whitespace-nowrap ${cfg.cls}`}
    >
      {cfg.text}
    </span>
  );
}

function EmptyShowcase({ onAdd, onLoadSamples, loadingSamples }) {
  return (
    <div
      data-testid="empty-purchases-state"
      className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-white p-10 shadow-[0_2px_16px_rgba(0,0,0,0.04)] sm:flex-row sm:items-center"
    >
      <div>
        <h3 data-testid="empty-purchases-title" className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
          Your paper trail starts here
        </h3>
        <p data-testid="empty-purchases-copy" className="mt-1.5 text-sm text-[#6e6e73]">
          Add a receipt once. Keeply stores the product details and tracks every deadline automatically.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {onLoadSamples ? (
          <Button variant="outline" onClick={onLoadSamples} disabled={loadingSamples}>
            {loadingSamples ? "Loading…" : "Load sample items"}
          </Button>
        ) : null}
        <Button data-testid="empty-add-purchase-button" variant="primary" onClick={onAdd}>
          <Plus size={15} />
          Add your first purchase
        </Button>
      </div>
    </div>
  );
}

function PurchaseGalleryList({ purchases, onSelect, onAdd, onLoadSamples, loadingSamples }) {
  if (!purchases.length) {
    return <EmptyShowcase onAdd={onAdd} onLoadSamples={onLoadSamples} loadingSamples={loadingSamples} />;
  }

  return (
    <div
      data-testid="purchase-list"
      className="rounded-3xl bg-white p-2 shadow-[0_2px_16px_rgba(0,0,0,0.04)]"
    >
      {purchases.map((purchase) => {
        const firstItem = purchase.items?.[0];
        const status = firstItem?.coverage_status || "unknown";
        const initial = (firstItem?.name || purchase.seller || "K").slice(0, 1).toUpperCase();
        return (
          <button
            type="button"
            key={purchase.id}
            data-testid={`purchase-row-${purchase.id}`}
            onClick={() => onSelect(purchase)}
            className="group flex w-full items-center gap-4 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-[#f5f5f7] cursor-pointer"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#1d1d1f] to-[#3a3a40] text-sm font-semibold text-white">
              {purchase.image_url ? (
                <img
                  src={purchase.image_url}
                  alt={firstItem?.name || purchase.seller}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span>{initial}</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-semibold tracking-tight text-[#1d1d1f]">
                {firstItem?.name ?? "Purchase record"}
                {purchase.items?.length > 1 ? ` + ${purchase.items.length - 1} more` : ""}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#6e6e73]">
                <span data-testid={`purchase-seller-${purchase.id}`} className="truncate">
                  {purchase.seller}
                </span>
                <span aria-hidden="true">·</span>
                <span data-testid={`purchase-date-${purchase.id}`} className="tabular-nums">
                  {dateLabel(purchase.purchase_date)}
                </span>
                {firstItem?.category ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{firstItem.category}</span>
                  </>
                ) : null}
              </div>
            </div>

            <div className="hidden shrink-0 sm:block">
              <StatusText status={status} />
            </div>

            <div
              data-testid={`purchase-amount-${purchase.id}`}
              className="shrink-0 text-[15px] font-semibold tracking-tight text-[#1d1d1f] tabular-nums"
            >
              {money(purchase.total?.amount_minor)}
            </div>

            <ChevronRight
              size={16}
              className="shrink-0 text-[#aeaeb2] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#1d1d1f]"
            />
          </button>
        );
      })}
    </div>
  );
}

const INITIAL_FORM = {
  seller: "",
  purchaseDate: new Date().toISOString().slice(0, 10),
  total: "",
  item: "",
  category: "Home electronics",
  warranty: "12",
  returnDate: "",
  notes: "",
};

export default function Home({ initialView = "dashboard" }) {
  const queryClient = useQueryClient();
  const [activeView, setActiveView] = useState(initialView);
  const [formOpen, setFormOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState(null); // null | "signin" | "signup"
  const [legalMode, setLegalMode] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [aiDraft, setAiDraft] = useState(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("-purchase_date");
  const [form, setForm] = useState(INITIAL_FORM);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setFormOpen(false);
        setReceiptOpen(false);
        setAuthModalMode(null);
        setLegalMode(null);
        setSelectedPurchase(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const anyOverlayOpen = Boolean(authModalMode || formOpen || receiptOpen || legalMode || selectedPurchase);
  useEffect(() => {
    if (!anyOverlayOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [anyOverlayOpen]);

  const authQuery = useQuery({
    queryKey: ["auth-me"],
    queryFn: () => apiGet("/v1/auth/me"),
    retry: false,
  });

  const currentUser = authQuery.data || null;
  const isAuthenticated = Boolean(currentUser && currentUser.email_verified);

  const dashboardQuery = useQuery({
    queryKey: ["dashboard", currentUser?.id],
    queryFn: () => apiGet("/v1/dashboard"),
    enabled: isAuthenticated,
    retry: 1,
  });

  const purchasesQuery = useQuery({
    queryKey: ["purchases", currentUser?.id, query, statusFilter, categoryFilter, sortOrder],
    queryFn: () => {
      const params = new URLSearchParams();
      if (query) params.set("q", query);
      if (statusFilter) params.set("status", statusFilter);
      if (categoryFilter) params.set("category", categoryFilter);
      if (sortOrder) params.set("sort", sortOrder);
      const qs = params.toString();
      return apiGet(`/v1/purchases${qs ? `?${qs}` : ""}`);
    },
    enabled: isAuthenticated,
    retry: 1,
  });

  const notificationQuery = useQuery({
    queryKey: ["notifications", currentUser?.id],
    queryFn: () => apiGet("/v1/notifications"),
    enabled: isAuthenticated,
    retry: 1,
  });

  const settingsQuery = useQuery({
    queryKey: ["settings", currentUser?.id],
    queryFn: () => apiGet("/v1/settings/notifications"),
    enabled: isAuthenticated,
    retry: 1,
  });

  const loadSamplesMutation = useMutation({
    mutationFn: () => apiPost("/v1/vault/load-samples"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Sample ownership records added");
    },
  });

  const createPurchase = useMutation({
    mutationFn: (payload) => apiPost("/v1/purchases", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      setFormOpen(false);
      setReceiptOpen(false);
      setForm(INITIAL_FORM);
      toast.success("Purchase added to your archive");
    },
    onError: () => toast.error("Couldn’t save this purchase. Check the fields and try again."),
  });

  const patchNotesMutation = useMutation({
    mutationFn: ({ id, version, notes }) => apiPatch(`/v1/purchases/${id}`, { version, notes }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      setSelectedPurchase(updated);
      toast.success("Note updated");
    },
    onError: () => toast.error("Could not update note"),
  });

  const addServiceMutation = useMutation({
    mutationFn: ({ purchaseId, ...body }) => apiPost(`/v1/purchases/${purchaseId}/service-records`, body),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      setSelectedPurchase(updated);
      toast.success("Service record logged");
    },
    onError: () => toast.error("Could not log service record"),
  });

  const deletePurchaseMutation = useMutation({
    mutationFn: (id) => apiDelete(`/v1/purchases/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["purchases"] });
      setSelectedPurchase(null);
      toast.success("Record removed");
    },
    onError: () => toast.error("Could not remove record"),
  });

  const markReadMutation = useMutation({
    mutationFn: (id) => apiPost(`/v1/notifications/${id}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("Marked as read");
    },
  });

  const settingsMutation = useMutation({
    mutationFn: (payload) => apiPut("/v1/settings/notifications", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Preferences saved");
    },
  });

  const dashboard = dashboardQuery.data;
  const purchases = purchasesQuery.data?.data ?? dashboard?.recent ?? [];
  const notifications = notificationQuery.data ?? [];
  const attention = dashboard?.expiring_soon ?? [];
  const settings = settingsQuery.data ?? {
    email_enabled: true,
    in_app_enabled: true,
    warranty_days: [30, 7],
    return_days: [2],
  };

  // Category spend breakdown for Overview Portfolio Bar
  const categoryStats = useMemo(() => {
    const totals = new Map();
    let grandTotal = 0;
    purchases.forEach((p) => {
      const cat = p.items?.[0]?.category || "Other";
      const amt = p.total?.amount_minor || 0;
      grandTotal += amt;
      totals.set(cat, (totals.get(cat) || 0) + amt);
    });
    const palette = ["#0071e3", "#1d1d1f", "#d97706", "#16a34a", "#6e6e73"];
    const entries = [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount], idx) => ({
        name,
        amount,
        pct: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
        color: palette[idx % palette.length],
      }));
    return { grandTotal, entries };
  }, [purchases]);

  const greetingDate = useMemo(
    () =>
      new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date()),
    []
  );

  const navItems = [
    { id: "dashboard", label: "Overview" },
    { id: "purchases", label: "Purchases" },
    { id: "reminders", label: "Reminders" },
    { id: "ai", label: "AI Scanner" },
    { id: "settings", label: "Settings" },
  ];

  const go = (view) => {
    setActiveView(view);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const requireSignedInAction = (actionFn, preferredMode = "signin") => {
    if (!isAuthenticated) {
      setAuthModalMode(preferredMode);
      return;
    }
    actionFn();
  };

  const handleAuthenticatedUser = (userObj) => {
    queryClient.setQueryData(["auth-me"], userObj);
    setAuthModalMode(null);
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["purchases"] });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["settings"] });
    toast.success(`Signed in as ${userObj.name || userObj.email}`);
  };

  const handleSignOut = async (everywhere = false) => {
    try {
      await apiPost(everywhere ? "/v1/auth/logout-all" : "/v1/auth/logout");
    } catch {
      // ignore session expiry errors during logout
    }
    try {
      await firebaseSignOut(auth);
    } catch {
      // ignore if signed in via password only
    }
    setSessionToken(null);
    queryClient.setQueryData(["auth-me"], null);
    queryClient.removeQueries({ queryKey: ["dashboard"] });
    queryClient.removeQueries({ queryKey: ["purchases"] });
    queryClient.removeQueries({ queryKey: ["notifications"] });
    queryClient.removeQueries({ queryKey: ["settings"] });
    setSelectedPurchase(null);
    setFormOpen(false);
    setReceiptOpen(false);
    setActiveView("dashboard");
    toast.success(everywhere ? "Signed out of all sessions" : "Signed out");
  };

  const submitManualForm = (event) => {
    event.preventDefault();
    if (!form.seller || !form.item || !form.total) {
      toast.error("Add a seller, item, and total to continue");
      return;
    }
    createPurchase.mutate({
      seller: form.seller,
      purchase_date: form.purchaseDate,
      total: { amount_minor: Math.round(Number(form.total || 0) * 100), currency: "INR" },
      notes: form.notes || null,
      items: [
        {
          name: form.item,
          category: form.category,
          warranty_months: Number(form.warranty) || null,
          return_deadline: form.returnDate || null,
        },
      ],
    });
  };

  const exportArchiveJson = () => {
    const blob = new Blob([JSON.stringify({ exported_at: new Date().toISOString(), purchases }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keeply-archive-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Archive JSON exported");
  };

  const exportArchiveCsv = () => {
    const header = ["Seller", "Invoice Number", "Purchase Date", "Item", "Category", "Coverage", "Amount (INR)"];
    const rows = purchases.map((p) => {
      const it = p.items?.[0];
      return [
        safeCsvCell(p.seller),
        safeCsvCell(p.invoice_number || ""),
        safeCsvCell(p.purchase_date),
        safeCsvCell(it?.name || ""),
        safeCsvCell(it?.category || ""),
        safeCsvCell(it?.coverage_status || "unknown"),
        safeCsvCell(((p.total?.amount_minor || 0) / 100).toFixed(2)),
      ].join(",");
    });
    const csv = [header.map(safeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keeply-archive-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Archive CSV exported");
  };

  return (
    <div data-testid="keeply-app" className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      {/* Apple / Framer 3-Zone Frosted Navigation Bar */}
      <header
        data-testid="topbar"
        className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#fbfbfd]/85 backdrop-blur-xl"
      >
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-8 px-6 lg:px-10">
          <button
            type="button"
            onClick={() => go("dashboard")}
            data-testid="brand-lockup"
            className="shrink-0 text-lg font-semibold tracking-[-0.03em] text-[#1d1d1f] whitespace-nowrap cursor-pointer"
          >
            keeply
          </button>

          <nav
            aria-label="Main navigation"
            data-testid="main-navigation"
            className="hidden items-center gap-7 md:flex"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`nav-${item.id}-button`}
                  onClick={() => go(item.id)}
                  className={`shrink-0 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive ? "text-[#1d1d1f]" : "text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            {isAuthenticated ? (
              <Button
                data-testid="top-add-purchase-button"
                variant="primary"
                size="sm"
                onClick={() => setFormOpen(true)}
                className="shrink-0 whitespace-nowrap"
              >
                Add purchase
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="top-signup-button"
                  onClick={() => setAuthModalMode("signup")}
                  className="hidden text-xs font-medium text-[#6e6e73] hover:text-[#1d1d1f] sm:inline-block cursor-pointer whitespace-nowrap px-2"
                >
                  Sign up
                </button>
                <Button
                  data-testid="top-signin-button"
                  variant="primary"
                  size="sm"
                  onClick={() => setAuthModalMode("signin")}
                  className="shrink-0 whitespace-nowrap"
                >
                  Sign in
                </Button>
              </div>
            )}
            <button
              type="button"
              data-testid="mobile-menu-button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full bg-black/[0.05] text-[#1d1d1f] md:hidden"
            >
              {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav
            data-testid="mobile-navigation"
            className="border-t border-black/[0.06] bg-white/95 px-6 py-3 md:hidden"
          >
            <div className="flex items-center gap-6 overflow-x-auto">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`mobile-nav-${item.id}-button`}
                  onClick={() => go(item.id)}
                  className={`shrink-0 py-1 text-xs font-medium whitespace-nowrap ${
                    activeView === item.id ? "text-[#0071e3]" : "text-[#6e6e73]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </nav>
        ) : null}
      </header>

      {/* Landing Showcase Flow (Scroll Animation + Problem Gathering + Scroll Timeline + Privacy) */}
      {activeView === "dashboard" ? (
        <>
          <ScrollStoryShowcase
            greetingDate={greetingDate}
            userName={currentUser?.name}
            primaryPurchase={isAuthenticated ? purchases[0] : null}
            attentionItem={isAuthenticated ? attention[0] ?? null : null}
            onOpenReceipt={() => requireSignedInAction(() => setReceiptOpen(true), "signup")}
            onOpenManual={() => requireSignedInAction(() => setFormOpen(true), "signup")}
            onJumpToArchive={() => {
              document.getElementById("archive-section")?.scrollIntoView({ behavior: "smooth" });
            }}
          />
          <PostScrollShowcase
            onOpenReceipt={() => requireSignedInAction(() => setReceiptOpen(true), "signup")}
            onOpenLegal={(mode) => setLegalMode(mode)}
            onJumpToWorkspace={() => {
              document.getElementById("archive-section")?.scrollIntoView({ behavior: "smooth" });
            }}
          />
        </>
      ) : null}

      <main id="archive-section" className="mx-auto max-w-[1280px] px-6 py-12 lg:px-10 lg:py-16">
        {!isAuthenticated ? (
          <div className="border-t border-black/[0.06] pt-10">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-semibold text-[#0071e3]">Account required</p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] sm:text-3xl">
                Sign in to unlock your private Keeply vault
              </h2>
              <p className="mt-2 text-sm text-[#6e6e73]">
                Continue with Google or create an email &amp; password account verified with a 5-minute inbox code.
              </p>
            </div>
            <AuthGatePanel initialMode="signin" onAuthenticated={handleAuthenticatedUser} />
          </div>
        ) : null}

        {isAuthenticated && activeView === "dashboard" ? (
          <div className="space-y-10">
            {/* Live Workspace Intro Header */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-black/[0.06] pt-10">
              <div>
                <p className="text-xs font-semibold text-[#0071e3]">Live prototype workspace</p>
                <h2 className="mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-[#1d1d1f] sm:text-3xl">
                  Your ownership archive
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setAiDraft({ tab: "clauses" });
                    go("ai");
                  }}
                >
                  AI Scanner
                </Button>
                <Button variant="outline" size="sm" onClick={() => setReceiptOpen(true)}>
                  <Upload size={14} />
                  Upload invoice
                </Button>
                <Button variant="primary" size="sm" onClick={() => setFormOpen(true)}>
                  <Plus size={14} />
                  Add manually
                </Button>
              </div>
            </div>

            {/* 4 Metric Modules */}
            <section data-testid="summary-grid" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl bg-white p-6 shadow-[0_2px_14px_rgba(0,0,0,0.04)]">
                <div className="text-xs font-medium text-[#6e6e73]">Purchases tracked</div>
                <div
                  data-testid="purchase-count"
                  className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-[#1d1d1f] tabular-nums"
                >
                  {dashboard?.counts.purchases ?? "—"}
                </div>
                <div className="mt-1.5 text-xs text-[#86868b]">Saved in your archive</div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-[0_2px_14px_rgba(0,0,0,0.04)]">
                <div className="text-xs font-medium text-[#6e6e73]">Active warranties</div>
                <div
                  data-testid="active-coverage-count"
                  className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-[#1d1d1f] tabular-nums"
                >
                  {dashboard?.counts.active ?? "—"}
                </div>
                <div className="mt-1.5 text-xs text-[#16a34a]">Protected right now</div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-[0_2px_14px_rgba(0,0,0,0.04)]">
                <div className="text-xs font-medium text-[#6e6e73]">Expiring soon</div>
                <div
                  data-testid="expiring-count"
                  className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-[#d97706] tabular-nums"
                >
                  {dashboard?.counts.expiring ?? "—"}
                </div>
                <div className="mt-1.5 text-xs text-[#86868b]">Within next 30 days</div>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-[0_2px_14px_rgba(0,0,0,0.04)]">
                <div className="text-xs font-medium text-[#6e6e73]">Total protected value</div>
                <div
                  data-testid="item-count"
                  className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[#1d1d1f] tabular-nums sm:text-4xl"
                >
                  {money(categoryStats.grandTotal)}
                </div>
                <div className="mt-1.5 text-xs text-[#86868b]">
                  Across {dashboard?.counts.items ?? 0} catalogued items
                </div>
              </div>
            </section>

            {/* Category Spend Breakdown Bar */}
            {categoryStats.entries.length ? (
              <section className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)] sm:p-7">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <span className="text-sm font-semibold text-[#1d1d1f]">Tracked ownership by category</span>
                  <span className="text-xs text-[#6e6e73] tabular-nums">
                    {categoryStats.entries.length} categories · {money(categoryStats.grandTotal)} total
                  </span>
                </div>
                <div className="mt-4 flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-[#f5f5f7]">
                  {categoryStats.entries.map((c) => (
                    <div
                      key={c.name}
                      style={{ width: `${Math.max(4, c.pct)}%`, backgroundColor: c.color }}
                      className="h-full first:rounded-l-full last:rounded-r-full"
                    />
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs">
                  {categoryStats.entries.map((c) => (
                    <div key={c.name} className="flex items-center gap-2 text-[#6e6e73]">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="font-medium text-[#1d1d1f]">{c.name}</span>
                      <span className="tabular-nums">{money(c.amount)}</span>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Two-Column Apple Bento: Recent Purchases + Upcoming Deadlines */}
            <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div data-testid="recent-purchases-section" className="space-y-4 lg:col-span-7">
                <div className="flex items-baseline justify-between px-1">
                  <h3 data-testid="recent-purchases-title" className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
                    Recent purchases
                  </h3>
                  <button
                    type="button"
                    onClick={() => go("purchases")}
                    className="text-xs font-medium text-[#0071e3] hover:underline cursor-pointer"
                  >
                    See all
                  </button>
                </div>
                <PurchaseGalleryList
                  purchases={purchases.slice(0, 6)}
                  onSelect={(p) => setSelectedPurchase(p)}
                  onAdd={() => setFormOpen(true)}
                  onLoadSamples={() => loadSamplesMutation.mutate()}
                  loadingSamples={loadSamplesMutation.isPending}
                />
              </div>

              <div data-testid="attention-panel" className="space-y-4 lg:col-span-5">
                <div className="flex items-baseline justify-between px-1">
                  <h3 data-testid="attention-title" className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
                    Upcoming deadlines
                  </h3>
                  <button
                    type="button"
                    onClick={() => go("reminders")}
                    className="text-xs font-medium text-[#0071e3] hover:underline cursor-pointer"
                  >
                    All reminders
                  </button>
                </div>

                <div className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)]">
                  {dashboardQuery.isLoading ? (
                    <p data-testid="dashboard-loading" className="text-sm text-[#6e6e73]">
                      Loading coverage timeline…
                    </p>
                  ) : attention.length ? (
                    <div className="space-y-5">
                      {attention.map((item) => {
                        const pct = Math.max(8, Math.min(100, Math.round((item.days_left / 30) * 100)));
                        const isReturn = item.kind === "return";
                        return (
                          <button
                            type="button"
                            key={`${item.item_id}-${item.kind}`}
                            onClick={() => {
                              const match = purchases.find((p) => p.id === item.purchase_id);
                              if (match) setSelectedPurchase(match);
                              else go("purchases");
                            }}
                            className="group block w-full text-left cursor-pointer"
                          >
                            <div className="flex items-baseline justify-between gap-3">
                              <span className="truncate text-sm font-semibold text-[#1d1d1f] transition-colors group-hover:text-[#0071e3]">
                                {item.name}
                              </span>
                              <span
                                className={`shrink-0 text-xs font-semibold tabular-nums ${
                                  isReturn ? "text-[#dc2626]" : "text-[#d97706]"
                                }`}
                              >
                                {item.days_left === 0 ? "Today" : `${item.days_left}d left`}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-xs text-[#6e6e73]">
                              <span>{isReturn ? "Return window closes" : "Warranty expiry"}</span>
                              <span className="tabular-nums">{dateLabel(item.due_date)}</span>
                            </div>
                            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#f5f5f7]">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  isReturn ? "bg-[#dc2626]" : "bg-[#ff9f0a]"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-[#6e6e73]">No deadlines inside the next 30 days.</p>
                  )}
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {isAuthenticated && activeView === "purchases" ? (
          <section data-testid="purchases-view" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 data-testid="purchases-title" className="text-3xl font-semibold tracking-[-0.03em] text-[#1d1d1f]">
                  Purchases
                </h1>
                <p className="mt-1 text-sm text-[#6e6e73]">
                  Receipts, multi-warranty records, service history, and return windows in one place.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <Button variant="outline" onClick={() => setReceiptOpen(true)}>
                  <Upload size={15} />
                  Upload receipt
                </Button>
                <Button data-testid="purchases-add-button" variant="primary" onClick={() => setFormOpen(true)}>
                  <Plus size={15} />
                  Add purchase
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full max-w-md">
                <Search size={15} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#86868b]" />
                <Input
                  data-testid="purchase-search-input"
                  aria-label="Search purchases"
                  placeholder="Search seller, item, or invoice"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="bg-white pl-10 shadow-[0_1px_6px_rgba(0,0,0,0.03)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center rounded-full bg-[#e8e8ed] p-1">
                  {[
                    { value: "", label: "All" },
                    { value: "active", label: "Active" },
                    { value: "expiring", label: "Expiring" },
                    { value: "expired", label: "Expired" },
                  ].map((tab) => (
                    <button
                      key={tab.value || "all"}
                      type="button"
                      onClick={() => setStatusFilter(tab.value)}
                      className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                        statusFilter === tab.value
                          ? "bg-white text-[#1d1d1f] shadow-xs"
                          : "text-[#6e6e73] hover:text-[#1d1d1f]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="h-9 rounded-full border border-black/10 bg-white px-3.5 text-xs font-medium text-[#1d1d1f]"
                >
                  <option value="">All categories</option>
                  <option value="Home electronics">Home electronics</option>
                  <option value="Appliances">Appliances</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Personal">Personal</option>
                  <option value="Other">Other</option>
                </select>

                <select
                  aria-label="Sort purchases"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="h-9 rounded-full border border-black/10 bg-white px-3.5 text-xs font-medium text-[#1d1d1f]"
                >
                  <option value="-purchase_date">Newest first</option>
                  <option value="purchase_date">Oldest first</option>
                </select>

                <span data-testid="purchase-result-count" className="text-xs font-medium text-[#6e6e73] tabular-nums">
                  {purchasesQuery.data?.total ?? purchases.length} records
                </span>
              </div>
            </div>

            <PurchaseGalleryList
              purchases={purchases}
              onSelect={(p) => setSelectedPurchase(p)}
              onAdd={() => setFormOpen(true)}
              onLoadSamples={() => loadSamplesMutation.mutate()}
              loadingSamples={loadSamplesMutation.isPending}
            />
          </section>
        ) : null}

        {isAuthenticated && activeView === "reminders" ? (
          <section data-testid="reminders-view" className="space-y-8">
            <div>
              <h1 data-testid="reminders-title" className="text-3xl font-semibold tracking-[-0.03em] text-[#1d1d1f]">
                Reminders
              </h1>
              <p className="mt-1 text-sm text-[#6e6e73]">
                Upcoming warranty expirations and return cutoffs before they pass.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                <h2 className="px-1 text-sm font-semibold text-[#1d1d1f]">Due within 30 days</h2>
                {attention.length ? (
                  <div className="space-y-3">
                    {attention.map((item) => (
                      <button
                        type="button"
                        key={`${item.item_id}-${item.kind}`}
                        data-testid={`reminder-card-${item.item_id}`}
                        onClick={() => {
                          const match = purchases.find((p) => p.id === item.purchase_id);
                          if (match) setSelectedPurchase(match);
                        }}
                        className="flex w-full items-center justify-between gap-4 rounded-2xl bg-white p-5 text-left shadow-[0_2px_14px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#fbfbfd] cursor-pointer"
                      >
                        <div>
                          <div className="text-[15px] font-semibold text-[#1d1d1f]">{item.name}</div>
                          <div className="mt-0.5 text-xs text-[#6e6e73]">
                            {item.kind === "warranty" ? "Warranty ends" : "Return window closes"} on{" "}
                            <span className="tabular-nums">{dateLabel(item.due_date)}</span>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
                            item.kind === "return" ? "text-[#dc2626]" : "text-[#d97706]"
                          }`}
                        >
                          {item.days_left} days left
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div
                    data-testid="reminders-empty-state"
                    className="rounded-2xl bg-white p-8 text-sm text-[#6e6e73] shadow-[0_2px_14px_rgba(0,0,0,0.04)]"
                  >
                    You’re clear for now. No upcoming deadlines.
                  </div>
                )}
              </div>

              <div data-testid="notification-block" className="space-y-3 lg:col-span-5">
                <h2 className="px-1 text-sm font-semibold text-[#1d1d1f]">Activity notes</h2>
                <div className="rounded-2xl bg-white p-2 shadow-[0_2px_14px_rgba(0,0,0,0.04)]">
                  {notifications.length ? (
                    notifications.map((note) => (
                      <div
                        key={note.id}
                        data-testid={`notification-${note.id}`}
                        className={`flex items-start justify-between gap-4 rounded-xl p-4 ${note.read ? "opacity-55" : ""}`}
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#1d1d1f]">{note.title}</div>
                          <p className="mt-0.5 text-xs text-[#6e6e73]">{note.body}</p>
                        </div>
                        {!note.read ? (
                          <button
                            type="button"
                            onClick={() => markReadMutation.mutate(note.id)}
                            className="shrink-0 text-xs font-medium text-[#0071e3] hover:underline cursor-pointer"
                          >
                            Mark read
                          </button>
                        ) : (
                          <span className="shrink-0 text-xs text-[#86868b]">Read</span>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-sm text-[#6e6e73]">No recent alerts.</div>
                  )}
                </div>
              </div>
            </div>
          </section>
        ) : null}

        {isAuthenticated && activeView === "ai" ? (
          <AiIntelligenceHub
            purchases={purchases}
            initialDraft={aiDraft}
            onOpenReceipt={() => setReceiptOpen(true)}
          />
        ) : null}

        {isAuthenticated && activeView === "settings" ? (
          <section data-testid="settings-view" className="space-y-8">
            <div>
              <h1 data-testid="settings-title" className="text-3xl font-semibold tracking-[-0.03em] text-[#1d1d1f]">
                Settings
              </h1>
              <p className="mt-1 text-sm text-[#6e6e73]">
                Manage notification timing, active sign-in sessions, and portable JSON / CSV exports.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div
                data-testid="reminder-settings-card"
                className="divide-y divide-black/[0.06] rounded-3xl bg-white shadow-[0_2px_16px_rgba(0,0,0,0.04)] lg:col-span-7"
              >
                <div className="px-7 py-6">
                  <h2 className="text-lg font-semibold text-[#1d1d1f]">Reminder delivery</h2>
                  <p className="mt-0.5 text-xs text-[#6e6e73]">Choose how Keeply notifies you before coverage ends.</p>
                </div>

                <label data-testid="email-toggle-row" className="flex cursor-pointer items-center justify-between gap-4 px-7 py-5">
                  <div>
                    <div className="text-sm font-medium text-[#1d1d1f]">Email reminders</div>
                    <div className="text-xs text-[#6e6e73]">Receive an advance digest before a warranty lapses.</div>
                  </div>
                  <input
                    data-testid="email-reminders-toggle"
                    type="checkbox"
                    checked={settings.email_enabled}
                    onChange={(e) => settingsMutation.mutate({ ...settings, email_enabled: e.target.checked })}
                    className="h-4.5 w-4.5 accent-[#0071e3]"
                  />
                </label>

                <label data-testid="in-app-toggle-row" className="flex cursor-pointer items-center justify-between gap-4 px-7 py-5">
                  <div>
                    <div className="text-sm font-medium text-[#1d1d1f]">In-app reminders</div>
                    <div className="text-xs text-[#6e6e73]">Surface upcoming dates directly on your overview.</div>
                  </div>
                  <input
                    data-testid="in-app-reminders-toggle"
                    type="checkbox"
                    checked={settings.in_app_enabled}
                    onChange={(e) => settingsMutation.mutate({ ...settings, in_app_enabled: e.target.checked })}
                    className="h-4.5 w-4.5 accent-[#0071e3]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-4 px-7 py-5">
                  <div>
                    <div className="text-sm font-medium text-[#1d1d1f]">Warranty lead schedule</div>
                    <div className="text-xs text-[#6e6e73]">Advance days flagged prior to expiry</div>
                  </div>
                  <div className="text-xs font-medium text-[#1d1d1f] tabular-nums">
                    {settings.warranty_days.map((day, idx) => (
                      <span key={day} data-testid={`warranty-preference-${day}`}>
                        {idx > 0 ? " · " : ""}
                        {day} days before
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 px-7 py-5">
                  <div>
                    <div className="text-sm font-medium text-[#1d1d1f]">Return cutoff lead</div>
                    <div className="text-xs text-[#6e6e73]">Advance warning prior to return deadline</div>
                  </div>
                  <div className="text-xs font-medium text-[#1d1d1f] tabular-nums">
                    {settings.return_days.map((day, idx) => (
                      <span key={day} data-testid={`return-preference-${day}`}>
                        {idx > 0 ? " · " : ""}
                        {day} days before
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-6 lg:col-span-5">
                <div
                  data-testid="profile-chip"
                  className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#1d1d1f] text-sm font-semibold text-white">
                      {currentUser?.avatar_url ? (
                        <img
                          src={currentUser.avatar_url}
                          alt={currentUser.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span>{(currentUser?.name || currentUser?.email || "K").slice(0, 1).toUpperCase()}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#1d1d1f]">{currentUser?.name}</div>
                      <div className="truncate text-xs text-[#6e6e73]">{currentUser?.email}</div>
                      <div className="mt-1 text-[11px] font-medium text-[#16a34a]">
                        Verified via {currentUser?.auth_methods?.includes("google") ? "Google Sign-In" : "Email & Password"}
                      </div>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2.5 border-t border-black/[0.06] pt-4">
                    <Button data-testid="signout-button" variant="outline" size="sm" onClick={() => handleSignOut(false)}>
                      <LogOut size={14} />
                      Sign out
                    </Button>
                    <Button data-testid="signout-all-button" variant="ghost" size="sm" onClick={() => handleSignOut(true)}>
                      Sign out all devices
                    </Button>
                  </div>
                </div>

                <div
                  data-testid="privacy-card"
                  className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(0,0,0,0.04)]"
                >
                  <div className="text-sm font-semibold text-[#1d1d1f]">Export &amp; privacy</div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#6e6e73]">
                    Download your full ownership ledger anytime as structured JSON or spreadsheet-safe CSV.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Button variant="outline" size="sm" onClick={exportArchiveJson}>
                      <Download size={14} />
                      Export JSON
                    </Button>
                    <Button variant="outline" size="sm" onClick={exportArchiveCsv}>
                      <Download size={14} />
                      Export CSV
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        ) : null}
      </main>

      {/* Quiet Footer (§9B & §11A) */}
      <footer className="border-t border-black/[0.06] bg-[#fbfbfd]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-[#6e6e73] lg:px-10">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#1d1d1f]">keeply</span>
            <span aria-hidden="true">·</span>
            <span>Everything you own. Nothing you forget.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => setLegalMode("privacy")} className="hover:text-[#1d1d1f] cursor-pointer">
              Privacy (Draft)
            </button>
            <button type="button" onClick={() => setLegalMode("terms")} className="hover:text-[#1d1d1f] cursor-pointer">
              Terms (Draft)
            </button>
            <button type="button" onClick={() => setLegalMode("cookies")} className="hover:text-[#1d1d1f] cursor-pointer">
              Cookies
            </button>
            <button type="button" onClick={() => setLegalMode("support")} className="hover:text-[#1d1d1f] cursor-pointer">
              Support
            </button>
          </div>
        </div>
      </footer>

      <PurchaseInspectorDrawer
        purchase={selectedPurchase}
        money={money}
        dateLabel={dateLabel}
        onClose={() => setSelectedPurchase(null)}
        onAnalyzeAi={(draft) => {
          setSelectedPurchase(null);
          setAiDraft(draft);
          go("ai");
        }}
        onSaveNotes={(payload) => patchNotesMutation.mutate(payload)}
        onAddServiceRecord={(payload) => addServiceMutation.mutate(payload)}
        onDelete={(id) => deletePurchaseMutation.mutate(id)}
        isSavingNotes={patchNotesMutation.isPending}
        isAddingService={addServiceMutation.isPending}
        isDeleting={deletePurchaseMutation.isPending}
      />

      <ReceiptReviewModal
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        onConfirm={(payload) => createPurchase.mutate(payload)}
        isPending={createPurchase.isPending}
      />

      <LegalModal mode={legalMode} onClose={() => setLegalMode(null)} />

      {authModalMode ? (
        <AuthGatePanel
          modal
          initialMode={authModalMode}
          onClose={() => setAuthModalMode(null)}
          onAuthenticated={handleAuthenticatedUser}
        />
      ) : null}

      {/* Manual Entry Modal */}
      {formOpen ? (
        <div
          data-testid="add-purchase-modal"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/40 p-4 backdrop-blur-xs"
          onClick={() => setFormOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-purchase-title"
            className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl bg-white p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] pb-4">
              <div>
                <h2 id="add-purchase-title" data-testid="add-purchase-title" className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
                  Add a purchase
                </h2>
                <p className="mt-0.5 text-xs text-[#6e6e73]">Keep the details you’ll need if a claim comes up.</p>
              </div>
              <button
                type="button"
                data-testid="close-purchase-modal-button"
                onClick={() => setFormOpen(false)}
                aria-label="Close add purchase"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#f5f5f7] text-[#1d1d1f] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form data-testid="add-purchase-form" onSubmit={submitManualForm} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#6e6e73]">
                  Seller
                  <Input
                    data-testid="purchase-seller-input"
                    placeholder="e.g. Croma · Indiranagar"
                    value={form.seller}
                    onChange={(e) => setForm({ ...form, seller: e.target.value })}
                    className="mt-1.5"
                  />
                </label>
                <label className="block text-xs font-medium text-[#6e6e73]">
                  Purchase date
                  <Input
                    data-testid="purchase-date-input"
                    type="date"
                    value={form.purchaseDate}
                    onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })}
                    className="mt-1.5"
                  />
                </label>
              </div>

              <label className="block text-xs font-medium text-[#6e6e73]">
                What did you buy?
                <Input
                  data-testid="purchase-item-input"
                  placeholder="e.g. Noise-cancelling headphones"
                  value={form.item}
                  onChange={(e) => setForm({ ...form, item: e.target.value })}
                  className="mt-1.5"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#6e6e73]">
                  Total paid (₹)
                  <Input
                    data-testid="purchase-total-input"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="24999"
                    value={form.total}
                    onChange={(e) => setForm({ ...form, total: e.target.value })}
                    className="mt-1.5"
                  />
                </label>
                <label className="block text-xs font-medium text-[#6e6e73]">
                  Category
                  <select
                    data-testid="purchase-category-select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="mt-1.5 h-10 w-full rounded-xl border border-black/10 bg-[#f5f5f7]/70 px-3 text-sm text-[#1d1d1f]"
                  >
                    <option>Home electronics</option>
                    <option>Appliances</option>
                    <option>Furniture</option>
                    <option>Personal</option>
                    <option>Other</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs font-medium text-[#6e6e73]">
                  Warranty (months)
                  <Input
                    data-testid="purchase-warranty-input"
                    type="number"
                    min="0"
                    value={form.warranty}
                    onChange={(e) => setForm({ ...form, warranty: e.target.value })}
                    className="mt-1.5"
                  />
                </label>
                <label className="block text-xs font-medium text-[#6e6e73]">
                  Return by (optional)
                  <Input
                    data-testid="purchase-return-input"
                    type="date"
                    value={form.returnDate}
                    onChange={(e) => setForm({ ...form, returnDate: e.target.value })}
                    className="mt-1.5"
                  />
                </label>
              </div>

              <label className="block text-xs font-medium text-[#6e6e73]">
                Note (optional)
                <textarea
                  data-testid="purchase-notes-input"
                  placeholder="Serial number, store contact, or warranty terms…"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  rows={2}
                  className="mt-1.5 w-full rounded-xl border border-black/10 bg-[#f5f5f7]/70 px-3.5 py-2 text-sm text-[#1d1d1f]"
                />
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-black/[0.06] pt-4">
                <Button data-testid="cancel-purchase-button" type="button" variant="ghost" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
                <Button data-testid="save-purchase-button" type="submit" variant="primary" disabled={createPurchase.isPending}>
                  {createPurchase.isPending ? "Saving…" : "Save purchase"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}
