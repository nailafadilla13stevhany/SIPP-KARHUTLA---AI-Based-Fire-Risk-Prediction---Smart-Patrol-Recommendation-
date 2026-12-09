"use client"

import dynamic from "next/dynamic"
import { useEffect, useMemo, useState } from "react"
import { Activity, Bell, Check, ChevronDown, ChevronRight, ClipboardList, CloudRain, Compass, Flame, Gauge, Home, Layers3, Leaf, LogOut, Map as MapIcon, Menu, Search, Shield, SlidersHorizontal, Thermometer, UserRound, Wind, X } from "lucide-react"
import { createSeedData, demoUser, formatDate, newId, readData, saveData, SESSION_KEY, type AppData, type Location, type Patrol, type PatrolStatus, type Prediction, type RiskCategory, type RiskProbabilities } from "@/lib/simulation"

const MonitoringMap = dynamic(() => import("@/components/map-view").then((module) => module.MonitoringMap), { ssr: false, loading: () => <div className="map-loading">Memuat peta pemantauan…</div> })

type Screen = "overview" | "map" | "prediction" | "patrol" | "history" | "profile"
const navItems: { id: Screen; label: string; icon: typeof Home }[] = [
  { id: "overview", label: "Ringkasan", icon: Home },
  { id: "map", label: "Peta risiko", icon: MapIcon },
  { id: "prediction", label: "Prediksi risiko", icon: Gauge },
  { id: "patrol", label: "Rekomendasi patroli", icon: Compass },
  { id: "history", label: "Riwayat aktivitas", icon: ClipboardList },
]
const riskClass = (risk: RiskCategory | null) => risk === "Sangat Tinggi" ? "risk-critical" : risk === "Tinggi" ? "risk-high" : risk === "Sedang" ? "risk-medium" : risk === "Rendah" ? "risk-low" : "risk-unknown"
const riskOrder: Record<RiskCategory, number> = { "Rendah": 0, "Sedang": 1, "Tinggi": 2, "Sangat Tinggi": 3 }
const statusOptions: PatrolStatus[] = ["Belum dijadwalkan", "Direncanakan", "Sedang dilakukan", "Selesai"]

