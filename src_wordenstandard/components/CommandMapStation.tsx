// CommandMapStation.tsx
// Worden Standard â Command Map Station
// Google Maps primary / Leaflet fallback
// Wires: DispatchPanel data + JobMap markers + ServiceAreaMap territories + Signal Graph

import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { publishSignal, subscribeSignal } from "../lib/signalGraph";
import "./CommandMapStation.css";

// âââ TYPES ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

type JobStatus =
  | "completed" | "estimate" | "pending"
  | "no-response" | "mailer" | "lost" | "recon" | "todo";

interface MapJob {
  id: string;
  addr: string;
  lat: number;
  lng: number;
  status: JobStatus;
  price: number;
  service: string;
  date: string;
  contact: string;
  notes: string;
  pci?: number;
}

interface Truck {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: "active" | "idle" | "maintenance";
  driver?: string;
}

// âââ CONSTANTS ââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

const STATUS_COLORS: Record<JobStatus, string> = {
  completed: "#22c55e",
  estimate: "#f59e0b",
  pending: "#3b82f6",
  "no-response": "#6b7280",
  mailer: "#a855f7",
  lost: "#ef4444",
  recon: "#f97316",
  todo: "#06b6d4",
};

const STATUS_ICONS: Record<JobStatus, string> = {
  completed: "â", estimate: "$", pending: "â",
  "no-response": "â", mailer: "â", lost: "â",
  recon: "â", todo: "â¶",
};

const STATUS_LABELS: Record<JobStatus, string> = {
  completed: "COMPLETED", estimate: "ESTIMATE", pending: "PENDING / WON",
  "no-response": "NO RESPONSE", mailer: "MAILER SENT", lost: "LOST",
  recon: "RECON TARGET", todo: "TO DO",
};

const SAMPLE_JOBS: MapJob[] = [
  { id:"j1", addr:"1601 Ware Bottom Spring Rd, Chester VA", lat:37.356, lng:-77.435, status:"completed", price:12400, service:"Mill & Overlay 3,100 sf", date:"2026-04-12", contact:"Gene George", notes:"4in mill, 2in overlay, restripe" },
  { id:"j2", addr:"2847 Meadowbrook Dr, Chester VA", lat:37.362, lng:-77.441, status:"completed", price:4200, service:"Driveway Sealcoat 1,800 sf", date:"2026-04-28", contact:"Robert H.", notes:"2 coats polymer-modified" },
  { id:"j3", addr:"3412 Harrowgate Rd, Chester VA", lat:37.348, lng:-77.428, status:"estimate", price:8600, service:"Residential Paving 2,200 sf", date:"2026-05-10", contact:"Linda M.", notes:"Sent estimate, awaiting response" },
  { id:"j4", addr:"1961 Bantry Dr, Midlothian VA", lat:37.374, lng:-77.638, status:"estimate", price:3800, service:"Driveway 400 sf 3in asphalt", date:"2026-05-19", contact:"Olmykick", notes:"Estimate sent via email" },
  { id:"j5", addr:"4521 Centralia Rd, Chester VA", lat:37.341, lng:-77.452, status:"pending", price:22000, service:"Parking Lot Overlay 6,400 sf", date:"2026-05-15", contact:"ShopRite Mgmt", notes:"Contract signed, scheduling" },
  { id:"j6", addr:"9801 Iron Bridge Rd, Chesterfield VA", lat:37.378, lng:-77.512, status:"pending", price:8460, service:"Food Lion #2118 patch & seal", date:"2026-05-20", contact:"Anthony Poland", notes:"Bid accepted, awaiting PO" },
  { id:"j7", addr:"2200 Branders Bridge Rd, Chester VA", lat:37.333, lng:-77.418, status:"no-response", price:5600, service:"Driveway + apron 1,200 sf", date:"2026-04-30", contact:"Unknown", notes:"Mailer sent, no callback" },
  { id:"j8", addr:"5501 Jefferson Davis Hwy, Richmond VA", lat:37.467, lng:-77.428, status:"mailer", price:0, service:"Street Recon mailer drop", date:"2026-05-22", contact:"22 properties", notes:"Ferrari 11 scan â 8 hot leads" },
  { id:"j9", addr:"6622 Newbys Bridge Rd, Chesterfield VA", lat:37.389, lng:-77.545, status:"lost", price:14500, service:"Full depth replacement 3,800 sf", date:"2026-05-08", contact:"HOA Board", notes:"Lost to Capital Paving on price" },
  { id:"j10", addr:"1200 Conduit Rd, Colonial Heights VA", lat:37.238, lng:-77.388, status:"recon", price:0, service:"Street Recon â aging road", date:"2026-05-23", contact:"", notes:"Ferrari 11 target â avg PCI 41" },
  { id:"j11", addr:"2100 Ettrick Rd, Petersburg VA", lat:37.218, lng:-77.401, status:"todo", price:18200, service:"Parking lot full overlay 5,100 sf", date:"2026-06-01", contact:"Grace Church", notes:"Contract signed, start June 1" },
  { id:"j12", addr:"4400 Chippenham Pkwy, Richmond VA", lat:37.488, lng:-77.511, status:"todo", price:31000, service:"Commercial complex Phase 1", date:"2026-06-10", contact:"Property Group LLC", notes:"Whale tier â Gene review required" },
];

