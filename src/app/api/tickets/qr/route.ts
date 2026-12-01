import { NextResponse } from "next/server";
import QRCode from "qrcode";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code")?.trim();

  if (!code || code.length > 100) {
    return NextResponse.json({ error: "Invalid ticket code" }, { status: 400 });
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://coastalnganyaawards.com"
  ).replace(/\/$/, "");
  const verifyUrl = `${siteUrl}/verify/${encodeURIComponent(code)}`;

  try {
    const pngBuffer = await QRCode.toBuffer(verifyUrl, {
      width: 260,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    });

    return new NextResponse(new Uint8Array(pngBuffer), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (err: any) {
    console.error("[QR Image API Error]:", err?.message);
    return NextResponse.json({ error: "Failed to generate QR code" }, { status: 500 });
  }
}
