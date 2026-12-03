"use client";

import { useState, useMemo, useEffect } from "react";
import QRCode from "qrcode";
import { Award, Printer, Search, X, Eye, Loader2, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { downloadCertificatesPdf } from "@/lib/certificates/pdf-export";
import { SPECIAL_HONOREES } from "@/lib/certificates/special-honorees";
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
  isSpecial?: boolean;
  customRankShort?: string;
  customRankFormal?: string;
}

interface WinnerCertificatesTabProps {
  nomineeTallies: NomineeTallyItem[];
}

const RANK_LABELS: Record<
  1 | 2 | 3,
  { short: string; formal: string; accent: string; darkAccent: string }
> = {
  1: {
    short: "1ST PLACE",
    formal: "OFFICIAL CATEGORY CHAMPION",
    accent: "#b8860b",
    darkAccent: "#7c5806",
  },
  2: {
    short: "2ND PLACE",
    formal: "FIRST RUNNER-UP",
    accent: "#64748b",
    darkAccent: "#334155",
  },
  3: {
    short: "3RD PLACE",
    formal: "SECOND RUNNER-UP",
    accent: "#9a4a1a",
    darkAccent: "#6b310e",
  },
};

function cleanSubtitle(name: string, subtitle: string | null): string | null {
  if (!subtitle) return null;
  const n = name.trim().toLowerCase();
  const s = subtitle.trim().toLowerCase();
  if (!s || n.includes(s)) return null;
  return subtitle.trim();
}

const CREST_SVG = `<svg viewBox="0 0 140 52" width="120" height="44" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M10 38C25 38 35 28 45 18M130 38C115 38 105 28 95 18" stroke="#b8860b" stroke-width="1.3" stroke-linecap="round"/>
  <path d="M22 42C34 40 42 33 48 25M118 42C106 40 98 33 92 25" stroke="#d4af37" stroke-width="1" stroke-linecap="round"/>
  <circle cx="70" cy="24" r="18" stroke="#b8860b" stroke-width="1.5" fill="#fffdf7"/>
  <circle cx="70" cy="24" r="14.5" stroke="#d4af37" stroke-width="0.8" stroke-dasharray="2 2"/>
  <path d="M70 11L73.2 19.5L82 19.8L75 25.2L77.4 33.8L70 28.8L62.6 33.8L65 25.2L58 19.8L66.8 19.5L70 11Z" fill="#b8860b"/>
  <path d="M4 26H46M94 26H136" stroke="#d4af37" stroke-width="0.9"/>
</svg>`;

const CORNER_ORNAMENT_SVG = `<svg viewBox="0 0 90 90" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M2 88V18C2 9.163 9.163 2 18 2H88" stroke="#18181b" stroke-width="2.5"/>
  <path d="M9 88V22C9 14.82 14.82 9 22 9H88" stroke="#b8860b" stroke-width="1.5"/>
  <path d="M15 88V26C15 19.925 19.925 15 26 15H88" stroke="#d4af37" stroke-width="0.8"/>
  <path d="M2 2L28 28" stroke="#b8860b" stroke-width="1.2"/>
  <path d="M16 2L28 14L14 28L2 16Z" fill="#fffdf7" stroke="#b8860b" stroke-width="1.1"/>
  <circle cx="15" cy="15" r="3" fill="#b8860b"/>
</svg>`;

