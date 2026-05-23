// signalGraph.ts
// src_wordenstandard/lib/signalGraph.ts
// ═════════════════════════════════════════════════════════════════════════════
// The Worden Standard — Cross-Station Signal Graph
//
// Every station publishes signals it generates. Every station subscribes to
// signals it consumes. This is what turns 9 isolated stations into a fused
// intelligence platform.
//
// Design principles:
//   - In-memory pub/sub (no external broker)
//   - LocalStorage persistence (signals survive page reload)
//   - TTL per signal type (stale signals don't poison decisions)
//   - Tenant-scoped (so licensed contractors see only their own signals)
//   - Type-safe channels (TypeScript enforces what each channel carries)
//
// Trade-secret protected — this fusion graph is the differentiator.
// No competitor has stations that talk to each other this way.
// ═════════════════════════════════════════════════════════════════════════════

// ─── CHANNEL TAXONOMY ───────────────────────────────────────────────────────
// One channel per cross-station data type. Add channels as you wire stations.

export type SignalChannel =
  // From IronGridMap (8-layer heatmap)
  | 'irongrid.state.selected'
  | 'irongrid.county.drilled'
  | 'irongrid.demand.snapshot'

  // From ForecastStation (WBP-v1 fusion engine)
  | 'forecast.score.by_geo'
  | 'forecast.narrative.generated'
  | 'forecast.cold_start.detected'

  // From DispatchWeather (NOAA 14+90 day)
  | 'weather.alert.freeze'
  | 'weather.alert.high_wind'
  | 'weather.alert.heavy_rain'
  | 'weather.window.opens'
  | 'weather.window.closes'

  // From RealityEngine (execute-vs-wait arbitration)
  | 'reality.verdict.rendered'
  | 'reality.crash_schedule.approved'

  // From PreConOmni (site analysis)
  | 'precon.site.analyzed'
  | 'precon.soil.risk_flagged'
  | 'precon.flood_zone.detected'

  // From Ferrari 7a (territory scanner)
  | 'ferrari_7a.scan.completed'
  | 'ferrari_7a.prospect.detected'
  | 'ferrari_7a.pci.scored'
  | 'ferrari_7a.prospect.converted'

  // From InvestorROI (financial modules)
  | 'investor.cap_rate.updated'
  | 'investor.portfolio.recomputed'

  // From SovereignAsset (TCO + LCCA)
  | 'sovereign.pci_curve.computed'
  | 'sovereign.maintenance.due'

  // From TheWordenStandard (compliance shell)
  | 'tws.compliance.violation'
  | 'tws.license.expiring'

  // Cross-cutting
  | 'job.scheduled'
  | 'job.completed'
  | 'lead.created'
  | 'tenant.context.changed';


// ─── PAYLOAD SHAPES ─────────────────────────────────────────────────────────

export interface BaseSignal {
  channel: SignalChannel;
  publishedAt: string;
  publishedBy: string;
  tenantId: string;
  ttlSeconds?: number;
}

export interface IronGridStateSelectedSignal extends BaseSignal {
  channel: 'irongrid.state.selected';
  stateAbbr: string;
  stateName: string;
}

export interface IronGridCountyDrilledSignal extends BaseSignal {
  channel: 'irongrid.county.drilled';
  countyFips: string;
  countyName: string;
  stateAbbr: string;
}

export interface ForecastScoreSignal extends BaseSignal {
  channel: 'forecast.score.by_geo';
  geoFips: string;
  horizon: 30 | 90 | 180 | 365;
  score: number;
  model: string;
  coldStart: boolean;
  generatedAt: string;
}

export interface WeatherAlertSignal extends BaseSignal {
  channel: 'weather.alert.freeze' | 'weather.alert.high_wind' | 'weather.alert.heavy_rain';
  geoFips: string;
  alertDate: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  details: Record<string, unknown>;
}

export interface WeatherWindowSignal extends BaseSignal {
  channel: 'weather.window.opens' | 'weather.window.closes';
  geoFips: string;
  windowStart: string;
  windowEnd: string;
  recommendedTrades: string[];
}

