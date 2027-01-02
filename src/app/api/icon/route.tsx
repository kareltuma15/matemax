import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const size = parseInt(searchParams.get("size") ?? "192");
  const radius = Math.round(size * 0.18);
  const fontSize = Math.round(size * 0.44);
  // ?admin=1: fialová ikona aplikace MateMax Admin, ať se na ploše neplete s appkou pro žáky
  const admin = searchParams.get("admin") === "1";

  // ?znacka=1: bílý znak bez pozadí do stavové lišty Androidu (z plné ikony by udělal bílý čtverec)
  const znacka = searchParams.get("znacka") === "1";

  return new ImageResponse(
    (
      <div
        style={{
          background: znacka ? "transparent" : admin ? "#5B55D6" : "#0D1B3E",
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: radius,
          fontSize: znacka ? Math.round(size * 0.62) : fontSize,
          fontWeight: 900,
          color: "#ffffff",
          letterSpacing: "-4px",
        }}
      >
        M²
      </div>
    ),
    { width: size, height: size }
  );
}
