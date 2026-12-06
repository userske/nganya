"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Trophy,
  Ticket,
  Vote,
  Settings,
  ShieldAlert,
  Search,
  CheckCircle2,
  Camera,
  History,
  Loader2,
  RefreshCw,
  Activity,
  ArrowUpRight,
  ExternalLink,
  ShieldCheck,
  Check,
  Mail,
  Send,
  X,
  Printer,
  Download,
  Eye,
  QrCode,
  Copy,
  Plus,
  RotateCcw,
  Edit3,
  Award,
} from "lucide-react";
import { WinnerCertificatesTab } from "@/components/admin/WinnerCertificatesTab";
import QRCode from "qrcode";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  updateEventSettingsAction,
  toggleCategoryStatusAction,
  syncPaystackOrderAction,
  resendOrderTicketsAction,
  resendAllConfirmedTicketsAction,
  getAdminOrderTicketsAction,
  voidScriptedVotesAction,
  setNomineeVoteTallyAction,
  savePromoCodeAction,
  togglePromoCodeAction,
  issueManualTicketsAction,
} from "@/app/actions/admin";
import { toast } from "sonner";
import { format } from "date-fns";

export type AdminTab = "overview" | "settings" | "categories" | "tallies" | "certificates" | "tickets" | "security" | "audit";

export interface NomineeTallyItem {
  id: string;
  name: string;
  subtitle: string | null;
  category_id: string;
  category_name: string;
  category_slug: string;
  category_group: string;
  is_active: boolean;
  count: number;
}

interface AdminDashboardClientProps {
  initialSettings: any;
  categories: any[];
  nomineeTallies?: NomineeTallyItem[];
  orders: any[];
  ticketTiers?: any[];
  issuedTickets?: any[];
  promoCodes?: any[];
  suspiciousIps: any[];
  auditLogs: any[];
  totalVotes: number;
  accessLevel?: "full_admin" | "ticket_staff" | "none";
  adminUser?: {
    id: string;
    email: string;
  };
}