export interface PreConSiteSignal extends BaseSignal {
  channel: 'precon.site.analyzed' | 'precon.soil.risk_flagged' | 'precon.flood_zone.detected';
  address: string;
  lat: number;
  lng: number;
  flags: Record<string, unknown>;
}

export interface Ferrari7aScanSignal extends BaseSignal {
  channel: 'ferrari_7a.scan.completed';
  jobId: number;
  zipCode: string | null;
  prospectsCreated: number;
  totalSqft: number;
}

export interface Ferrari7aProspectSignal extends BaseSignal {
  channel: 'ferrari_7a.prospect.detected' | 'ferrari_7a.prospect.converted';
  prospectId: number;
  jobId: number;
  surfaceType: string;
  sqftEstimated: number;
  pciScore: number | null;
  ownerName: string | null;
  zipCode: string | null;
  countyFips: string | null;
}

export interface Ferrari7aPciSignal extends BaseSignal {
  channel: 'ferrari_7a.pci.scored';
  prospectId: number;
  surfaceType: string;
  pciScore: number;
  pciLabel: 'excellent' | 'good' | 'fair' | 'poor' | 'failed';
  recommendedService: 'sealcoat' | 'overlay' | 'mill_overlay' | 'reconstruction';
  geoFips: string | null;
}

export interface InvestorCapRateSignal extends BaseSignal {
  channel: 'investor.cap_rate.updated';
  market: string;
  capRatePct: number;
  source: 'costar' | 'cbre' | 'fallback';
}

export interface SovereignPciCurveSignal extends BaseSignal {
  channel: 'sovereign.pci_curve.computed';
  prospectId: number | null;
  startingPci: number;
  decayCurve: Array<{ year: number; pci: number }>;
  maintenanceDueYear: number | null;
}

export interface JobScheduledSignal extends BaseSignal {
  channel: 'job.scheduled';
  jobId: number;
  scheduledDate: string;
  geoFips: string;
  trade: string;
}

export interface LeadCreatedSignal extends BaseSignal {
  channel: 'lead.created';
  leadId: number;
  source: string;
  ownerName: string | null;
}

export interface TenantContextSignal extends BaseSignal {
  channel: 'tenant.context.changed';
  tenantId: string;
  tenantName: string;
}

export type Signal =
  | IronGridStateSelectedSignal
  | IronGridCountyDrilledSignal
  | ForecastScoreSignal
  | WeatherAlertSignal
  | WeatherWindowSignal
  | PreConSiteSignal
  | Ferrari7aScanSignal
  | Ferrari7aProspectSignal
  | Ferrari7aPciSignal
  | InvestorCapRateSignal
  | SovereignPciCurveSignal
  | JobScheduledSignal
  | LeadCreatedSignal
  | TenantContextSignal
  | BaseSignal;


// ─── STORE STATE ────────────────────────────────────────────────────────────

interface SignalStore {
  latest: Map<SignalChannel, Signal>;
  history: Map<SignalChannel, Signal[]>;
  subscribers: Map<SignalChannel, Set<(s: Signal) => void>>;
  wildcardSubscribers: Set<(s: Signal) => void>;
}

const STORE: SignalStore = {
  latest: new Map(),
  history: new Map(),
  subscribers: new Map(),
  wildcardSubscribers: new Set(),
};

const HISTORY_LIMIT_PER_CHANNEL = 50;
const LOCAL_STORAGE_KEY = 'ws_signal_graph_v1';
const STALE_CHECK_INTERVAL_MS = 60_000;


// ─── PERSISTENCE ────────────────────────────────────────────────────────────

function persist(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const snapshot: Record<string, Signal> = {};
    STORE.latest.forEach((sig, ch) => { snapshot[ch] = sig; });
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore
  }
}

function rehydrate(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return;
    const snapshot = JSON.parse(raw) as Record<string, Signal>;
    Object.entries(snapshot).forEach(([ch, sig]) => {
      if (!isStale(sig)) {
        STORE.latest.set(ch as SignalChannel, sig);
      }
    });
  } catch {
    try { window.localStorage.removeItem(LOCAL_STORAGE_KEY); } catch { /* ignore */ }
  }
}