const SAMPLE_TRUCKS: Truck[] = [
  { id:"t1", name:"Mauldin 690", lat:37.360, lng:-77.438, status:"active", driver:"Crew 1" },
  { id:"t2", name:"Roller 1", lat:37.382, lng:-77.510, status:"idle", driver:"Crew 2" },
  { id:"t3", name:"Dump Truck", lat:37.345, lng:-77.460, status:"active", driver:"Crew 3" },
];

// âââ LEAFLET FALLBACK MAP âââââââââââââââââââââââââââââââââââââââââââââââââââââ

function LeafletMap({ jobs, trucks, activeStatuses, selected, onSelect }: {
  jobs: MapJob[];
  trucks: Truck[];
  activeStatuses: Set<JobStatus>;
  selected: MapJob | null;
  onSelect: (j: MapJob) => void;
}) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const L = (window as any).L;
    if (!L) return;

    const map = L.map("cms-leaflet-map", {
      center: [37.37, -77.48],
      zoom: 11,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "", maxZoom: 19,
    }).addTo(map);

    const jobMarkers: any[] = [];
    jobs.filter(j => activeStatuses.has(j.status)).forEach(j => {
      const color = STATUS_COLORS[j.status];
      const icon = STATUS_ICONS[j.status];
      const divIcon = L.divIcon({
        className: "",
        html: `<div style="width:28px;height:28px;border-radius:50%;background:${color}22;border:2px solid ${color};display:flex;align-items:center;justify-content:center;font-size:11px;color:${color};font-weight:800;cursor:pointer;box-shadow:0 0 8px ${color}44">${icon}</div>`,
        iconSize: [28, 28], iconAnchor: [14, 14],
      });
      const m = L.marker([j.lat, j.lng], { icon: divIcon }).addTo(map);
      m.on("click", () => onSelect(j));
      jobMarkers.push(m);
    });

    trucks.forEach(t => {
      const truckIcon = L.divIcon({
        className: "",
        html: `<div style="width:24px;height:24px;border-radius:4px;background:#f59e0b22;border:2px solid #f59e0b;display:flex;align-items:center;justify-content:center;font-size:12px">ð</div>`,
        iconSize: [24, 24], iconAnchor: [12, 12],
      });
      L.marker([t.lat, t.lng], { icon: truckIcon })
        .bindPopup(`<div style="font-family:monospace;font-size:11px;color:#e5e5e5">${t.name}<br/>${t.driver||""}<br/><span style="color:${t.status==="active"?"#22c55e":"#f59e0b"}">${t.status.toUpperCase()}</span></div>`)
        .addTo(map);
    });

    return () => {
      map.remove();
    };
  }, [jobs, trucks, activeStatuses]);

  return <div id="cms-leaflet-map" style={{ width: "100%", height: "100%" }} />;
}

// âââ GOOGLE MAP âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

