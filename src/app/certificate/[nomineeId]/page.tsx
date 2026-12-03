import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, Calendar, CheckCircle2, MapPin, ShieldCheck, Trophy } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { createAdminClient } from "@/lib/supabase/server";
import { findSpecialHonoree } from "@/lib/certificates/special-honorees";

export const dynamic = "force-dynamic";

interface CertificateVerifyPageProps {
  params: Promise<{ nomineeId: string }>;
}

const RANK_META: Record<
  number,
  { label: string; title: string; badgeClass: string; borderClass: string }
> = {
  1: {
    label: "1st Place",
    title: "Official Category Winner",
    badgeClass: "bg-amber-400 text-black border-amber-300",
    borderClass: "border-amber-400/50",
  },
  2: {
    label: "2nd Place",
    title: "1st Runner-Up",
    badgeClass: "bg-slate-200 text-black border-slate-100",
    borderClass: "border-slate-300/40",
  },
  3: {
    label: "3rd Place",
    title: "2nd Runner-Up",
    badgeClass: "bg-amber-700 text-white border-amber-600",
    borderClass: "border-amber-700/50",
  },
};

export default async function CertificateVerifyPage({ params }: CertificateVerifyPageProps) {
  const { nomineeId } = await params;

  const special = findSpecialHonoree(nomineeId);
  if (special) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col justify-between">
        <Navbar />
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-28 sm:py-32">
          <div className="rounded-3xl bg-[#0a0a0a] border border-amber-400/50 overflow-hidden shadow-2xl">
            <div className="bg-gradient-to-r from-amber-950/50 via-[#121008] to-amber-950/50 border-b border-amber-500/25 px-6 sm:px-10 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                  <Trophy className="w-6 h-6 text-amber-400" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Official Verified Award Record
                  </div>
                  <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight mt-0.5">
                    Coastal Nganya Awards 2026
                  </h1>
                </div>
              </div>

              <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider border shrink-0 self-start sm:self-center bg-amber-400 text-black border-amber-300">
                {special.rankShort} &bull; {special.rankFormal}
              </span>
            </div>

            <div className="p-6 sm:p-10 space-y-6">
              <div className="text-center space-y-2 pb-6 border-b border-white/10">
                <div className="text-[11px] font-mono uppercase tracking-widest text-white/40">
                  This Certificate Confirms That
                </div>
                <div className="text-3xl sm:text-5xl font-black text-amber-400 tracking-tight uppercase">
                  {special.nomineeName}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-400" />
                    Special Category
                  </div>
                  <div className="text-base font-bold text-white">{special.categoryName}</div>
                  <div className="text-xs text-white/50 mt-0.5">Special Awards</div>
                </div>

                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1 flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    Distinction
                  </div>
                  <div className="text-base font-bold text-amber-400">{special.rankShort}</div>
                  <div className="text-xs text-white/50 font-mono mt-0.5">{special.rankFormal}</div>
                </div>

                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-400" />
                    Year Participated
                  </div>
                  <div className="text-base font-bold text-white">2026 Edition</div>
                  <div className="text-xs text-white/50 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Mamba Village, Mombasa
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Certificate Serial
                  </div>
                  <div className="text-sm font-mono font-bold text-white">{special.serial}</div>
                  <div className="text-xs text-emerald-400 mt-0.5">Authentic &amp; Verified</div>
                </div>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <Button
                  asChild
                  variant="outline"
                  className="w-full sm:w-auto border-white/20 text-white hover:bg-white/5 rounded-xl"
                >
                  <Link href="/results">View All 2026 Winners</Link>
                </Button>
                <Button
                  asChild
                  className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-black font-bold rounded-xl"
                >
                  <Link href="/tickets">Buy Gala Tickets</Link>
                </Button>
              </div>
            </div>
          </div>
        </main>
        <Footer eventData={{ event_name: "Coastal Nganya Awards" }} />
      </div>
    );
  }

  const adminClient = await createAdminClient();

  const { data: nominee } = await adminClient
    .from("nominees")
    .select("id, name, subtitle, category_id, is_active")
    .eq("id", nomineeId)
    .maybeSingle();

  if (!nominee || !nominee.is_active) {
    notFound();
  }

  const [{ data: category }, { data: categoryNominees }, { data: categoryCounts }] =
    await Promise.all([
      adminClient
        .from("categories")
        .select("id, name, slug, group_name")
        .eq("id", nominee.category_id)
        .maybeSingle(),
      adminClient
        .from("nominees")
        .select("id, name, is_active")
        .eq("category_id", nominee.category_id)
        .eq("is_active", true),
      adminClient
        .from("vote_counts")
        .select("nominee_id, count")
        .eq("category_id", nominee.category_id),
    ]);

  if (!category) {
    notFound();
  }

  const countMap = new Map<string, number>();
  for (const row of categoryCounts || []) {
    countMap.set(row.nominee_id, Number(row.count) || 0);
  }

  const ranked = (categoryNominees || [])
    .map((n) => ({
      id: n.id,
      name: n.name,
      count: countMap.get(n.id) ?? 0,
    }))
    .filter((n) => n.count > 0)
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });

  const rankIndex = ranked.findIndex((n) => n.id === nominee.id);
  const position = rankIndex >= 0 ? rankIndex + 1 : null;
  const nomineeVotes = countMap.get(nominee.id) ?? 0;
  const totalCategoryVotes = ranked.reduce((sum, n) => sum + n.count, 0);
  const sharePercent =
    totalCategoryVotes > 0 ? Math.round((nomineeVotes / totalCategoryVotes) * 1000) / 10 : 0;

  const isPodium = position !== null && position >= 1 && position <= 3;
  const rankMeta = isPodium ? RANK_META[position] : null;
  const certSerial = `CNA-2026-${position ? `${position}P` : "PART"}-${nominee.id
    .slice(0, 8)
    .toUpperCase()}`;

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-28 sm:py-32">
        <div
          className={`rounded-3xl bg-[#0a0a0a] border ${
            rankMeta?.borderClass || "border-white/15"
          } overflow-hidden shadow-2xl`}
        >
          {/* Verified Header */}
          <div className="bg-gradient-to-r from-amber-950/50 via-[#121008] to-amber-950/50 border-b border-amber-500/25 px-6 sm:px-10 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Official Verified Award Record
                </div>
                <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight mt-0.5">
                  Coastal Nganya Awards 2026
                </h1>
              </div>
            </div>

            {rankMeta && (
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider border shrink-0 self-start sm:self-center ${rankMeta.badgeClass}`}
              >
                {rankMeta.label} &bull; {rankMeta.title}
              </span>
            )}
          </div>

          {/* Award Body */}
          <div className="p-6 sm:p-10 space-y-6">
            <div className="text-center space-y-2 pb-6 border-b border-white/10">
              <div className="text-[11px] font-mono uppercase tracking-widest text-white/40">
                This Certificate Confirms That
              </div>
              <div className="text-3xl sm:text-5xl font-black text-amber-400 tracking-tight uppercase">
                {nominee.name}
              </div>
              {nominee.subtitle && (
                <div className="text-sm font-mono text-white/60 uppercase tracking-wider">
                  {nominee.subtitle}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1 flex items-center gap-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-400" />
                  Award Category
                </div>
                <div className="text-base font-bold text-white">{category.name}</div>
                {category.group_name && (
                  <div className="text-xs text-white/50 mt-0.5">{category.group_name}</div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  Final Position Won
                </div>
                <div className="text-base font-bold text-amber-400">
                  {rankMeta ? `${rankMeta.label} (${rankMeta.title})` : `Rank #${position ?? "—"}`}
                </div>
                <div className="text-xs text-white/50 font-mono mt-0.5">
                  {nomineeVotes.toLocaleString()} verified votes ({sharePercent}%)
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  Year Participated
                </div>
                <div className="text-base font-bold text-white">2026 Edition</div>
                <div className="text-xs text-white/50 mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> Mamba Village, Mombasa
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <div className="text-[10px] font-mono uppercase tracking-wider text-white/40 mb-1 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Certificate Serial
                </div>
                <div className="text-sm font-mono font-bold text-white">{certSerial}</div>
                <div className="text-xs text-emerald-400 mt-0.5">Authentic &amp; Verified</div>
              </div>
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <Button
                asChild
                variant="outline"
                className="w-full sm:w-auto border-white/20 text-white hover:bg-white/5 rounded-xl"
              >
                <Link href="/results">View All 2026 Winners</Link>
              </Button>
              <Button
                asChild
                className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-black font-bold rounded-xl"
              >
                <Link href="/tickets">Buy Gala Tickets</Link>
              </Button>
            </div>
          </div>
        </div>
      </main>

      <Footer eventData={{ event_name: "Coastal Nganya Awards" }} />
    </div>
  );
}
