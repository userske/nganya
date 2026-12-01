import Link from "next/link";
import { QrCode } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { TicketCheckoutClient } from "@/components/tickets/TicketCheckoutClient";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 60; // Refresh ticket availability every minute

export const DEFAULT_TIERS = [
  {
    id: "453844a8-a21d-4fa4-91b8-62b0a1259ba8",
    name: "Regular",
    description: "Standard event admission with full acoustic arena access.",
    price_kes: 500,
    capacity: 500,
    sold_count: 0,
    perks: ["Gate Entry", "Standard Arena Seating", "Live Sound Access", "Digital QR Ticket"],
    is_active: true,
  },
  {
    id: "321254bc-1d17-41ac-aa7b-17e84df1aeb2",
    name: "VIP",
    description: "Priority entrance, VIP lounge seating & complimentary drink.",
    price_kes: 1500,
    capacity: 200,
    sold_count: 0,
    perks: ["VIP Red Carpet Entry", "Front Stage Access", "Complimentary Drink Voucher", "Official Event Badge"],
    is_active: true,
  },
  {
    id: "54417d7e-fc0c-4162-b594-6dbe6f2fe20b",
    name: "Regular (Group of 5)",
    description: "Discounted Regular group package for 5 with full acoustic arena access.",
    price_kes: 2250,
    capacity: 50,
    sold_count: 0,
    perks: ["Admission for 5 Persons", "Standard Arena Seating", "Live Sound Access", "5 Digital QR Tickets"],
    is_active: true,
  },
  {
    id: "83eb6479-f5f5-496c-b912-28955e85dcc8",
    name: "VVIP",
    description: "Reserved high-profile table for 5 with bottle service & parking pass.",
    price_kes: 30000,
    capacity: 30,
    sold_count: 0,
    perks: ["Reserved Table of 5", "Dedicated Host Service", "Full Bottle Service & Platter", "Backstage & VIP Parking Passes"],
    is_active: true,
  },
];

export default async function TicketsPage() {
  const supabase = await createClient();

  const { data: tiersDb } = await supabase
    .from("ticket_tiers")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const tiers = tiersDb && tiersDb.length > 0 ? tiersDb : DEFAULT_TIERS;

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-28">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="flex items-center justify-center gap-3 flex-wrap mb-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/70 text-xs font-semibold uppercase tracking-widest">
              Official Gate Tickets
            </div>
            <Link
              href="/admin/scan"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-300 hover:bg-amber-400/20 text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
              Scan Tickets
            </Link>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-white uppercase tracking-tight mb-4">
            Secure Your Pass
          </h1>
          <p className="text-white/50 text-sm sm:text-base leading-relaxed">
            Instant digital ticket delivery with signed QR code. Pay securely via <strong>M-Pesa</strong> or <strong>Card</strong> through Paystack. No login required.
          </p>
        </div>

        <TicketCheckoutClient tiers={tiers} />
      </main>

      <Footer eventData={{ event_name: "Coastal Nganya Awards", venue_name: "Mamba Village, Mombasa", event_time: "2:00 PM EAT" }} />
    </div>
  );
}
