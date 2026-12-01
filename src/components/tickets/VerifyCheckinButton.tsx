"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { processDoorCheckinAction } from "@/app/actions/checkin";
import { toast } from "sonner";

export function VerifyCheckinButton({ ticketCode }: { ticketCode: string }) {
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const router = useRouter();

  const handleCheckIn = async () => {
    setIsCheckingIn(true);
    try {
      const res = await processDoorCheckinAction(ticketCode);
      if (res.success) {
        setDoneMessage(res.message);
        toast.success("Guest checked in!", { description: res.message });
        router.refresh();
      } else {
        toast.error("Check-in rejected", { description: res.message });
      }
    } catch {
      toast.error("Network error during check-in.");
    } finally {
      setIsCheckingIn(false);
    }
  };

  if (doneMessage) {
    return (
      <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>{doneMessage}</span>
      </div>
    );
  }

  return (
    <Button
      onClick={handleCheckIn}
      disabled={isCheckingIn}
      className="w-full bg-amber-400 hover:bg-amber-300 text-black font-bold h-11 rounded-xl text-sm"
    >
      {isCheckingIn ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          Checking In Guest...
        </>
      ) : (
        <>
          <ShieldCheck className="w-4 h-4 mr-2" />
          Staff: Check In &amp; Mark Ticket Used
        </>
      )}
    </Button>
  );
}
