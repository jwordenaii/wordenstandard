// TerritoryScannerStation.tsx â Ferrari 7a Territory Opportunity Scanner
// Worden Standard Â· J. Worden & Sons Asphalt Paving
import { useState, useMemo, useCallback } from "react";
import "./TerritoryScannerStation.css";

interface Territory {
  id: string;
  name: string;
  region: string;
  score: number;
  heat: "hot" | "warm" | "cool";
  sqft: number;
  pci: number;
  pendingBids: number;
  lastActivity: string;
  signals: string[];
  opportunities: { name: string; value: number }[];
}

const MOCK_TERRITORIES: Territory[] = [
  {
    id: "t1",
    name: "Northampton Industrial",
    region: "Lehigh Valley",
    score: 94,
    heat: "hot",
    sqft: 185000,
    pci: 38,
    pendingBids: 3,
    lastActivity: "2 hrs ago",
    signals: ["PCI Critical", "Budget Approved", "Repeat Client"],
    opportunities: [
      { name: "Lot A â Full Overlay", value: 78500 },
      { name: "Lot C â Mill & Fill", value: 42000 },
      { name: "Access Road Repair", value: 31500 },
    ],
  },
  {
    id: "t2",
    name: "Easton Commerce Park",
    region: "Lehigh Valley",
    score: 87,
    heat: "hot",
    sqft: 142000,
    pci: 45,
    pendingBids: 2,
    lastActivity: "5 hrs ago",
    signals: ["Weather Window", "PCI Declining"],
    opportunities: [
      { name: "Main Lot Resurface", value: 65000 },
      { name: "Drive Lane Patches", value: 18500 },
    ],
  },
  {
    id: "t3",
    name: "Bethlehem Steel District",
    region: "Lehigh Valley",
    score: 76,
    heat: "warm",
    sqft: 220000,
    pci: 52,
    pendingBids: 1,
    lastActivity: "1 day ago",
    signals: ["Large Footprint", "Municipal Contact"],
    opportunities: [
      { name: "Perimeter Road Rehab", value: 112000 },
    ],
  },
  {
    id: "t4",
    name: "Allentown Retail Corridor",
    region: "Lehigh Valley",
    score: 71,
    heat: "warm",
    sqft: 98000,
    pci: 58,
    pendingBids: 0,
    lastActivity: "3 days ago",
    signals: ["Crack Seal Due", "Q3 Budget Cycle"],
    opportunities: [
      { name: "Strip Mall Lot", value: 34000 },
      { name: "Bank Drive-Through", value: 12500 },
    ],
  },
  {
    id: "t5",
    name: "Poconos Resort Cluster",
    region: "Monroe County",
    score: 58,
    heat: "cool",
    sqft: 310000,
    pci: 65,
    pendingBids: 0,
    lastActivity: "1 week ago",
    signals: ["Seasonal Window"],
    opportunities: [
      { name: "Resort Entry Drive", value: 45000 },
    ],
  },
  {
    id: "t6",
    name: "Quakertown Borough",
    region: "Bucks County",
    score: 52,
    heat: "cool",
    sqft: 67000,
    pci: 70,
    pendingBids: 0,
    lastActivity: "2 weeks ago",
    signals: ["New Development"],
    opportunities: [
      { name: "Municipal Lot Sealcoat", value: 22000 },
    ],
  },
];

const fmt = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n);
const fmtDollar = (n: number) =>
  "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });

export default function TerritoryScannerStation() {
  const [selected, setSelected] = useState<string>("t1");
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    let list = MOCK_TERRITORIES;
    if (filter !== "all") list = list.filter((t) => t.heat === filter);
    if (search.trim())
      list = list.filter(
        (t) =>
          t.name.toLowerCase().includes(search.toLowerCase()) ||
          t.region.toLowerCase().includes(search.toLowerCase())
      );
    return list.sort((a, b) => b.score - a.score);
  }, [filter, search]);

  const active = useMemo(
    () => MOCK_TERRITORIES.find((t) => t.id === selected) ?? MOCK_TERRITORIES[0],
    [selected]
  );

  const totalPipeline = useMemo(
    () => active.opportunities.reduce((s, o) => s + o.value, 0),
    [active]
  );

  const handleScan = useCallback(() => {
    // Future: trigger real territory scan via signal graph
    alert("Territory scan triggered â signals refreshing...");
  }, []);

  return (
    <div className="tss-root">
      <div className="tss-header">
        <div>
          <h1>Territory Scanner</h1>
          <div className="tss-subtitle">
            {MOCK_TERRITORIES.length} territories &middot;{" "}
            {MOCK_TERRITORIES.filter((t) => t.heat === "hot").length} hot zones
          </div>
        </div>
        <div className="tss-controls">
          <input
            type="text"
            placeholder="Search territories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All Zones</option>
            <option value="hot">Hot</option>
            <option value="warm">Warm</option>
            <option value="cool">Cool</option>
          </select>
          <button onClick={handleScan}>Scan Now</button>
        </div>
      </div>

      <div className="tss-body">
        <div className="tss-list">
          {filtered.length === 0 && (
            <div className="tss-empty-state">
              <div className="tss-empty-icon">ðºï¸</div>
              <div>No territories match filter</div>
            </div>
          )}
          {filtered.map((t) => (
            <div
              key={t.id}
              className={`tss-territory-card${selected === t.id ? " active" : ""}`}
              onClick={() => setSelected(t.id)}
            >
              <div className="tss-card-name">{t.name}</div>
              <div className="tss-card-region">{t.region}</div>
              <span className={`tss-card-score ${t.heat}`}>
                {t.heat === "hot" ? "ð¥" : t.heat === "warm" ? "ð¤ï¸" : "âï¸"}{" "}
                {t.score}
              </span>
            </div>
          ))}
        </div>

        <div className="tss-detail">
          <h2>{active.name}</h2>
          <div className="tss-detail-region">{active.region} &middot; Last activity: {active.lastActivity}</div>

          <div className="tss-metrics">
            <div className="tss-metric-card">
              <div className="tss-metric-value">{active.score}</div>
              <div className="tss-metric-label">Opp Score</div>
            </div>
            <div className="tss-metric-card">
              <div className="tss-metric-value">{fmt(active.sqft)}</div>
              <div className="tss-metric-label">Sq Ft</div>
            </div>
            <div className="tss-metric-card">
              <div className="tss-metric-value">{active.pci}</div>
              <div className="tss-metric-label">Avg PCI</div>
            </div>
            <div className="tss-metric-card">
              <div className="tss-metric-value">{active.pendingBids}</div>
              <div className="tss-metric-label">Pending Bids</div>
            </div>
            <div className="tss-metric-card">
              <div className="tss-metric-value">{fmtDollar(totalPipeline)}</div>
              <div className="tss-metric-label">Pipeline</div>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            {active.signals.map((s) => (
              <span key={s} className="tss-signal-indicator">
                <span className="tss-dot" />
                {s}
              </span>
            ))}
          </div>

          <div className="tss-opportunities">
            <h3>Opportunities</h3>
            {active.opportunities.map((o) => (
              <div key={o.name} className="tss-opp-row">
                <span className="tss-opp-name">{o.name}</span>
                <span className="tss-opp-value">{fmtDollar(o.value)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
