export type RiskCategory = "Rendah" | "Sedang" | "Tinggi" | "Sangat Tinggi"
export type PatrolStatus = "Belum dijadwalkan" | "Direncanakan" | "Sedang dilakukan" | "Selesai"

export type Location = {
  id: string
  name: string
  province: string
  lat: number
  lng: number
  temperature: number
  humidity: number
  rainfall: number
  vegetation: "Lembap" | "Sedang" | "Kering"
  riskScore: number
  riskCategory: RiskCategory
  updatedAt: string
}

export type Prediction = {
  id: string
  locationId: string
  locationName: string
  createdAt: string
  temperature: number
  humidity: number
  rainfall: number
  vegetation: Location["vegetation"]
  score: number
  category: RiskCategory
  supportingFactors: string[]
  reducingFactors: string[]
  explanation: string
}

export type Patrol = {
  locationId: string
  status: PatrolStatus
  priority: "Prioritas utama" | "Prioritas tinggi" | "Prioritas normal"
  reason: string
  updatedAt: string
  changes: { id: string; from: PatrolStatus; to: PatrolStatus; at: string }[]
}

export type Activity = {
  id: string
  kind: "prediction" | "patrol" | "status" | "alert"
  title: string
  detail: string
  locationName?: string
  createdAt: string
}

export type Notice = {
  id: string
  title: string
  detail: string
  createdAt: string
  read: boolean
}

export type AppData = {
  locations: Location[]
  predictions: Prediction[]
  patrols: Record<string, Patrol>
  activities: Activity[]
  notices: Notice[]
}

export const STORAGE_KEY = "karhutla-sim-v1"
export const SESSION_KEY = "karhutla-demo-session"

const locations: Location[] = [
  { id: "G-024", name: "Tanjung Leban", province: "Riau", lat: 1.401, lng: 101.736, temperature: 34, humidity: 38, rainfall: 0, vegetation: "Kering", riskScore: 88, riskCategory: "Sangat Tinggi", updatedAt: "08:30 WIB" },
  { id: "G-018", name: "Sungai Pakning", province: "Riau", lat: 1.357, lng: 102.128, temperature: 32, humidity: 46, rainfall: 2, vegetation: "Kering", riskScore: 76, riskCategory: "Sangat Tinggi", updatedAt: "08:24 WIB" },
  { id: "G-031", name: "Bukit Batu", province: "Riau", lat: 1.462, lng: 102.091, temperature: 31, humidity: 55, rainfall: 8, vegetation: "Sedang", riskScore: 61, riskCategory: "Tinggi", updatedAt: "08:18 WIB" },
  { id: "G-052", name: "Pulau Bengkalis", province: "Riau", lat: 1.492, lng: 102.112, temperature: 30, humidity: 67, rainfall: 18, vegetation: "Lembap", riskScore: 39, riskCategory: "Sedang", updatedAt: "08:12 WIB" },
  { id: "G-067", name: "Siak Kecil", province: "Riau", lat: 1.203, lng: 101.911, temperature: 33, humidity: 49, rainfall: 5, vegetation: "Sedang", riskScore: 66, riskCategory: "Tinggi", updatedAt: "08:06 WIB" },
  { id: "G-103", name: "Rantau Panjang", province: "Jambi", lat: -1.318, lng: 102.972, temperature: 29, humidity: 72, rainfall: 24, vegetation: "Lembap", riskScore: 24, riskCategory: "Rendah", updatedAt: "07:58 WIB" },
  { id: "G-119", name: "Pangkalan Bun", province: "Kalimantan Tengah", lat: -2.684, lng: 111.616, temperature: 35, humidity: 41, rainfall: 0, vegetation: "Kering", riskScore: 82, riskCategory: "Sangat Tinggi", updatedAt: "07:51 WIB" },
  { id: "G-141", name: "Sintang", province: "Kalimantan Barat", lat: 0.067, lng: 111.493, temperature: 30, humidity: 61, rainfall: 12, vegetation: "Sedang", riskScore: 48, riskCategory: "Sedang", updatedAt: "07:43 WIB" },
  { id: "G-206", name: "Merauke", province: "Papua Selatan", lat: -8.493, lng: 140.401, temperature: 28, humidity: 78, rainfall: 32, vegetation: "Lembap", riskScore: 17, riskCategory: "Rendah", updatedAt: "07:32 WIB" },
]

