import { createAdminClient } from "@/lib/supabase/server";

export interface PromoCodeItem {
  code: string;
  discount_kes: number;
  is_active: boolean;
  description?: string;
  created_at?: string;
}

export const DEFAULT_PROMO_CODES: PromoCodeItem[] = [
  {
    code: "TUM001",
    discount_kes: 50,
    is_active: true,
    description: "Official TUM001 KES 50 off promo code",
  },
];

export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

export async function getPromoCodes(): Promise<PromoCodeItem[]> {
  try {
    const adminClient = await createAdminClient();
    const { data } = await adminClient
      .from("event_settings")
      .select("social_links")
      .eq("id", 1)
      .maybeSingle();

    const list = (data?.social_links as any)?.promo_codes;
    if (Array.isArray(list) && list.length > 0) {
      return list;
    }
  } catch {
    // Fallback to default promo codes
  }
  return DEFAULT_PROMO_CODES;
}

export async function validatePromoCodeServer(rawCode: string): Promise<{
  valid: boolean;
  promo?: PromoCodeItem;
  error?: string;
}> {
  const normalized = normalizePromoCode(rawCode);
  if (!normalized) {
    return { valid: false, error: "Please enter a promo code." };
  }

  const codes = await getPromoCodes();
  const match = codes.find((c) => normalizePromoCode(c.code) === normalized);

  if (!match) {
    return { valid: false, error: `Promo code "${normalized}" is not valid.` };
  }
  if (!match.is_active) {
    return { valid: false, error: `Promo code "${normalized}" is currently inactive.` };
  }

  return {
    valid: true,
    promo: {
      ...match,
      code: normalizePromoCode(match.code),
      discount_kes: Number(match.discount_kes) || 50,
    },
  };
}