function GoogleMap({ jobs, trucks, activeStatuses, selected, onSelect }: {
  jobs: MapJob[];
  trucks: Truck[];
  activeStatuses: Set<JobStatus>;
  selected: MapJob | null;
  onSelect: (j: MapJob) => void;
}) {
  const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || "";

  useEffect(() => {
    if (!apiKey || typeof window === "undefined") return;
    const existing = document.getElementById("google-maps-script");
    if (existing) { initGoogleMap(); return; }
    const script = document.createElement("script");
    script.id = "google-maps-script";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&callback=__wordenMapInit`;
    script.async = true;
    (window as any).__wordenMapInit = initGoogleMap;
    document.head.appendChild(script);
  }, [apiKey]);

  function initGoogleMap() {
    const G = (window as any).google;
    if (!G) return;
    const el = document.getElementById("cms-google-map");
    if (!el) return;

    const map = new G.maps.Map(el, {
      center: { lat: 37.37, lng: -77.48 },
      zoom: 11,
      mapTypeId: "hybrid",
      styles: [
        { elementType: "geometry", stylers: [{ color: "#1a1a1a" }] },
        { elementType: "labels.text.stroke", stylers: [{ color: "#0d0d0d" }] },
        { elementType: "labels.text.fill", stylers: [{ color: "#888" }] },
        { featureType: "road", elementType: "geometry", stylers: [{ color: "#2a2a2a" }] },
        { featureType: "water", elementType: "geometry", stylers: [{ color: "#111" }] },
      ],
    });

    jobs.filter(j => activeStatuses.has(j.status)).forEach(j => {
      const color = STATUS_COLORS[j.status];
      const marker = new G.maps.Marker({
        position: { lat: j.lat, lng: j.lng },
        map,
        icon: {
          path: G.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: color,
          fillOpacity: 0.9,
          strokeColor: color,
          strokeWeight: 2,
        },
        title: j.addr,
      });
      marker.addListener("click", () => onSelect(j));
    });

    trucks.forEach(t => {
      new G.maps.Marker({
        position: { lat: t.lat, lng: t.lng },
        map,
        label: { text: "ð", fontSize: "16px" },
        title: t.name,
      });
    });
  }

  return <div id="cms-google-map" style={{ width: "100%", height: "100%" }} />;
}

// âââ MAIN COMPONENT âââââââââââââââââââââââââââââââââââââââââââââââââââââââââââ

export default function CommandMapStation() {
  const [jobs, setJobs] = useState<MapJob[]>(SAMPLE_JOBS);
  const [trucks] = useState<Truck[]>(SAMPLE_TRUCKS);
  const [selected, setSelected] = useState<MapJob | null>(null);
  const [activeStatuses, setActiveStatuses] = useState<Set<JobStatus>>(
    new Set(Object.keys(STATUS_COLORS) as JobStatus[])
  );
  const [useGoogle, setUseGoogle] = useState<boolean>(false);
  const [reconInput, setReconInput] = useState("");

  const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || "";

  useEffect(() => {
    setUseGoogle(!!apiKey);
  }, [apiKey]);

  // Signal graph â publish on pin select
  useEffect(() => {
    if (!selected) return;
    publishSignal({
      channel: "commandMap.job.selected",
      payload: {
        jobId: selected.id,
        addr: selected.addr,
        status: selected.status,
        price: selected.price,
        lat: selected.lat,
        lng: selected.lng,
      },
      ttl: 300000,
    });
  }, [selected]);

  // Subscribe to territory scanner
  useEffect(() => {
    return subscribeSignal("territory.scanner.selected", (sig: any) => {
      const county = sig.payload?.county?.toLowerCase() || "";
      const match = jobs.find(j => j.addr.toLowerCase().includes(county));
      if (match) setSelected(match);
    });
  }, [jobs]);

  // Subscribe to dispatch signals
  useEffect(() => {
    return subscribeSignal("dispatch.job.assigned", (sig: any) => {
      const addr = sig.payload?.addr;
      if (!addr) return;
      setJobs(prev => prev.map(j =>
        j.addr === addr ? { ...j, status: "todo" as JobStatus } : j
      ));
    });
  }, []);

  function toggleStatus(s: JobStatus) {
    setActiveStatuses(prev => {
      const next = new Set(prev);
      next.has(s) ? next.delete(s) : next.add(s);
      return next;
    });
  }

  function dropReconPin() {
    if (!reconInput.trim()) return;
    const newJob: MapJob = {
      id: `r-${Date.now()}`,
      addr: reconInput.trim(),
      lat: 37.36 + (Math.random() - 0.5) * 0.1,
      lng: -77.47 + (Math.random() - 0.5) * 0.1,
      status: "recon",
      price: 0,
      service: "Street Recon target",
      date: new Date().toISOString().split("T")[0],
      contact: "",
      notes: "Dropped from Command Map",
    };
    setJobs(prev => [...prev, newJob]);
    setReconInput("");
    setSelected(newJob);
  }

  const pipeline = jobs
    .filter(j => activeStatuses.has(j.status) && ["estimate", "pending", "todo"].includes(j.status))
    .reduce((s, j) => s + j.price, 0);

  const fmt = (n: number) => n >= 1000000 ? `$${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `$${(n / 1000).toFixed(0)}K` : `$${n}`;

  return (
    <div className="cms-root">
      {/* HEADER */}
      <div className="cms-header">
        <div className="cms-header-left">
          <span className="cms-icon">ðºï¸</span>
          <div>
            <div className="cms-title">Command Map</div>
            <div className="cms-sub">Operational Intelligence Â· {useGoogle ? "Google Maps" : "Leaflet"} Â· Live Pipeline</div>
          </div>
        </div>
        <div className="cms-stats">
          {(["completed","estimate","pending","todo"] as JobStatus[]).map(s => (
            <div className="cms-stat" key={s}>
              <span className="cms-stat-val" style={{ color: STATUS_COLORS[s] }}>
                {jobs.filter(j => j.status === s).length}
              </span>
              <span className="cms-stat-lbl">{STATUS_LABELS[s].split("/")[0].trim()}</span>
            </div>
          ))}
          <div className="cms-stat">
            <span className="cms-stat-val" style={{ color: "#f59e0b" }}>{fmt(pipeline)}</span>
            <span className="cms-stat-lbl">Pipeline</span>
          </div>
          <button
            className="cms-toggle-map"
            onClick={() => setUseGoogle(g => !g)}
          >
            {useGoogle ? "â Leaflet" : "â Google"}
          </button>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="cms-filters">
        <span className="cms-filter-label">SHOW</span>
        {(Object.keys(STATUS_COLORS) as JobStatus[]).map(s => (
          <button
            key={s}
            className={`cms-filter-btn ${activeStatuses.has(s) ? "on" : "off"}`}
            style={{ "--status-color": STATUS_COLORS[s] } as any}
            onClick={() => toggleStatus(s)}
          >
            {STATUS_ICONS[s]} {STATUS_LABELS[s].split("/")[0].trim()}
          </button>
        ))}
      </div>

      {/* BODY */}
      <div className="cms-body">
        {/* MAP */}
        <div className="cms-map-wrap">
          {useGoogle && apiKey
            ? <GoogleMap jobs={jobs} trucks={trucks} activeStatuses={activeStatuses} selected={selected} onSelect={setSelected} />
            : <LeafletMap jobs={jobs} trucks={trucks} activeStatuses={activeStatuses} selected={selected} onSelect={setSelected} />
          }

          {/* RECON PANEL */}
          <div className="cms-recon-panel">
            <div className="cms-recon-title">â Street Recon</div>
            <input
              className="cms-recon-input"
              value={reconInput}
              onChange={e => setReconInput(e.target.value)}
              onKeyDown={e => e.key === "Enter" && dropReconPin()}
              placeholder="Enter street to recon..."
            />
            <button className="cms-recon-btn" onClick={dropReconPin}>Drop Pin</button>
          </div>
        </div>

        {/* SIDEBAR */}
        {selected && (
          <div className="cms-sidebar">
            <div className="cms-sb-header">
              <div className="cms-sb-title" style={{ color: STATUS_COLORS[selected.status] }}>
                {STATUS_LABELS[selected.status]}
              </div>
              <button className="cms-sb-close" onClick={() => setSelected(null)}>â</button>
            </div>
            <div className="cms-sb-body">
              <div className="cms-sb-addr">{selected.addr}</div>
              <div className="cms-sb-rows">
                <div className="cms-sb-row"><span>Service</span><span>{selected.service}</span></div>
                {selected.price > 0 && (
                  <div className="cms-sb-row"><span>Value</span><span style={{ color: "#f59e0b" }}>${selected.price.toLocaleString()}</span></div>
                )}
                <div className="cms-sb-row"><span>Date</span><span>{selected.date}</span></div>
                {selected.contact && <div className="cms-sb-row"><span>Contact</span><span>{selected.contact}</span></div>}
                {selected.pci && <div className="cms-sb-row"><span>PCI</span><span style={{ color: selected.pci < 55 ? "#ef4444" : "#22c55e" }}>{selected.pci}</span></div>}
              </div>
              {selected.notes && (
                <div className="cms-sb-notes">{selected.notes}</div>
              )}
              <div className="cms-sb-status-grid">
                {(Object.keys(STATUS_COLORS) as JobStatus[]).map(s => (
                  <button
                    key={s}
                    className="cms-sb-status-btn"
                    style={{ borderColor: STATUS_COLORS[s], color: STATUS_COLORS[s], opacity: selected.status === s ? 1 : 0.35 }}
                    onClick={() => {
                      setJobs(prev => prev.map(j => j.id === selected.id ? { ...j, status: s } : j));
                      setSelected(prev => prev ? { ...prev, status: s } : prev);
                    }}
                  >
                    {STATUS_ICONS[s]}
                  </button>
                ))}
              </div>
              <button
                className="cms-sb-copy"
                onClick={() => navigator.clipboard.writeText(`${selected.addr} | ${STATUS_LABELS[selected.status]} | ${selected.service}${selected.price > 0 ? " | $" + selected.price.toLocaleString() : ""}`)}
              >
                Copy Job Line
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