const LAUREL_SEAL_SVG = `<svg viewBox="0 0 140 140" width="92" height="92" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="goldFoil" x1="0" y1="0" x2="140" y2="140" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#8a6116"/>
      <stop offset="30%" stop-color="#f3d27a"/>
      <stop offset="55%" stop-color="#b8860b"/>
      <stop offset="80%" stop-color="#fbe6a2"/>
      <stop offset="100%" stop-color="#7c5806"/>
    </linearGradient>
  </defs>
  <path d="M48 96L36 134L56 122L66 136L68 98" fill="#18181b"/>
  <path d="M92 96L104 134L84 122L74 136L72 98" fill="#27272a"/>
  <path d="M51 96L42 128L56 119L63 130L66 98" fill="#b8860b" opacity="0.85"/>
  <path d="M89 96L98 128L84 119L77 130L74 98" fill="#d4af37" opacity="0.85"/>
  <circle cx="70" cy="60" r="44" fill="url(#goldFoil)" stroke="#7c5806" stroke-width="1.5"/>
  <circle cx="70" cy="60" r="38" fill="#fffdf7" stroke="#8a6116" stroke-width="1"/>
  <circle cx="70" cy="60" r="34" fill="url(#goldFoil)"/>
  <circle cx="70" cy="60" r="29" fill="none" stroke="#fffdf7" stroke-width="0.9" stroke-dasharray="2.5 2"/>
  <text x="70" y="49" text-anchor="middle" fill="#18181b" font-size="8" font-weight="800" font-family="Montserrat, sans-serif" letter-spacing="2">OFFICIAL</text>
  <text x="70" y="66" text-anchor="middle" fill="#18181b" font-size="16" font-weight="900" font-family="Cinzel, Georgia, serif">2026</text>
  <text x="70" y="78" text-anchor="middle" fill="#451a03" font-size="6.5" font-weight="800" font-family="Montserrat, sans-serif" letter-spacing="1.6">MOMBASA</text>
</svg>`;

