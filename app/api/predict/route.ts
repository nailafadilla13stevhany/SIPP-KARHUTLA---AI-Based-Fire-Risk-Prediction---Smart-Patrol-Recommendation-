import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return NextResponse.json({ success: false, error: "Content-Type must be application/json" }, { status: 400 })
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ success: false, error: "Request body must contain valid JSON" }, { status: 400 })
  }

  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return NextResponse.json({ success: false, error: "Request body must be a JSON object" }, { status: 400 })
  }

  const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, "")
  const apiBaseUrl = configuredBaseUrl || (process.env.NODE_ENV === "development" ? "http://127.0.0.1:5000" : "")
  if (!apiBaseUrl) {
    return NextResponse.json({
      success: false,
      error: "Backend belum dikonfigurasi. Atur NEXT_PUBLIC_API_BASE_URL ke URL publik API Random Forest.",
    }, { status: 503 })
  }

  try {
    const upstream = await fetch(`${apiBaseUrl}/api/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    })
    const responseBody: unknown = await upstream.json().catch(() => null)
    if (responseBody === null) {
      return NextResponse.json({ success: false, error: "Backend mengembalikan respons yang tidak valid." }, { status: 502 })
    }
    return NextResponse.json(responseBody, { status: upstream.status })
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError"
    return NextResponse.json({
      success: false,
      error: timedOut
        ? "Backend prediksi melewati batas waktu. Periksa layanan API, lalu coba kembali."
        : "Backend prediksi tidak dapat dihubungi. Periksa status layanan API.",
    }, { status: timedOut ? 504 : 502 })
  }
}
