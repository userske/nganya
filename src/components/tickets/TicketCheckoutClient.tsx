"use client";

import { useState } from "react";
import { Check, Ticket, ShieldCheck, CreditCard, Smartphone, Loader2, ChevronRight, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { createTicketCheckoutAction, validatePromoCodeAction } from "@/app/actions/tickets";
import { toast } from "sonner";

interface TicketTier {
  id: string;
  name: string;
  description: string | null;
  price_kes: number;
  capacity: number;
  sold_count: number;
  perks: string[];
  is_active: boolean;
}

function getTierColorTheme(tierName: string) {
  const lower = tierName.toLowerCase();
  if (lower.includes("vvip")) {
    return {
      selected: "bg-purple-950/25 border-purple-400 shadow-[0_4px_24px_rgba(192,132,252,0.18)]",
      unselected: "bg-purple-950/10 border-purple-500/25 hover:border-purple-400/60 hover:bg-purple-950/20",
      accentText: "text-purple-400",
      badge: "bg-purple-500/15 text-purple-300 border-purple-500/30",
      bar: "bg-purple-400",
    };
  }
  if (lower.includes("group")) {
    return {
      selected: "bg-emerald-950/25 border-emerald-400 shadow-[0_4px_24px_rgba(52,211,153,0.18)]",
      unselected: "bg-emerald-950/10 border-emerald-500/25 hover:border-emerald-400/60 hover:bg-emerald-950/20",
      accentText: "text-emerald-400",
      badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      bar: "bg-emerald-400",
    };
  }
  if (lower.includes("vip")) {
    return {
      selected: "bg-amber-950/25 border-amber-400 shadow-[0_4px_24px_rgba(245,158,11,0.18)]",
      unselected: "bg-amber-950/10 border-amber-500/25 hover:border-amber-400/60 hover:bg-amber-950/20",
      accentText: "text-amber-400",
      badge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
      bar: "bg-amber-400",
    };
  }
  return {
    selected: "bg-sky-950/25 border-sky-400 shadow-[0_4px_24px_rgba(56,189,248,0.18)]",
    unselected: "bg-sky-950/10 border-sky-500/25 hover:border-sky-400/60 hover:bg-sky-950/20",
    accentText: "text-sky-400",
    badge: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    bar: "bg-sky-400",
  };
}

interface TicketCheckoutClientProps {
  tiers: TicketTier[];
}

export function TicketCheckoutClient({ tiers }: TicketCheckoutClientProps) {
  const [selectedTierId, setSelectedTierId] = useState<string>(tiers[0]?.id || "");
  const [quantity, setQuantity] = useState<number>(1);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; discountKes: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isCheckingPromo, setIsCheckingPromo] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedTier = tiers.find((t) => t.id === selectedTierId) || tiers[0];
  const subtotalPriceKes = (selectedTier?.price_kes || 0) * quantity;
  const discountKes = appliedPromo ? appliedPromo.discountKes : 0;
  const totalPriceKes = Math.max(1, subtotalPriceKes - discountKes);

  const handleApplyPromo = async () => {
    setPromoError(null);
    const trimmed = promoInput.trim();
    if (!trimmed) {
      setPromoError("Enter a promo code first.");
      return;
    }
    setIsCheckingPromo(true);
    try {
      const res = await validatePromoCodeAction(trimmed);
      if (res.valid && res.code && res.discountKes) {
        setAppliedPromo({ code: res.code, discountKes: res.discountKes });
        setPromoInput(res.code);
        toast.success(`Promo code ${res.code} applied!`, {
          description: `KES ${res.discountKes.toLocaleString()} off your order.`,
        });
      } else {
        setAppliedPromo(null);
        setPromoError(res.error || "Invalid promo code.");
      }
    } catch {
      setPromoError("Could not verify promo code. Please try again.");
    } finally {
      setIsCheckingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const promoToSend = appliedPromo?.code || (promoInput.trim() ? promoInput.trim() : undefined);
      const res = await createTicketCheckoutAction({
        tierId: selectedTier.id,
        quantity,
        buyerName,
        buyerEmail,
        promoCode: promoToSend,
      });

      if (res.success && res.checkoutUrl) {
        toast.info("Connecting to checkout...", {
          description: "Select M-Pesa or Card to complete payment.",
        });
        window.location.href = res.checkoutUrl;
      } else {
        setErrorMessage(res.error || "Failed to start checkout. Please try again.");
      }
    } catch {
      setErrorMessage("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDownTier = (e: React.KeyboardEvent, tierId: string, isSoldOut: boolean) => {
    if (isSoldOut) return;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      setSelectedTierId(tierId);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
      {/* Tiers Column */}
      <div className="lg:col-span-7 space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white uppercase tracking-tight mb-2">
            1. Select Your Ticket Tier
          </h2>
          <p className="text-sm text-white/50">
            Choose your admission experience. All passes include access to the main awards arena.
          </p>
        </div>

        <div role="radiogroup" aria-label="Ticket Tiers" className="space-y-4">
          {tiers.map((tier) => {
            const isSelected = selectedTierId === tier.id;
            const remaining = Math.max(0, tier.capacity - tier.sold_count);
            const isSoldOut = remaining <= 0;
            const theme = getTierColorTheme(tier.name);

            return (
              <div
                key={tier.id}
                role="radio"
                aria-checked={isSelected}
                aria-disabled={isSoldOut}
                tabIndex={isSoldOut ? -1 : 0}
                onClick={() => !isSoldOut && setSelectedTierId(tier.id)}
                onKeyDown={(e) => handleKeyDownTier(e, tier.id, isSoldOut)}
                className={`relative overflow-hidden p-6 rounded-2xl transition-[background-color,border-color,box-shadow,transform] duration-200 ease-out border text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-[0.99] select-none ${
                  isSoldOut
                    ? "bg-white/[0.01] border-white/5 opacity-40 cursor-not-allowed"
                    : isSelected
                    ? `${theme.selected} cursor-pointer`
                    : `${theme.unselected} cursor-pointer`
                }`}
              >
                <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${theme.bar}`} />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 pl-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xl font-bold text-white uppercase tracking-tight">
                        {tier.name}
                      </h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${theme.badge}`}>
                        {tier.name.toLowerCase().includes("vvip")
                          ? "VVIP"
                          : tier.name.toLowerCase().includes("group")
                          ? "Group"
                          : tier.name.toLowerCase().includes("vip")
                          ? "VIP"
                          : "Standard"}
                      </span>
                    </div>
                    <p className="text-xs text-white/50 mt-0.5">{tier.description}</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className={`text-2xl font-black font-mono ${theme.accentText}`}>
                      KES {tier.price_kes.toLocaleString()}
                    </span>
                    <span className="text-xs text-white/40 block">per ticket</span>
                  </div>
                </div>

                {/* Perks List */}
                {tier.perks && tier.perks.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/5 pl-2">
                    {tier.perks.map((perk, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-white/70">
                        <Check className={`w-3.5 h-3.5 shrink-0 ${theme.accentText}`} />
                        <span>{perk}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Remaining stock badge */}
                <div className="mt-4 flex items-center justify-between text-xs pl-2">
                  {isSoldOut ? (
                    <Badge variant="outline" className="text-[10px] uppercase border-white/20 text-white/40">
                      Sold Out
                    </Badge>
                  ) : (
                    <span className="text-white/50 font-mono text-[11px]">
                      {remaining} spots available
                    </span>
                  )}
                  {isSelected && (
                    <span className={`font-semibold text-xs uppercase flex items-center gap-1 ${theme.accentText}`}>
                      Selected Tier &check;
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Checkout Form Column */}
      <div className="lg:col-span-5">
        <div className="sticky top-28 p-6 sm:p-8 rounded-3xl bg-[#0a0a0a]/95 border border-white/10 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-white/10">
            <Ticket className="w-5 h-5 text-white/70" />
            <h2 className="text-lg font-bold text-white uppercase tracking-wider">
              2. Guest Checkout
            </h2>
          </div>

          {errorMessage && (
            <div role="alert" className="mb-6 p-3 rounded-xl bg-white/5 border border-white/20 text-white text-xs">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Quantity Picker */}
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-wider text-white/60">
                Number of Tickets
              </Label>
              <div className="flex items-center gap-2" role="group" aria-label="Ticket Quantity">
                {[1, 2, 3, 5, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    aria-pressed={quantity === num}
                    onClick={() => setQuantity(num)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-[background-color,color] duration-150 ease-out active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                      quantity === num
                        ? "bg-white text-black font-bold shadow-sm"
                        : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-white/10"
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Buyer Name */}
            <div className="space-y-1.5">
              <Label htmlFor="buyer-name" className="text-xs uppercase tracking-wider text-white/60">
                Full Name
              </Label>
              <Input
                id="buyer-name"
                autoComplete="name"
                placeholder="e.g. Salim Omar"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                required
                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 h-11 focus-visible:ring-2 focus-visible:ring-white"
              />
            </div>

            {/* Buyer Email */}
            <div className="space-y-1.5">
              <Label htmlFor="buyer-email" className="text-xs uppercase tracking-wider text-white/60">
                Email Address (Tickets delivered here)
              </Label>
              <Input
                id="buyer-email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                required
                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 h-11 focus-visible:ring-2 focus-visible:ring-white"
              />
            </div>

            {/* Promo Code */}
            <div className="space-y-1.5">
              <Label htmlFor="promo-code" className="text-xs uppercase tracking-wider text-white/60">
                Promo Code (Optional)
              </Label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <Input
                    id="promo-code"
                    placeholder="Enter promo code"
                    value={promoInput}
                    onChange={(e) => {
                      setPromoInput(e.target.value.toUpperCase());
                      if (promoError) setPromoError(null);
                    }}
                    disabled={Boolean(appliedPromo)}
                    className="pl-9 bg-white/5 border-white/10 text-white placeholder:text-white/30 h-11 uppercase font-mono focus-visible:ring-2 focus-visible:ring-white"
                  />
                </div>
                {appliedPromo ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleRemovePromo}
                    className="h-11 px-3 border-white/20 text-white/80 hover:text-white hover:bg-white/10"
                    aria-label="Remove promo code"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleApplyPromo}
                    disabled={isCheckingPromo || !promoInput.trim()}
                    className="h-11 px-4 border-amber-400/40 text-amber-300 hover:text-black hover:bg-amber-400 font-bold text-xs uppercase tracking-wider"
                  >
                    {isCheckingPromo ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
                  </Button>
                )}
              </div>
              {appliedPromo && (
                <p className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  Code <span className="font-mono font-bold">{appliedPromo.code}</span> applied &mdash; KES {appliedPromo.discountKes.toLocaleString()} off!
                </p>
              )}
              {promoError && (
                <p className="text-[11px] text-red-400 font-medium">{promoError}</p>
              )}
            </div>

            {/* Order Summary */}
            <div className="mt-6 pt-4 border-t border-white/10 space-y-2 text-xs">
              <div className="flex justify-between text-white/50">
                <span>{selectedTier.name} &times; {quantity}</span>
                <span className="font-mono text-white">KES {subtotalPriceKes.toLocaleString()}</span>
              </div>
              {appliedPromo && (
                <div className="flex justify-between text-emerald-400">
                  <span>Promo ({appliedPromo.code})</span>
                  <span className="font-mono font-bold">-KES {discountKes.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-white/50">
                <span>Service & Processing Fee</span>
                <span className="font-mono text-white/80">FREE</span>
              </div>
              <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-white/5">
                <span>Total Due</span>
                <span className="font-mono text-white text-lg">
                  KES {totalPriceKes.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading || !buyerName || !buyerEmail}
              className="w-full mt-6 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-bold text-sm h-12 rounded-xl shadow-[0_0_24px_rgba(245,158,11,0.25)] transition-[filter,transform] duration-150 ease-out active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connecting to checkout...
                </>
              ) : (
                <>
                  Pay KES {totalPriceKes.toLocaleString()} via Paystack
                  <ChevronRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </form>

          {/* Payment Badges */}
          <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[11px] text-white/40 font-mono">
            <div className="flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-white/60" />
              <span>M-Pesa STK</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5 text-white/60" />
              <span>Card</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-white/60" />
              <span>SSL Secured</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
