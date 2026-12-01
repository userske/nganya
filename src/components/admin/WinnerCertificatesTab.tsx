"use client";

import { useState, useMemo, useEffect } from "react";
import QRCode from "qrcode";
import { Award, Printer, Search, X, Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { NomineeTallyItem } from "./AdminDashboardClient";

export interface WinnerCertificateItem {
  nomineeId: string;
  nomineeName: string;
  subtitle: string | null;
  categoryId: string;
  categoryName: string;
  categoryGroup: string;
  rank: 1 | 2 | 3;
  votes: number;
  categoryTotalVotes: number;
  serial: string;
  verifyUrl: string;
}

interface WinnerCertificatesTabProps {
  nomineeTallies: NomineeTallyItem[];
}

const RANK_LABELS: Record<
  1 | 2 | 3,
  { short: string; formal: string; bg: string; text: string; border: string }
> = {
  1: {
    short: "1ST PLACE",
    formal: "OFFICIAL CATEGORY CHAMPION",
    bg: "linear-gradient(135deg, #b45309 0%, #f59e0b 50%, #d97706 100%)",
    text: "#111111",
    border: "#b45309",
  },
  2: {
    short: "2ND PLACE",
    formal: "FIRST RUNNER-UP",
    bg: "linear-gradient(135deg, #64748b 0%, #e2e8f0 50%, #94a3b8 100%)",
    text: "#0f172a",
    border: "#64748b",
  },
  3: {
    short: "3RD PLACE",
    formal: "SECOND RUNNER-UP",
    bg: "linear-gradient(135deg, #78350f 0%, #b45309 50%, #92400e 100%)",
    text: "#ffffff",
    border: "#78350f",
  },
};

function cleanSubtitle(name: string, subtitle: string | null): string | null {
  if (!subtitle) return null;
  const n = name.trim().toLowerCase();
  const s = subtitle.trim().toLowerCase();
  if (!s || n.includes(s)) return null;
  return subtitle.trim();
}

const CORNER_SVG = (
  <svg viewBox="0 0 80 80" className="w-full h-full" fill="none">
    <path d="M4 76V16C4 9.373 9.373 4 16 4H76" stroke="#b45309" strokeWidth="2.5" />
    <path d="M11 76V20C11 15.029 15.029 11 20 11H76" stroke="#d97706" strokeWidth="1" />
    <path d="M4 4L24 24M14 4L24 14M4 14L14 24" stroke="#d97706" strokeWidth="1.2" />
    <circle cx="24" cy="24" r="3" fill="#d97706" />
    <circle cx="10" cy="10" r="2" fill="#92400e" />
  </svg>
);

const GOLD_SEAL_SVG = (
  <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
    <defs>
      <linearGradient id="sealGold" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#92400e" />
        <stop offset="40%" stopColor="#f59e0b" />
        <stop offset="70%" stopColor="#fde68a" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    {/* Ribbons */}
    <path d="M40 82L30 116L48 106L56 118L58 84" fill="#92400e" />
    <path d="M80 82L90 116L72 106L64 118L62 84" fill="#b45309" />
    {/* Scalloped outer ring */}
    <circle cx="60" cy="54" r="38" fill="url(#sealGold)" stroke="#78350f" strokeWidth="2" />
    <circle cx="60" cy="54" r="32" fill="#fffbeb" stroke="#b45309" strokeWidth="1.5" strokeDasharray="3 2" />
    <circle cx="60" cy="54" r="26" fill="url(#sealGold)" />
    <text x="60" y="48" textAnchor="middle" fill="#111111" fontSize="9" fontWeight="900" fontFamily="serif" letterSpacing="1.5">
      OFFICIAL
    </text>
    <text x="60" y="61" textAnchor="middle" fill="#111111" fontSize="13" fontWeight="900" fontFamily="serif">
      2026
    </text>
    <text x="60" y="71" textAnchor="middle" fill="#451a03" fontSize="6.5" fontWeight="800" fontFamily="sans-serif" letterSpacing="1">
      VERIFIED
    </text>
  </svg>
);

export function WinnerCertificatesTab({ nomineeTallies }: WinnerCertificatesTabProps) {
  const [search, setSearch] = useState("");
  const [rankFilter, setRankFilter] = useState<"all" | "1" | "2" | "3">("1");
  const [previewItems, setPreviewItems] = useState<WinnerCertificateItem[] | null>(null);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);

  const siteOrigin =
    typeof window !== "undefined" ? window.location.origin : "https://coastalnganyaawards.com";

  // Build top 1, 2, 3 winners for every contested category (votes > 0)
  const allWinners = useMemo(() => {
    const byCat = new Map<string, NomineeTallyItem[]>();
    for (const item of nomineeTallies) {
      if (!item.is_active) continue;
      const list = byCat.get(item.category_id) || [];
      list.push(item);
      byCat.set(item.category_id, list);
    }

    const winners: WinnerCertificateItem[] = [];
    for (const [, list] of byCat.entries()) {
      const total = list.reduce((sum, n) => sum + (n.count || 0), 0);
      if (total <= 0) continue;

      const sorted = [...list]
        .filter((n) => n.count > 0)
        .sort((a, b) => {
          if (b.count !== a.count) return b.count - a.count;
          return a.name.localeCompare(b.name);
        })
        .slice(0, 3);

      sorted.forEach((nom, idx) => {
        const rank = (idx + 1) as 1 | 2 | 3;
        winners.push({
          nomineeId: nom.id,
          nomineeName: nom.name,
          subtitle: cleanSubtitle(nom.name, nom.subtitle),
          categoryId: nom.category_id,
          categoryName: nom.category_name,
          categoryGroup: nom.category_group,
          rank,
          votes: nom.count,
          categoryTotalVotes: total,
          serial: `CNA-2026-${rank}P-${nom.id.slice(0, 8).toUpperCase()}`,
          verifyUrl: `${siteOrigin}/certificate/${nom.id}`,
        });
      });
    }

    return winners.sort((a, b) => {
      if (a.categoryName !== b.categoryName) return a.categoryName.localeCompare(b.categoryName);
      return a.rank - b.rank;
    });
  }, [nomineeTallies, siteOrigin]);

  const filteredWinners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allWinners.filter((w) => {
      if (rankFilter !== "all" && String(w.rank) !== rankFilter) return false;
      if (!q) return true;
      return (
        w.nomineeName.toLowerCase().includes(q) ||
        w.categoryName.toLowerCase().includes(q) ||
        (w.subtitle || "").toLowerCase().includes(q)
      );
    });
  }, [allWinners, rankFilter, search]);

  // Generate QR data URLs whenever previewItems opens
  useEffect(() => {
    if (!previewItems || previewItems.length === 0) return;
    let active = true;
    setIsGeneratingQr(true);

    (async () => {
      const nextMap: Record<string, string> = {};
      for (const item of previewItems) {
        try {
          nextMap[item.nomineeId] = await QRCode.toDataURL(item.verifyUrl, {
            width: 260,
            margin: 1,
            color: { dark: "#111111", light: "#ffffff" },
            errorCorrectionLevel: "M",
          });
        } catch {
          // ignore
        }
      }
      if (active) {
        setQrMap(nextMap);
        setIsGeneratingQr(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [previewItems]);

  const handlePrintCertificates = () => {
    if (!previewItems || previewItems.length === 0) return;

    const cornerSvgStr = `<svg viewBox="0 0 80 80" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 76V16C4 9.373 9.373 4 16 4H76" stroke="#b45309" stroke-width="2.5"/><path d="M11 76V20C11 15.029 15.029 11 20 11H76" stroke="#d97706" stroke-width="1"/><path d="M4 4L24 24M14 4L24 14M4 14L14 24" stroke="#d97706" stroke-width="1.2"/><circle cx="24" cy="24" r="3" fill="#d97706"/><circle cx="10" cy="10" r="2" fill="#92400e"/></svg>`;
    const sealSvgStr = `<svg viewBox="0 0 120 120" width="76" height="76" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sg" x1="0" y1="0" x2="120" y2="120" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#92400e"/><stop offset="40%" stop-color="#f59e0b"/><stop offset="70%" stop-color="#fde68a"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs><path d="M40 82L30 116L48 106L56 118L58 84" fill="#92400e"/><path d="M80 82L90 116L72 106L64 118L62 84" fill="#b45309"/><circle cx="60" cy="54" r="38" fill="url(#sg)" stroke="#78350f" stroke-width="2"/><circle cx="60" cy="54" r="32" fill="#fffbeb" stroke="#b45309" stroke-width="1.5" stroke-dasharray="3 2"/><circle cx="60" cy="54" r="26" fill="url(#sg)"/><text x="60" y="48" text-anchor="middle" fill="#111111" font-size="9" font-weight="900" font-family="Georgia,serif" letter-spacing="1.5">OFFICIAL</text><text x="60" y="61" text-anchor="middle" fill="#111111" font-size="13" font-weight="900" font-family="Georgia,serif">2026</text><text x="60" y="71" text-anchor="middle" fill="#451a03" font-size="6.5" font-weight="800" font-family="sans-serif" letter-spacing="1">VERIFIED</text></svg>`;

    const certHtmlPages = previewItems
      .map((cert, idx) => {
        const rankInfo = RANK_LABELS[cert.rank];
        const qrSrc = qrMap[cert.nomineeId] || "";
        const isLast = idx === previewItems.length - 1;

        return `
          <div class="cert-sheet${isLast ? "" : " page-break"}">
            <div class="frame-outer"></div>
            <div class="frame-inner"></div>
            <div class="corner tl">${cornerSvgStr}</div>
            <div class="corner tr">${cornerSvgStr}</div>
            <div class="corner bl">${cornerSvgStr}</div>
            <div class="corner br">${cornerSvgStr}</div>
            <div class="watermark">COASTAL NGANYA AWARDS</div>

            <div class="header">
              <div class="brand-kicker">COASTAL NGANYA AWARDS &bull; MOMBASA, KENYA &bull; 2026 EDITION</div>
              <h1>CERTIFICATE OF ACHIEVEMENT</h1>
              <div class="ornament-rule">
                <span class="rule-line"></span>
                <span class="rule-diamond">&#9830;</span>
                <span class="rule-line"></span>
              </div>
            </div>

            <div class="center">
              <div class="presented">THIS OFFICIAL AWARD IS PROUDLY PRESENTED TO</div>
              <div class="winner-name">${cert.nomineeName}</div>
              ${cert.subtitle ? `<div class="winner-sub">${cert.subtitle}</div>` : ""}

              <div class="rank-pill" style="background:${rankInfo.bg};color:${rankInfo.text};border-color:${rankInfo.border};">
                ${rankInfo.short} &nbsp;&bull;&nbsp; ${rankInfo.formal}
              </div>

              <div class="recognition">For outstanding excellence &amp; public recognition in the category of</div>
              <div class="category-name">${cert.categoryName}</div>
              <div class="meta-line">
                Edition Year: <strong>2026</strong> &nbsp;&middot;&nbsp; Verified Tally: <strong>${cert.votes.toLocaleString()} Votes</strong>
              </div>
            </div>

            <div class="footer">
              <div class="sig-block">
                <div class="sig-script">Coastal Nganya Committee</div>
                <div class="sig-line"></div>
                <div class="sig-label">ORGANIZING BOARD &bull; MOMBASA</div>
              </div>

              <div class="seal-center">
                ${sealSvgStr}
                <div class="serial-meta">
                  <div>Mamba Village &bull; Dec 6, 2026</div>
                  <div class="serial-id">${cert.serial}</div>
                </div>
              </div>

              <div class="qr-block">
                <div class="qr-text">
                  <div class="qr-title">SCAN TO VERIFY</div>
                  <div class="qr-sub">Category, Position &amp; 2026 Record</div>
                </div>
                <div class="qr-box">
                  ${qrSrc ? `<img src="${qrSrc}" alt="QR" />` : ""}
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    const fullHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Coastal Nganya Awards 2026 — Winner Certificates</title>
  <style>
    @page { size: A4 landscape; margin: 0; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
    }
    .cert-sheet {
      position: relative;
      width: 297mm;
      height: 210mm;
      background: #ffffff;
      background-image: radial-gradient(circle at 50% 45%, #fffdf7 0%, #ffffff 70%);
      color: #111111;
      padding: 17mm 22mm 14mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    .page-break { page-break-after: always; break-after: page; }
    .frame-outer {
      position: absolute;
      inset: 7mm;
      border: 2.5px solid #b45309;
      pointer-events: none;
    }
    .frame-inner {
      position: absolute;
      inset: 9.5mm;
      border: 1px solid #e5b84b;
      pointer-events: none;
    }
    .corner {
      position: absolute;
      width: 18mm;
      height: 18mm;
      pointer-events: none;
    }
    .tl { top: 7mm; left: 7mm; }
    .tr { top: 7mm; right: 7mm; transform: rotate(90deg); }
    .bl { bottom: 7mm; left: 7mm; transform: rotate(-90deg); }
    .br { bottom: 7mm; right: 7mm; transform: rotate(180deg); }
    .watermark {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: Georgia, serif;
      font-size: 46px;
      font-weight: 900;
      letter-spacing: 0.16em;
      color: rgba(180, 83, 9, 0.04);
      transform: rotate(-16deg);
      pointer-events: none;
      white-space: nowrap;
    }
    .header { position: relative; z-index: 2; text-align: center; padding-top: 2mm; }
    .brand-kicker {
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.28em;
      color: #92400e;
      margin-bottom: 6px;
    }
    .header h1 {
      margin: 0;
      font-family: Georgia, "Times New Roman", serif;
      font-size: 34px;
      font-weight: 700;
      letter-spacing: 0.12em;
      color: #111111;
    }
    .ornament-rule {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      margin-top: 8px;
    }
    .rule-line {
      width: 90px;
      height: 1.5px;
      background: linear-gradient(90deg, transparent, #b45309, transparent);
    }
    .rule-diamond { color: #b45309; font-size: 12px; }
    .center {
      position: relative;
      z-index: 2;
      text-align: center;
      margin: auto 0;
    }
    .presented {
      font-size: 10.5px;
      letter-spacing: 0.24em;
      color: #525252;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .winner-name {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 42px;
      font-weight: 700;
      color: #92400e;
      text-transform: uppercase;
      letter-spacing: 0.02em;
      line-height: 1.08;
    }
    .winner-sub {
      font-size: 12px;
      font-family: monospace;
      color: #525252;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      margin-top: 4px;
    }
    .rank-pill {
      display: inline-block;
      margin: 12px 0 12px;
      padding: 7px 24px;
      border-radius: 999px;
      border: 1.5px solid;
      font-size: 11.5px;
      font-weight: 900;
      letter-spacing: 0.14em;
      box-shadow: 0 2px 6px rgba(0,0,0,0.08);
    }
    .recognition {
      font-size: 12.5px;
      color: #525252;
      font-style: italic;
      font-family: Georgia, serif;
      margin-bottom: 4px;
    }
    .category-name {
      font-size: 24px;
      font-weight: 900;
      color: #111111;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .meta-line {
      font-size: 11.5px;
      color: #525252;
      margin-top: 6px;
    }
    .meta-line strong { color: #92400e; }
    .footer {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      border-top: 1px solid #e5e5e5;
      padding-top: 8px;
    }
    .sig-block { width: 200px; }
    .sig-script {
      font-family: Georgia, "Brush Script MT", serif;
      font-style: italic;
      font-size: 18px;
      color: #92400e;
      margin-bottom: 3px;
    }
    .sig-line { width: 185px; height: 1px; background: #404040; margin-bottom: 4px; }
    .sig-label { font-size: 9px; font-family: monospace; letter-spacing: 0.1em; color: #525252; }
    .seal-center {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      margin-bottom: -2px;
    }
    .serial-meta {
      text-align: center;
      font-size: 9.5px;
      font-family: monospace;
      color: #525252;
      line-height: 1.35;
    }
    .serial-id { font-weight: 700; color: #111111; }
    .qr-block {
      width: 220px;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
    }
    .qr-text { text-align: right; }
    .qr-title { font-size: 9.5px; font-weight: 800; color: #92400e; letter-spacing: 0.08em; }
    .qr-sub { font-size: 8.5px; font-family: monospace; color: #525252; }
    .qr-box {
      border: 1.5px solid #d97706;
      padding: 4px;
      border-radius: 6px;
      background: #ffffff;
    }
    .qr-box img { display: block; width: 66px; height: 66px; }
  </style>
</head>
<body>${certHtmlPages}</body>
</html>`;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      document.body.removeChild(iframe);
      return;
    }
    doc.open();
    doc.write(fullHtml);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 250);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 rounded-2xl border border-amber-400/25 bg-[#0d0d0d] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[11px] font-bold uppercase tracking-wider mb-2">
            <Award className="w-3.5 h-3.5" />
            Official 2026 Winner Certificates
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight">
            Printable PDF Certificates with QR Verification
          </h2>
          <p className="text-xs text-white/50 mt-1 max-w-2xl">
            Every certificate includes a scannable QR code linking to the winner&apos;s verified{" "}
            <span className="text-amber-300 font-mono">/certificate/[id]</span> record showing their
            category, position won (1st, 2nd, 3rd), and participation year (2026).
          </p>
        </div>

        <Button
          onClick={() => setPreviewItems(filteredWinners)}
          disabled={filteredWinners.length === 0}
          className="bg-amber-400 hover:bg-amber-300 text-black font-bold h-11 px-5 rounded-xl text-xs shrink-0 shadow-lg shadow-amber-400/15"
        >
          <Printer className="w-4 h-4 mr-2" />
          Print / Save All Filtered as PDF ({filteredWinners.length})
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Search winner, fleet, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10 bg-white/5 border-white/10 text-white text-xs rounded-xl"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-white/5 border border-white/10 p-1 rounded-xl text-xs flex-wrap">
          {[
            { id: "1", label: "1st Place Champions" },
            { id: "2", label: "2nd Place" },
            { id: "3", label: "3rd Place" },
            { id: "all", label: `All Podium (${allWinners.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRankFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                rankFilter === tab.id
                  ? "bg-amber-400 text-black font-bold"
                  : "text-white/60 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Winners Table */}
      <div className="rounded-2xl border border-white/10 overflow-hidden bg-[#0d0d0d] overflow-x-auto">
        <table className="w-full text-left text-xs font-mono min-w-[780px]">
          <thead className="bg-white/5 border-b border-white/10 text-white/50 uppercase tracking-wider">
            <tr>
              <th className="p-3.5">Position</th>
              <th className="p-3.5">Winner</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Votes</th>
              <th className="p-3.5">Serial</th>
              <th className="p-3.5 text-right">Certificate PDF</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredWinners.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-white/40 font-sans">
                  No winners match your filter.
                </td>
              </tr>
            ) : (
              filteredWinners.map((w) => (
                <tr key={w.nomineeId} className="hover:bg-white/[0.02]">
                  <td className="p-3.5">
                    <Badge
                      className={`text-[10px] font-black uppercase ${
                        w.rank === 1
                          ? "bg-amber-400 text-black"
                          : w.rank === 2
                          ? "bg-slate-300 text-black"
                          : "bg-amber-700 text-white"
                      }`}
                    >
                      {RANK_LABELS[w.rank].short}
                    </Badge>
                  </td>
                  <td className="p-3.5 font-sans">
                    <div className="font-bold text-white">{w.nomineeName}</div>
                    {w.subtitle && (
                      <div className="text-[11px] text-white/40 font-mono">{w.subtitle}</div>
                    )}
                  </td>
                  <td className="p-3.5 text-white/80 font-sans">{w.categoryName}</td>
                  <td className="p-3.5 text-amber-400 font-bold">{w.votes.toLocaleString()}</td>
                  <td className="p-3.5 text-white/40 text-[11px]">{w.serial}</td>
                  <td className="p-3.5 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewItems([w])}
                      className="h-8 px-3 text-[11px] font-sans border-amber-400/40 text-amber-300 hover:bg-amber-400 hover:text-black font-bold rounded-lg"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1.5" />
                      Preview / PDF
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Print / PDF Preview Modal */}
      {previewItems && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md overflow-y-auto p-4 sm:p-8">
          {/* Modal Toolbar */}
          <div className="max-w-5xl mx-auto mb-6 flex items-center justify-between gap-4 bg-[#111] border border-white/15 rounded-2xl p-4">
            <div>
              <div className="text-sm font-bold text-white">
                Certificate Preview ({previewItems.length}{" "}
                {previewItems.length === 1 ? "Certificate" : "Certificates"})
              </div>
              <div className="text-xs text-white/50">
                Click &ldquo;Download / Print PDF&rdquo; and choose <strong>Save as PDF</strong> (Landscape, Background graphics enabled).
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                onClick={handlePrintCertificates}
                disabled={isGeneratingQr}
                className="bg-amber-400 hover:bg-amber-300 text-black font-bold h-10 px-4 text-xs rounded-xl"
              >
                {isGeneratingQr ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Preparing QR...
                  </>
                ) : (
                  <>
                    <Printer className="w-4 h-4 mr-2" />
                    Download / Print PDF
                  </>
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPreviewItems(null)}
                className="text-white/60 hover:text-white rounded-xl"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Printable Certificate Sheets (White & Gold Luxury Preview) */}
          <div id="certificate-print-root" className="max-w-5xl mx-auto space-y-8">
            {previewItems.map((cert) => {
              const rankInfo = RANK_LABELS[cert.rank];
              const qrSrc = qrMap[cert.nomineeId];

              return (
                <div
                  key={cert.nomineeId}
                  className="relative w-full aspect-[297/210] bg-white text-neutral-900 p-8 sm:p-12 flex flex-col justify-between overflow-hidden shadow-2xl"
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 50% 45%, #fffdf7 0%, #ffffff 70%)",
                  }}
                >
                  {/* Outer & Inner Ornamental Gold Borders */}
                  <div className="absolute inset-4 sm:inset-5 border-[2.5px] border-amber-700 pointer-events-none" />
                  <div className="absolute inset-6 sm:inset-7 border border-amber-400 pointer-events-none" />

                  {/* Corner Filigree SVG */}
                  <div className="absolute top-4 left-4 sm:top-5 sm:left-5 w-12 h-12 sm:w-16 sm:h-16 pointer-events-none">
                    {CORNER_SVG}
                  </div>
                  <div className="absolute top-4 right-4 sm:top-5 sm:right-5 w-12 h-12 sm:w-16 sm:h-16 rotate-90 pointer-events-none">
                    {CORNER_SVG}
                  </div>
                  <div className="absolute bottom-4 left-4 sm:bottom-5 sm:left-5 w-12 h-12 sm:w-16 sm:h-16 -rotate-90 pointer-events-none">
                    {CORNER_SVG}
                  </div>
                  <div className="absolute bottom-4 right-4 sm:bottom-5 sm:right-5 w-12 h-12 sm:w-16 sm:h-16 rotate-180 pointer-events-none">
                    {CORNER_SVG}
                  </div>

                  {/* Subtle Background Watermark */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden">
                    <span className="font-serif text-3xl sm:text-5xl font-black tracking-[0.18em] text-amber-800/[0.04] -rotate-12 whitespace-nowrap">
                      COASTAL NGANYA AWARDS
                    </span>
                  </div>

                  {/* Top Header */}
                  <div className="relative z-10 text-center pt-2">
                    <div className="text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.28em] text-amber-800 mb-2">
                      Coastal Nganya Awards &bull; Mombasa, Kenya &bull; 2026 Edition
                    </div>
                    <h1 className="font-serif text-2xl sm:text-4xl font-bold uppercase tracking-[0.12em] text-neutral-900">
                      Certificate of Achievement
                    </h1>
                    <div className="flex items-center justify-center gap-3 mt-2.5">
                      <span className="w-20 h-px bg-gradient-to-r from-transparent to-amber-700" />
                      <span className="text-amber-700 text-xs">&#9830;</span>
                      <span className="w-20 h-px bg-gradient-to-l from-transparent to-amber-700" />
                    </div>
                  </div>

                  {/* Center Winner & Category */}
                  <div className="relative z-10 text-center space-y-2.5 sm:space-y-3 my-auto py-2">
                    <p className="text-[10px] sm:text-xs uppercase tracking-[0.24em] text-neutral-600 font-bold">
                      This Official Award Is Proudly Presented To
                    </p>

                    <div>
                      <div className="font-serif text-3xl sm:text-5xl font-bold uppercase tracking-wide text-amber-800 leading-tight">
                        {cert.nomineeName}
                      </div>
                      {cert.subtitle && (
                        <div className="text-xs sm:text-sm font-mono uppercase tracking-[0.18em] text-neutral-600 mt-1">
                          {cert.subtitle}
                        </div>
                      )}
                    </div>

                    <div>
                      <span
                        className="inline-block px-6 py-1.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-[0.14em] border shadow-sm"
                        style={{
                          background: rankInfo.bg,
                          color: rankInfo.text,
                          borderColor: rankInfo.border,
                        }}
                      >
                        {rankInfo.short} &bull; {rankInfo.formal}
                      </span>
                    </div>

                    <div className="max-w-2xl mx-auto space-y-1 pt-1">
                      <p className="font-serif italic text-xs sm:text-sm text-neutral-600">
                        For outstanding excellence &amp; public recognition in the category of
                      </p>
                      <div className="text-lg sm:text-2xl font-black uppercase tracking-wider text-neutral-900">
                        {cert.categoryName}
                      </div>
                      <p className="text-[11px] sm:text-xs text-neutral-600 pt-0.5">
                        Edition Year: <strong className="text-amber-800">2026</strong> &middot; Verified Tally:{" "}
                        <strong className="text-amber-800">{cert.votes.toLocaleString()} Votes</strong>
                      </p>
                    </div>
                  </div>

                  {/* Bottom Footer: Signature + Gold Seal + QR Code */}
                  <div className="relative z-10 flex items-end justify-between gap-4 px-2 pb-1 pt-2 border-t border-neutral-200">
                    {/* Organizer Signature */}
                    <div className="text-left space-y-1 w-48 sm:w-56">
                      <div className="font-serif italic text-base sm:text-lg text-amber-800">
                        Coastal Nganya Committee
                      </div>
                      <div className="w-40 sm:w-48 h-px bg-neutral-700" />
                      <div className="text-[9px] font-mono uppercase tracking-wider text-neutral-600">
                        Organizing Board &bull; Mombasa
                      </div>
                    </div>

                    {/* Center Gold Seal & Serial */}
                    <div className="flex flex-col items-center shrink-0">
                      <div className="w-14 h-14 sm:w-20 sm:h-20">{GOLD_SEAL_SVG}</div>
                      <div className="text-center text-[9px] font-mono text-neutral-600 leading-tight mt-0.5">
                        <div>Mamba Village &bull; Dec 6, 2026</div>
                        <div className="text-neutral-900 font-bold">{cert.serial}</div>
                      </div>
                    </div>

                    {/* Scannable QR Code */}
                    <div className="flex items-center justify-end gap-2.5 w-48 sm:w-56 shrink-0">
                      <div className="text-right hidden sm:block">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                          Scan to Verify
                        </div>
                        <div className="text-[9px] font-mono text-neutral-600">
                          Category, Position &amp; 2026
                        </div>
                      </div>
                      <div className="bg-white border-2 border-amber-600 p-1 rounded-lg shadow-sm">
                        {qrSrc ? (
                          <img
                            src={qrSrc}
                            alt={`Verify ${cert.nomineeName}`}
                            className="w-14 h-14 sm:w-16 sm:h-16 block"
                          />
                        ) : (
                          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-neutral-200" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