export function AdminDashboardClient({
  initialSettings,
  categories,
  nomineeTallies = [],
  orders,
  ticketTiers = [],
  issuedTickets = [],
  promoCodes: initialPromoCodes = [],
  suspiciousIps,
  auditLogs,
  totalVotes,
  accessLevel = "full_admin",
  adminUser,
}: AdminDashboardClientProps) {
  const isTicketStaff = accessLevel === "ticket_staff";
  const [activeTab, setActiveTab] = useState<AdminTab>(isTicketStaff ? "tickets" : "overview");
  const [settings, setSettings] = useState(initialSettings || {});
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [categoriesList, setCategoriesList] = useState(categories || []);
  const [ordersList, setOrdersList] = useState(orders || []);
  const [issuedTicketsList, setIssuedTicketsList] = useState<any[]>(issuedTickets || []);
  const [manualTierId, setManualTierId] = useState<string>(ticketTiers?.[0]?.id || "");
  const [manualQty, setManualQty] = useState<string>("1");
  const [manualName, setManualName] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualNote, setManualNote] = useState("");
  const [manualComp, setManualComp] = useState(false);
  const [manualSendEmail, setManualSendEmail] = useState(true);
  const [isIssuingManual, setIsIssuingManual] = useState(false);
  const [promoList, setPromoList] = useState<any[]>(initialPromoCodes || []);
  const [newPromoCode, setNewPromoCode] = useState("");
  const [newPromoDiscount, setNewPromoDiscount] = useState("50");
  const [isSavingPromo, setIsSavingPromo] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [ticketSearch, setTicketSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [isSeeding, setIsSeeding] = useState(false);
  const [syncingOrderId, setSyncingOrderId] = useState<string | null>(null);
  const [resendingOrderId, setResendingOrderId] = useState<string | null>(null);
  const [isResendingAll, setIsResendingAll] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<any | null>(null);
  const [viewingTickets, setViewingTickets] = useState<any[]>([]);
  const [viewingQrUrls, setViewingQrUrls] = useState<Record<string, string>>({});
  const [loadingPassesOrderId, setLoadingPassesOrderId] = useState<string | null>(null);
  const [isPurgingVotes, setIsPurgingVotes] = useState(false);
  const [purgingNomineeId, setPurgingNomineeId] = useState<string | null>(null);
  const [purgeSearch, setPurgeSearch] = useState("");

  // Finalist Tallies & Baseline Reconciliation State
  const [talliesList, setTalliesList] = useState<NomineeTallyItem[]>(nomineeTallies || []);
  const [tallySearch, setTallySearch] = useState("");
  const [selectedTallyGroup, setSelectedTallyGroup] = useState<string>("all");
  const [adjustingNominee, setAdjustingNominee] = useState<NomineeTallyItem | null>(null);
  const [adjustmentMode, setAdjustmentMode] = useState<"set" | "add">("set");
  const [targetVoteCount, setTargetVoteCount] = useState<number>(0);
  const [tallyReason, setTallyReason] = useState<string>("");
  const [isUpdatingTally, setIsUpdatingTally] = useState<boolean>(false);

  const priorityAuditedNominees = [
    {
      id: "e5c1a9c3-3526-4480-a7bb-a279d24e7bc4",
      displayName: "Sabri king",
      role: "Best Driver Mtwapa",
      categoryName: "Best Driver Mtwapa",
    },
    {
      id: "31856dc0-0847-43b5-8a03-b329430861d4",
      displayName: "Thriller",
      role: "Blogger of the Year",
      categoryName: "Blogger of the Year",
    },
    {
      id: "9dc62514-d98f-424c-9dbd-0a489509c6b2",
      displayName: "Rashid lights",
      role: "Lighthouse Installer of the Year",
      categoryName: "Lighthouse Installer of the Year",
    },
    {
      id: "28e7d698-ad20-45a2-822d-959c75107919",
      displayName: "Kings",
      role: "Best Nganya Kisauni 1",
      categoryName: "Best Nganya Kisauni 1",
    },
    {
      id: "eb46a171-118f-42ef-87c5-9c4372d7b6d4",
      displayName: "mwafreeca Goiz (Rasta)",
      role: "Best Conductor Mtambo",
      categoryName: "Best Conductor Mtambo",
    },
  ];

  const handleOpenAdjustModal = (
    nominee: NomineeTallyItem,
    defaultMode: "set" | "add" = "set",
    defaultAdd: number = 50
  ) => {
    setAdjustingNominee(nominee);
    setAdjustmentMode(defaultMode);
    setTargetVoteCount(defaultMode === "set" ? nominee.count : defaultAdd);
    setTallyReason("Restoring baseline votes prior to finalist consolidation");
  };

  const handleSaveTallyAdjustment = async () => {
    if (!adjustingNominee) return;

    const finalCount =
      adjustmentMode === "set"
        ? Math.max(0, Number(targetVoteCount))
        : Math.max(0, Number(adjustingNominee.count) + Number(targetVoteCount));

    setIsUpdatingTally(true);
    try {
      const res = await setNomineeVoteTallyAction(
        adjustingNominee.id,
        adjustingNominee.category_id,
        finalCount,
        tallyReason.trim() || "Manual baseline adjustment by admin"
      );

      if (res.success) {
        toast.success(`Vote tally for "${adjustingNominee.name}" updated to ${res.newCount} votes!`);
        setTalliesList((prev) =>
          prev.map((item) =>
            item.id === adjustingNominee.id ? { ...item, count: res.newCount! } : item
          )
        );
        setAdjustingNominee(null);
      } else {
        toast.error(res.error || "Failed to update nominee votes");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update votes");
    } finally {
      setIsUpdatingTally(false);
    }
  };

  // Financial & Ticketing Metrics
  const confirmedOrders = useMemo(() => {
    return (ordersList || []).filter((o) => o.status === "confirmed");
  }, [ordersList]);

  const grossRevenueKes = useMemo(() => {
    return confirmedOrders.reduce((acc, o) => acc + (Number(o.total_amount_kes) || 0), 0);
  }, [confirmedOrders]);

  const totalIssuedTickets = useMemo(() => {
    return confirmedOrders.reduce((acc, o) => acc + (Number(o.quantity) || 0), 0);
  }, [confirmedOrders]);

  const activeCategoriesCount = useMemo(() => {
    return (categoriesList || []).filter((c) => c.is_active).length;
  }, [categoriesList]);

  const categoryGroups = useMemo(() => {
    const set = new Set<string>();
    (categoriesList || []).forEach((c) => {
      if (c.group_name) set.add(c.group_name);
    });
    return Array.from(set);
  }, [categoriesList]);

  // Settings Save Handler
  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await updateEventSettingsAction({
        eventName: settings.event_name,
        tagline: settings.tagline,
        eventDate: settings.event_date,
        eventTime: settings.event_time,
        venueName: settings.venue_name,
        ticketSalesOpen: Boolean(settings.ticket_sales_open),
        resultsFrozen: Boolean(settings.results_frozen),
        votingOpensAt: settings.voting_opens_at,
        votingClosesAt: settings.voting_closes_at,
      });

      if (res.success) {
        toast.success("Event operations settings saved!");
      } else {
        toast.error("Failed to update settings", { description: res.error });
      }
    } catch {
      toast.error("Network error while saving settings.");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Quick Toggle Handler
  const handleQuickToggle = async (key: string, value: boolean) => {
    const nextSettings = { ...settings, [key]: value };
    setSettings(nextSettings);
    try {
      const res = await updateEventSettingsAction({
        eventName: nextSettings.event_name,
        tagline: nextSettings.tagline,
        eventDate: nextSettings.event_date,
        eventTime: nextSettings.event_time,
        venueName: nextSettings.venue_name,
        ticketSalesOpen: Boolean(nextSettings.ticket_sales_open),
        resultsFrozen: Boolean(nextSettings.results_frozen),
        votingOpensAt: nextSettings.voting_opens_at,
        votingClosesAt: nextSettings.voting_closes_at,
      });

      if (res.success) {
        toast.success(`${key.replace(/_/g, " ")} is now ${value ? "ENABLED" : "DISABLED"}`);
      } else {
        toast.error("Toggle failed", { description: res.error });
      }
    } catch {
      toast.error("Network error on toggle.");
    }
  };

  // Toggle single category
  const handleToggleCategory = async (categoryId: string, currentStatus: boolean) => {
    const nextStatus = !currentStatus;
    setCategoriesList((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, is_active: nextStatus } : c))
    );

    try {
      const res = await toggleCategoryStatusAction(categoryId, nextStatus);
      if (res.success) {
        toast.success(`Category ${nextStatus ? "activated" : "deactivated"}`);
      } else {
        toast.error("Failed to update category status");
      }
    } catch {
      toast.error("Network error while updating category status.");
    }
  };

  // Sync Paystack Order Handler
  const handleSyncPaystackOrder = async (orderNumber: string) => {
    setSyncingOrderId(orderNumber);
    try {
      const res = await syncPaystackOrderAction(orderNumber);
      if (res.success && res.order) {
        setOrdersList((prev) =>
          prev.map((o) => (o.order_number === orderNumber ? { ...o, status: "confirmed" } : o))
        );
        toast.success(`Order ${orderNumber} verified and confirmed! Tickets issued.`);
      } else {
        toast.error("Paystack check complete", {
          description: res.error || "Payment has not yet been completed on Paystack.",
        });
      }
    } catch {
      toast.error("Failed to communicate with Paystack.");
    } finally {
      setSyncingOrderId(null);
    }
  };

  // Bulk purge scripted / fake votes for a nominee
  const handlePurgeNomineeVotes = async (nomineeId: string, categoryId: string, nomineeName: string) => {
    if (
      !confirm(
        `Are you sure you want to scan and purge fake/scripted votes for "${nomineeName}"?\n\nThis will void votes with spoofed user agents (Chrome 156/157, iOS 26/27, CriOS, etc.) and high-frequency proxy clusters (>=3 votes/IP), recalibrating the live leaderboard to authentic votes.`
      )
    ) {
      return;
    }

    setPurgingNomineeId(nomineeId);
    setIsPurgingVotes(true);

    try {
      const res = await voidScriptedVotesAction(
        nomineeId,
        categoryId,
        `Admin dashboard manual purge of scripted/spoofed votes for ${nomineeName}`
      );

      if (res.success) {
        toast.success(`Purged ${res.voidedCount} scripted votes for ${res.nomineeName}!`, {
          description: `Leaderboard recalibrated to ${res.authenticCount} authentic votes.`,
        });
      } else {
        toast.error("Could not purge votes", { description: res.error });
      }
    } catch {
      toast.error("Network error while purging votes.");
    } finally {
      setIsPurgingVotes(false);
      setPurgingNomineeId(null);
    }
  };


  // Resend Ticket QR for a Single Order
  const handleResendOrderTickets = async (orderNumber: string) => {
    setResendingOrderId(orderNumber);
    try {
      const res = await resendOrderTicketsAction(orderNumber);
      if (res.success) {
        toast.success(`QR ticket email sent to ${res.recipient}`, {
          description: `Dispatched ${res.ticketCount} ticket(s) for order ${orderNumber}.`,
        });
      } else {
        toast.error("Resend failed", { description: res.error });
      }
    } catch {
      toast.error("Network error while resending tickets.");
    } finally {
      setResendingOrderId(null);
    }
  };

  // Resend All Confirmed Orders
  const handleResendAllTickets = async () => {
    if (!confirm("Resend QR ticket emails to ALL confirmed buyers? This will email every confirmed order.")) return;
    setIsResendingAll(true);
    try {
      const res = await resendAllConfirmedTicketsAction();
      if (res.sentCount > 0) {
        toast.success(`Sent ${res.sentCount} of ${res.totalOrders} orders`, {
          description: res.failedCount > 0
            ? `${res.failedCount} failed â€” check audit log.`
            : "All ticket emails dispatched successfully.",
        });
      } else if (res.totalOrders === 0) {
        toast.info("No confirmed orders found to resend.");
      } else {
        toast.error(`All ${res.failedCount} sends failed`, {
          description: res.errors?.[0] || "Check server logs.",
        });
      }
    } catch {
      toast.error("Network error while resending all tickets.");
    } finally {
      setIsResendingAll(false);
    }
  };

  // Open and View Pass Modal
  const handleOpenPasses = async (orderNumber: string) => {
    setLoadingPassesOrderId(orderNumber);
    try {
      const res = await getAdminOrderTicketsAction(orderNumber);
      if (res.success && res.order) {
        setViewingOrder(res.order);
        setViewingTickets(res.tickets || []);

        const qrMap: Record<string, string> = {};
        for (const t of res.tickets || []) {
          const qrData = t.qr_payload || t.ticket_code;
          const url = await QRCode.toDataURL(qrData, {
            width: 320,
            margin: 2,
            color: { dark: "#000000", light: "#ffffff" },
          });
          qrMap[t.id] = url;
        }
        setViewingQrUrls(qrMap);
      } else {
        toast.error("Could not load tickets", { description: res.error });
      }
    } catch {
      toast.error("Failed to load tickets for this order");
    } finally {
      setLoadingPassesOrderId(null);
    }
  };

  const handleDownloadQrImage = (ticketCode: string, dataUrl: string) => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${ticketCode}-QR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Downloaded QR code for ${ticketCode}`);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  // Seed Database Handler
  const handleSeedDatabase = async () => {
    if (
      !confirm(
        "WARNING: Re-seeding will reload category data from JSON. This is intended only for initial platform initialization. Are you sure you want to proceed?"
      )
    ) {
      return;
    }
    setIsSeeding(true);
    try {
      const res = await fetch("/api/seed", { method: "POST" });
      const json = await res.json();
      if (json.success) {
        toast.success(
          `Database populated! Seeded ${json.categoriesCount} categories & ${json.nomineesCount} nominees.`
        );
        setTimeout(() => window.location.reload(), 1200);
      } else {
        toast.error("Failed to seed database", { description: json.error });
      }
    } catch {
      toast.error("Network error while seeding database");
    } finally {
      setIsSeeding(false);
    }
  };

  // Filters
  const filteredCategories = useMemo(() => {
    return categoriesList.filter((c) => {
      const matchesSearch =
        (c.name || "").toLowerCase().includes(categorySearch.toLowerCase()) ||
        (c.group_name || "").toLowerCase().includes(categorySearch.toLowerCase());
      const matchesGroup =
        selectedGroup === "all" || c.group_name === selectedGroup;
      return matchesSearch && matchesGroup;
    });
  }, [categoriesList, categorySearch, selectedGroup]);

  const filteredOrders = useMemo(() => {
    return (ordersList || []).filter((o) => {
      const matchesSearch =
        (o.order_number || "").toLowerCase().includes(orderSearch.toLowerCase()) ||
        (o.buyer_name || "").toLowerCase().includes(orderSearch.toLowerCase()) ||
        (o.buyer_phone || "").toLowerCase().includes(orderSearch.toLowerCase()) ||
        (o.buyer_email || "").toLowerCase().includes(orderSearch.toLowerCase());
      const matchesStatus =
        orderStatusFilter === "all" || o.status === orderStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [ordersList, orderSearch, orderStatusFilter]);

  const filteredTallies = useMemo(() => {
    return (talliesList || []).filter((item) => {
      const q = tallySearch.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category_name.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q));
      const matchesGroup =
        selectedTallyGroup === "all" || item.category_group === selectedTallyGroup;
      return matchesSearch && matchesGroup;
    });
  }, [talliesList, tallySearch, selectedTallyGroup]);

  const tallyGroups = useMemo(() => {
    const set = new Set<string>();
    (talliesList || []).forEach((t) => {
      if (t.category_group) set.add(t.category_group);
    });
    return Array.from(set);
  }, [talliesList]);

  const navTabs = isTicketStaff
    ? [{ id: "tickets" as AdminTab, label: `Tickets (${ordersList.length})`, icon: Ticket }]
    : [
        { id: "overview" as AdminTab, label: "Overview", icon: Activity },
        { id: "settings" as AdminTab, label: "Settings", icon: Settings },
        { id: "categories" as AdminTab, label: `Categories (${categoriesList.length})`, icon: Trophy },
        { id: "tallies" as AdminTab, label: `Finalist Tallies (${talliesList.length})`, icon: Vote },
        { id: "certificates" as AdminTab, label: "Certificates", icon: Award },
        { id: "tickets" as AdminTab, label: `Tickets (${ordersList.length})`, icon: Ticket },
        { id: "security" as AdminTab, label: "Anti-Abuse", icon: ShieldAlert },
        { id: "audit" as AdminTab, label: `Audit (${auditLogs.length})`, icon: History },
      ];

  return (
    <div className="space-y-8 w-full">
      {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
          1. COMMAND CENTER HEADER & LIVE STATUS
      Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
      <div className="w-full rounded-2xl sm:rounded-3xl border border-white/10 bg-gradient-to-b from-[#141414] via-[#0c0c0c] to-[#080808] p-5 sm:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Operations
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/70 text-xs font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{adminUser?.email || "info@coastalnganyaawards.com"}</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white uppercase tracking-tight">
              Executive Control Panel
            </h1>
            <p className="text-xs sm:text-sm text-white/50 mt-1 max-w-2xl leading-relaxed">
              Real-time governance for Coastal Nganya Awards 2026. Manage award categories,
              ticket sales inventory, gate security, and live vote verification.
            </p>
          </div>

          {/* Quick Access Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              asChild
              className="bg-amber-400 hover:bg-amber-300 text-black font-bold h-10 px-4 rounded-xl shadow-lg shadow-amber-400/10 text-xs"
            >
              <Link href="/admin/scan">
                <Camera className="w-4 h-4 mr-1.5" />
                Gate Scanner
              </Link>
            </Button>

            <Button
              variant="outline"
              onClick={() => window.location.reload()}
              className="border-white/15 bg-white/5 hover:bg-white/10 text-white font-semibold h-10 px-3.5 rounded-xl text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1.5 text-amber-400" />
              Refresh Data
            </Button>

            <Button
              asChild
              variant="ghost"
              className="border border-white/10 hover:bg-white/5 text-white/80 h-10 px-3.5 rounded-xl text-xs"
            >
              <Link href="/results" target="_blank">
                <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                Public Tally
              </Link>
            </Button>
          </div>
        </div>

        {/* Key Executive Metrics Bar (hidden for ticket_staff so revenue is private) */}
        {!isTicketStaff && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-6">
          {/* 1. Verified Votes */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-white/40 uppercase tracking-wider font-semibold flex items-center gap-1.5 text-[11px]">
                <Vote className="w-3.5 h-3.5 text-amber-400" />
                Votes
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">Live</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono mt-1">
              {totalVotes.toLocaleString()}
            </div>
            <div className="text-[11px] text-white/40 font-mono mt-1">
              {categoriesList.length} categories
            </div>
          </div>

          {/* 2. Gross Ticket Sales */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-white/40 uppercase tracking-wider font-semibold flex items-center gap-1.5 text-[11px]">
                <span className="text-amber-400 font-bold">$</span>
                Revenue
              </span>
              <span className="text-[10px] text-amber-400 font-mono">Paystack</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-400 font-mono mt-1">
              KES {grossRevenueKes.toLocaleString()}
            </div>
            <div className="text-[11px] text-white/40 font-mono mt-1">
              {confirmedOrders.length} confirmed orders
            </div>
          </div>

          {/* 3. Total Passes Issued */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-white/40 uppercase tracking-wider font-semibold flex items-center gap-1.5 text-[11px]">
                <Ticket className="w-3.5 h-3.5 text-amber-400" />
                Passes
              </span>
              <span className="text-[10px] text-white/40 font-mono">Gate</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono mt-1">
              {totalIssuedTickets}
              <span className="text-xs text-white/40 font-normal ml-1.5">passes</span>
            </div>
            <div className="text-[11px] text-white/40 font-mono mt-1">
              Dec 6, Mamba Village
            </div>
          </div>

          {/* 4. Active Ballots */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-white/40 uppercase tracking-wider font-semibold flex items-center gap-1.5 text-[11px]">
                <Trophy className="w-3.5 h-3.5 text-amber-400" />
                Ballots
              </span>
              <span className="text-[10px] text-emerald-400 font-mono">Open</span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono mt-1">
              {activeCategoriesCount}
              <span className="text-xs text-white/40 font-normal ml-1">/ {categoriesList.length}</span>
            </div>
            <div className="text-[11px] text-white/40 font-mono mt-1">
              Active award categories
            </div>
          </div>
        </div>
        )}
      </div>

      {/* Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
          2. MASTER DASHBOARD TABS (Fluid Apple Segmented Controls)
      Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ */}
      <div className="w-full flex flex-col space-y-6">
        {/* Horizontally scrollable tab bar */}
        <div className="w-full overflow-x-auto pb-1 scrollbar-none">
          <div
            role="tablist"
            aria-label="Admin Navigation Tabs"
            className="bg-[#121212] border border-white/10 p-1.5 rounded-2xl inline-flex flex-row items-center gap-1.5 min-w-max"
          >
            {navTabs.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(id)}
                  className={`rounded-xl text-xs sm:text-sm py-2 px-3.5 sm:px-4.5 font-bold transition-all shrink-0 whitespace-nowrap flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isActive
                      ? "bg-amber-400 text-black shadow-lg shadow-amber-400/20"
                      : "text-white/70 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
            TAB 1: COMMAND OVERVIEW & QUICK TOGGLES
        Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
        {activeTab === "overview" && (
          <div role="tabpanel" className="w-full space-y-6 pt-1">
            {/* Quick Toggles Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Toggle 1: Ticket Sales Gate */}
              <div className="p-5 sm:p-6 rounded-2xl bg-[#0d0d0d] border border-white/10 flex items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-white">Ticket Sales Gate</h3>
                    <Badge
                      variant="outline"
                      className={
                        settings.ticket_sales_open
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 text-[10px]"
                          : "bg-rose-500/10 text-rose-400 border-rose-500/30 text-[10px]"
                      }
                    >
                      {settings.ticket_sales_open ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <p className="text-xs text-white/50 leading-relaxed">
                    Controls whether the public can complete checkout on <code className="text-white/70">/tickets</code>.
                  </p>
                </div>

                <Switch
                  checked={Boolean(settings.ticket_sales_open)}
                  onCheckedChange={(checked) => handleQuickToggle("ticket_sales_open", checked)}
                />
              </div>

              {/* Toggle 2: Freeze Public Leaderboard */}
              <div className="p-5 sm:p-6 rounded-2xl bg-[#0d0d0d] border border-white/10 flex items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-bold text-white">Freeze Public Results</h3>
                    <Badge
                      variant="outline"
                      className={
                        settings.results_frozen
                          ? "bg-amber-400/10 text-amber-400 border-amber-400/30 text-[10px]"
                          : "bg-white/10 text-white/60 border-white/20 text-[10px]"
                      }
                    >
                      {settings.results_frozen ? "Frozen" : "Live Tally"}
                    </Badge>
                  </div>
                  <p className="text-xs text-white/50 leading-relaxed">
                    When frozen, vote counts on <code className="text-white/70">/results</code> stop updating.
                  </p>
                </div>

                <Switch
                  checked={Boolean(settings.results_frozen)}
                  onCheckedChange={(checked) => handleQuickToggle("results_frozen", checked)}
                />
              </div>
            </div>

            {/* Ticket Tier Breakdown */}
            {ticketTiers && ticketTiers.length > 0 && (
              <div className="p-5 sm:p-7 rounded-2xl bg-[#0d0d0d] border border-white/10 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-tight">
                      Ticket Tiers & Capacity
                    </h3>
                    <p className="text-xs text-white/50">
                      Live sales tracking by tier.
                    </p>
                  </div>
                  <Button asChild size="sm" variant="outline" className="border-white/15 text-xs text-white">
                    <Link href="/tickets" target="_blank">
                      View Checkout &rarr;
                    </Link>
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {ticketTiers.map((tier) => {
                    const sold = Number(tier.sold_count) || 0;
                    const cap = Number(tier.capacity) || 100;
                    const pct = Math.min(100, Math.round((sold / cap) * 100));

                    return (
                      <div
                        key={tier.id}
                        className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white text-sm">{tier.name}</span>
                          <span className="font-mono text-amber-400 text-xs font-bold">
                            KES {Number(tier.price_kes).toLocaleString()}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-white/50 font-mono">
                            <span>Sold: {sold} / {cap}</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-amber-400 h-full rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent Orders Snapshot */}
            <div className="p-5 sm:p-6 rounded-2xl bg-[#0d0d0d] border border-white/10 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-tight">
                    Recent Ticket Purchases
                  </h3>
                  <p className="text-xs text-white/50">
                    Latest transactions. Use the Tickets tab to search or verify pending orders.
                  </p>
                </div>
                <Badge variant="outline" className="border-white/20 text-white font-mono text-xs">
                  {confirmedOrders.length} Confirmed
                </Badge>
              </div>

              {ordersList.length === 0 ? (
                <div className="p-8 text-center text-white/40 text-xs font-mono">
                  No orders recorded yet. Purchases will appear here in real time.
                </div>
              ) : (
                <div className="divide-y divide-white/5">
                  {ordersList.slice(0, 6).map((o) => (
                    <div
                      key={o.id}
                      className="py-3 flex items-center justify-between gap-4 text-xs font-mono"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white flex items-center gap-2 flex-wrap">
                          <span className="truncate">{o.order_number}</span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full uppercase font-bold shrink-0 ${
                              o.status === "confirmed"
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                : o.status === "pending"
                                ? "bg-amber-400/15 text-amber-400 border border-amber-400/30"
                                : "bg-white/10 text-white/60"
                            }`}
                          >
                            {o.status}
                          </span>
                        </div>
                        <div className="text-white/40 text-[11px] font-sans mt-0.5 truncate">
                          {o.buyer_name} &middot; {o.buyer_phone || o.buyer_email}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-bold text-amber-400">
                          KES {Number(o.total_amount_kes).toLocaleString()}
                        </div>
                        <div className="text-white/30 text-[11px]">
                          {o.quantity} ticket{o.quantity > 1 ? "s" : ""}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
            TAB 2: EVENT SETTINGS
        Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
        {activeTab === "settings" && (
          <div role="tabpanel" className="w-full space-y-6 pt-1">
            <div className="p-5 sm:p-8 rounded-2xl bg-[#0d0d0d] border border-white/10 max-w-3xl space-y-6">
              <div>
                <h2 className="text-base font-bold text-white uppercase tracking-wider">
                  Event Schedule & Venue Configuration
                </h2>
                <p className="text-xs text-white/50 mt-1">
                  Updates appear live across the homepage, tickets checkout, emails, and footer.
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs text-white/70">Event Name</Label>
                    <Input
                      value={settings.event_name || ""}
                      onChange={(e) => setSettings({ ...settings, event_name: e.target.value })}
                      className="bg-white/5 border-white/10 text-white h-11 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-white/70">Tagline</Label>
                    <Input
                      value={settings.tagline || ""}
                      onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                      className="bg-white/5 border-white/10 text-white h-11 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-white/70">Event Date</Label>
                    <Input
                      type="date"
                      value={settings.event_date || ""}
                      onChange={(e) => setSettings({ ...settings, event_date: e.target.value })}
                      className="bg-white/5 border-white/10 text-white h-11 rounded-xl"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs text-white/70">Event Time</Label>
                    <Input
                      type="time"
                      value={settings.event_time || ""}
                      onChange={(e) => setSettings({ ...settings, event_time: e.target.value })}
                      className="bg-white/5 border-white/10 text-white h-11 rounded-xl"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-2">
                    <Label className="text-xs text-white/70">Venue Name</Label>
                    <Input
                      value={settings.venue_name || ""}
                      onChange={(e) => setSettings({ ...settings, venue_name: e.target.value })}
                      className="bg-white/5 border-white/10 text-white h-11 rounded-xl"
                    />
                  </div>
                </div>

                {/* Master Switches */}
                <div className="pt-4 border-t border-white/10 space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div>
                      <div className="text-sm font-bold text-white">Ticket Sales Gate</div>
                      <div className="text-xs text-white/50">
                        Allow attendees to purchase passes on /tickets
                      </div>
                    </div>
                    <Switch
                      checked={Boolean(settings.ticket_sales_open)}
                      onCheckedChange={(checked) =>
                        setSettings({ ...settings, ticket_sales_open: checked })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.02] border border-white/5">
                    <div>
                      <div className="text-sm font-bold text-white">Freeze Public Results</div>
                      <div className="text-xs text-white/50">
                        Lock leaderboard counts from updating on /results
                      </div>
                    </div>
                    <Switch
                      checked={Boolean(settings.results_frozen)}
                      onCheckedChange={(checked) =>
                        setSettings({ ...settings, results_frozen: checked })
                      }
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={isSavingSettings}
                  className="w-full bg-amber-400 hover:bg-amber-300 text-black font-bold h-12 rounded-xl text-sm"
                >
                  {isSavingSettings ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving Configuration...
                    </>
                  ) : (
                    "Save Event Settings"
                  )}
                </Button>
              </form>
            </div>
          </div>
        )}

        {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
            TAB 3: CATEGORIES & NOMINEES
        Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
        {activeTab === "categories" && (
          <div role="tabpanel" className="w-full space-y-4 pt-1">
            {/* Controls Bar */}
            <div className="p-4 rounded-2xl bg-[#0d0d0d] border border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 w-full">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search categories..."
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  className="pl-9 bg-white/5 border-white/10 text-white h-10 text-xs rounded-xl"
                />
              </div>

              <div className="flex items-center gap-3 justify-between sm:justify-end">
                <div className="text-xs text-white/50 font-mono">
                  {filteredCategories.length} / {categoriesList.length}
                </div>

                <Button
                  size="sm"
                  onClick={handleSeedDatabase}
                  disabled={isSeeding}
                  className="bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs h-9 px-3.5 rounded-xl"
                >
                  {isSeeding ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Seeding...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                      Seed from JSON
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Group Filter Pills */}
            {categoryGroups.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  onClick={() => setSelectedGroup("all")}
                  className={`text-xs px-3.5 py-1.5 rounded-xl font-semibold transition-all shrink-0 ${
                    selectedGroup === "all"
                      ? "bg-amber-400 text-black"
                      : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
                  }`}
                >
                  All ({categoriesList.length})
                </button>
                {categoryGroups.map((group) => {
                  const count = categoriesList.filter((c) => c.group_name === group).length;
                  return (
                    <button
                      key={group}
                      onClick={() => setSelectedGroup(group)}
                      className={`text-xs px-3.5 py-1.5 rounded-xl font-semibold transition-all shrink-0 ${
                        selectedGroup === group
                          ? "bg-amber-400 text-black"
                          : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {group} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Table */}
            <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#0d0d0d] overflow-x-auto w-full">
              <table className="w-full text-left text-xs min-w-[500px]">
                <thead className="bg-white/5 border-b border-white/10 text-white/50 uppercase tracking-wider font-mono">
                  <tr>
                    <th className="p-3.5">Category Name</th>
                    <th className="p-3.5">Group</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredCategories.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-white/40">
                        No categories found. Click &ldquo;Seed from JSON&rdquo; to populate all official award categories.
                      </td>
                    </tr>
                  ) : (
                    filteredCategories.map((c) => (
                      <tr key={c.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="p-3.5 font-bold text-white">
                          <div>{c.name}</div>
                          <div className="text-[10px] text-white/30 font-mono">{c.slug}</div>
                        </td>
                        <td className="p-3.5 text-white/60 font-mono">
                          {c.group_name || "Special"}
                        </td>
                        <td className="p-3.5">
                          <Badge
                            variant={c.is_active ? "default" : "secondary"}
                            className={
                              c.is_active
                                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 text-[10px]"
                                : "bg-white/10 text-white/50 text-[10px]"
                            }
                          >
                            {c.is_active ? "Active" : "Disabled"}
                          </Badge>
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          <Link
                            href={`/vote/${c.slug}`}
                            target="_blank"
                            className="inline-flex items-center text-xs text-amber-400 hover:underline mr-2"
                          >
                            View
                            <ArrowUpRight className="w-3 h-3 ml-0.5" />
                          </Link>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleToggleCategory(c.id, c.is_active)}
                            className="text-xs text-white/70 hover:text-white h-8"
                          >
                            {c.is_active ? "Deactivate" : "Activate"}
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═════════════════════════════════════════════════════════════
            TAB 3.5: FINALIST TALLIES & BASELINE RESTORATION
        ═════════════════════════════════════════════════════════════ */}
        {activeTab === "tallies" && (
          <div role="tabpanel" className="w-full space-y-6 pt-1">
            {/* Audited Priority Nominees Banner */}
            <div className="p-5 sm:p-7 rounded-2xl bg-[#0d0d0d] border border-amber-400/25 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
                    <Vote className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                      Audited Finalists Quick Baseline Restoration
                    </h2>
                    <p className="text-xs text-white/50">
                      Instantly inspect and reconcile pre-reset baseline votes for the reported finalists.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {priorityAuditedNominees.map((item) => {
                  const nominee = talliesList.find((t) => t.id === item.id);
                  const currentCount = nominee ? nominee.count : 0;
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-xl bg-white/[0.03] border border-white/10 hover:border-amber-400/30 transition-all flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-white uppercase tracking-tight">
                            {item.displayName}
                          </div>
                          <div className="text-[11px] text-white/50 font-mono mt-0.5">
                            {item.role}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-400/15 text-amber-400 border border-amber-400/25">
                            {currentCount} votes
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1 border-t border-white/5">
                        <Button
                          size="sm"
                          onClick={() => {
                            if (nominee) {
                              handleOpenAdjustModal(nominee, "add", 50);
                            } else {
                              toast.error("Nominee not found in active finalists list");
                            }
                          }}
                          className="flex-1 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs h-8 px-3 rounded-lg"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" />
                          +50 Baseline
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (nominee) {
                              handleOpenAdjustModal(nominee, "set");
                            } else {
                              toast.error("Nominee not found in active finalists list");
                            }
                          }}
                          className="h-8 px-3 border-white/20 text-white/80 hover:text-white text-xs rounded-lg"
                        >
                          <Edit3 className="w-3.5 h-3.5 mr-1" />
                          Custom Set
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Master Finalist Search & Controls Bar */}
            <div className="p-4 rounded-2xl bg-[#0d0d0d] border border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 w-full">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search finalist name or category..."
                  value={tallySearch}
                  onChange={(e) => setTallySearch(e.target.value)}
                  className="pl-9 bg-white/5 border-white/10 text-white h-10 text-xs rounded-xl focus-visible:ring-amber-400"
                />
              </div>

              <div className="flex items-center gap-3 justify-between sm:justify-end">
                <div className="text-xs text-white/50 font-mono">
                  {filteredTallies.length} / {talliesList.length} Finalists
                </div>
              </div>
            </div>

            {/* Group Filter Pills */}
            {tallyGroups.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  onClick={() => setSelectedTallyGroup("all")}
                  className={`text-xs px-3.5 py-1.5 rounded-xl font-semibold transition-all shrink-0 ${
                    selectedTallyGroup === "all"
                      ? "bg-amber-400 text-black"
                      : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
                  }`}
                >
                  All Groups ({talliesList.length})
                </button>
                {tallyGroups.map((group) => {
                  const count = talliesList.filter((t) => t.category_group === group).length;
                  return (
                    <button
                      key={group}
                      onClick={() => setSelectedTallyGroup(group)}
                      className={`text-xs px-3.5 py-1.5 rounded-xl font-semibold transition-all shrink-0 ${
                        selectedTallyGroup === group
                          ? "bg-amber-400 text-black"
                          : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      {group} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Master Finalist Tallies Table */}
            <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#0d0d0d] overflow-x-auto w-full">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead className="bg-white/5 border-b border-white/10 text-white/50 uppercase tracking-wider font-mono">
                  <tr>
                    <th className="p-3.5">Finalist / Nominee</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Group</th>
                    <th className="p-3.5 text-center">Live Votes</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredTallies.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-white/40">
                        No finalists matched your filter query.
                      </td>
                    </tr>
                  ) : (
                    filteredTallies.map((item) => (
                      <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="p-3.5 font-bold text-white">
                          <div>{item.name}</div>
                          {item.subtitle && (
                            <div className="text-[10px] text-white/40 font-mono">{item.subtitle}</div>
                          )}
                        </td>
                        <td className="p-3.5 text-white/70">
                          <div>{item.category_name}</div>
                          <div className="text-[10px] text-white/30 font-mono">{item.category_slug}</div>
                        </td>
                        <td className="p-3.5 text-white/60 font-mono">
                          {item.category_group}
                        </td>
                        <td className="p-3.5 text-center font-mono font-bold">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/5 text-amber-400 border border-amber-400/20 text-xs">
                            {item.count}
                          </span>
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          <Link
                            href={`/vote/${item.category_slug}`}
                            target="_blank"
                            className="inline-flex items-center text-xs text-white/50 hover:text-white mr-2"
                          >
                            View Ballot
                            <ArrowUpRight className="w-3 h-3 ml-0.5" />
                          </Link>
                          <Button
                            size="sm"
                            onClick={() => handleOpenAdjustModal(item, "set")}
                            className="bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs h-8 px-3 rounded-lg"
                          >
                            <Edit3 className="w-3.5 h-3.5 mr-1" />
                            Adjust / Restore
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
            TAB 4: TICKETS & ORDERS
        Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
        {activeTab === "certificates" && (
          <WinnerCertificatesTab nomineeTallies={talliesList} />
        )}

        {activeTab === "tickets" && (
          <div role="tabpanel" className="w-full space-y-4 pt-1">
            {/* Controls Bar: Search & Status Filter */}
            <div className="p-4 rounded-2xl bg-[#0d0d0d] border border-white/10 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 w-full">
              <div className="relative flex-1 max-w-md min-w-[260px]">
                <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search order ref, name, phone or email..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="pl-9 bg-white/5 border-white/10 text-white h-10 text-xs rounded-xl"
                />
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
                {["all", "confirmed", "pending", "expired", "failed"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setOrderStatusFilter(st)}
                    className={`text-xs px-3.5 py-1.5 rounded-xl font-semibold uppercase font-mono transition-all shrink-0 ${
                      orderStatusFilter === st
                        ? "bg-amber-400 text-black font-bold"
                        : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary Metric Strip */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-white/50 px-1">
              <span>
                Showing <strong className="text-white">{filteredOrders.length}</strong> orders
              </span>
              <span>&middot;</span>
              <span>
                <strong className="text-emerald-400">{confirmedOrders.length}</strong> confirmed
              </span>
              <span>&middot;</span>
              <span>
                Revenue: <strong className="text-amber-400">KES {grossRevenueKes.toLocaleString()}</strong>
              </span>
            </div>

            {/* Resend All QR Codes Banner */}
            {confirmedOrders.length > 0 && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl border border-white/10 bg-[#0d0d0d]">
                <div>
                  <div className="text-sm font-bold text-white">
                    Send QR Ticket Emails
                  </div>
                  <div className="text-xs text-white/50 mt-0.5">
                    Dispatch QR code passes to all {confirmedOrders.length} confirmed buyer{confirmedOrders.length !== 1 ? "s" : ""}.
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href="/admin/scan"
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-amber-400/40 text-amber-300 hover:bg-amber-400/10 text-xs font-bold transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    Gate Scanner
                  </Link>
                  <Button
                    onClick={handleResendAllTickets}
                    disabled={isResendingAll}
                    className="shrink-0 bg-amber-400 hover:bg-amber-300 text-black font-bold h-9 px-4 text-xs rounded-xl"
                  >
                  {isResendingAll ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Sending All...
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5 mr-1.5" />
                      Resend QR to All Buyers
                    </>
                  )}
                  </Button>
                </div>
              </div>
            )}

            {/* Manual Ticket Generator */}
            <div className="p-4 sm:p-5 rounded-2xl border border-amber-400/25 bg-[#0d0d0d] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Plus className="w-4 h-4 text-amber-400" />
                    Manual Ticket Generator
                  </h3>
                  <p className="text-xs text-white/50 mt-0.5">
                    Issue single-use QR tickets manually for cash buyers, VIPs, or complimentary passes.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <Input
                  placeholder="Buyer Full Name"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="h-10 bg-white/5 border-white/10 text-white text-xs"
                />
                <Input
                  type="email"
                  placeholder="Buyer Email"
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  className="h-10 bg-white/5 border-white/10 text-white text-xs"
                />
                <select
                  value={manualTierId}
                  onChange={(e) => setManualTierId(e.target.value)}
                  aria-label="Ticket Tier"
                  className="h-10 rounded-md bg-white/5 border border-white/10 text-white text-xs px-3"
                >
                  {(ticketTiers || []).map((t) => (
                    <option key={t.id} value={t.id} className="bg-black text-white">
                      {isTicketStaff ? t.name : `${t.name} (KES ${Number(t.price_kes).toLocaleString()})`}
                    </option>
                  ))}
                </select>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  placeholder="Qty"
                  value={manualQty}
                  onChange={(e) => setManualQty(e.target.value)}
                  className="h-10 bg-white/5 border-white/10 text-white text-xs font-mono"
                />
                <Input
                  placeholder="Note (e.g. Cash / VIP Comp)"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  className="h-10 bg-white/5 border-white/10 text-white text-xs"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-5 text-xs text-white/70">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={manualComp}
                      onChange={(e) => setManualComp(e.target.checked)}
                      className="accent-amber-400"
                    />
                    Complimentary (KES 0)
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={manualSendEmail}
                      onChange={(e) => setManualSendEmail(e.target.checked)}
                      className="accent-amber-400"
                    />
                    Email QR ticket(s) immediately
                  </label>
                </div>

                <Button
                  disabled={isIssuingManual || !manualName.trim() || !manualEmail.trim() || !manualTierId}
                  onClick={async () => {
                    setIsIssuingManual(true);
                    try {
                      const res = await issueManualTicketsAction({
                        tierId: manualTierId,
                        quantity: Number(manualQty) || 1,
                        buyerName: manualName,
                        buyerEmail: manualEmail,
                        note: manualNote,
                        isComplimentary: manualComp,
                        sendEmail: manualSendEmail,
                      });
                      if (res.success && res.order) {
                        setOrdersList((prev) => [res.order, ...prev]);
                        if (res.tickets && res.tickets.length > 0) {
                          setIssuedTicketsList((prev) => [...res.tickets!, ...prev]);
                        }
                        toast.success(
                          `Issued ${res.tickets?.length || 1} ticket(s) [${res.order.order_number}]`,
                          {
                            description: res.emailSent
                              ? `QR pass emailed to ${res.order.buyer_email}`
                              : "Created in database — click View Pass / PDF to print.",
                          }
                        );
                        setManualName("");
                        setManualEmail("");
                        setManualNote("");
                        setManualQty("1");
                      } else {
                        toast.error(res.error || "Failed to generate tickets");
                      }
                    } finally {
                      setIsIssuingManual(false);
                    }
                  }}
                  className="bg-amber-400 hover:bg-amber-300 text-black font-bold h-10 px-5 text-xs rounded-xl shrink-0"
                >
                  {isIssuingManual ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Ticket className="w-3.5 h-3.5 mr-1.5" />
                      Generate Tickets
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Promo Codes Tracking & Creation (full_admin only) */}
            {!isTicketStaff && (
            <div className="p-4 sm:p-5 rounded-2xl border border-white/10 bg-[#0d0d0d] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Promo Codes &amp; Usage Tracking
                  </h3>
                  <p className="text-xs text-white/50 mt-0.5">
                    Create discount codes and track confirmed redemptions &amp; revenue.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Code (e.g. TUM002)"
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                    className="w-36 h-9 bg-white/5 border-white/10 text-white text-xs font-mono uppercase"
                  />
                  <Input
                    type="number"
                    placeholder="KES off"
                    value={newPromoDiscount}
                    onChange={(e) => setNewPromoDiscount(e.target.value)}
                    className="w-24 h-9 bg-white/5 border-white/10 text-white text-xs font-mono"
                  />
                  <Button
                    size="sm"
                    disabled={isSavingPromo || !newPromoCode.trim()}
                    onClick={async () => {
                      setIsSavingPromo(true);
                      try {
                        const res = await savePromoCodeAction(
                          newPromoCode,
                          Number(newPromoDiscount) || 50
                        );
                        if (res.success && res.promoCodes) {
                          setPromoList(res.promoCodes);
                          setNewPromoCode("");
                          toast.success("Promo code saved!");
                        } else {
                          toast.error(res.error || "Failed to save promo code");
                        }
                      } finally {
                        setIsSavingPromo(false);
                      }
                    }}
                    className="h-9 bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs px-3 rounded-xl"
                  >
                    {isSavingPromo ? "Saving..." : "Add Code"}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {promoList.map((p) => {
                  const codeUpper = String(p.code || "").toUpperCase();
                  const matchingOrders = (ordersList || []).filter(
                    (o) =>
                      typeof o.buyer_phone === "string" &&
                      o.buyer_phone.toUpperCase() === `PROMO:${codeUpper}`
                  );
                  const confirmedUses = matchingOrders.filter((o) => o.status === "confirmed");
                  const pendingUses = matchingOrders.filter((o) => o.status === "pending");
                  const revenue = confirmedUses.reduce(
                    (acc, o) => acc + (Number(o.total_amount_kes) || 0),
                    0
                  );
                  const totalDiscount = confirmedUses.length * (Number(p.discount_kes) || 0);

                  return (
                    <div
                      key={codeUpper}
                      className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-amber-400 text-sm">
                            {codeUpper}
                          </span>
                          <span className="text-[11px] font-mono text-white/60">
                            -KES {Number(p.discount_kes || 50).toLocaleString()}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await togglePromoCodeAction(codeUpper, !p.is_active);
                            if (res.success && res.promoCodes) {
                              setPromoList(res.promoCodes);
                              toast.success(`${codeUpper} ${!p.is_active ? "enabled" : "paused"}`);
                            }
                          }}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            p.is_active
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : "bg-white/10 text-white/40 border border-white/10"
                          }`}
                        >
                          {p.is_active ? "Active" : "Paused"}
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5 text-[11px] font-mono">
                        <div>
                          <div className="text-white/40 text-[9px] uppercase">Confirmed</div>
                          <div className="text-white font-bold">{confirmedUses.length}</div>
                        </div>
                        <div>
                          <div className="text-white/40 text-[9px] uppercase">Pending</div>
                          <div className="text-amber-300 font-bold">{pendingUses.length}</div>
                        </div>
                        <div>
                          <div className="text-white/40 text-[9px] uppercase">Revenue</div>
                          <div className="text-emerald-400 font-bold">
                            KES {revenue.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      {totalDiscount > 0 && (
                        <div className="text-[10px] text-white/40 font-mono">
                          Total discount given: KES {totalDiscount.toLocaleString()}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            )}

            {/* Orders Table */}
            <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#0d0d0d] overflow-x-auto w-full">
              <table className="w-full text-left text-xs font-mono min-w-[800px]">
                <thead className="bg-white/5 border-b border-white/10 text-white/50 uppercase tracking-wider">
                  <tr>
                    <th className="p-3.5">Order Ref</th>
                    <th className="p-3.5">Buyer</th>
                    <th className="p-3.5">Contact</th>
                    <th className="p-3.5">Tier</th>
                    <th className="p-3.5">{isTicketStaff ? "Qty" : "Amount"}</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Date</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-white/40 font-sans">
                        {ordersList.length === 0
                          ? "No ticket purchases yet. Orders will appear here when customers complete checkout."
                          : "No orders match the current filter."}
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-white/[0.02]">
                        <td className="p-3.5 font-bold text-white">{o.order_number}</td>
                        <td className="p-3.5 text-white font-sans">{o.buyer_name}</td>
                        <td className="p-3.5 text-white/50 text-[11px]">
                          <div>{o.buyer_phone || "Ã¢â‚¬â€"}</div>
                          <div className="text-white/30 truncate max-w-[140px]">{o.buyer_email}</div>
                        </td>
                        <td className="p-3.5 text-white/70">
                          {(o as any).ticket_tiers?.name || "Regular"}
                        </td>
                        <td className="p-3.5">
                          {!isTicketStaff && (
                            <span className="font-bold text-amber-400 mr-1">
                              KES {Number(o.total_amount_kes).toLocaleString()}
                            </span>
                          )}
                          <span className="text-white/70 text-[11px]">
                            ({o.quantity}x)
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                              o.status === "confirmed"
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                : o.status === "pending"
                                ? "bg-amber-400/15 text-amber-400 border border-amber-400/30"
                                : o.status === "expired"
                                ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                                : "bg-white/10 text-white/50"
                            }`}
                          >
                            {o.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-white/40 text-[11px]">
                          {o.created_at ? format(new Date(o.created_at), "d MMM, h:mm a") : "-"}
                        </td>
                        <td className="p-3.5 text-right">
                          {o.status === "confirmed" ? (
                            <div className="flex flex-col items-end gap-1.5">
                              <span className="text-emerald-400 text-[11px] font-sans inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                Confirmed
                              </span>
                              <div className="flex items-center gap-1.5">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenPasses(o.order_number)}
                                  disabled={loadingPassesOrderId === o.order_number}
                                  className="h-7 px-2 text-[10px] font-sans text-amber-400 border-amber-400/30 hover:bg-amber-400/10 font-bold"
                                >
                                  {loadingPassesOrderId === o.order_number ? (
                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                  ) : (
                                    <Eye className="w-3 h-3 mr-1" />
                                  )}
                                  View Pass / PDF
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleResendOrderTickets(o.order_number)}
                                  disabled={resendingOrderId === o.order_number}
                                  className="h-7 px-2 text-[10px] font-sans text-white/70 hover:text-white hover:bg-white/10 border border-white/10"
                                >
                                  {resendingOrderId === o.order_number ? (
                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                  ) : (
                                    <Mail className="w-3 h-3 mr-1" />
                                  )}
                                  Resend
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleSyncPaystackOrder(o.order_number)}
                              disabled={syncingOrderId === o.order_number}
                              className="h-8 px-2.5 text-[11px] font-sans border-amber-400/30 text-amber-400 hover:bg-amber-400/10"
                            >
                              {syncingOrderId === o.order_number ? (
                                <>
                                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                  Checking...
                                </>
                              ) : (
                                "Verify Paystack"
                              )}
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Gate Check-Ins & Issued Tickets Audit (Single-use QR & Scan Timestamps) */}
            <div className="p-4 sm:p-5 rounded-2xl border border-white/10 bg-[#0d0d0d] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Issued Tickets &amp; Gate Scan Timestamps ({issuedTicketsList.length})
                  </h3>
                  <p className="text-xs text-white/50 mt-0.5">
                    Single-use QR enforcement. Once scanned at the gate, tickets expire immediately and record the exact scan timestamp.
                  </p>
                </div>
                <Input
                  placeholder="Search ticket code, buyer, or order..."
                  value={ticketSearch}
                  onChange={(e) => setTicketSearch(e.target.value)}
                  className="sm:w-64 h-9 bg-white/5 border-white/10 text-white text-xs"
                />
              </div>

              <div className="rounded-xl border border-white/10 overflow-x-auto">
                <table className="w-full text-left text-xs font-mono min-w-[760px]">
                  <thead className="bg-white/5 border-b border-white/10 text-white/50 uppercase tracking-wider">
                    <tr>
                      <th className="p-3">Ticket Code</th>
                      <th className="p-3">Order Ref</th>
                      <th className="p-3">Holder</th>
                      <th className="p-3">Tier</th>
                      <th className="p-3">QR Status</th>
                      <th className="p-3">Scanned / Used At (EAT)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {(() => {
                      const q = ticketSearch.trim().toLowerCase();
                      const filtered = issuedTicketsList.filter((t) => {
                        if (!q) return true;
                        return (
                          (t.ticket_code || "").toLowerCase().includes(q) ||
                          (t.buyer_name || "").toLowerCase().includes(q) ||
                          (t.buyer_email || "").toLowerCase().includes(q) ||
                          ((t as any).orders?.order_number || "").toLowerCase().includes(q)
                        );
                      });
                      if (filtered.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className="p-6 text-center text-white/40 font-sans">
                              No issued tickets match your search.
                            </td>
                          </tr>
                        );
                      }
                      return filtered.map((t) => {
                        const isUsed = t.status === "used" || Boolean(t.checked_in_at);
                        return (
                          <tr key={t.id} className="hover:bg-white/[0.02]">
                            <td className="p-3 font-bold text-amber-400">{t.ticket_code}</td>
                            <td className="p-3 text-white/70">{(t as any).orders?.order_number || "—"}</td>
                            <td className="p-3 text-white font-sans">
                              <div>{t.buyer_name}</div>
                              <div className="text-[10px] text-white/40 font-mono">{t.buyer_email}</div>
                            </td>
                            <td className="p-3 text-white/70">{(t as any).ticket_tiers?.name || "Regular"}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                                  isUsed
                                    ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                                    : t.status === "void"
                                    ? "bg-white/10 text-white/40 border border-white/10"
                                    : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                }`}
                              >
                                {isUsed ? "USED / EXPIRED" : t.status === "void" ? "VOID" : "VALID"}
                              </span>
                            </td>
                            <td className="p-3 text-white/70">
                              {t.checked_in_at
                                ? new Date(t.checked_in_at).toLocaleString("en-KE", {
                                    timeZone: "Africa/Nairobi",
                                    dateStyle: "medium",
                                    timeStyle: "medium",
                                  })
                                : "Not scanned yet"}
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
            TAB 5: ANTI-ABUSE & IP SECURITY
        Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
        {activeTab === "security" && (
          <div role="tabpanel" className="w-full space-y-4 pt-1">
            <div className="p-5 sm:p-8 rounded-2xl bg-[#0d0d0d] border border-white/10 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                    Salted IP Cluster Monitoring & Fraud Protection
                  </h2>
                  <p className="text-xs text-white/50">
                    Kenyan carrier networks use shared Carrier-Grade NAT Ã¢â‚¬â€ IPs are hashed.
                  </p>
                </div>
              </div>

              <p className="text-xs text-white/50 leading-relaxed max-w-3xl">
                Voter IPs are salted and hashed with a secret key before logging to ensure privacy.
                Instead of blindly blocking IP clusters (which would unfairly block thousands of legitimate
                mobile voters), anomalous voting velocity is flagged here for manual audit.
              </p>

              <div className="space-y-3 pt-2">
                {(suspiciousIps || []).length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 text-center space-y-2">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                    <p className="text-white text-xs font-semibold">Zero Malicious Spikes Detected</p>
                    <p className="text-white/40 text-xs">
                      All voting rates and IP cluster hashes are within standard human thresholds.
                    </p>
                  </div>
                ) : (
                  suspiciousIps.map((c, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs font-mono"
                    >
                      <div>
                        <span className="text-white font-bold">
                          Hash: {c.ip_hash.substring(0, 16)}...
                        </span>
                        <span className="text-white/40 ml-4">
                          {c.voters_count} voters Ã‚Â· {c.votes_count} votes
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Forensic Scripted Vote Purge Tool */}
            <div className="p-5 sm:p-8 rounded-2xl bg-[#0d0d0d] border border-white/10 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 shrink-0">
                    <Vote className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                      Forensic Vote Purge & Script De-registration
                    </h2>
                    <p className="text-xs text-white/50">
                      Scan and void scripted votes with spoofed user agents (Chrome 156/157, iOS 26/27, CriOS) or high-frequency proxy clusters.
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Actions for Audited Nominees */}
              <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 space-y-3">
                <div className="text-xs font-bold text-white/70 uppercase tracking-wider">
                  Quick Nominee Actions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-white">Thunder</div>
                      <div className="text-[11px] text-white/50">Kisauni 1</div>
                    </div>
                    <Button
                      size="sm"
                      disabled={isPurgingVotes}
                      onClick={() =>
                        handlePurgeNomineeVotes(
                          "93393e17-0083-4b5b-8eb8-5d9bc36d2b65",
                          "7d5fcaa5-3954-4a95-8a94-067190da5501",
                          "Thunder (Kisauni 1)"
                        )
                      }
                      className="bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs h-8 px-3 rounded-lg"
                    >
                      {purgingNomineeId === "93393e17-0083-4b5b-8eb8-5d9bc36d2b65" ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                          Purging...
                        </>
                      ) : (
                        "Purge Fake Votes"
                      )}
                    </Button>
                  </div>

                  <div className="p-3.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-white">Thunder</div>
                      <div className="text-[11px] text-white/50">Lighthouse of the Year</div>
                    </div>
                    <Button
                      size="sm"
                      disabled={isPurgingVotes}
                      onClick={() =>
                        handlePurgeNomineeVotes(
                          "7817bce7-585e-423c-bff8-906c5ea023f3",
                          "857ab4d2-ea6b-4678-aa57-bd1ab4fd11f4",
                          "Thunder (Lighthouse of the Year)"
                        )
                      }
                      className="bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs h-8 px-3 rounded-lg"
                    >
                      {purgingNomineeId === "7817bce7-585e-423c-bff8-906c5ea023f3" ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />
                          Purging...
                        </>
                      ) : (
                        "Purge Fake Votes"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â
            TAB 6: AUDIT LOG
        Ã¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢ÂÃ¢â€¢Â */}
        {activeTab === "audit" && (
          <div role="tabpanel" className="w-full space-y-4 pt-1">
            <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#0d0d0d] overflow-x-auto w-full">
              <table className="w-full text-left text-xs font-mono min-w-[400px]">
                <thead className="bg-white/5 border-b border-white/10 text-white/50 uppercase tracking-wider">
                  <tr>
                    <th className="p-3.5">Action</th>
                    <th className="p-3.5">Entity</th>
                    <th className="p-3.5">Date & Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(auditLogs || []).length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-white/40 font-sans">
                        No admin actions recorded yet. All administrative actions are automatically logged here.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((a) => (
                      <tr key={a.id} className="hover:bg-white/[0.02]">
                        <td className="p-3.5 font-bold text-amber-400">{a.action}</td>
                        <td className="p-3.5 text-white">
                          {a.entity_type} {a.entity_id ? `(#${a.entity_id})` : ""}
                        </td>
                        <td className="p-3.5 text-white/40">
                          {new Date(a.created_at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          6. TICKET VIEW & PDF PRINT MODAL
      ───────────────────────────────────────────────────────────── */}
      {viewingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
          {/* Printable Container */}
          <div
            id="admin-ticket-print-area"
            className="w-full max-w-2xl bg-[#0c0c0c] border border-amber-400/30 rounded-3xl p-5 sm:p-8 space-y-6 text-white my-auto shadow-2xl relative max-h-[90vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/10 print:hidden">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/25 text-amber-400 text-[11px] font-bold uppercase tracking-wider mb-2">
                  <Ticket className="w-3.5 h-3.5" />
                  Pass Inventory: {viewingTickets.length} Ticket{viewingTickets.length !== 1 ? "s" : ""}
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">
                  Order {viewingOrder.order_number}
                </h2>
                <p className="text-xs text-white/50 mt-1">
                  Buyer: <strong className="text-white">{viewingOrder.buyer_name}</strong> &middot; {viewingOrder.buyer_email} &middot; {viewingOrder.buyer_phone || "No phone"}
                </p>
              </div>

              {/* Actions Header Bar */}
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  onClick={handlePrintPdf}
                  className="bg-amber-400 hover:bg-amber-300 text-black font-bold h-9 px-3.5 text-xs rounded-xl shadow-lg shadow-amber-400/15"
                >
                  <Printer className="w-3.5 h-3.5 mr-1.5" />
                  Print / Save PDF
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setViewingOrder(null)}
                  className="h-9 w-9 p-0 text-white/60 hover:text-white rounded-xl"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Ticket Cards List */}
            <div className="space-y-6">
              {viewingTickets.length === 0 ? (
                <div className="p-8 text-center text-white/40 text-xs font-sans">
                  No individual tickets found for this order.
                </div>
              ) : (
                viewingTickets.map((t, idx) => {
                  const tierName = viewingOrder.ticket_tiers?.name || "Regular Pass";
                  const qrUrl = viewingQrUrls[t.id];

                  return (
                    <div
                      key={t.id}
                      className="rounded-2xl border border-amber-400/30 bg-gradient-to-b from-[#141414] to-[#0a0a0a] p-5 sm:p-6 space-y-4 print:border-black print:bg-white print:text-black"
                    >
                      {/* Top Gold Strip in Card */}
                      <div className="flex items-center justify-between pb-3 border-b border-white/10 print:border-black/20">
                        <span className="px-3 py-1 rounded-md bg-amber-400 text-black font-black text-[11px] uppercase tracking-wider">
                          {tierName} &bull; Pass #{idx + 1}
                        </span>
                        <span className="text-[11px] font-mono text-white/50 print:text-black/60 uppercase tracking-widest">
                          Coastal Nganya Awards 2026
                        </span>
                      </div>

                      {/* Content: Details on Left, QR on Right */}
                      <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6">
                        <div className="space-y-3 flex-1 text-center sm:text-left">
                          <div>
                            <div className="text-[10px] uppercase font-mono tracking-widest text-white/40 print:text-black/50">
                              Ticket Holder
                            </div>
                            <div className="text-base sm:text-lg font-bold text-white print:text-black">
                              {viewingOrder.buyer_name}
                            </div>
                          </div>

                          <div>
                            <div className="text-[10px] uppercase font-mono tracking-widest text-white/40 print:text-black/50">
                              Ticket Code
                            </div>
                            <div className="text-sm sm:text-base font-mono font-black text-amber-400 print:text-black">
                              {t.ticket_code}
                            </div>
                          </div>

                          <div className="text-xs text-white/70 print:text-black/70 space-y-1 font-mono">
                            <div>
                              <strong className="text-white print:text-black">Date:</strong> Sunday, Dec 6, 2026 &bull; 2:00 PM EAT
                            </div>
                            <div>
                              <strong className="text-white print:text-black">Venue:</strong> Mamba Village, Mombasa
                            </div>
                            <div>
                              <strong className="text-white print:text-black">Order:</strong> {viewingOrder.order_number}
                            </div>
                            <div>
                              <strong className="text-white print:text-black">Status:</strong>{" "}
                              {t.status === "used" || t.checked_in_at
                                ? `USED / EXPIRED (${
                                    t.checked_in_at
                                      ? new Date(t.checked_in_at).toLocaleString("en-KE", {
                                          timeZone: "Africa/Nairobi",
                                          dateStyle: "short",
                                          timeStyle: "short",
                                        })
                                      : "Scanned"
                                  })`
                                : "VALID (Single-use)"}
                            </div>
                          </div>
                        </div>

                        {/* QR Code Container */}
                        <div className="flex flex-col items-center shrink-0 space-y-2">
                          <div className="bg-white p-3 rounded-2xl shadow-xl">
                            {qrUrl ? (
                              <img
                                src={qrUrl}
                                alt={`QR Code for ${t.ticket_code}`}
                                className="w-36 h-36 object-contain rounded-lg"
                              />
                            ) : (
                              <div className="w-36 h-36 flex items-center justify-center">
                                <Loader2 className="w-6 h-6 animate-spin text-black" />
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] font-mono uppercase text-white/40 print:text-black/60 tracking-wider">
                            Scan at Gate
                          </span>

                          {/* Quick Download & Copy Buttons (Hidden in Print) */}
                          <div className="flex items-center gap-1.5 pt-1 print:hidden">
                            {qrUrl && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDownloadQrImage(t.ticket_code, qrUrl)}
                                className="h-7 px-2 text-[10px] font-mono border-white/20 text-white hover:bg-white/10"
                              >
                                <Download className="w-3 h-3 mr-1 text-amber-400" />
                                QR PNG
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                navigator.clipboard.writeText(`https://coastalnganyaawards.com/verify/${encodeURIComponent(t.ticket_code)}`);
                                toast.success("Gate verification link copied!");
                              }}
                              className="h-7 px-2 text-[10px] font-mono text-white/60 hover:text-white"
                            >
                              <Copy className="w-3 h-3 mr-1" />
                              Gate URL
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Bottom Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-white/10 text-xs text-white/40 print:hidden">
              <div>
                Tip: Click <strong>Print / Save PDF</strong> and select &ldquo;Save as PDF&rdquo; in the printer destination to export a printable PDF pass.
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setViewingOrder(null)}
                className="h-8 px-4 border-white/20 text-white"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          7. NOMINEE VOTE ADJUSTMENT & BASELINE RESTORATION MODAL
      ───────────────────────────────────────────────────────────── */}
      {adjustingNominee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-lg bg-[#0d0d0d] border border-amber-400/30 rounded-3xl p-5 sm:p-7 space-y-4 sm:space-y-5 text-white my-auto shadow-2xl relative max-h-[92vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-400/10 border border-amber-400/25 flex items-center justify-center text-amber-400 shrink-0">
                  <Vote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white uppercase tracking-tight">
                    Restore / Adjust Votes
                  </h3>
                  <p className="text-xs text-white/50">
                    {adjustingNominee.category_name}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAdjustingNominee(null)}
                className="text-white/40 hover:text-white p-1 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Target Nominee Banner */}
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-white">{adjustingNominee.name}</div>
                <div className="text-xs text-white/40">{adjustingNominee.subtitle || adjustingNominee.category_group}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-white/40 uppercase font-mono tracking-wider">Current Live Votes</div>
                <div className="text-xl font-mono font-black text-amber-400">{adjustingNominee.count}</div>
              </div>
            </div>

            {/* Adjustment Mode Selector */}
            <div className="space-y-1.5">
              <Label className="text-xs font-mono uppercase text-white/60">Adjustment Mode</Label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustmentMode("set");
                    setTargetVoteCount(adjustingNominee.count);
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                    adjustmentMode === "set"
                      ? "bg-amber-400 text-black shadow-md"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Set Absolute Total
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustmentMode("add");
                    setTargetVoteCount(50);
                  }}
                  className={`py-2 px-3 text-xs font-bold rounded-lg transition-all ${
                    adjustmentMode === "add"
                      ? "bg-amber-400 text-black shadow-md"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Add Baseline Votes (+)
                </button>
              </div>
            </div>

            {/* Input Value */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-mono uppercase text-white/60">
                  {adjustmentMode === "set" ? "New Vote Count Total" : "Votes to Add"}
                </Label>
                {adjustmentMode === "add" && (
                  <span className="text-xs font-mono text-emerald-400">
                    Resulting Total: {Math.max(0, adjustingNominee.count + Number(targetVoteCount || 0))} votes
                  </span>
                )}
              </div>
              <Input
                type="number"
                min="0"
                value={targetVoteCount}
                onChange={(e) => setTargetVoteCount(Math.max(0, parseInt(e.target.value) || 0))}
                className="bg-white/5 border-white/10 text-white font-mono text-lg font-bold h-11 rounded-xl focus-visible:ring-amber-400"
              />

              {/* Quick Increment Buttons */}
              <div className="flex items-center gap-2 pt-0.5">
                {[10, 25, 50, 100].map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => {
                      setTargetVoteCount((prev) => prev + step);
                    }}
                    className="text-xs font-mono px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    +{step}
                  </button>
                ))}
                {adjustmentMode === "set" && (
                  <button
                    type="button"
                    onClick={() => setTargetVoteCount(adjustingNominee.count)}
                    className="text-xs font-mono px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-white/40 hover:text-white hover:bg-white/10 transition-colors ml-auto"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Reason / Audit Note */}
            <div className="space-y-1.5">
              <Label className="text-xs font-mono uppercase text-white/60">
                Reason / Audit Log Note
              </Label>
              <Input
                placeholder="e.g., Restoring Round 1 baseline votes prior to finalist consolidation"
                value={tallyReason}
                onChange={(e) => setTallyReason(e.target.value)}
                className="bg-white/5 border-white/10 text-white text-xs h-10 rounded-xl focus-visible:ring-amber-400"
              />
              <p className="text-[11px] text-white/40">
                Logged to the tamper-evident audit trail with your admin ID and timestamp.
              </p>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-2.5 border-t border-white/10">
              <Button
                variant="ghost"
                onClick={() => setAdjustingNominee(null)}
                disabled={isUpdatingTally}
                className="text-xs text-white/60 hover:text-white h-10 px-4 rounded-xl"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveTallyAdjustment}
                disabled={isUpdatingTally}
                className="bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs h-10 px-5 rounded-xl shadow-lg shadow-amber-400/20"
              >
                {isUpdatingTally ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Updating Tally...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Save & Apply Tally
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

