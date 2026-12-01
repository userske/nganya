"use server";

import { createClient, createAdminClient } from "@/lib/supabase/server";
import { verifySignedQrPayload } from "@/lib/security/ticket-crypto";

export interface CheckinResult {
  success: boolean;
  status: "VALID" | "ALREADY_USED" | "VOID" | "INVALID_SIGNATURE" | "NOT_FOUND";
  buyerName?: string;
  tierName?: string;
  ticketCode?: string;
  scannedAt?: string;
  previousScannedAt?: string;
  message: string;
}

export async function processDoorCheckinAction(qrRaw: string): Promise<CheckinResult> {
  const cleanInput = qrRaw.trim();
  if (!cleanInput) {
    return {
      success: false,
      status: "NOT_FOUND",
      message: "Empty QR code or ticket input.",
    };
  }

  const supabase = await createClient();

  // 1. Verify user is staff or admin
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      success: false,
      status: "NOT_FOUND",
      message: "Unauthorized: You must log in as staff or admin to scan tickets.",
    };
  }

  const adminClient = await createAdminClient();

  const adminEmails = [
    "info@coastalnganyaawards.com",
    "usersessionsio@gmail.com",
    ...(process.env.ADMIN_EMAIL
      ? process.env.ADMIN_EMAIL.split(",").map((e: string) => e.trim().toLowerCase())
      : []),
  ];
  const userEmail = (user.email || "").toLowerCase().trim();
  const isEmailAdmin = adminEmails.includes(userEmail);

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!isEmailAdmin && (!profile || (profile.role !== "staff" && profile.role !== "admin"))) {
    return {
      success: false,
      status: "NOT_FOUND",
      message: "Unauthorized: Staff or Admin role required.",
    };
  }

  // 2. Determine ticket code from verify URL, signed QR payload, or direct code
  let ticketCode = cleanInput;
  const verifyUrlMatch = cleanInput.match(/\/verify\/([^/?#]+)/i);
  if (verifyUrlMatch?.[1]) {
    ticketCode = decodeURIComponent(verifyUrlMatch[1]).trim();
  } else if (cleanInput.includes(".")) {
    const payload = verifySignedQrPayload(cleanInput);
    if (!payload) {
      return {
        success: false,
        status: "INVALID_SIGNATURE",
        message: "Cryptographic QR Signature Failed: Ticket may be forged or tampered with.",
      };
    }
    ticketCode = payload.code;
  }

  // 3. Process check-in atomically using admin client
  const { data: ticket, error: ticketError } = await adminClient
    .from("tickets")
    .select("id, ticket_code, buyer_name, status, checked_in_at, ticket_tiers(name)")
    .eq("ticket_code", ticketCode)
    .maybeSingle();

  if (ticketError || !ticket) {
    return {
      success: false,
      status: "NOT_FOUND",
      message: `Ticket "${ticketCode}" was not found in the database.`,
    };
  }

  if (ticket.status === "void") {
    await adminClient.from("checkins").insert({
      ticket_id: ticket.id,
      staff_id: user.id,
      is_successful: false,
      failure_reason: "TICKET_VOIDED",
    });

    return {
      success: false,
      status: "VOID",
      ticketCode: ticket.ticket_code,
      buyerName: ticket.buyer_name,
      message: "This ticket has been cancelled or refunded and is void.",
    };
  }

  if (ticket.status === "used" || ticket.checked_in_at) {
    await adminClient.from("checkins").insert({
      ticket_id: ticket.id,
      staff_id: user.id,
      is_successful: false,
      failure_reason: "ALREADY_USED",
    });

    const timeStr = ticket.checked_in_at
      ? new Date(ticket.checked_in_at).toLocaleString("en-KE", {
          timeZone: "Africa/Nairobi",
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "earlier";

    return {
      success: false,
      status: "ALREADY_USED",
      ticketCode: ticket.ticket_code,
      buyerName: ticket.buyer_name,
      previousScannedAt: ticket.checked_in_at,
      message: `ALREADY USED: This ticket was already checked in at ${timeStr} EAT. Second entry denied.`,
    };
  }

  // Atomically mark as checked in (single-use enforcement: only succeeds if still valid & unscanned)
  const now = new Date().toISOString();
  const { data: claimedTicket, error: claimErr } = await adminClient
    .from("tickets")
    .update({
      status: "used",
      checked_in_at: now,
      checked_in_by: user.id,
    })
    .eq("id", ticket.id)
    .eq("status", "valid")
    .is("checked_in_at", null)
    .select("id")
    .maybeSingle();

  if (claimErr || !claimedTicket) {
    await adminClient.from("checkins").insert({
      ticket_id: ticket.id,
      staff_id: user.id,
      is_successful: false,
      failure_reason: "ALREADY_USED_RACE",
    });

    return {
      success: false,
      status: "ALREADY_USED",
      ticketCode: ticket.ticket_code,
      buyerName: ticket.buyer_name,
      message: "ALREADY USED: This ticket was just scanned at another gate. Second entry denied.",
    };
  }

  await adminClient.from("checkins").insert({
    ticket_id: ticket.id,
    staff_id: user.id,
    is_successful: true,
  });

  return {
    success: true,
    status: "VALID",
    ticketCode: ticket.ticket_code,
    buyerName: ticket.buyer_name,
    tierName: (ticket as any).ticket_tiers?.name ?? "General Pass",
    scannedAt: now,
    message: "Valid Ticket! Entry Approved.",
  };
}