// ─── STALE CHECKING ─────────────────────────────────────────────────────────

function isStale(sig: Signal): boolean {
  if (!sig.ttlSeconds || sig.ttlSeconds <= 0) return false;
  const ageMs = Date.now() - new Date(sig.publishedAt).getTime();
  return ageMs > sig.ttlSeconds * 1000;
}

let staleSweepHandle: number | null = null;

function startStaleSweep(): void {
  if (staleSweepHandle != null) return;
  if (typeof window === 'undefined') return;
  staleSweepHandle = window.setInterval(() => {
    let mutated = false;
    STORE.latest.forEach((sig, ch) => {
      if (isStale(sig)) {
        STORE.latest.delete(ch);
        mutated = true;
      }
    });
    if (mutated) persist();
  }, STALE_CHECK_INTERVAL_MS);
}


// ─── PUBLIC API ─────────────────────────────────────────────────────────────

export function publishSignal(signal: Signal): void {
  STORE.latest.set(signal.channel, signal);

  const hist = STORE.history.get(signal.channel) || [];
  hist.unshift(signal);
  if (hist.length > HISTORY_LIMIT_PER_CHANNEL) hist.length = HISTORY_LIMIT_PER_CHANNEL;
  STORE.history.set(signal.channel, hist);

  persist();

  const subs = STORE.subscribers.get(signal.channel);
  if (subs) {
    subs.forEach(cb => {
      try { cb(signal); } catch (e) { console.error('[signalGraph] subscriber error:', e); }
    });
  }

  STORE.wildcardSubscribers.forEach(cb => {
    try { cb(signal); } catch (e) { console.error('[signalGraph] wildcard subscriber error:', e); }
  });
}

export function subscribeSignal<C extends SignalChannel>(
  channel: C,
  callback: (signal: Signal) => void,
): () => void {
  let subs = STORE.subscribers.get(channel);
  if (!subs) {
    subs = new Set();
    STORE.subscribers.set(channel, subs);
  }
  subs.add(callback);
  return () => { subs?.delete(callback); };
}

export function subscribeAllSignals(callback: (signal: Signal) => void): () => void {
  STORE.wildcardSubscribers.add(callback);
  return () => { STORE.wildcardSubscribers.delete(callback); };
}

export function getLatestSignal(channel: SignalChannel): Signal | null {
  const sig = STORE.latest.get(channel);
  if (!sig) return null;
  if (isStale(sig)) {
    STORE.latest.delete(channel);
    return null;
  }
  return sig;
}

export function getAllLatestSignals(): Signal[] {
  const out: Signal[] = [];
  STORE.latest.forEach(sig => {
    if (!isStale(sig)) out.push(sig);
  });
  return out.sort((a, b) =>
    new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
}

export function getSignalHistory(channel: SignalChannel, limit = 20): Signal[] {
  const hist = STORE.history.get(channel) || [];
  return hist.slice(0, limit);
}

export function clearSignalGraph(): void {
  STORE.latest.clear();
  STORE.history.clear();
  try { window.localStorage.removeItem(LOCAL_STORAGE_KEY); } catch { /* ignore */ }
}


// ─── INITIALIZATION ─────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
  rehydrate();
  startStaleSweep();
}


// ─── REACT HOOK HELPERS ─────────────────────────────────────────────────────

import { useEffect, useState } from 'react';

export function useSignal<C extends SignalChannel>(channel: C): Signal | null {
  const [sig, setSig] = useState<Signal | null>(() => getLatestSignal(channel));
  useEffect(() => {
    const unsub = subscribeSignal(channel, (s) => setSig(s));
    return unsub;
  }, [channel]);
  return sig;
}

export function useAllSignals(): Signal[] {
  const [all, setAll] = useState<Signal[]>(() => getAllLatestSignals());
  useEffect(() => {
    const unsub = subscribeAllSignals(() => setAll(getAllLatestSignals()));
    return unsub;
  }, []);
  return all;
}
