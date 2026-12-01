"use client";

import { useState, useMemo, useEffect } from "react";
import QRCode from "qrcode";
import { Award, Printer, Search, Trophy, X, Eye, Loader2 } from "lucide-react";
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

const RANK_LABELS: Record<1 | 2 | 3, { short: string; formal: string; accent: string }> = {
  1: { short: "1ST PLACE", formal: "OFFICIAL CATEGORY CHAMPION", accent: "#f59e0b" },
  2: { short: "2ND PLACE", formal: "FIRST RUNNER-UP", accent: "#cbd5e1" },
  3: { short: "3RD PLACE", formal: "SECOND RUNNER-UP", accent: "#d97706" },
};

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
          subtitle: nom.subtitle,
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
            width: 240,
            margin: 1,
            color: { dark: "#000000", light: "#ffffff" },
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

    const certHtmlPages = previewItems
      .map((cert, idx) => {
        const rankInfo = RANK_LABELS[cert.rank];
        const qrSrc = qrMap[cert.nomineeId] || "";
        const isLast = idx === previewItems.length - 1;
        const badgeBg =
          cert.rank === 1 ? "#f59e0b" : cert.rank === 2 ? "#e2e8f0" : "#b45309";
        const badgeText = cert.rank === 3 ? "#ffffff" : "#000000";

        return `
          <div class="cert-sheet${isLast ? "" : " page-break"}">
            <div class="border-outer"></div>
            <div class="border-inner"></div>
            <div class="corner tl"></div>
            <div class="corner tr"></div>
            <div class="corner bl"></div>
            <div class="corner br"></div>

            <div class="header">
              <div class="pill">COASTAL NGANYA AWARDS &bull; 2026 EDITION</div>
              <h1>CERTIFICATE OF ACHIEVEMENT</h1>
              <div class="divider"></div>
            </div>

            <div class="center">
              <div class="presented">THIS OFFICIAL HONOR IS PROUDLY PRESENTED TO</div>
              <div class="winner-name">${cert.nomineeName}</div>
              ${cert.subtitle ? `<div class="winner-sub">${cert.subtitle}</div>` : ""}
              <div class="rank-badge" style="background:${badgeBg};color:${badgeText};">
                ${rankInfo.short} &bull; ${rankInfo.formal}
              </div>
              <div class="recognition">In recognition of outstanding excellence in the category of</div>
              <div class="category-name">${cert.categoryName}</div>
              <div class="meta-line">Year Participated: 2026 &bull; ${cert.votes.toLocaleString()} Verified Public Votes</div>
            </div>

            <div class="footer">
              <div class="sig-block">
                <div class="sig-script">Coastal Nganya Awards Committee</div>
                <div class="sig-line"></div>
                <div class="sig-label">OFFICIAL ORGANIZING BOARD &bull; MOMBASA</div>
              </div>

              <div class="serial-block">
                <div>Mamba Village, Mombasa &bull; December 6, 2026</div>
                <div class="serial-id">ID: ${cert.serial}</div>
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
    @page {
      size: A4 landscape;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .cert-sheet {
      position: relative;
      width: 297mm;
      height: 210mm;
      background: #ffffff;
      color: #111111;
      padding: 18mm 20mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    .page-break {
      page-break-after: always;
      break-after: page;
    }
    .border-outer {
      position: absolute;
      inset: 8mm;
      border: 2.5px solid #d97706;
      pointer-events: none;
    }
    .border-inner {
      position: absolute;
      inset: 11mm;
      border: 1px solid #fbbf24;
      pointer-events: none;
    }
    .corner {
      position: absolute;
      width: 10mm;
      height: 10mm;
      pointer-events: none;
    }
    .tl { top: 8mm; left: 8mm; border-top: 4px solid #b45309; border-left: 4px solid #b45309; }
    .tr { top: 8mm; right: 8mm; border-top: 4px solid #b45309; border-right: 4px solid #b45309; }
    .bl { bottom: 8mm; left: 8mm; border-bottom: 4px solid #b45309; border-left: 4px solid #b45309; }
    .br { bottom: 8mm; right: 8mm; border-bottom: 4px solid #b45309; border-right: 4px solid #b45309; }
    .header { text-align: center; padding-top: 2mm; }
    .pill {
      display: inline-block;
      padding: 4px 16px;
      border-radius: 999px;
      background: #fef3c7;
      border: 1px solid #f59e0b;
      color: #92400e;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.22em;
      margin-bottom: 8px;
    }
    .header h1 {
      margin: 0;
      font-size: 32px;
      font-weight: 900;
      letter-spacing: 0.14em;
      color: #111111;
    }
    .divider {
      width: 120px;
      height: 2px;
      background: linear-gradient(90deg, transparent, #d97706, transparent);
      margin: 10px auto 0;
    }
    .center {
      text-align: center;
      margin: auto 0;
      padding: 6px 0;
    }
    .presented {
      font-size: 11px;
      letter-spacing: 0.22em;
      color: #525252;
      font-weight: 600;
      margin-bottom: 10px;
    }
    .winner-name {
      font-size: 44px;
      font-weight: 900;
      color: #b45309;
      text-transform: uppercase;
      letter-spacing: -0.01em;
      line-height: 1.05;
    }
    .winner-sub {
      font-size: 13px;
      font-family: monospace;
      color: #525252;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      margin-top: 4px;
    }
    .rank-badge {
      display: inline-block;
      margin: 14px 0 12px;
      padding: 6px 20px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 900;
      letter-spacing: 0.12em;
    }
    .recognition {
      font-size: 13px;
      color: #525252;
      margin-bottom: 4px;
    }
    .category-name {
      font-size: 24px;
      font-weight: 800;
      color: #111111;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .meta-line {
      font-size: 12px;
      font-family: monospace;
      color: #92400e;
      font-weight: 700;
      margin-top: 6px;
    }
    .footer {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      border-top: 1px solid #e5e5e5;
      padding-top: 10px;
    }
    .sig-script {
      font-family: Georgia, serif;
      font-style: italic;
      font-size: 17px;
      color: #b45309;
      margin-bottom: 4px;
    }
    .sig-line {
      width: 180px;
      height: 1px;
      background: #737373;
      margin-bottom: 4px;
    }
    .sig-label {
      font-size: 9px;
      font-family: monospace;
      letter-spacing: 0.1em;
      color: #525252;
    }
    .serial-block {
      text-align: center;
      font-size: 10px;
      font-family: monospace;
      color: #525252;
      line-height: 1.5;
    }
    .serial-id {
      font-weight: 700;
      color: #111111;
    }
    .qr-block {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .qr-text { text-align: right; }
    .qr-title {
      font-size: 10px;
      font-weight: 800;
      color: #b45309;
      letter-spacing: 0.08em;
    }
    .qr-sub {
      font-size: 9px;
      font-family: monospace;
      color: #525252;
    }
    .qr-box {
      border: 1px solid #d4d4d4;
      padding: 4px;
      border-radius: 6px;
      background: #ffffff;
    }
    .qr-box img {
      display: block;
      width: 68px;
      height: 68px;
    }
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
          <div className="max-w-5xl mx-auto mb-6 flex items-center justify-between gap-4 bg-[#111] border border-white/15 rounded-2xl p-4 print:hidden">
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

          {/* Printable Certificate Sheets (White Background Preview) */}
          <div id="certificate-print-root" className="max-w-5xl mx-auto space-y-8">
            {previewItems.map((cert) => {
              const rankInfo = RANK_LABELS[cert.rank];
              const qrSrc = qrMap[cert.nomineeId];

              return (
                <div
                  key={cert.nomineeId}
                  className="relative w-full aspect-[297/210] bg-white text-neutral-900 p-6 sm:p-10 flex flex-col justify-between overflow-hidden shadow-2xl border border-amber-500/40"
                >
                  {/* Outer & Inner Ornamental Gold Borders */}
                  <div className="absolute inset-4 border-2 border-amber-600 pointer-events-none" />
                  <div className="absolute inset-6 border border-amber-400/70 pointer-events-none" />

                  {/* Corner Accents */}
                  <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-amber-700 pointer-events-none" />
                  <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-amber-700 pointer-events-none" />
                  <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-amber-700 pointer-events-none" />
                  <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-amber-700 pointer-events-none" />

                  {/* Top Header */}
                  <div className="relative z-10 text-center pt-3">
                    <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-100 border border-amber-500 text-amber-900 text-[10px] sm:text-xs font-bold uppercase tracking-[0.25em] mb-3">
                      <Trophy className="w-3.5 h-3.5 text-amber-700" />
                      Coastal Nganya Awards &bull; 2026 Edition
                    </div>
                    <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-[0.14em] text-neutral-900">
                      Certificate of Achievement
                    </h1>
                    <div className="w-32 h-0.5 bg-gradient-to-r from-transparent via-amber-600 to-transparent mx-auto mt-3" />
                  </div>

                  {/* Center Winner & Category */}
                  <div className="relative z-10 text-center space-y-3 sm:space-y-4 my-auto py-2">
                    <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-neutral-600 font-semibold">
                      This Official Honor Is Proudly Presented To
                    </p>

                    <div>
                      <div className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-amber-700 leading-none">
                        {cert.nomineeName}
                      </div>
                      {cert.subtitle && (
                        <div className="text-xs sm:text-sm font-mono uppercase tracking-[0.18em] text-neutral-600 mt-1.5">
                          {cert.subtitle}
                        </div>
                      )}
                    </div>

                    <div
                      className={`inline-flex items-center gap-2 px-5 py-1.5 rounded-full text-xs sm:text-sm font-black uppercase tracking-widest shadow-sm ${
                        cert.rank === 1
                          ? "bg-amber-400 text-black"
                          : cert.rank === 2
                          ? "bg-slate-200 text-black"
                          : "bg-amber-700 text-white"
                      }`}
                    >
                      {rankInfo.short} &bull; {rankInfo.formal}
                    </div>

                    <div className="max-w-2xl mx-auto space-y-1">
                      <p className="text-xs sm:text-sm text-neutral-600">
                        In recognition of outstanding excellence in the category of
                      </p>
                      <div className="text-lg sm:text-2xl font-extrabold uppercase tracking-wide text-neutral-900">
                        {cert.categoryName}
                      </div>
                      <p className="text-[11px] sm:text-xs font-mono text-amber-800 font-bold">
                        Year Participated: 2026 &bull; {cert.votes.toLocaleString()} Verified Public Votes
                      </p>
                    </div>
                  </div>

                  {/* Bottom Footer: Signature + Event Details + QR Code */}
                  <div className="relative z-10 flex items-end justify-between gap-6 px-4 pb-2 pt-2 border-t border-neutral-200">
                    {/* Organizer Signature */}
                    <div className="text-left space-y-1">
                      <div className="font-serif italic text-lg sm:text-xl text-amber-700">
                        Coastal Nganya Awards Committee
                      </div>
                      <div className="w-44 h-px bg-neutral-400" />
                      <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-600">
                        Official Organizing Board &bull; Mombasa
                      </div>
                    </div>

                    {/* Center Serial & Venue */}
                    <div className="hidden sm:block text-center text-[10px] font-mono text-neutral-600 space-y-0.5">
                      <div>Mamba Village, Mombasa &bull; December 6, 2026</div>
                      <div className="text-neutral-900 font-bold">ID: {cert.serial}</div>
                    </div>

                    {/* Scannable QR Code */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right hidden sm:block">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                          Scan to Verify
                        </div>
                        <div className="text-[9px] font-mono text-neutral-600">
                          Category, Position &amp; 2026 Record
                        </div>
                      </div>
                      <div className="bg-white border border-neutral-300 p-1.5 rounded-lg shadow-sm">
                        {qrSrc ? (
                          <img
                            src={qrSrc}
                            alt={`Verify ${cert.nomineeName}`}
                            className="w-16 h-16 sm:w-20 sm:h-20 block"
                          />
                        ) : (
                          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-neutral-200" />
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
