"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Camera, CheckCircle2, XCircle, Loader2, ShieldCheck, Keyboard, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { processDoorCheckinAction } from "@/app/actions/checkin";

interface ScanResult {
  success: boolean;
  status: string;
  message: string;
  ticketCode?: string;
  buyerName?: string;
  tierName?: string;
}

declare global {
  interface Window {
    jsQR?: (
      data: Uint8ClampedArray,
      width: number,
      height: number,
      options?: { inversionAttempts?: string }
    ) => { data: string } | null;
  }
}

function loadJsQrScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window !== "undefined" && window.jsQR) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[data-jsqr="1"]') as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load QR decoder.")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js";
    script.async = true;
    script.dataset.jsqr = "1";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load QR decoder script."));
    document.head.appendChild(script);
  });
}

export function DoorScannerClient() {
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraActive, setCameraActive] = useState(true);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [scanHistory, setScanHistory] = useState<ScanResult[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processingRef = useRef(false);
  const lastScanRef = useRef<{ value: string; time: number }>({ value: "", time: 0 });

  const processTicketCode = useCallback(async (code: string) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setIsProcessing(true);
    try {
      const res = await processDoorCheckinAction(code);
      const result: ScanResult = {
        success: res.success,
        status: res.status,
        message: res.message,
        ticketCode: res.ticketCode || code,
        buyerName: res.buyerName,
        tierName: res.tierName,
      };

      setScanResult(result);
      setScanHistory((prev) => [result, ...prev.slice(0, 19)]);
    } catch {
      setScanResult({
        success: false,
        status: "NOT_FOUND",
        message: "Network error during check-in validation.",
      });
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  }, []);

  useEffect(() => {
    if (!cameraActive || cameraError) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraReady(false);
      return;
    }

    let cancelled = false;
    let timerId: ReturnType<typeof setInterval> | null = null;

    const startScanner = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("Camera API not available in this browser. Use Manual Code Entry below.");
        }

        await loadJsQrScript();
        if (cancelled) return;

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          setCameraReady(true);
        }

        timerId = setInterval(() => {
          if (cancelled || processingRef.current) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (!v || !c || v.readyState < 2 || !window.jsQR) return;

          const vw = v.videoWidth;
          const vh = v.videoHeight;
          if (!vw || !vh) return;

          // Downscale slightly for fast pure-JS decoding
          const targetW = Math.min(640, vw);
          const targetH = Math.round((vh / vw) * targetW);
          if (c.width !== targetW || c.height !== targetH) {
            c.width = targetW;
            c.height = targetH;
          }

          const ctx = c.getContext("2d", { willReadFrequently: true });
          if (!ctx) return;

          ctx.drawImage(v, 0, 0, targetW, targetH);
          const imageData = ctx.getImageData(0, 0, targetW, targetH);
          const decoded = window.jsQR(imageData.data, targetW, targetH, {
            inversionAttempts: "dontInvert",
          });

          if (decoded?.data) {
            const rawValue = decoded.data.trim();
            const now = Date.now();
            if (
              rawValue &&
              !(lastScanRef.current.value === rawValue && now - lastScanRef.current.time < 3500)
            ) {
              lastScanRef.current = { value: rawValue, time: now };
              processTicketCode(rawValue);
            }
          }
        }, 250);
      } catch (err: any) {
        if (cancelled) return;
        const msg =
          err?.name === "NotAllowedError"
            ? "Camera permission denied. Please allow camera access in your browser settings, or use Manual Code Entry below."
            : err?.name === "NotFoundError"
            ? "No camera detected on this device. Use Manual Code Entry below."
            : err?.message || "Unable to start camera. Use Manual Code Entry below.";
        setCameraError(msg);
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      if (timerId) clearInterval(timerId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [cameraActive, cameraError, processTicketCode]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode || isProcessing) return;
    await processTicketCode(manualCode);
    setManualCode("");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-white/70 text-xs font-semibold uppercase tracking-widest mb-3">
          Gate Control &amp; Door Scanner
        </div>
        <h1 className="text-3xl font-black text-white uppercase tracking-tight">
          QR Ticket Scanner
        </h1>
        <p className="text-white/50 text-xs sm:text-sm mt-1">
          Scan QR codes directly with your device camera or enter code manually. Each ticket can only be checked in once.
        </p>
      </div>

      {/* Main Scanner Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Camera / Visual Viewfinder */}
        <div className="md:col-span-7 space-y-4">
          <div className="relative rounded-3xl overflow-hidden bg-black border-2 border-white/10 shadow-2xl min-h-[340px] flex items-center justify-center">
            {cameraActive && !cameraError ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-[340px] object-cover"
                />
                <canvas ref={canvasRef} className="hidden" />
                {!cameraReady && (
                  <div className="absolute inset-0 bg-black/80 flex items-center justify-center gap-2 text-white/70 text-xs font-mono">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Starting Camera...
                  </div>
                )}
                {cameraReady && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-52 h-52 border-2 border-amber-400/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                  </div>
                )}
              </>
            ) : cameraError ? (
              <div className="p-8 text-center text-white/60 max-w-sm space-y-3">
                <AlertTriangle className="w-10 h-10 mx-auto text-amber-400" />
                <p className="text-xs sm:text-sm leading-relaxed">{cameraError}</p>
                <Button
                  onClick={() => {
                    setCameraError(null);
                    setCameraActive(true);
                  }}
                  className="bg-amber-400 hover:bg-amber-300 text-black font-bold text-xs"
                >
                  Retry Camera
                </Button>
              </div>
            ) : (
              <div className="p-8 text-center text-white/40">
                <Camera className="w-12 h-12 mx-auto mb-3 text-white/30" />
                <p className="text-sm">Camera paused</p>
                <Button
                  onClick={() => setCameraActive(true)}
                  className="mt-4 bg-white text-black font-semibold text-xs focus-visible:ring-2 focus-visible:ring-white"
                >
                  Activate Camera
                </Button>
              </div>
            )}

            {isProcessing && (
              <div className="absolute inset-0 bg-black/80 flex items-center justify-center gap-2 text-white font-mono text-sm z-20">
                <Loader2 className="w-6 h-6 animate-spin text-white" />
                Validating Ticket...
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-white/50">
            <span>{cameraReady ? "Camera active & listening" : "Camera standby"}</span>
            <button
              onClick={() => setCameraActive(!cameraActive)}
              className="text-white underline underline-offset-4 hover:text-white/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white rounded"
            >
              {cameraActive ? "Pause Camera" : "Resume Camera"}
            </button>
          </div>

          {/* Manual Input Form */}
          <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/10">
            <form onSubmit={handleManualSubmit} className="space-y-2">
              <div className="flex items-center gap-2 text-xs uppercase font-bold text-white/70">
                <Keyboard className="w-3.5 h-3.5 text-white/70" />
                Manual Code Entry
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. CNA-TKT-884920"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  className="bg-white/5 border-white/10 text-white font-mono uppercase h-11 focus-visible:ring-2 focus-visible:ring-white"
                />
                <Button
                  type="submit"
                  disabled={isProcessing || !manualCode}
                  className="bg-white hover:bg-white/90 text-black font-semibold h-11 shrink-0 focus-visible:ring-2 focus-visible:ring-white"
                >
                  Check In
                </Button>
              </div>
            </form>
          </div>
        </div>

        {/* Scan Result Feedback Banner & History */}
        <div className="md:col-span-5 space-y-6">
          {/* Result Alert */}
          {scanResult ? (
            <div
              className={`p-6 rounded-3xl border-2 text-center transition-[background-color,border-color,box-shadow] duration-200 ease-out ${
                scanResult.success
                  ? "bg-emerald-500/10 border-emerald-500/60 shadow-2xl"
                  : "bg-rose-500/10 border-rose-500/60 shadow-2xl"
              }`}
            >
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 ${
                  scanResult.success
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-rose-500/20 text-rose-400"
                }`}
              >
                {scanResult.success ? (
                  <CheckCircle2 className="w-10 h-10" />
                ) : (
                  <XCircle className="w-10 h-10" />
                )}
              </div>

              <div
                className={`text-xl font-black uppercase tracking-tight mb-1 ${
                  scanResult.success ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {scanResult.success ? "ACCESS GRANTED" : "ENTRY REJECTED"}
              </div>

              <p className="text-xs font-semibold mb-4 leading-relaxed text-white/70">
                {scanResult.message}
              </p>

              {scanResult.buyerName && (
                <div className="p-3 rounded-xl bg-black/60 border border-white/10 text-left text-xs font-mono space-y-1">
                  <div>Name: <span className="font-bold text-white">{scanResult.buyerName}</span></div>
                  <div>Tier: <span className="text-white font-bold">{scanResult.tierName || "General Pass"}</span></div>
                  <div>Code: <span className="text-white/60">{scanResult.ticketCode}</span></div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 rounded-3xl border border-white/10 bg-white/[0.02] text-center text-white/40">
              <ShieldCheck className="w-12 h-12 mx-auto mb-2 text-white/30" />
              <p className="text-xs uppercase tracking-wider font-bold text-white/60">
                Awaiting Next Scan
              </p>
              <p className="text-[11px] text-white/40 mt-1">
                Scan result will appear here with confirmation.
              </p>
            </div>
          )}

          {/* Recent Scans History */}
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10">
            <h3 className="text-xs font-bold text-white/70 uppercase tracking-wider mb-3">
              Recent Gate Activity ({scanHistory.length})
            </h3>
            {scanHistory.length === 0 ? (
              <p className="text-xs text-white/40 italic">No scans recorded in this session yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {scanHistory.map((h, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-lg bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs font-mono"
                  >
                    <div className="min-w-0 truncate mr-2">
                      <span className="font-bold text-white">
                        {h.success ? "[PASS]" : "[REJECT]"}
                      </span>
                      <span className="text-white/70 ml-2">{h.buyerName || h.ticketCode}</span>
                    </div>
                    <span className="text-[10px] text-white/40 shrink-0">
                      {h.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
