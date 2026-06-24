import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import { useQuery } from '@tanstack/react-query'
import type { FeatureCollection } from 'geojson'
import { Info, Layers, Palette } from 'lucide-react'
import { datasetsApi } from '../api/datasets'
import { DatasetSelector, ColumnSelector } from '../components/DatasetColumnSelector'
import TopNavbar from '../components/layout/TopNavbar'
import Spinner from '../components/ui/Spinner'
import { useThemeStore } from '../store/themeStore'
import {
  extractUpazilaName,
  normalizeName,
  getFeatureColor,
  valueToColor,
  fmt,
  PALETTES,
  type PaletteId,
} from '../utils/choropleth'

const BD_CENTER: L.LatLngExpression = [23.7, 90.4]
const BD_ZOOM = 7

const DARK_TILE = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
const LIGHT_TILE = 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
const TILE_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'

// ── Legend ────────────────────────────────────────────────────────────────────
function Legend({
  min, max, column, paletteId, isDark,
}: {
  min: number; max: number; column: string; paletteId: PaletteId; isDark: boolean
}) {
  const steps = 7
  const noDataBg = isDark ? '#374151' : '#94a3b8'
  return (
    <div className="absolute bottom-6 right-4 z-[1000] bg-white/90 dark:bg-slate-900/90 backdrop-blur border border-slate-200 dark:border-white/10 rounded-2xl p-4 min-w-[160px] shadow-2xl">
      <p className="text-slate-500 dark:text-white/50 text-[10px] font-semibold uppercase tracking-wider mb-2 truncate">
        {column}
      </p>
      <div className="flex h-3 rounded-full overflow-hidden mb-1.5">
        {Array.from({ length: steps }, (_, i) => (
          <div key={i} className="flex-1" style={{ background: valueToColor(i / (steps - 1), paletteId) }} />
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-slate-400 dark:text-white/40">
        <span>{fmt(min)}</span>
        <span>{fmt(max)}</span>
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <div className="w-3 h-3 rounded-sm" style={{ background: noDataBg }} />
        <span className="text-slate-400 dark:text-white/30 text-[10px]">No data</span>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function MapPage() {
  const mapDivRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const choroplethLayerRef = useRef<L.GeoJSON | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)

  const { theme } = useThemeStore()
  const isDark = theme === 'dark'

  const [datasetId, setDatasetId] = useState<number | null>(null)
  const [selectedColumn, setSelectedColumn] = useState<string | null>(null)
  const [geoJson, setGeoJson] = useState<FeatureCollection | null>(null)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [paletteId, setPaletteId] = useState<PaletteId>('purple')

  // ── Fetch dataset metadata ─────────────────────────────────────────────────
  const { data: dataset } = useQuery({
    queryKey: ['dataset', datasetId],
    queryFn: () => datasetsApi.getById(datasetId!),
    enabled: datasetId !== null,
  })

  // ── Fetch all rows ─────────────────────────────────────────────────────────
  const { data: rows, isLoading: rowsLoading } = useQuery({
    queryKey: ['dataset-all-rows', datasetId],
    queryFn: () => datasetsApi.getAllRows(datasetId!),
    enabled: datasetId !== null,
    staleTime: 5 * 60_000,
  })

  // ── Initialize Leaflet map (once) ──────────────────────────────────────────
  useEffect(() => {
    const container = mapDivRef.current
    if (!container || mapInstanceRef.current) return

    const map = L.map(container, {
      center: BD_CENTER,
      zoom: BD_ZOOM,
      zoomControl: true,
      scrollWheelZoom: true,
    })

    mapInstanceRef.current = map

    return () => {
      map.remove()
      mapInstanceRef.current = null
      tileLayerRef.current = null
    }
  }, [])

  // ── Swap tile layer when theme changes ─────────────────────────────────────
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return
    tileLayerRef.current?.remove()
    const tile = L.tileLayer(isDark ? DARK_TILE : LIGHT_TILE, {
      attribution: TILE_ATTR,
      subdomains: 'abcd',
      maxZoom: 20,
    }).addTo(map)
    tileLayerRef.current = tile
  }, [isDark])

  // ── Load Bangladesh GeoJSON ────────────────────────────────────────────────
  useEffect(() => {
    fetch('/bangladesh-upazilas.geojson')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json() as Promise<FeatureCollection>
      })
      .then(setGeoJson)
      .catch(() =>
        setGeoError('bangladesh-upazilas.geojson not found in frontend/public/'),
      )
  }, [])

  // ── Auto-select first numeric column ──────────────────────────────────────
  useEffect(() => {
    setSelectedColumn(null)
    if (dataset?.columns) {
      const first = dataset.columns.find((c) => c.data_type === 'numeric')
      if (first) setSelectedColumn(first.column_name)
    }
  }, [dataset])

  // ── Build data lookups ─────────────────────────────────────────────────────
  const rowMap = useMemo(() => {
    const m = new Map<string, Record<string, number | string>>()
    rows?.forEach((row) => m.set(normalizeName(row.upazila), row.data))
    return m
  }, [rows])

  const valueMap = useMemo(() => {
    const m = new Map<string, number>()
    if (!selectedColumn) return m
    rows?.forEach((row) => {
      const v = Number(row.data[selectedColumn])
      if (!isNaN(v)) m.set(normalizeName(row.upazila), v)
    })
    return m
  }, [rows, selectedColumn])

  const values = useMemo(() => Array.from(valueMap.values()), [valueMap])
  const minVal = values.length ? Math.min(...values) : 0
  const maxVal = values.length ? Math.max(...values) : 1

  // ── Update choropleth overlay ──────────────────────────────────────────────
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map || !geoJson) return

    if (choroplethLayerRef.current) {
      choroplethLayerRef.current.remove()
      choroplethLayerRef.current = null
    }

    const strokeColor = isDark ? '#0f172a' : '#ffffff'
    const hoverStroke = isDark ? '#7c3aed' : '#4f46e5'

    const tooltipBg = isDark ? 'rgba(15,23,42,0.97)' : 'rgba(255,255,255,0.97)'
    const tooltipBorder = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'
    const titleColor = isDark ? '#fff' : '#0f172a'
    const labelColor = isDark ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.5)'
    const valueColor = isDark ? '#c084fc' : '#7c3aed'
    const noDataColor = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.3)'

    const layer = L.geoJSON(geoJson, {
      style(feature) {
        if (!feature?.properties) {
          return { fillColor: getFeatureColor(undefined, 0, 1, paletteId, isDark), color: strokeColor, weight: 0.8, fillOpacity: 0.85 }
        }
        const name = normalizeName(
          extractUpazilaName(feature.properties as Record<string, unknown>),
        )
        return {
          fillColor: getFeatureColor(valueMap.get(name), minVal, maxVal, paletteId, isDark),
          color: strokeColor,
          weight: 0.8,
          fillOpacity: 0.85,
        }
      },
      onEachFeature(feature, featureLayer) {
        if (!feature.properties) return
        const props = feature.properties as Record<string, unknown>
        const featureName = extractUpazilaName(props)
        const data = rowMap.get(normalizeName(featureName))

        let html = `<div style="font-family:system-ui;min-width:140px">
          <div style="font-weight:600;color:${titleColor};margin-bottom:6px;font-size:13px">${featureName}</div>`
        if (data) {
          Object.entries(data).forEach(([k, v]) => {
            html += `<div style="display:flex;justify-content:space-between;gap:12px;color:${labelColor};font-size:11px;margin-top:2px">
              <span>${k}</span><span style="color:${valueColor};font-weight:500">${Number(v).toLocaleString()}</span>
            </div>`
          })
        } else {
          html += `<div style="color:${noDataColor};font-size:11px">No data</div>`
        }
        html += '</div>'

        featureLayer.bindTooltip(html, {
          sticky: true,
          className: isDark ? 'lf-tooltip-dark' : 'lf-tooltip-light',
          opacity: 1,
        })

        featureLayer.on('mouseover', (e) => {
          const target = e.target as L.Path
          target.setStyle({ fillOpacity: 1, weight: 1.5, color: hoverStroke })
          target.bringToFront()
        })
        featureLayer.on('mouseout', (e) => {
          layer.resetStyle(e.target as L.Path)
        })
      },
    })

    layer.addTo(map)
    choroplethLayerRef.current = layer

    try {
      const bounds = layer.getBounds()
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [16, 16] })
    } catch (_) {/* ignore */}
  }, [geoJson, valueMap, rowMap, minVal, maxVal, paletteId, isDark])

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col flex-1">
      <TopNavbar />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-5">
        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Dataset selector */}
          <div className="flex items-center gap-2 bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.06] rounded-xl px-3 py-2">
            <Layers size={15} className="text-purple-500 dark:text-purple-400 shrink-0" />
            <span className="text-slate-400 dark:text-white/40 text-xs">Dataset</span>
            <DatasetSelector value={datasetId} onChange={setDatasetId} />
          </div>

          {/* Column selector */}
          {dataset?.columns && (
            <div className="flex items-center gap-2 bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.06] rounded-xl px-3 py-2">
              <span className="text-slate-400 dark:text-white/40 text-xs">Column</span>
              <ColumnSelector
                columns={dataset.columns}
                value={selectedColumn}
                onChange={setSelectedColumn}
              />
            </div>
          )}

          {/* Color palette picker */}
          <div className="flex items-center gap-2 bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.06] rounded-xl px-3 py-2">
            <Palette size={15} className="text-purple-500 dark:text-purple-400 shrink-0" />
            <span className="text-slate-400 dark:text-white/40 text-xs">Color</span>
            <div className="flex gap-1.5">
              {(Object.entries(PALETTES) as [PaletteId, typeof PALETTES[PaletteId]][]).map(
                ([id, p]) => (
                  <button
                    key={id}
                    title={p.label}
                    onClick={() => setPaletteId(id)}
                    className={`h-5 w-8 rounded-sm transition-all duration-150 ${
                      paletteId === id
                        ? 'ring-2 ring-purple-500 scale-110 shadow-lg'
                        : 'opacity-50 hover:opacity-90 hover:scale-105'
                    }`}
                    style={{
                      background: `linear-gradient(to right, ${p.fn(0)}, ${p.fn(0.5)}, ${p.fn(1)})`,
                    }}
                  />
                ),
              )}
            </div>
          </div>

          {rowsLoading && <Spinner size="sm" />}

          {datasetId && selectedColumn && (
            <div className="ml-auto flex items-center gap-1.5 text-slate-400 dark:text-white/30 text-xs">
              <Info size={12} />
              {valueMap.size} / {rows?.length ?? 0} upazilas matched
            </div>
          )}
        </div>

        {/* Map container */}
        <div
          className="relative border border-slate-200 dark:border-white/[0.06] rounded-2xl overflow-hidden"
          style={{ height: '600px' }}
        >
          <div ref={mapDivRef} style={{ height: '600px', width: '100%' }} />

          {geoError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-6 bg-slate-50/80 dark:bg-slate-950/80">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/20 flex items-center justify-center">
                <Info size={20} className="text-amber-400" />
              </div>
              <p className="text-slate-700 dark:text-white/70 font-medium">GeoJSON not found</p>
              <p className="text-slate-500 dark:text-white/30 text-sm max-w-md">{geoError}</p>
            </div>
          )}

          {selectedColumn && values.length > 0 && (
            <Legend min={minVal} max={maxVal} column={selectedColumn} paletteId={paletteId} isDark={isDark} />
          )}
        </div>
      </main>

      <style>{`
        .lf-tooltip-dark {
          background: rgba(15,23,42,0.97) !important;
          border: 1px solid rgba(255,255,255,0.08) !important;
          border-radius: 12px !important;
          padding: 10px 14px !important;
          box-shadow: 0 20px 60px rgba(0,0,0,0.6) !important;
          color: #fff !important;
        }
        .lf-tooltip-dark::before { display: none !important; }

        .lf-tooltip-light {
          background: rgba(255,255,255,0.97) !important;
          border: 1px solid rgba(0,0,0,0.1) !important;
          border-radius: 12px !important;
          padding: 10px 14px !important;
          box-shadow: 0 8px 30px rgba(0,0,0,0.15) !important;
          color: #0f172a !important;
        }
        .lf-tooltip-light::before { display: none !important; }

        .leaflet-control-zoom a {
          background: ${isDark ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.95)'} !important;
          color: ${isDark ? 'rgba(255,255,255,0.7)' : 'rgba(15,23,42,0.7)'} !important;
          border-color: ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.15)'} !important;
        }
        .leaflet-control-zoom a:hover {
          background: ${isDark ? 'rgba(124,58,237,0.3)' : 'rgba(124,58,237,0.12)'} !important;
          color: ${isDark ? '#fff' : '#4f46e5'} !important;
        }
        .leaflet-bar {
          border: 1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.15)'} !important;
          box-shadow: 0 4px 16px rgba(0,0,0,${isDark ? '0.4' : '0.1'}) !important;
          border-radius: 10px !important;
          overflow: hidden;
        }
      `}</style>
    </div>
  )
}