const initialStatus = (score: number): PatrolStatus => score >= 75 ? "Direncanakan" : "Belum dijadwalkan"

export function createSeedData(): AppData {
  const stamp = new Date().toISOString()
  const critical = locations.filter((location) => location.riskScore >= 75)
  return {
    locations: locations.map((location) => ({ ...location })),
    predictions: [],
    patrols: Object.fromEntries(locations.map((location) => [location.id, {
      locationId: location.id,
      status: initialStatus(location.riskScore),
      priority: location.riskScore >= 85 ? "Prioritas utama" : location.riskScore >= 70 ? "Prioritas tinggi" : "Prioritas normal",
      reason: `${location.vegetation} · ${location.temperature}°C · kelembapan ${location.humidity}%`,
      updatedAt: stamp,
      changes: [],
    } satisfies Patrol])),
    activities: [],
    notices: critical.map((location, index) => ({
      id: `seed-${location.id}`,
      title: `Risiko ${location.riskCategory.toLowerCase()} terdeteksi`,
      detail: `${location.name}, ${location.province} · skor ${location.riskScore}/100`,
      createdAt: new Date(Date.now() - index * 60000).toISOString(),
      read: false,
    })),
  }
}

export function readData(): AppData {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored) return JSON.parse(stored) as AppData
  } catch {
    window.localStorage.removeItem(STORAGE_KEY)
  }
  const seed = createSeedData()
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed))
  return seed
}

export function saveData(data: AppData) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function categoryForScore(score: number): RiskCategory {
  if (score >= 76) return "Sangat Tinggi"
  if (score >= 51) return "Tinggi"
  if (score >= 26) return "Sedang"
  return "Rendah"
}

export function calculateRisk(input: { temperature: number; humidity: number; rainfall: number; vegetation: Location["vegetation"] }) {
  const factors: string[] = []
  const reductions: string[] = []
  let score = 10
  const heat = Math.max(0, Math.min(30, (input.temperature - 24) * 2))
  score += heat
  if (heat > 0) factors.push(`${input.temperature >= 33 ? "Suhu tinggi" : "Suhu hangat"} ${input.temperature}°C (+${heat} poin)`)
  else reductions.push(`Suhu ${input.temperature}°C tidak menambah faktor panas`)
  const dryness = Math.max(0, Math.min(25, (65 - input.humidity) * 0.45))
  score += dryness
  if (dryness > 0) factors.push(`${input.humidity < 45 ? "Kelembapan rendah" : "Kelembapan sedang"} ${input.humidity}% (+${Math.round(dryness)} poin)`)
  else reductions.push(`Kelembapan ${input.humidity}% tidak menambah faktor kekeringan`)
  const rain = input.rainfall <= 0 ? 20 : input.rainfall < 5 ? 14 : input.rainfall < 15 ? 8 : input.rainfall < 30 ? 3 : 0
  score += rain
  if (rain > 0) factors.push(`${input.rainfall < 5 ? "Curah hujan sangat rendah" : "Curah hujan rendah"} ${input.rainfall} mm (+${rain} poin)`)
  else reductions.push(`Curah hujan ${input.rainfall} mm tidak menambah faktor kekeringan`)
  const vegetation = input.vegetation === "Kering" ? 25 : input.vegetation === "Sedang" ? 12 : 0
  score += vegetation
  if (vegetation > 0) factors.push(`Vegetasi ${input.vegetation.toLowerCase()} menambah potensi terbakar (+${vegetation} poin)`)
  else reductions.push("Vegetasi lembap mengurangi potensi penyalaan")
  score = Math.max(0, Math.min(100, Math.round(score)))
  if (factors.length === 0) factors.push("Tidak ada faktor cuaca ekstrem pada parameter yang dimasukkan")
  if (reductions.length === 0) reductions.push("Belum ada faktor mitigasi dominan")
  const category = categoryForScore(score)
  return {
    score,
    category,
    supportingFactors: factors,
    reducingFactors: reductions,
    explanation: `Skor ${score}/100 dihitung dari suhu, kelembapan, curah hujan, dan kondisi vegetasi dengan aturan berbobot. Kategori ${category.toLowerCase()} menggunakan rentang skor yang tetap.`,
  }
}

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

export const demoUser = { name: "Admin Karhutla", username: "admin", email: "admin@karhutla.id", role: "Administrator" }
