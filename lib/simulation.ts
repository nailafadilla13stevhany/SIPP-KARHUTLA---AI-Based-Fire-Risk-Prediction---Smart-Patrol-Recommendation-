export type RiskCategory = "Rendah" | "Sedang" | "Tinggi" | "Sangat Tinggi"
export type RiskProbabilities = Record<RiskCategory, number>
export type PatrolStatus = "Belum dijadwalkan" | "Direncanakan" | "Sedang dilakukan" | "Selesai"
export type PatrolPriority = "Prioritas utama" | "Prioritas tinggi" | "Prioritas normal" | "Prioritas monitoring"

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
  riskConfidence: number | null
  riskCategory: RiskCategory | null
  updatedAt: string
}

export type PredictionMetrics = {
  datasetRows: number
  trainRows: number
  testRows: number
  accuracy: number
  precisionMacro: number
  recallMacro: number
  f1Macro: number
  confusionMatrix: number[][]
  confusionMatrixLabels: RiskCategory[]
  trainingSeconds: number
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
  category: RiskCategory
  classProbabilities: RiskProbabilities
  model: string
  datasetProvenance: string
  metrics: PredictionMetrics
  trainedAt: string
}

export type Patrol = {
  locationId: string
  status: PatrolStatus
  priority: PatrolPriority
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

export const STORAGE_KEY = "karhutla-random-forest-v2"
export const SESSION_KEY = "karhutla-demo-session"

const locations: Location[] = [
  { id: "G-024", name: "Tanjung Leban", province: "Riau", lat: 1.401, lng: 101.736, temperature: 34, humidity: 38, rainfall: 0, vegetation: "Kering", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
  { id: "G-018", name: "Sungai Pakning", province: "Riau", lat: 1.357, lng: 102.128, temperature: 32, humidity: 46, rainfall: 2, vegetation: "Kering", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
  { id: "G-031", name: "Bukit Batu", province: "Riau", lat: 1.462, lng: 102.091, temperature: 31, humidity: 55, rainfall: 8, vegetation: "Sedang", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
  { id: "G-052", name: "Pulau Bengkalis", province: "Riau", lat: 1.492, lng: 102.112, temperature: 30, humidity: 67, rainfall: 18, vegetation: "Lembap", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
  { id: "G-067", name: "Siak Kecil", province: "Riau", lat: 1.203, lng: 101.911, temperature: 33, humidity: 49, rainfall: 5, vegetation: "Sedang", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
  { id: "G-103", name: "Rantau Panjang", province: "Jambi", lat: -1.318, lng: 102.972, temperature: 29, humidity: 72, rainfall: 24, vegetation: "Lembap", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
  { id: "G-119", name: "Pangkalan Bun", province: "Kalimantan Tengah", lat: -2.684, lng: 111.616, temperature: 35, humidity: 41, rainfall: 0, vegetation: "Kering", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
  { id: "G-141", name: "Sintang", province: "Kalimantan Barat", lat: 0.067, lng: 111.493, temperature: 30, humidity: 61, rainfall: 12, vegetation: "Sedang", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
  { id: "G-206", name: "Merauke", province: "Papua Selatan", lat: -8.493, lng: 140.401, temperature: 28, humidity: 78, rainfall: 32, vegetation: "Lembap", riskConfidence: null, riskCategory: null, updatedAt: "Belum diprediksi" },
]

export function createSeedData(): AppData {
  return {
    locations: locations.map((location) => ({ ...location })),
    predictions: [],
    patrols: {},
    activities: [],
    notices: [],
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

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

export const demoUser = { name: "Admin Karhutla", username: "admin", email: "admin@karhutla.id", role: "Administrator" }
