"use client"

import { useEffect, useMemo } from "react"
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet"
import type { Location, RiskCategory } from "@/lib/simulation"
import "leaflet/dist/leaflet.css"

type Props = { locations: Location[]; selectedId: string; onSelect: (id: string) => void; filter: RiskCategory | "all" }

function MapFocus({ selected }: { selected?: Location }) {
  const map = useMap()
  useEffect(() => {
    if (selected) map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 7), { duration: 0.55 })
  }, [map, selected?.lat, selected?.lng])
  return null
}

const riskColor = (category: RiskCategory | null) => category === "Sangat Tinggi" ? "#ef4444" : category === "Tinggi" ? "#f59e0b" : category === "Sedang" ? "#facc15" : category === "Rendah" ? "#10b981" : "#94a3b8"

export function MonitoringMap({ locations, selectedId, onSelect, filter }: Props) {
  const visible = useMemo(() => filter === "all" ? locations : locations.filter((location) => location.riskCategory === filter), [locations, filter])
  const selected = locations.find((location) => location.id === selectedId)
  return (
    <div className="map-frame" aria-label="Peta lokasi pemantauan simulasi">
      <MapContainer center={[0.7, 108.4]} zoom={4} scrollWheelZoom className="leaflet-map">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapFocus selected={selected} />
        {visible.map((location) => <CircleMarker key={location.id} center={[location.lat, location.lng]} radius={location.id === selectedId ? 11 : 8} pathOptions={{ color: "#ffffff", weight: 3, fillColor: riskColor(location.riskCategory), fillOpacity: 1 }} eventHandlers={{ click: () => onSelect(location.id) }}>
          <Tooltip direction="top" offset={[0, -7]} opacity={1}><strong>{location.id}</strong> · {location.name} · {location.riskCategory ?? "Belum diprediksi"}</Tooltip>
        </CircleMarker>)}
      </MapContainer>
      <div className="map-overlay-label"><span className="live-dot" />Data simulasi · {visible.length} lokasi</div>
    </div>
  )
}
