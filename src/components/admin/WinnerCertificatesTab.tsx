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
    window.print();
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
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md overflow-y-auto p-4 sm:p-8 print:static print:bg-white print:p-0">
          {/* Print CSS: A4 landscape, exact colors, hide non-certificate UI */}
          <style>{`
            @media print {
              @page {
                size: A4 landscape;
                margin: 0;
              }
              body * {
                visibility: hidden !important;
              }
              #certificate-print-root,
              #certificate-print-root * {
                visibility: visible !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
              }
              #certificate-print-root {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
              }
              .cert-page-break {
                page-break-after: always;
                break-after: page;
              }
            }
          `}</style>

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

          {/* Printable Certificate Sheets */}
          <div id="certificate-print-root" className="max-w-5xl mx-auto space-y-8 print:max-w-none print:space-y-0">
            {previewItems.map((cert, idx) => {
              const rankInfo = RANK_LABELS[cert.rank];
              const qrSrc = qrMap[cert.nomineeId];

              return (
                <div
                  key={cert.nomineeId}
                  className={`relative w-full aspect-[297/210] bg-[#070707] text-white p-6 sm:p-10 flex flex-col justify-between overflow-hidden shadow-2xl border border-amber-500/30 print:shadow-none print:border-0 ${
                    idx < previewItems.length - 1 ? "cert-page-break" : ""
                  }`}
                  style={{
                    backgroundImage:
                      "radial-gradient(circle at 50% 18%, rgba(245, 158, 11, 0.14), transparent 62%)",
                  }}
                >
                  {/* Outer & Inner Ornamental Gold Borders */}
                  <div className="absolute inset-4 border-2 border-amber-400/60 pointer-events-none" />
                  <div className="absolute inset-6 border border-amber-400/25 pointer-events-none" />

                  {/* Corner Accents */}
                  <div className="absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-amber-400 pointer-events-none" />
                  <div className="absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-amber-400 pointer-events-none" />
                  <div className="absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-amber-400 pointer-events-none" />
                  <div className="absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-amber-400 pointer-events-none" />

                  {/* Top Header */}
                  <div className="relative z-10 text-center pt-3">
                    <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[10px] sm:text-xs font-bold uppercase tracking-[0.25em] mb-3">
                      <Trophy className="w-3.5 h-3.5 text-amber-400" />
                      Coastal Nganya Awards &bull; 2026 Edition
                    </div>
                    <h1 className="text-2xl sm:text-4xl font-black uppercase tracking-[0.14em] text-white">
                      Certificate of Achievement
                    </h1>
                    <div className="w-32 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent mx-auto mt-3" />
                  </div>

                  {/* Center Winner & Category */}
                  <div className="relative z-10 text-center space-y-3 sm:space-y-4 my-auto py-2">
                    <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-white/60 font-medium">
                      This Official Honor Is Proudly Presented To
                    </p>

                    <div>
                      <div className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-amber-400 leading-none">
                        {cert.nomineeName}
                      </div>
                      {cert.subtitle && (
                        <div className="text-xs sm:text-sm font-mono uppercase tracking-[0.18em] text-white/60 mt-1.5">
                          {cert.subtitle}
                        </div>
                      )}
                    </div>

                    <div className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full bg-amber-400 text-black text-xs sm:text-sm font-black uppercase tracking-widest shadow-lg">
                      {rankInfo.short} &bull; {rankInfo.formal}
                    </div>

                    <div className="max-w-2xl mx-auto space-y-1">
                      <p className="text-xs sm:text-sm text-white/65">In recognition of outstanding excellence in the category of</p>
                      <div className="text-lg sm:text-2xl font-extrabold uppercase tracking-wide text-white">
                        {cert.categoryName}
                      </div>
                      <p className="text-[11px] sm:text-xs font-mono text-amber-300/80">
                        Year Participated: 2026 &bull; {cert.votes.toLocaleString()} Verified Public Votes
                      </p>
                    </div>
                  </div>

                  {/* Bottom Footer: Signature + Event Details + QR Code */}
                  <div className="relative z-10 flex items-end justify-between gap-6 px-4 pb-2 pt-2 border-t border-white/10">
                    {/* Organizer Signature */}
                    <div className="text-left space-y-1">
                      <div className="font-serif italic text-lg sm:text-xl text-amber-300">
                        Coastal Nganya Awards Committee
                      </div>
                      <div className="w-44 h-px bg-white/30" />
                      <div className="text-[10px] font-mono uppercase tracking-wider text-white/50">
                        Official Organizing Board &bull; Mombasa
                      </div>
                    </div>

                    {/* Center Serial & Venue */}
                    <div className="hidden sm:block text-center text-[10px] font-mono text-white/45 space-y-0.5">
                      <div>Mamba Village, Mombasa &bull; December 6, 2026</div>
                      <div className="text-white/60 font-bold">ID: {cert.serial}</div>
                    </div>

                    {/* Scannable QR Code */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right hidden sm:block">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                          Scan to Verify
                        </div>
                        <div className="text-[9px] font-mono text-white/45">
                          Category, Position &amp; 2026 Record
                        </div>
                      </div>
                      <div className="bg-white p-1.5 rounded-lg shadow-lg">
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