export function KarhutlaApp() {
  const [authenticated, setAuthenticated] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [data, setData] = useState<AppData | null>(null)
  const [screen, setScreen] = useState<Screen>("overview")
  const [userMenu, setUserMenu] = useState(false)
  const [noticeMenu, setNoticeMenu] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [loginName, setLoginName] = useState("")
  const [loginPassword, setLoginPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loginError, setLoginError] = useState("")
  const [loginLoading, setLoginLoading] = useState(false)
  const [toast, setToast] = useState("")

  useEffect(() => {
    setAuthenticated(window.sessionStorage.getItem(SESSION_KEY) === "active")
    setData(readData())
    setCheckingSession(false)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timeout = window.setTimeout(() => setToast(""), 3200)
    return () => window.clearTimeout(timeout)
  }, [toast])

  const persist = (next: AppData) => {
    setData(next)
    saveData(next)
  }

  const unreadCount = data?.notices.filter((notice) => !notice.read).length ?? 0

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoginError("")
    setLoginLoading(true)
    await new Promise((resolve) => window.setTimeout(resolve, 450))
    if (loginName.trim().toLowerCase() === "admin" && loginPassword === "Karhutla123") {
      window.sessionStorage.setItem(SESSION_KEY, "active")
      setAuthenticated(true)
      setScreen("overview")
      setToast("Berhasil masuk ke ruang operasi")
      setLoginPassword("")
    } else {
      setLoginError("Username atau kata sandi tidak sesuai. Silakan coba lagi.")
    }
    setLoginLoading(false)
  }

  function logout() {
    window.sessionStorage.removeItem(SESSION_KEY)
    setAuthenticated(false)
    setUserMenu(false)
    setLoginName("")
    setLoginPassword("")
    setToast("Sesi Anda telah berakhir")
  }

  if (checkingSession || !data) return <main className="boot-screen"><div className="loading-mark"><Shield size={23} /></div><p>Menyiapkan ruang operasi…</p></main>
  if (!authenticated) return <LoginScreen name={loginName} password={loginPassword} error={loginError} loading={loginLoading} showPassword={showPassword} onName={setLoginName} onPassword={setLoginPassword} onShowPassword={() => setShowPassword((value) => !value)} onSubmit={handleLogin} />

  const activeTitle = navItems.find((item) => item.id === screen)?.label ?? "Profil administrator"
  const unreadNotices = data.notices.filter((notice) => !notice.read)
  const markNoticeRead = (id: string) => {
    const next = { ...data, notices: data.notices.map((notice) => notice.id === id ? { ...notice, read: true } : notice) }
    persist(next)
  }
  const resetData = () => {
    if (!window.confirm("Reset seluruh data simulasi ke kondisi awal? Perubahan, prediksi, dan riwayat saat ini akan dihapus.")) return
    persist(createSeedData())
    setToast("Data simulasi telah direset")
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`}>
        <div className="brand-lockup"><div className="brand-symbol"><Shield size={23} strokeWidth={2.3} /><Flame className="brand-flame" size={11} /></div><div><strong>SIPP KARHUTLA</strong><span>Sistem Informasi Pencegahan</span></div><button className="mobile-close icon-button" onClick={() => setMobileNavOpen(false)} aria-label="Tutup navigasi"><X size={18} /></button></div>
        <div className="workspace-label">RUANG OPERASI</div>
        <nav className="side-nav" aria-label="Navigasi utama">
          {navItems.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => { setScreen(id); setMobileNavOpen(false) }} className={`nav-link ${screen === id ? "nav-active" : ""}`}><Icon size={18} /><span>{label}</span>{id === "patrol" && <span className="nav-count">{data.locations.filter((location) => location.riskCategory !== null && riskOrder[location.riskCategory] >= riskOrder["Tinggi"]).length}</span>}</button>)}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-simulation"><div className="simulation-icon"><Activity size={16} /></div><div><strong>Mode simulasi aktif</strong><span>Data demonstrasi, bukan aktual</span></div><span className="pulse-dot" /></div>
        <button className="reset-button" onClick={resetData}><Layers3 size={15} /> Reset data simulasi</button>
        <button className="sidebar-user" onClick={() => setScreen("profile")}><div className="avatar">AK</div><div className="sidebar-user-copy"><strong>Admin Karhutla</strong><span>Administrator</span></div><ChevronDown size={15} /></button>
      </aside>
      {mobileNavOpen && <button className="mobile-scrim" aria-label="Tutup menu navigasi" onClick={() => setMobileNavOpen(false)} />}
      <main className="main-panel">
        <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-button" onClick={() => setMobileNavOpen(true)} aria-label="Buka navigasi"><Menu size={20} /></button><div className="breadcrumb"><span>Karhutla</span><ChevronRight size={14} /><strong>{activeTitle}</strong></div></div><div className="topbar-actions"><div className="date-chip"><span className="live-dot" /> SIMULASI · {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date())}</div><div className="popover-wrap"><button className={`icon-button notification-trigger ${unreadCount ? "has-notice" : ""}`} aria-label={`Notifikasi, ${unreadCount} belum dibaca`} onClick={() => { setNoticeMenu((open) => !open); setUserMenu(false) }}><Bell size={19} />{unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}</button>{noticeMenu && <div className="popover notice-popover"><div className="popover-heading"><div><strong>Notifikasi</strong><span>{unreadCount} belum dibaca</span></div><button className="text-button" onClick={() => { persist({ ...data, notices: data.notices.map((notice) => ({ ...notice, read: true })) }); setToast("Semua notifikasi ditandai dibaca") }}>Tandai semua</button></div><div className="notice-list">{data.notices.length ? data.notices.slice(0, 8).map((notice) => <button className={`notice-row ${notice.read ? "notice-read" : ""}`} key={notice.id} onClick={() => markNoticeRead(notice.id)}><span className="notice-mark"><Flame size={15} /></span><span><strong>{notice.title}</strong><small>{notice.detail}</small><time>{formatDate(notice.createdAt)}</time></span>{!notice.read && <i />}</button>) : <div className="empty-copy">Belum ada notifikasi.</div>}</div></div>}</div><div className="popover-wrap"><button className="profile-trigger" onClick={() => { setUserMenu((open) => !open); setNoticeMenu(false) }}><div className="avatar avatar-small">AK</div><span>Admin Karhutla</span><ChevronDown size={14} /></button>{userMenu && <div className="popover user-popover"><button onClick={() => { setScreen("profile"); setUserMenu(false) }}><UserRound size={16} /> Profil administrator</button><button onClick={logout}><LogOut size={16} /> Keluar dari akun</button></div>}</div></div></header>
        <div className="page-content">
          {screen === "overview" && <OverviewPage data={data} onNavigate={setScreen} />}
          {screen === "map" && <MapPage data={data} />}
          {screen === "prediction" && <PredictionPage data={data} onSave={persist} onToast={setToast} />}
          {screen === "patrol" && <PatrolPage data={data} onSave={persist} onToast={setToast} />}
          {screen === "history" && <HistoryPage data={data} />}
          {screen === "profile" && <ProfilePage onLogout={logout} />}
        </div>
      </main>
      {toast && <div role="status" className="toast-message"><span className="toast-check"><Check size={14} /></span>{toast}<button aria-label="Tutup pesan" onClick={() => setToast("")}><X size={14} /></button></div>}
    </div>
  )
}

function LoginScreen({ name, password, error, loading, showPassword, onName, onPassword, onShowPassword, onSubmit }: { name: string; password: string; error: string; loading: boolean; showPassword: boolean; onName: (value: string) => void; onPassword: (value: string) => void; onShowPassword: () => void; onSubmit: (event: React.FormEvent<HTMLFormElement>) => void }) {
  return <main className="login-layout"><section className="login-brand-panel"><div className="login-brand"><div className="brand-symbol brand-symbol-large"><Shield size={35} strokeWidth={2.1} /><Flame className="brand-flame" size={15} /></div><div><strong>SIPP KARHUTLA</strong><span>SISTEM INFORMASI PENCEGAHAN</span></div></div><div className="login-hero-copy"><span className="eyebrow login-eyebrow">RUANG OPERASI TERPADU</span><h1>Lindungi hutan.<br />Bergerak lebih terarah.</h1><p>Pemetaan risiko dan patroli berbasis data untuk mencegah kebakaran hutan dan lahan.</p></div><div className="login-brand-foot"><span className="login-foot-mark"><Shield size={15} /></span><span>Monitoring terpadu untuk hutan Indonesia</span></div><div className="contour contour-one" /><div className="contour contour-two" /><div className="contour contour-three" /></section><section className="login-form-panel"><form className="login-form" onSubmit={onSubmit}><div className="form-greeting"><span className="eyebrow">SELAMAT DATANG</span><h2>Masuk ke ruang operasi</h2><p>Gunakan akun petugas yang telah terdaftar.</p></div>{error && <div className="form-error" role="alert"><X size={16} />{error}</div>}<label className="field-label" htmlFor="login-username">Username / NIP</label><div className="input-wrap"><UserRound size={18} /><input id="login-username" value={name} onChange={(event) => onName(event.target.value)} placeholder="Masukkan username atau NIP" autoComplete="username" required /></div><label className="field-label" htmlFor="login-password">Kata sandi</label><div className="input-wrap"><Shield size={18} /><input id="login-password" value={password} onChange={(event) => onPassword(event.target.value)} placeholder="Masukkan kata sandi" type={showPassword ? "text" : "password"} autoComplete="current-password" required /><button type="button" className="password-toggle" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={onShowPassword}>{showPassword ? <X size={17} /> : <span className="eye-icon">◉</span>}</button></div><div className="login-consent"><span><Check size={13} /></span><div><p>Saya menyetujui pelacakan GPS saat patroli untuk keselamatan dan pencatatan rute.</p><strong><Shield size={12} /> Sesuai UU PDP No. 27/2022</strong></div></div><button type="submit" className="primary-button login-submit" disabled={loading}>{loading ? <><span className="spinner" /> Memverifikasi akses…</> : <><Activity size={17} /> Masuk & sinkronisasi data</>}</button><p className="demo-notice">Akun demonstrasi · bukan autentikasi produksi</p><div className="demo-credentials"><span>Kredensial demo</span><strong>admin</strong><i>/</i><strong>Karhutla123</strong></div></form><div className="offline-note"><span className="offline-pill"><Wind size={13} /> MODE OFFLINE TERSEDIA</span><span>Data simulasi tersimpan pada perangkat ini.</span></div></section></main>
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function StatCard({ icon: Icon, label, value, note, tone }: { icon: typeof Home; label: string; value: string; note: string; tone: string }) {
  return <article className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19} /></div><div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div><span className={`stat-trend ${tone}`}>SIM</span></article>
}

function OverviewPage({ data, onNavigate }: { data: AppData; onNavigate: (screen: Screen) => void }) {
  const locations = data.locations
  const highRisk = locations.filter((location) => location.riskCategory !== null && riskOrder[location.riskCategory] >= riskOrder["Tinggi"])
  const predictedLocations = locations.filter((location) => location.riskConfidence !== null)
  const averageConfidence = predictedLocations.length ? Math.round(predictedLocations.reduce((sum, location) => sum + (location.riskConfidence ?? 0), 0) / predictedLocations.length * 100) : null
  const inProgress = Object.values(data.patrols).filter((patrol) => patrol.status === "Sedang dilakukan").length
  const [filter, setFilter] = useState("all")
  const rows = filter === "all" ? locations : locations.filter((location) => location.riskCategory === filter)
  return <>
    <PageHeading eyebrow="DASHBOARD PEMANTAUAN" title="Selamat pagi, Admin" description="Pantau kondisi risiko dan koordinasikan patroli dari satu tempat." action={<div className="sim-badge"><span className="live-dot" /> SEMUA DATA SIMULASI</div>} />
    <div className="stat-grid"><StatCard icon={MapIcon} label="Lokasi dipantau" value={String(locations.length).padStart(2, "0")} note="Grid demonstrasi aktif" tone="blue-tone" /><StatCard icon={Flame} label="Risiko tinggi" value={String(highRisk.length).padStart(2, "0")} note="Kategori Tinggi & Sangat Tinggi dari model" tone="red-tone" /><StatCard icon={Activity} label="Probabilitas kelas rata-rata" value={averageConfidence === null ? "—" : `${averageConfidence}%`} note={`${predictedLocations.length} lokasi memiliki prediksi tersimpan`} tone="amber-tone" /><StatCard icon={Compass} label="Patroli berlangsung" value={String(inProgress).padStart(2, "0")} note="Status aktivitas saat ini" tone="green-tone" /></div>
    <div className="overview-grid"><section className="panel chart-panel"><div className="panel-header"><div><span className="eyebrow">TREN PEMANTAUAN</span><h2>Jumlah prediksi model</h2></div><span className="mini-tag">7 HARI</span></div><RiskChart predictions={data.predictions} /><div className="chart-legend"><span><i className="legend-line" />Prediksi tersimpan per hari</span><span><i className="legend-point" />Riwayat model</span></div></section><section className="panel priority-panel"><div className="panel-header"><div><span className="eyebrow">PERLU PERHATIAN</span><h2>Lokasi prioritas</h2></div><button className="text-button" onClick={() => onNavigate("patrol")}>Lihat semua <ChevronRight size={14} /></button></div><div className="priority-list">{highRisk.length ? [...highRisk].sort((a, b) => riskOrder[b.riskCategory ?? "Rendah"] - riskOrder[a.riskCategory ?? "Rendah"] || (b.riskConfidence ?? 0) - (a.riskConfidence ?? 0)).slice(0, 4).map((location) => <button key={location.id} className="priority-row" onClick={() => onNavigate("map")}><span className={`priority-pin ${riskClass(location.riskCategory)}`}><Flame size={14} /></span><span className="priority-copy"><strong>{location.name}</strong><small>{location.province} · {location.id}</small></span><span className="priority-score"><strong>{location.riskConfidence === null ? "—" : `${(location.riskConfidence * 100).toFixed(0)}%`}</strong><span className={`risk-pill ${riskClass(location.riskCategory)}`}>{location.riskCategory}</span></span></button>) : <div className="empty-inline">Belum ada hasil klasifikasi model yang tersimpan.</div>}</div></section></div>
    <section className="panel location-table-panel"><div className="panel-header"><div><span className="eyebrow">LOKASI PEMANTAUAN</span><h2>Kondisi terbaru</h2></div><div className="table-tools"><label className="select-wrap" aria-label="Filter kategori risiko"><SlidersHorizontal size={14} /><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">Semua risiko</option><option>Rendah</option><option>Sedang</option><option>Tinggi</option><option>Sangat Tinggi</option></select></label><button className="outline-button" onClick={() => onNavigate("map")}><MapIcon size={15} /> Buka peta</button></div></div><div className="table-scroll"><table><thead><tr><th>Lokasi / ID</th><th>Provinsi</th><th>Kondisi</th><th>Probabilitas tertinggi</th><th>Kategori</th><th>Pembaruan</th></tr></thead><tbody>{rows.map((location) => <LocationRow key={location.id} location={location} />)}</tbody></table>{!rows.length && <div className="empty-copy">Tidak ada lokasi pada filter ini.</div>}</div></section>
  </>
}

function LocationRow({ location, onClick }: { location: Location; onClick?: () => void }) {
  return <tr onClick={onClick} className={onClick ? "clickable-row" : ""}><td><span className="table-location"><span className="location-avatar"><MapIcon size={14} /></span><span><strong>{location.name}</strong><small>{location.id}</small></span></span></td><td>{location.province}</td><td><span className="condition"><Thermometer size={13} />{location.temperature}° <span>·</span><Wind size={13} />{location.humidity}%</span></td><td><span className="score-number">{location.riskConfidence === null ? "—" : `${(location.riskConfidence * 100).toFixed(1)}%`}</span></td><td><span className={`risk-pill ${riskClass(location.riskCategory)}`}><i />{location.riskCategory ?? "Belum diprediksi"}</span></td><td className="muted-cell">{location.updatedAt}</td></tr>
}

function RiskChart({ predictions }: { predictions: Prediction[] }) {
  const today = new Date()
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (6 - index))
    date.setHours(0, 0, 0, 0)
    const dateKey = date.toLocaleDateString("en-CA")
    const count = predictions.filter((prediction) => new Date(prediction.createdAt).toLocaleDateString("en-CA") === dateKey).length
    return { date, count }
  })
  const maxCount = Math.max(...days.map((day) => day.count))
  const chartScale = Math.max(1, maxCount)
  const yLabels = maxCount >= 4 ? [maxCount, Math.round(maxCount * 0.75), Math.round(maxCount * 0.5), Math.round(maxCount * 0.25), 0] : [maxCount, "", "", "", 0]
  const points = days.map(({ count }, index) => `${30 + index * 104},${148 - count / chartScale * 105}`).join(" ")
  return <div className="chart-wrap"><div className="chart-y-labels">{yLabels.map((value, index) => <span key={index}>{value}</span>)}</div><svg className="risk-chart" viewBox="0 0 680 170" preserveAspectRatio="none" role="img" aria-label="Jumlah prediksi Random Forest tersimpan per hari selama tujuh hari"><defs><linearGradient id="risk-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#1e408f" stopOpacity=".17" /><stop offset="100%" stopColor="#1e408f" stopOpacity="0" /></linearGradient></defs>{[35,63,91,119,147].map((y) => <line key={y} x1="24" x2="668" y1={y} y2={y} stroke="#e9edf4" strokeDasharray="3 5" />)}<polygon points={`30,150 ${points} 654,150`} fill="url(#risk-fill)" /><polyline points={points} fill="none" stroke="#244393" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />{days.map(({ count }, index) => <circle key={index} cx={30 + index * 104} cy={148 - count / chartScale * 105} r="4" fill="#fff" stroke="#244393" strokeWidth="2.5" />)}</svg><div className="chart-x-labels">{days.map(({ date }) => <span key={date.toISOString()}>{new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(date)}</span>)}</div></div>
}

function MapPage({ data }: { data: AppData }) {
  const [filter, setFilter] = useState<RiskCategory | "all">("all")
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState(data.locations[0]?.id ?? "")
  const filteredSearch = data.locations.filter((location) => `${location.name} ${location.province} ${location.id}`.toLowerCase().includes(query.toLowerCase()))
  const selected = data.locations.find((location) => location.id === selectedId) ?? filteredSearch[0]
  return <><PageHeading eyebrow="PEMETAAN GEOSPASIAL" title="Peta risiko kebakaran" description="Lokasi contoh dan kondisi pengamatan. Kategori risiko hanya muncul setelah Random Forest dijalankan." action={<div className="sim-badge"><span className="live-dot" /> LOKASI CONTOH</div>} /><section className="panel map-panel"><div className="map-toolbar"><div className="map-search"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari grid 1×1 km atau lokasi…" aria-label="Cari lokasi pemantauan" />{query && <button className="clear-search" onClick={() => setQuery("")} aria-label="Hapus pencarian"><X size={14} /></button>}</div><label className="select-wrap map-filter"><SlidersHorizontal size={14} /><select value={filter} onChange={(event) => setFilter(event.target.value as RiskCategory | "all")} aria-label="Filter tingkat risiko"><option value="all">Semua kategori</option><option>Rendah</option><option>Sedang</option><option>Tinggi</option><option>Sangat Tinggi</option></select></label></div><div className="map-content"><MonitoringMap locations={filteredSearch} selectedId={selected?.id ?? ""} onSelect={setSelectedId} filter={filter} />{selected && <aside className="location-detail-card"><div className="detail-head"><div><span className="eyebrow">GRID {selected.id} · 1 × 1 KM</span><h2>{selected.name}</h2><p>{selected.province}</p></div><span className={`risk-pill ${riskClass(selected.riskCategory)}`}>{selected.riskCategory ?? "Belum diprediksi"}</span></div><div className="risk-score-large"><span>Probabilitas keluaran kategori</span><strong>{selected.riskConfidence === null ? "Belum diprediksi" : `${(selected.riskConfidence * 100).toFixed(1)}%`}</strong><div className="risk-progress"><span style={{ width: `${(selected.riskConfidence ?? 0) * 100}%` }} /></div></div><div className="weather-grid"><WeatherValue icon={Thermometer} label="Suhu" value={`${selected.temperature}°C`} /><WeatherValue icon={Wind} label="Kelembapan" value={`${selected.humidity}%`} /><WeatherValue icon={CloudRain} label="Curah hujan" value={`${selected.rainfall} mm`} /><WeatherValue icon={Leaf} label="Vegetasi" value={selected.vegetation} /></div><div className="coordinate-line"><MapIcon size={14} /><span>{selected.lat.toFixed(3)}° LS, {selected.lng.toFixed(3)}° BT</span></div><div className="detail-foot">Diperbarui {selected.riskCategory ? formatDate(selected.updatedAt) : selected.updatedAt} · Contoh</div></aside>}</div><div className="map-legend"><span className="eyebrow">TINGKAT RISIKO</span>{(["Sangat Tinggi", "Tinggi", "Sedang", "Rendah"] as RiskCategory[]).map((risk) => <span key={risk}><i className={`legend-dot ${riskClass(risk)}`} />{risk}</span>)}<span><i className="legend-dot risk-unknown" />Belum diprediksi</span></div></section></>
}

function WeatherValue({ icon: Icon, label, value }: { icon: typeof Home; label: string; value: string }) {
  return <div className="weather-value"><span><Icon size={14} />{label}</span><strong>{value}</strong></div>
}

function PredictionPage({ data, onSave, onToast }: { data: AppData; onSave: (data: AppData) => void; onToast: (message: string) => void }) {
  const [locationId, setLocationId] = useState(data.locations[0]?.id ?? "")
  const [temperature, setTemperature] = useState("34")
  const [humidity, setHumidity] = useState("38")
  const [rainfall, setRainfall] = useState("0")
  const [vegetation, setVegetation] = useState<Location["vegetation"]>("Kering")
  const [result, setResult] = useState<Prediction | null>(null)
  const [error, setError] = useState("")
  const [calculating, setCalculating] = useState(false)
  const location = data.locations.find((item) => item.id === locationId)

  async function calculate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const temp = Number(temperature)
    const humid = Number(humidity)
    const rain = Number(rainfall)
    if (!location || !Number.isFinite(temp) || temp < 0 || temp > 60 || !Number.isFinite(humid) || humid < 0 || humid > 100 || !Number.isFinite(rain) || rain < 0 || rain > 500) {
      setError("Periksa nilai: suhu 0–60°C, kelembapan 0–100%, hujan 0–500 mm.")
      return
    }

    setError("")
    setResult(null)
    setCalculating(true)
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 20000)
    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ temperature: temp, humidity: humid, rainfall: rain, vegetation }),
        signal: controller.signal,
      })
      const payload: unknown = await response.json().catch(() => null)
      if (!response.ok) {
        const message = typeof payload === "object" && payload !== null && "error" in payload && typeof payload.error === "string" ? payload.error : "Layanan prediksi menolak permintaan."
        throw new Error(message)
      }

      const apiResult = validatePredictionResponse(payload)
      const stamp = new Date().toISOString()
      const prediction: Prediction = {
        id: newId(),
        locationId,
        locationName: location.name,
        createdAt: stamp,
        temperature: temp,
        humidity: humid,
        rainfall: rain,
        vegetation,
        category: apiResult.riskCategory,
        classProbabilities: apiResult.classProbabilities,
        model: apiResult.model,
        datasetProvenance: apiResult.datasetProvenance,
        metrics: apiResult.metrics,
        trainedAt: apiResult.trainedAt,
      }
      const classProbability = apiResult.classProbabilities[apiResult.riskCategory]
      const updatedLocations = data.locations.map((item) => item.id === locationId
        ? { ...item, temperature: temp, humidity: humid, rainfall: rain, vegetation, riskCategory: apiResult.riskCategory, riskConfidence: classProbability, updatedAt: stamp }
        : item)
      const existingPatrol = data.patrols[locationId]
      const priorityByCategory: Record<RiskCategory, Patrol["priority"]> = {
        "Rendah": "Prioritas monitoring",
        "Sedang": "Prioritas normal",
        "Tinggi": "Prioritas tinggi",
        "Sangat Tinggi": "Prioritas utama",
      }
      const patrol: Patrol = {
        locationId,
        status: existingPatrol?.status ?? "Belum dijadwalkan",
        priority: priorityByCategory[apiResult.riskCategory],
        reason: `${apiResult.model} mengklasifikasikan kondisi ini sebagai ${apiResult.riskCategory}. Prioritas mengikuti urutan kategori model; klasifikasi tidak diubah.`,
        updatedAt: stamp,
        changes: existingPatrol?.changes ?? [],
      }
      const newNotice = { id: newId(), title: "Prediksi Random Forest baru", detail: `${location.name} · ${apiResult.riskCategory}`, createdAt: stamp, read: false }
      onSave({
        ...data,
        locations: updatedLocations,
        predictions: [prediction, ...data.predictions],
        patrols: { ...data.patrols, [locationId]: patrol },
        activities: [{ id: newId(), kind: "prediction", title: "Prediksi Random Forest berhasil", detail: `${apiResult.riskCategory} · probabilitas keluaran tertinggi ${(classProbability * 100).toFixed(1)}%`, locationName: location.name, createdAt: stamp }, ...data.activities],
        notices: [newNotice, ...data.notices],
      })
      let supabaseSaved = false
      try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, "")
        const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()
        if (!supabaseUrl || !supabaseKey) {
          throw new Error("NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum dikonfigurasi.")
        }

        const probabilitiesAsPercent = Object.fromEntries(
          Object.entries(apiResult.classProbabilities).map(([category, probability]) => [category, probability * 100]),
        )
        const supabaseResponse = await fetch(`${supabaseUrl}/rest/v1/prediction_history`, {
          method: "POST",
         
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          "Content-Profile": "public",
          Prefer: "return=minimal",
        },

          body: JSON.stringify({
            id: crypto.randomUUID(),
            created_at: stamp,
            temperature: temp,
            humidity: humid,
            rainfall: rain,
            vegetation,
            predicted_risk: apiResult.riskCategory,
            confidence: classProbability * 100,
            probabilities: probabilitiesAsPercent,
            model_version: apiResult.model,
            location_id: locationId,
          }),
        })

        if (!supabaseResponse.ok) {
          const detail = await supabaseResponse.text()
          throw new Error(`Supabase menolak penyimpanan (${supabaseResponse.status}): ${detail.slice(0, 240)}`)
        }
        supabaseSaved = true
      } catch (supabaseError) {
        console.error("Gagal menyimpan riwayat prediksi ke Supabase:", supabaseError)
      }

      setResult(prediction)
      onToast(supabaseSaved
        ? "Prediksi berhasil dan tersimpan di Supabase"
        : "Prediksi berhasil; Supabase belum menyimpan data. Riwayat lokal tetap tersedia.")
    } catch (requestError) {
      const message = requestError instanceof Error && requestError.name === "AbortError"
        ? "Permintaan ke backend melewati batas waktu. Periksa layanan API, lalu coba kembali."
        : requestError instanceof Error
          ? requestError.message
          : "Prediksi gagal karena respons backend tidak dapat diproses."
      setError(message)
    } finally {
      window.clearTimeout(timeoutId)
      setCalculating(false)
    }
  }

  return <><PageHeading eyebrow="KLASIFIKASI MACHINE LEARNING" title="Prediksi risiko kebakaran" description="Kirim parameter cuaca dan vegetasi ke model Random Forest yang telah dilatih." action={<div className="sim-badge"><span className="live-dot" /> RANDOM FOREST API</div>} /><div className="prediction-grid"><section className="panel form-panel"><div className="panel-header"><div><span className="eyebrow">PARAMETER PENGAMATAN</span><h2>Input kondisi lokasi</h2></div><span className="step-mark">01</span></div><form onSubmit={calculate}><label className="form-field"><span>Lokasi pemantauan</span><select value={locationId} onChange={(event) => setLocationId(event.target.value)}>{data.locations.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.province} ({item.id})</option>)}</select></label><div className="input-grid"><label className="form-field"><span>Suhu udara <small>°C</small></span><div className="number-input"><Thermometer size={16} /><input type="number" min="0" max="60" step="0.1" value={temperature} onChange={(event) => setTemperature(event.target.value)} required /><span>°C</span></div></label><label className="form-field"><span>Kelembapan <small>%</small></span><div className="number-input"><Wind size={16} /><input type="number" min="0" max="100" value={humidity} onChange={(event) => setHumidity(event.target.value)} required /><span>%</span></div></label><label className="form-field"><span>Curah hujan <small>mm / 24 jam</small></span><div className="number-input"><CloudRain size={16} /><input type="number" min="0" max="500" step="0.1" value={rainfall} onChange={(event) => setRainfall(event.target.value)} required /><span>mm</span></div></label><label className="form-field"><span>Kondisi vegetasi</span><select value={vegetation} onChange={(event) => setVegetation(event.target.value as Location["vegetation"])}><option>Kering</option><option>Sedang</option><option>Lembap</option></select></label></div>{error && <div role="alert" className="form-error prediction-error">{error}</div>}<div className="method-note"><Shield size={16} /><span><strong>Metode: Random Forest Classifier</strong>Probabilitas berasal dari model Scikit-learn. Dataset pelatihan adalah data sintetis untuk prototipe, bukan observasi lapangan.</span></div><button type="submit" className="primary-button calculate-button" disabled={calculating}>{calculating ? <><span className="spinner" /> Menghubungi model…</> : <><Gauge size={17} /> {error ? "Coba prediksi kembali" : "Jalankan prediksi"}</>}</button></form></section><section className="panel result-panel"><div className="panel-header"><div><span className="eyebrow">HASIL MODEL</span><h2>Prediksi risiko</h2></div><span className="mini-tag">{result ? "BERHASIL" : "MENUNGGU INPUT"}</span></div>{result ? <PredictionResult result={result} /> : <div className="result-empty"><div className="result-empty-icon"><Gauge size={24} /></div><strong>{calculating ? "Meminta prediksi dari API" : "Belum ada hasil prediksi"}</strong><span>{calculating ? "Hasil akan ditampilkan setelah backend membalas." : "Masukkan kondisi lokasi untuk meminta klasifikasi dari backend Random Forest."}</span></div>}</section></div><section className="panel recent-predictions"><div className="panel-header"><div><span className="eyebrow">RIWAYAT TERBARU</span><h2>Prediksi yang tersimpan</h2></div><span className="mini-tag">{data.predictions.length} HASIL</span></div>{data.predictions.length ? <div className="table-scroll"><table><thead><tr><th>Lokasi</th><th>Parameter</th><th>Probabilitas tertinggi</th><th>Kategori</th><th>Waktu</th></tr></thead><tbody>{data.predictions.slice(0, 5).map((prediction) => <tr key={prediction.id}><td><strong>{prediction.locationName}</strong><small className="block-muted">{prediction.locationId}</small></td><td>{prediction.temperature}° · {prediction.humidity}% · {prediction.rainfall} mm</td><td><strong>{(prediction.classProbabilities[prediction.category] * 100).toFixed(1)}%</strong></td><td><span className={`risk-pill ${riskClass(prediction.category)}`}>{prediction.category}</span></td><td>{formatDate(prediction.createdAt)}</td></tr>)}</tbody></table></div> : <div className="empty-inline">Belum ada hasil Random Forest tersimpan. Prediksi pertama akan tampil di sini.</div>}</section></>
}

function validatePredictionResponse(payload: unknown) {
  const categories: RiskCategory[] = ["Rendah", "Sedang", "Tinggi", "Sangat Tinggi"]
  if (typeof payload !== "object" || payload === null || !("success" in payload) || payload.success !== true || !("prediction" in payload) || typeof payload.prediction !== "object" || payload.prediction === null) {
    throw new Error("Format respons backend tidak sesuai dengan kontrak prediksi.")
  }
  const response = payload.prediction as Record<string, unknown>
  const probabilities = response.class_probabilities
  const evaluation = response.evaluation
  if (typeof response.risk_category !== "string" || !categories.includes(response.risk_category as RiskCategory) || typeof response.model !== "string" || response.model !== "Random Forest Classifier" || typeof response.trained_at_utc !== "string" || typeof response.dataset_provenance !== "string" || typeof probabilities !== "object" || probabilities === null || typeof evaluation !== "object" || evaluation === null) {
    throw new Error("Backend mengembalikan hasil atau informasi model yang tidak lengkap.")
  }
  const classProbabilities = Object.fromEntries(categories.map((category) => [category, (probabilities as Record<string, unknown>)[category]])) as Record<RiskCategory, unknown>
  const values = categories.map((category) => classProbabilities[category])
  if (values.some((value) => typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1) || Math.abs(values.reduce<number>((sum, value) => sum + Number(value), 0) - 1) > 0.02) {
    throw new Error("Probabilitas kelas dari backend tidak valid.")
  }
  const metrics = evaluation as Record<string, unknown>
  const numericMetrics = ["dataset_rows", "train_rows", "test_rows", "accuracy", "precision_macro", "recall_macro", "f1_macro", "training_seconds"]
  const confusionMatrix = metrics.confusion_matrix
  const confusionMatrixLabels = metrics.confusion_matrix_labels
  const validConfusionMatrix = Array.isArray(confusionMatrix) && confusionMatrix.length === categories.length && confusionMatrix.every((row) => Array.isArray(row) && row.length === categories.length && row.every((value) => Number.isInteger(value) && value >= 0))
  const validLabels = Array.isArray(confusionMatrixLabels) && confusionMatrixLabels.length === categories.length && confusionMatrixLabels.every((label, index) => label === categories[index])
  if (numericMetrics.some((key) => typeof metrics[key] !== "number" || !Number.isFinite(metrics[key] as number)) || typeof metrics.dataset_rows !== "number" || typeof metrics.train_rows !== "number" || typeof metrics.test_rows !== "number" || typeof metrics.accuracy !== "number" || typeof metrics.precision_macro !== "number" || typeof metrics.recall_macro !== "number" || typeof metrics.f1_macro !== "number" || typeof metrics.training_seconds !== "number" || !validConfusionMatrix || !validLabels) {
    throw new Error("Metadata evaluasi model dari backend tidak valid.")
  }
  return {
    riskCategory: response.risk_category as RiskCategory,
    classProbabilities: classProbabilities as RiskProbabilities,
    model: response.model,
    datasetProvenance: response.dataset_provenance,
    trainedAt: response.trained_at_utc,
    metrics: {
      datasetRows: metrics.dataset_rows,
      trainRows: metrics.train_rows,
      testRows: metrics.test_rows,
      accuracy: metrics.accuracy,
      precisionMacro: metrics.precision_macro,
      recallMacro: metrics.recall_macro,
      f1Macro: metrics.f1_macro,
      confusionMatrix: metrics.confusion_matrix as number[][],
      confusionMatrixLabels: metrics.confusion_matrix_labels as RiskCategory[],
      trainingSeconds: metrics.training_seconds as number,
    },
  }
}

function PredictionResult({ result }: { result: Prediction }) {
  const confidence = result.classProbabilities[result.category]
  return <div className="result-content">
    <div className={`result-score-box ${riskClass(result.category)}`}><div className="result-score-copy"><span>KLASIFIKASI · {result.locationId}</span><strong>{result.category}</strong><span className={`risk-pill ${riskClass(result.category)}`}>{result.category}</span></div><div className="score-ring" style={{ "--score": `${confidence * 100}%` } as React.CSSProperties}><span>{(confidence * 100).toFixed(0)}%</span></div></div>
    <div className="factor-section"><h3><Gauge size={15} /> Probabilitas keluaran model</h3>{(["Rendah", "Sedang", "Tinggi", "Sangat Tinggi"] as RiskCategory[]).map((category) => <div className="factor-row" key={category}><span className="factor-bullet">·</span><span className={`risk-pill ${riskClass(category)}`}>{category}</span><strong className="probability-value">{(result.classProbabilities[category] * 100).toFixed(1)}%</strong></div>)}</div>
    <div className="factor-section model-metrics"><h3><Shield size={15} /> Evaluasi pada data testing</h3><p className="result-explanation">Data {result.metrics.datasetRows} baris · train {result.metrics.trainRows} (70%) · test {result.metrics.testRows} (30%)</p><p className="result-explanation">Fitur: suhu, kelembapan, curah hujan, vegetasi · Kelas: Rendah, Sedang, Tinggi, Sangat Tinggi.</p><div className="metrics-grid"><span>Akurasi <strong>{(result.metrics.accuracy * 100).toFixed(1)}%</strong></span><span>Precision macro <strong>{(result.metrics.precisionMacro * 100).toFixed(1)}%</strong></span><span>Recall macro <strong>{(result.metrics.recallMacro * 100).toFixed(1)}%</strong></span><span>F1 macro <strong>{(result.metrics.f1Macro * 100).toFixed(1)}%</strong></span></div>
      <div className="table-scroll confusion-matrix-wrap"><table className="confusion-matrix"><caption>Confusion matrix — baris aktual, kolom prediksi</caption><thead><tr><th>Aktual ↓ / Prediksi →</th>{result.metrics.confusionMatrixLabels.map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{result.metrics.confusionMatrix.map((row, index) => <tr key={result.metrics.confusionMatrixLabels[index]}><th scope="row">{result.metrics.confusionMatrixLabels[index]}</th>{row.map((count, cellIndex) => <td key={`${index}-${cellIndex}`}>{count}</td>)}</tr>)}</tbody></table></div>
      <p className="result-explanation">Pelatihan tersimpan {formatDate(result.trainedAt)} · waktu fit {result.metrics.trainingSeconds.toFixed(2)} dtk.</p>
    </div>
    <p className="result-explanation">{result.model}. Angka probabilitas merupakan distribusi suara keluaran model, bukan jaminan ketepatan.</p><p className="result-disclaimer">Sumber data: dataset sintetis untuk pengembangan prototipe. Model belum divalidasi dengan data kejadian atau observasi lapangan.</p></div>
}

function PatrolPage({ data, onSave, onToast }: { data: AppData; onSave: (data: AppData) => void; onToast: (message: string) => void }) {
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selected, setSelected] = useState("")
  const sorted = [...data.locations].filter((location) => location.riskCategory !== null).sort((a, b) => riskOrder[b.riskCategory ?? "Rendah"] - riskOrder[a.riskCategory ?? "Rendah"] || (b.riskConfidence ?? 0) - (a.riskConfidence ?? 0)).filter((location) => {
    const patrol = data.patrols[location.id]
    return Boolean(patrol) && (priorityFilter === "all" || patrol.priority === priorityFilter) && (statusFilter === "all" || patrol.status === statusFilter)
  })
  const selectedLocation = data.locations.find((location) => location.id === selected)
  function changeStatus(location: Location, status: PatrolStatus) {
    const current = data.patrols[location.id]
    if (current.status === status) return
    const stamp = new Date().toISOString()
    const change = { id: newId(), from: current.status, to: status, at: stamp }
    const nextPatrol = { ...current, status, updatedAt: stamp, changes: [change, ...current.changes] }
    onSave({ ...data, patrols: { ...data.patrols, [location.id]: nextPatrol }, activities: [{ id: newId(), kind: "status", title: "Status patroli diperbarui", detail: `${current.status} → ${status}`, locationName: location.name, createdAt: stamp }, ...data.activities], notices: [{ id: newId(), title: "Perubahan status patroli", detail: `${location.name} · ${status}`, createdAt: stamp, read: false }, ...data.notices] })
    onToast(`Status ${location.name} diperbarui`)
  }
  return <><PageHeading eyebrow="KOORDINASI LAPANGAN" title="Rekomendasi patroli" description="Urutan prioritas mengikuti kategori Random Forest yang tersimpan. Lokasi contoh tanpa prediksi belum masuk daftar." action={<div className="sim-badge"><span className="live-dot" /> REKOMENDASI MODEL</div>} /><div className="patrol-summary"><div className="patrol-summary-icon"><Compass size={19} /></div><div><strong>{sorted.length} lokasi perlu ditinjau</strong><span>Prioritas ditentukan dari tingkat risiko tertinggi · koordinat demonstrasi</span></div><div className="patrol-summary-count"><b>{data.locations.filter((location) => location.riskCategory !== null && riskOrder[location.riskCategory] >= riskOrder["Sangat Tinggi"]).length}</b><small>prioritas utama</small></div></div><section className="panel patrol-panel"><div className="panel-header"><div><span className="eyebrow">DAFTAR PRIORITAS</span><h2>Rencana pemantauan lapangan</h2></div><div className="table-tools"><label className="select-wrap"><SlidersHorizontal size={14} /><select aria-label="Filter prioritas" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="all">Semua prioritas</option><option>Prioritas utama</option><option>Prioritas tinggi</option><option>Prioritas normal</option><option>Prioritas monitoring</option></select></label><label className="select-wrap"><select aria-label="Filter status patroli" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">Semua status</option>{statusOptions.map((status) => <option key={status}>{status}</option>)}</select></label></div></div>{sorted.length ? <div className="patrol-list">{sorted.map((location, index) => { const patrol = data.patrols[location.id]; return <article key={location.id} className={`patrol-row ${selected === location.id ? "patrol-row-selected" : ""}`}><button className="patrol-main" onClick={() => setSelected(selected === location.id ? "" : location.id)} aria-expanded={selected === location.id}><span className="patrol-rank">{String(index + 1).padStart(2, "0")}</span><span className={`priority-pin ${riskClass(location.riskCategory)}`}><Flame size={14} /></span><span className="patrol-location"><strong>{location.name}</strong><small>{location.province} · {location.id} · {location.lat.toFixed(3)}, {location.lng.toFixed(3)}</small></span><span className="patrol-risk"><strong>{location.riskConfidence === null ? "—" : `${(location.riskConfidence * 100).toFixed(1)}%`}</strong><span className={`risk-pill ${riskClass(location.riskCategory)}`}>{location.riskCategory}</span></span><span className={`priority-chip ${patrol.priority === "Prioritas utama" ? "priority-urgent" : ""}`}>{patrol.priority}</span><span className={`status-pill status-${patrol.status.toLowerCase().replaceAll(" ", "-")}`}>{patrol.status}</span><ChevronDown size={16} className={`patrol-chevron ${selected === location.id ? "turned" : ""}`} /></button>{selected === location.id && <div className="patrol-expanded"><div className="patrol-reason"><span className="eyebrow">ALASAN DIREKOMENDASIKAN</span><p>{patrol.reason} Probabilitas keluaran kategori ini {(location.riskConfidence! * 100).toFixed(1)}%.</p><span className="coordinate-line"><MapIcon size={13} /> {location.lat.toFixed(4)}°, {location.lng.toFixed(4)}° · Koordinat simulasi</span></div><label className="status-edit">Status patroli<select value={patrol.status} onChange={(event) => changeStatus(location, event.target.value as PatrolStatus)}>{statusOptions.map((status) => <option key={status}>{status}</option>)}</select></label>{patrol.changes.length > 0 && <div className="status-history"><strong>Perubahan terakhir</strong><span>{patrol.changes.slice(0, 2).map((change) => `${change.from} → ${change.to} · ${formatDate(change.at)}`).join("  |  ")}</span></div>}</div>}</article> })}</div> : <div className="empty-inline">Tidak ada rekomendasi untuk filter yang dipilih.</div>}</section><div className="patrol-footnote"><Shield size={14} /> Rekomendasi ini adalah hasil simulasi untuk membantu demonstrasi alur kerja, bukan penugasan lapangan nyata.</div>{selectedLocation && <div className="sr-only" aria-live="polite">Detail lokasi {selectedLocation.name} dibuka</div>}</>
}

function HistoryPage({ data }: { data: AppData }) {
  const [filter, setFilter] = useState("all")
  const events = useMemo(() => [...data.activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).filter((event) => filter === "all" || event.kind === filter), [data.activities, filter])
  const labels: Record<string, string> = { prediction: "Prediksi", patrol: "Patroli", status: "Status", alert: "Peringatan" }
  return <><PageHeading eyebrow="JEJAK OPERASIONAL" title="Riwayat aktivitas" description="Catatan klasifikasi Random Forest, rekomendasi patroli, dan perubahan status yang tersimpan." action={<div className="sim-badge"><span className="live-dot" /> TERSIMPAN LOKAL</div>} /><div className="history-tabs" role="group" aria-label="Filter jenis aktivitas">{[{ id: "all", label: "Semua" }, { id: "prediction", label: "Prediksi" }, { id: "status", label: "Perubahan patroli" }].map((item) => <button key={item.id} className={filter === item.id ? "history-tab-active" : ""} onClick={() => setFilter(item.id)}>{item.label}</button>)}</div><section className="panel history-panel"><div className="panel-header"><div><span className="eyebrow">AKTIVITAS TERBARU</span><h2>{events.length} catatan aktivitas</h2></div></div>{events.length ? <div className="timeline">{events.map((event) => <article className="timeline-entry" key={event.id}><span className={`timeline-icon timeline-${event.kind}`}>{event.kind === "prediction" ? <Gauge size={16} /> : event.kind === "status" ? <Compass size={16} /> : <Activity size={16} />}</span><div className="timeline-copy"><div className="timeline-title"><strong>{event.title}</strong><span className="mini-tag">{labels[event.kind] ?? "Aktivitas"}</span></div><p>{event.detail}</p>{event.locationName && <small><MapIcon size={12} /> {event.locationName}</small>}</div><time>{formatDate(event.createdAt)}</time></article>)}</div> : <div className="empty-state"><div className="result-empty-icon"><ClipboardList size={22} /></div><strong>Belum ada aktivitas tercatat</strong><span>Aktivitas yang Anda lakukan akan tersimpan dan tampil di sini.</span></div>}</section><section className="panel history-panel"><div className="panel-header"><div><span className="eyebrow">RIWAYAT PREDIKSI</span><h2>Hasil analisis tersimpan</h2></div><span className="mini-tag">{data.predictions.length} HASIL</span></div>{data.predictions.length ? <div className="table-scroll"><table><thead><tr><th>Lokasi</th><th>Probabilitas kelas</th><th>Kategori</th><th>Waktu aktivitas</th></tr></thead><tbody>{data.predictions.map((item) => <tr key={item.id}><td><strong>{item.locationName}</strong><small className="block-muted">{item.locationId}</small></td><td>{(item.classProbabilities[item.category] * 100).toFixed(1)}%</td><td><span className={`risk-pill ${riskClass(item.category)}`}>{item.category}</span></td><td>{formatDate(item.createdAt)}</td></tr>)}</tbody></table></div> : <div className="empty-inline">Hasil prediksi baru akan tersimpan di sini.</div>}</section></>
}

function ProfilePage({ onLogout }: { onLogout: () => void }) {
  return <><PageHeading eyebrow="PENGATURAN AKUN" title="Profil administrator" description="Informasi akun yang digunakan pada sesi demonstrasi ini." /><section className="profile-grid"><div className="panel profile-card"><div className="profile-hero"><div className="profile-avatar">AK</div><div><span className="eyebrow">AKUN AKTIF</span><h2>{demoUser.name}</h2><span className="role-badge"><Shield size={13} /> {demoUser.role}</span></div></div><div className="profile-details"><ProfileDetail label="Nama pengguna" value={demoUser.name} /><ProfileDetail label="Username" value={demoUser.username} /><ProfileDetail label="Email" value={demoUser.email} /><ProfileDetail label="Role akses" value={demoUser.role} /><ProfileDetail label="Jenis akun" value="Persona demonstrasi" /></div><div className="profile-security-note"><Shield size={16} /><span><strong>Sesi demonstrasi</strong> Status login hanya tersimpan selama tab sesi ini terbuka. Jangan gunakan kredensial ini untuk lingkungan produksi.</span></div><button className="logout-button" onClick={onLogout}><LogOut size={16} /> Keluar dari akun</button></div><div className="profile-side"><div className="panel profile-info"><div className="panel-header"><div><span className="eyebrow">TENTANG APLIKASI</span><h2>SIPP Karhutla</h2></div><div className="brand-symbol"><Shield size={21} /></div></div><p>Sistem informasi prototipe untuk pemantauan lokasi, klasifikasi risiko melalui API Random Forest, dan rekomendasi patroli berdasarkan hasil model.</p><div className="info-line"><span>Status sistem</span><strong><i className="live-dot" /> Mode simulasi</strong></div><div className="info-line"><span>Penyimpanan</span><strong>Perangkat lokal</strong></div></div><div className="panel account-note"><div className="note-icon"><Layers3 size={17} /></div><div><strong>Data tetap di perangkat</strong><p>Dataset, prediksi, patroli, dan notifikasi disimpan di browser ini. Reset data tersedia di bagian bawah navigasi.</p></div></div></div></section></>
}

function ProfileDetail({ label, value }: { label: string; value: string }) {
  return <div className="profile-detail"><span>{label}</span><strong>{value}</strong></div>
}