export function WinnerCertificatesTab({ nomineeTallies }: WinnerCertificatesTabProps) {
  const [search, setSearch] = useState("");
  const [rankFilter, setRankFilter] = useState<"all" | "1" | "2" | "3" | "special">("1");
  const [previewItems, setPreviewItems] = useState<WinnerCertificateItem[] | null>(null);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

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

    for (const sp of SPECIAL_HONOREES) {
      winners.push({
        nomineeId: sp.id,
        nomineeName: sp.nomineeName,
        subtitle: null,
        categoryId: "special-awards",
        categoryName: sp.categoryName,
        categoryGroup: "Special Categories",
        rank: 1,
        votes: 0,
        categoryTotalVotes: 0,
        serial: sp.serial,
        verifyUrl: `${siteOrigin}/certificate/${sp.id}`,
        isSpecial: true,
        customRankShort: sp.rankShort,
        customRankFormal: sp.rankFormal,
      });
    }

    return winners.sort((a, b) => {
      if (Boolean(a.isSpecial) !== Boolean(b.isSpecial)) return a.isSpecial ? 1 : -1;
      if (a.categoryName !== b.categoryName) return a.categoryName.localeCompare(b.categoryName);
      return a.rank - b.rank;
    });
  }, [nomineeTallies, siteOrigin]);

  const filteredWinners = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allWinners.filter((w) => {
      if (rankFilter === "special" && !w.isSpecial) return false;
      if (rankFilter !== "all" && rankFilter !== "special") {
        if (w.isSpecial || String(w.rank) !== rankFilter) return false;
      }
      if (!q) return true;
      return (
        w.nomineeName.toLowerCase().includes(q) ||
        w.categoryName.toLowerCase().includes(q) ||
        (w.subtitle || "").toLowerCase().includes(q)
      );
    });
  }, [allWinners, rankFilter, search]);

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
            color: { dark: "#18181b", light: "#ffffff" },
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

  const handleDownloadPdf = async () => {
    if (!previewItems || previewItems.length === 0) return;
    setIsDownloadingPdf(true);
    try {
      await downloadCertificatesPdf(previewItems, qrMap, siteOrigin);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrintCertificates = () => {
    if (!previewItems || previewItems.length === 0) return;

    const certHtmlPages = previewItems
      .map((cert, idx) => {
        const rankInfo = RANK_LABELS[cert.rank];
        const qrSrc = qrMap[cert.nomineeId] || "";
        const isLast = idx === previewItems.length - 1;

        return `
          <div class="cert-sheet${isLast ? "" : " page-break"}">
            <div class="frame-outer"></div>
            <div class="frame-gold"></div>
            <div class="frame-inner"></div>
            <div class="corner tl">${CORNER_ORNAMENT_SVG}</div>
            <div class="corner tr">${CORNER_ORNAMENT_SVG}</div>
            <div class="corner bl">${CORNER_ORNAMENT_SVG}</div>
            <div class="corner br">${CORNER_ORNAMENT_SVG}</div>
            <img src="${siteOrigin}/logo-cna.png" alt="" class="logo-backdrop" />

            <div class="header">
              <div class="crest">${CREST_SVG}</div>
              <div class="kicker">COASTAL NGANYA AWARDS &nbsp;&bull;&nbsp; MOMBASA, KENYA &nbsp;&bull;&nbsp; MMXXVI</div>
              <h1>CERTIFICATE OF RECOGNITION</h1>
              <div class="subtitle-rule">
                <span></span><em>Honoring Coastal Street Engineering &amp; Culture</em><span></span>
              </div>
            </div>

            <div class="center">
              <div class="winner-name">${cert.nomineeName}</div>
              ${cert.subtitle ? `<div class="winner-sub">${cert.subtitle}</div>` : ""}

              <div class="plaque" style="border-color:${rankInfo.accent};">
                <span class="plaque-rank" style="color:${rankInfo.darkAccent};">${cert.customRankShort || rankInfo.short}</span>
                <span class="plaque-sep">&diams;</span>
                <span class="plaque-formal">${cert.customRankFormal || rankInfo.formal}</span>
              </div>

              <div class="recognition">In official recognition of outstanding achievement in the category of</div>
              <div class="category-name">${cert.categoryName}</div>
              <div class="meta-line">
                ${
                  cert.isSpecial
                    ? "2026 Official Edition &nbsp;&bull;&nbsp; Special Award Honoring Coastal Nganya Culture &nbsp;&bull;&nbsp; Mamba Village, Mombasa"
                    : `2026 Official Edition &nbsp;&bull;&nbsp; ${cert.votes.toLocaleString()} Verified Public Votes &nbsp;&bull;&nbsp; Mamba Village, Mombasa`
                }
              </div>
            </div>

            <div class="footer">
              <div class="sig-block">
                <div class="sig-script">Coastal Nganya Board</div>
                <div class="sig-line"></div>
                <div class="sig-label">EXECUTIVE COMMITTEE &bull; MOMBASA</div>
              </div>

              <div class="seal-center">
                ${LAUREL_SEAL_SVG}
                <div class="serial-id">${cert.serial}</div>
              </div>

              <div class="qr-block">
                <div class="qr-text">
                  <div class="qr-title">VERIFY AUTHENTICITY</div>
                  <div class="qr-sub">Scan for Category, Position<br/>&amp; 2026 Participation Record</div>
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
  <title>Coastal Nganya Awards 2026 — Official Certificates</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Great+Vibes&family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet" />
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
      font-family: "Montserrat", -apple-system, sans-serif;
    }
    .cert-sheet {
      position: relative;
      width: 297mm;
      height: 210mm;
      background: #ffffff;
      background-image:
        radial-gradient(ellipse 75% 65% at 50% 48%, #fffdf8 0%, #ffffff 72%);
      color: #18181b;
      padding: 15mm 22mm 13mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    }
    .page-break { page-break-after: always; break-after: page; }
    .frame-outer {
      position: absolute;
      inset: 7mm;
      border: 2.5px solid #18181b;
      pointer-events: none;
    }
    .frame-gold {
      position: absolute;
      inset: 9mm;
      border: 1.5px solid #b8860b;
      pointer-events: none;
    }
    .frame-inner {
      position: absolute;
      inset: 10.8mm;
      border: 0.75px solid #d4af37;
      pointer-events: none;
    }
    .corner {
      position: absolute;
      width: 22mm;
      height: 22mm;
      pointer-events: none;
    }
    .tl { top: 7mm; left: 7mm; }
    .tr { top: 7mm; right: 7mm; transform: rotate(90deg); }
    .bl { bottom: 7mm; left: 7mm; transform: rotate(-90deg); }
    .br { bottom: 7mm; right: 7mm; transform: rotate(180deg); }
    .logo-backdrop {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 145mm;
      height: 145mm;
      object-fit: contain;
      opacity: 0.18;
      pointer-events: none;
      z-index: 1;
    }
    .header { position: relative; z-index: 2; text-align: center; }
    .crest { display: flex; justify-content: center; margin-bottom: 4px; }
    .kicker {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.34em;
      color: #8a6116;
      margin-bottom: 5px;
    }
    .header h1 {
      margin: 0;
      font-family: "Cinzel", Georgia, serif;
      font-size: 31px;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: #18181b;
    }
    .subtitle-rule {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      margin-top: 5px;
    }
    .subtitle-rule span {
      width: 55px;
      height: 1px;
      background: linear-gradient(90deg, transparent, #b8860b, transparent);
    }
    .subtitle-rule em {
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 13px;
      color: #52525b;
      letter-spacing: 0.06em;
    }
    .center {
      position: relative;
      z-index: 2;
      text-align: center;
      margin: auto 0;
      padding: 4px 0;
    }
    .presented {
      font-size: 9px;
      letter-spacing: 0.28em;
      color: #52525b;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .winner-name {
      font-family: "Cinzel", Georgia, serif;
      font-size: 38px;
      font-weight: 800;
      color: #18181b;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      line-height: 1.1;
      border-bottom: 1.5px solid #e4e4e7;
      display: inline-block;
      padding: 0 24px 6px;
    }
    .winner-sub {
      font-size: 11px;
      font-weight: 600;
      color: #71717a;
      letter-spacing: 0.2em;
      text-transform: uppercase;
      margin-top: 6px;
    }
    .plaque {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      margin: 12px 0 10px;
      padding: 6px 22px;
      border-top: 1.5px solid;
      border-bottom: 1.5px solid;
      background: #fffdf5;
    }
    .plaque-rank {
      font-family: "Cinzel", Georgia, serif;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.14em;
    }
    .plaque-sep { color: #b8860b; font-size: 10px; }
    .plaque-formal {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.2em;
      color: #27272a;
    }
    .recognition {
      font-family: "Cormorant Garamond", Georgia, serif;
      font-style: italic;
      font-size: 15px;
      color: #52525b;
      margin-bottom: 3px;
    }
    .category-name {
      font-family: "Cinzel", Georgia, serif;
      font-size: 21px;
      font-weight: 700;
      color: #8a6116;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }
    .meta-line {
      font-size: 9.5px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #71717a;
      margin-top: 6px;
    }
    .footer {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      padding-top: 6px;
    }
    .sig-block { width: 210px; }
    .sig-script {
      font-family: "Great Vibes", Georgia, cursive;
      font-size: 20px;
      color: #18181b;
      line-height: 1;
      margin-bottom: 4px;
    }
    .sig-line { width: 190px; height: 1px; background: #18181b; margin-bottom: 4px; }
    .sig-label { font-size: 8px; font-weight: 700; letter-spacing: 0.16em; color: #52525b; }
    .seal-center {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-bottom: -4px;
    }
    .serial-id {
      font-size: 8.5px;
      font-weight: 700;
      letter-spacing: 0.14em;
      color: #52525b;
      margin-top: 2px;
    }
    .qr-block {
      width: 225px;
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 10px;
    }
    .qr-text { text-align: right; }
    .qr-title { font-size: 8.5px; font-weight: 800; color: #8a6116; letter-spacing: 0.14em; margin-bottom: 2px; }
    .qr-sub { font-size: 8px; color: #52525b; line-height: 1.35; }
    .qr-box {
      border: 1.5px solid #18181b;
      padding: 4px;
      background: #ffffff;
    }
    .qr-box img { display: block; width: 64px; height: 64px; }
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

    // Wait briefly for Google Fonts to load before opening print dialog
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 650);
  };

  return (
    <div className="space-y-6">
      {/* Google Fonts for on-screen luxury preview */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Great+Vibes&display=swap"
      />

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
            { id: "special", label: `Special (${SPECIAL_HONOREES.length})` },
            { id: "all", label: `All (${allWinners.length})` },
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
                        w.isSpecial
                          ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                          : w.rank === 1
                          ? "bg-amber-400 text-black"
                          : w.rank === 2
                          ? "bg-slate-300 text-black"
                          : "bg-amber-700 text-white"
                      }`}
                    >
                      {w.isSpecial ? "SPECIAL" : RANK_LABELS[w.rank].short}
                    </Badge>
                  </td>
                  <td className="p-3.5 font-sans">
                    <div className="font-bold text-white">{w.nomineeName}</div>
                    {w.subtitle && (
                      <div className="text-[11px] text-white/40 font-mono">{w.subtitle}</div>
                    )}
                  </td>
                  <td className="p-3.5 text-white/80 font-sans">{w.categoryName}</td>
                  <td className="p-3.5 text-amber-400 font-bold">
                    {w.isSpecial ? "Honorary" : w.votes.toLocaleString()}
                  </td>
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
                onClick={handleDownloadPdf}
                disabled={isGeneratingQr || isDownloadingPdf}
                className="bg-amber-400 hover:bg-amber-300 text-black font-bold h-10 px-4 text-xs rounded-xl"
              >
                {isDownloadingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Building PDF...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Download PDF
                  </>
                )}
              </Button>
              <Button
                onClick={handlePrintCertificates}
                disabled={isGeneratingQr || isDownloadingPdf}
                variant="outline"
                className="border-white/20 text-white hover:bg-white/10 font-bold h-10 px-4 text-xs rounded-xl"
              >
                {isGeneratingQr ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Preparing QR...
                  </>
                ) : (
                  <>
                    <Printer className="w-4 h-4 mr-2" />
                    Print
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

          {/* Printable Certificate Sheets (Museum-Grade Diploma Preview) */}
          <div id="certificate-print-root" className="max-w-5xl mx-auto space-y-8">
            {previewItems.map((cert) => {
              const rankInfo = RANK_LABELS[cert.rank];
              const qrSrc = qrMap[cert.nomineeId];

              return (
                <div
                  key={cert.nomineeId}
                  className="relative w-full aspect-[297/210] bg-white text-zinc-900 p-8 sm:p-12 flex flex-col justify-between overflow-hidden shadow-2xl"
                  style={{
                    backgroundImage:
                      "radial-gradient(ellipse 75% 65% at 50% 48%, #fffdf8 0%, #ffffff 72%)",
                  }}
                >
                  {/* Triple Architectural Borders: Obsidian + Burnished Gold + Hairline */}
                  <div className="absolute inset-4 sm:inset-5 border-[2.5px] border-zinc-900 pointer-events-none" />
                  <div className="absolute inset-5 sm:inset-[23px] border-[1.5px] border-[#b8860b] pointer-events-none" />
                  <div className="absolute inset-6 sm:inset-[27px] border border-[#d4af37]/70 pointer-events-none" />

                  {/* Corner Ornaments */}
                  <div
                    className="absolute top-4 left-4 sm:top-5 sm:left-5 w-14 h-14 sm:w-20 sm:h-20 pointer-events-none"
                    dangerouslySetInnerHTML={{ __html: CORNER_ORNAMENT_SVG }}
                  />
                  <div
                    className="absolute top-4 right-4 sm:top-5 sm:right-5 w-14 h-14 sm:w-20 sm:h-20 rotate-90 pointer-events-none"
                    dangerouslySetInnerHTML={{ __html: CORNER_ORNAMENT_SVG }}
                  />
                  <div
                    className="absolute bottom-4 left-4 sm:bottom-5 sm:left-5 w-14 h-14 sm:w-20 sm:h-20 -rotate-90 pointer-events-none"
                    dangerouslySetInnerHTML={{ __html: CORNER_ORNAMENT_SVG }}
                  />
                  <div
                    className="absolute bottom-4 right-4 sm:bottom-5 sm:right-5 w-14 h-14 sm:w-20 sm:h-20 rotate-180 pointer-events-none"
                    dangerouslySetInnerHTML={{ __html: CORNER_ORNAMENT_SVG }}
                  />

                  {/* Official Logo Watermark Backdrop */}
                  <img
                    src="/logo-cna.png"
                    alt=""
                    aria-hidden="true"
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 sm:w-[380px] sm:h-[380px] object-contain opacity-[0.18] pointer-events-none select-none z-0"
                  />

                  {/* Top Crest & Header */}
                  <div className="relative z-10 text-center pt-1">
                    <div
                      className="flex justify-center mb-1"
                      dangerouslySetInnerHTML={{ __html: CREST_SVG }}
                    />
                    <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.34em] text-[#8a6116] mb-1">
                      Coastal Nganya Awards &bull; Mombasa, Kenya &bull; MMXXVI
                    </div>
                    <h1
                      className="text-2xl sm:text-[34px] font-bold uppercase tracking-[0.16em] text-zinc-900"
                      style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                    >
                      Certificate of Recognition
                    </h1>
                    <div className="flex items-center justify-center gap-3 mt-1">
                      <span className="w-14 h-px bg-gradient-to-r from-transparent to-[#b8860b]" />
                      <span
                        className="text-xs sm:text-sm italic text-zinc-600"
                        style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                      >
                        Honoring Coastal Street Engineering &amp; Culture
                      </span>
                      <span className="w-14 h-px bg-gradient-to-l from-transparent to-[#b8860b]" />
                    </div>
                  </div>

                  {/* Center Recipient & Category */}
                  <div className="relative z-10 text-center space-y-2 my-auto py-1">
                    <div>
                      <div
                        className="inline-block text-2xl sm:text-[40px] font-extrabold uppercase tracking-wider text-zinc-900 leading-tight border-b border-zinc-200 px-6 pb-1.5"
                        style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                      >
                        {cert.nomineeName}
                      </div>
                      {cert.subtitle && (
                        <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500 mt-1.5">
                          {cert.subtitle}
                        </div>
                      )}
                    </div>

                    <div>
                      <span
                        className="inline-flex items-center gap-2.5 px-6 py-1.5 border-y-[1.5px] bg-[#fffdf5]"
                        style={{ borderColor: rankInfo.accent }}
                      >
                        <span
                          className="text-xs sm:text-sm font-extrabold tracking-[0.14em]"
                          style={{
                            fontFamily: "'Cinzel', Georgia, serif",
                            color: rankInfo.darkAccent,
                          }}
                        >
                          {cert.customRankShort || rankInfo.short}
                        </span>
                        <span className="text-[#b8860b] text-xs">&diams;</span>
                        <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.2em] text-zinc-800">
                          {cert.customRankFormal || rankInfo.formal}
                        </span>
                      </span>
                    </div>

                    <div className="max-w-2xl mx-auto pt-0.5">
                      <p
                        className="italic text-sm sm:text-base text-zinc-600"
                        style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                      >
                        In official recognition of outstanding achievement in the category of
                      </p>
                      <div
                        className="text-lg sm:text-2xl font-bold uppercase tracking-wider text-[#8a6116] mt-0.5"
                        style={{ fontFamily: "'Cinzel', Georgia, serif" }}
                      >
                        {cert.categoryName}
                      </div>
                      <p className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 mt-1">
                        {cert.isSpecial
                          ? "2026 Official Edition • Special Award Honoring Coastal Nganya Culture • Mamba Village, Mombasa"
                          : `2026 Official Edition • ${cert.votes.toLocaleString()} Verified Public Votes • Mamba Village, Mombasa`}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Ceremonial Footer: Signature + Laurel Gold Seal + QR Verification */}
                  <div className="relative z-10 flex items-end justify-between gap-4 px-2 pt-1">
                    {/* Signature */}
                    <div className="text-left w-48 sm:w-56">
                      <div
                        className="text-lg sm:text-xl text-zinc-900 leading-none mb-1"
                        style={{ fontFamily: "'Great Vibes', Georgia, cursive" }}
                      >
                        Coastal Nganya Board
                      </div>
                      <div className="w-40 sm:w-48 h-px bg-zinc-900 mb-1" />
                      <div className="text-[8px] font-bold uppercase tracking-[0.16em] text-zinc-600">
                        Executive Committee &bull; Mombasa
                      </div>
                    </div>

                    {/* Center Gold Seal & Serial */}
                    <div className="flex flex-col items-center shrink-0">
                      <div dangerouslySetInnerHTML={{ __html: LAUREL_SEAL_SVG }} />
                      <div className="text-[8px] font-bold tracking-[0.14em] text-zinc-600 mt-0.5">
                        {cert.serial}
                      </div>
                    </div>

                    {/* QR Verification */}
                    <div className="flex items-center justify-end gap-2.5 w-48 sm:w-56 shrink-0">
                      <div className="text-right hidden sm:block">
                        <div className="text-[8.5px] font-extrabold uppercase tracking-[0.14em] text-[#8a6116]">
                          Verify Authenticity
                        </div>
                        <div className="text-[8px] text-zinc-600 leading-tight mt-0.5">
                          Scan for Category, Position
                          <br />
                          &amp; 2026 Participation Record
                        </div>
                      </div>
                      <div className="bg-white border-[1.5px] border-zinc-900 p-1">
                        {qrSrc ? (
                          <img
                            src={qrSrc}
                            alt={`Verify ${cert.nomineeName}`}
                            className="w-14 h-14 sm:w-16 sm:h-16 block"
                          />
                        ) : (
                          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-zinc-200" />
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
