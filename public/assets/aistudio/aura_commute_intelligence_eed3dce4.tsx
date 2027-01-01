import React, { useState, useEffect, useMemo, useCallback, Component } from 'react';
import {
  Train,
  ArrowUpDown,
  MapPin,
  Clock,
  CloudRain,
  Sun,
  AlertTriangle,
  CheckCircle2,
  Share2,
  Copy,
  Check,
  Calendar,
  Sliders,
  Plus,
  X,
  Search,
  Sparkles,
  Bus,
  ArrowRight,
  RefreshCw,
  ShieldAlert,
  Navigation,
  Activity,
  Send,
  Layers,
  Info,
  RotateCcw,
} from 'lucide-react';

// ============================================================================
// 1. DATA: MUMBAI SUBURBAN STATIONS, CORRIDORS & SAMPLE ADVISORIES
// ============================================================================

const STATIONS = [
  // Central Line
  { id: 'CSMT', name: 'CSMT', fullName: 'Chhatrapati Shivaji Maharaj Terminus', lines: ['Central', 'Harbour'], x: 240, y: 455, waterlogRisk: 'Low', order: { Central: 0, Harbour: 0 } },
  { id: 'Dadar', name: 'Dadar', fullName: 'Dadar (Central / Western)', lines: ['Central', 'Western'], x: 248, y: 345, waterlogRisk: 'High', order: { Central: 1, Western: 1 } },
  { id: 'Sion', name: 'Sion', fullName: 'Sion', lines: ['Central'], x: 278, y: 295, waterlogRisk: 'Critical', order: { Central: 2 } },
  { id: 'Kurla', name: 'Kurla', fullName: 'Kurla Junction', lines: ['Central', 'Harbour'], x: 305, y: 265, waterlogRisk: 'Critical', order: { Central: 3, Harbour: 2 } },
  { id: 'Vidyavihar', name: 'Vidyavihar', fullName: 'Vidyavihar', lines: ['Central'], x: 325, y: 235, waterlogRisk: 'Moderate', order: { Central: 4 } },
  { id: 'Ghatkopar', name: 'Ghatkopar', fullName: 'Ghatkopar', lines: ['Central'], x: 345, y: 205, waterlogRisk: 'Moderate', order: { Central: 5 } },
  { id: 'Bhandup', name: 'Bhandup', fullName: 'Bhandup', lines: ['Central'], x: 378, y: 155, waterlogRisk: 'Moderate', order: { Central: 6 } },
  { id: 'Mulund', name: 'Mulund', fullName: 'Mulund', lines: ['Central'], x: 398, y: 125, waterlogRisk: 'Low', order: { Central: 7 } },
  { id: 'Thane', name: 'Thane', fullName: 'Thane Junction', lines: ['Central', 'Trans-Harbour'], x: 425, y: 88, waterlogRisk: 'Moderate', order: { Central: 8, 'Trans-Harbour': 0 } },
  { id: 'Kalyan', name: 'Kalyan', fullName: 'Kalyan Junction', lines: ['Central'], x: 495, y: 42, waterlogRisk: 'Moderate', order: { Central: 9 } },

  // Western Line
  { id: 'Churchgate', name: 'Churchgate', fullName: 'Churchgate', lines: ['Western'], x: 185, y: 455, waterlogRisk: 'Low', order: { Western: 0 } },
  { id: 'Bandra', name: 'Bandra', fullName: 'Bandra (W)', lines: ['Western'], x: 215, y: 280, waterlogRisk: 'Moderate', order: { Western: 2 } },
  { id: 'Andheri', name: 'Andheri', fullName: 'Andheri', lines: ['Western'], x: 195, y: 210, waterlogRisk: 'High', order: { Western: 3 } },
  { id: 'Borivali', name: 'Borivali', fullName: 'Borivali', lines: ['Western'], x: 175, y: 125, waterlogRisk: 'Low', order: { Western: 4 } },
  { id: 'Virar', name: 'Virar', fullName: 'Virar', lines: ['Western'], x: 155, y: 48, waterlogRisk: 'Moderate', order: { Western: 5 } },

  // Harbour Line
  { id: 'Wadala', name: 'Wadala', fullName: 'Wadala Road', lines: ['Harbour'], x: 295, y: 345, waterlogRisk: 'High', order: { Harbour: 1 } },
  { id: 'Vashi', name: 'Vashi', fullName: 'Vashi', lines: ['Harbour', 'Trans-Harbour'], x: 420, y: 285, waterlogRisk: 'Low', order: { Harbour: 3, 'Trans-Harbour': 2 } },
  { id: 'Panvel', name: 'Panvel', fullName: 'Panvel', lines: ['Harbour'], x: 525, y: 350, waterlogRisk: 'Low', order: { Harbour: 4 } },

  // Trans-Harbour
  { id: 'Airoli', name: 'Airoli', fullName: 'Airoli', lines: ['Trans-Harbour'], x: 445, y: 195, waterlogRisk: 'Low', order: { 'Trans-Harbour': 1 } },
];

const STATION_MAP = Object.fromEntries(STATIONS.map((s) => [s.id, s]));

const LINE_PATHS = {
  Central: ['CSMT', 'Dadar', 'Sion', 'Kurla', 'Vidyavihar', 'Ghatkopar', 'Bhandup', 'Mulund', 'Thane', 'Kalyan'],
  Western: ['Churchgate', 'Dadar', 'Bandra', 'Andheri', 'Borivali', 'Virar'],
  Harbour: ['CSMT', 'Wadala', 'Kurla', 'Vashi', 'Panvel'],
  'Trans-Harbour': ['Thane', 'Airoli', 'Vashi'],
};

const LINE_COLORS = {
  Central: '#F59E0B',
  Western: '#10B981',
  Harbour: '#06B6D4',
  'Trans-Harbour': '#A855F7',
};

const SAMPLE_ADVISORIES = {
  sunday: `[Central Line] Mega block between Matunga and Mulund from 11:05 AM to 03:55 PM on Up and Down fast lines. All fast trains diverted to slow lines. Expect 20-25 min delays.\n---\n[Harbour Line] Block between Kurla and Vashi affecting CSMT-Panvel corridor. Expect 10-15 min delays.`,
  weekday: `[Central Line] Technical snag near Kurla signal pole. Up fast locals towards CSMT running 12-15 mins late.\n[Western Line] Minor bunching between Andheri and Dadar due to heavy peak-hour boarding.`,
  monsoon: `[IMD Red Alert] Heavy waterlogging reported at Sion, Kurla, Hindmata (Dadar), and Andheri Subway.\n[Central Line] Slow trains halted near Sion for 15 mins; Fast trains diverted.\n[BEST Advisory] Feeder buses from Bhandup (W) and Ghatkopar running with +10 min road congestion.`,
};

const DEFAULT_SAVED_TRIPS = [
  { id: 'trip-1', label: 'Home ↔ Work (Bhandup ↔ CSMT)', origin: 'Bhandup', dest: 'CSMT', time: '12:30', mode: 'All Transit (Train + BEST)' },
  { id: 'trip-2', label: 'Thane ↔ Dadar', origin: 'Thane', dest: 'Dadar', time: '09:15', mode: 'Suburban Rail Only' },
];

const WEATHER_CONFIG = {
  Normal: { label: 'Normal', desc: 'Dry-weather defaults', baseDelay: 0, riskNote: 'Clear tracks across all corridors.' },
  'Light Rain': { label: 'Light Rain', desc: '+4–6 min at low hubs', baseDelay: 5, riskNote: 'Reduced visibility & cautious braking near Sion/Kurla.' },
  'Heavy Rain / Waterlogging': { label: 'Heavy Rain / Waterlogging', desc: '+12–18 min • Alerts', baseDelay: 15, riskNote: 'Waterlogging risk at Sion, Dadar, Kurla, Hindmata & Andheri.' },
};

// ============================================================================
// 2. PURE UTILITY FUNCTIONS (CLIENT-SIDE ENGINE)
// ============================================================================

function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return 12 * 60 + 30;
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 12 * 60 + 30;
  return ((h % 24) + 24) % 24 * 60 + ((m % 60) + 60) % 60;
}

function formatMinutesTo12H(totalMinutes) {
  const norm = ((totalMinutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(norm / 60);
  const m = norm % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

function isLateNightRisk(totalMinutes) {
  const norm = ((totalMinutes % 1440) + 1440) % 1440;
  // 23:45 (1425) to 00:30 (30) IST
  return norm >= 1425 || norm <= 30;
}

function parseAdvisoryText(text) {
  const lower = (text || '').toLowerCase();
  const affectedLines = [];
  const items = [];

  if (lower.includes('central')) affectedLines.push('Central');
  if (lower.includes('western')) affectedLines.push('Western');
  if (lower.includes('harbour')) affectedLines.push('Harbour');
  if (lower.includes('trans-harbour')) affectedLines.push('Trans-Harbour');

  const isMegaBlock = lower.includes('mega block') || lower.includes('jumbo block') || lower.includes('block');
  const isDiverted = lower.includes('diverted');
  const isWaterlogging = lower.includes('waterlog') || lower.includes('red alert') || lower.includes('rain');
  const isSnag = lower.includes('snag') || lower.includes('signal') || lower.includes('late');

  let extraDelay = 0;
  if (isMegaBlock) {
    extraDelay += 12;
    items.push({ line: affectedLines[0] || 'Central', title: 'Scheduled Block Active', detail: isDiverted ? 'Fast locals diverted to slow tracks' : 'Track maintenance in progress', severity: 'high' });
  }
  if (isWaterlogging) {
    extraDelay += 10;
    items.push({ line: 'Network', title: 'Waterlogging Advisory', detail: 'High risk at Sion, Dadar, Kurla & Andheri', severity: 'high' });
  }
  if (isSnag) {
    extraDelay += 6;
    items.push({ line: affectedLines[0] || 'Central', title: 'Signal / Bunching Delay', detail: 'Peak congestion reported on corridor', severity: 'medium' });
  }

  return {
    count: items.length,
    affectedLines: Array.from(new Set(affectedLines)),
    isDiverted,
    isMegaBlock,
    isWaterlogging,
    extraDelay,
    items,
  };
}

function getCommonLine(originId, destId) {
  const o = STATION_MAP[originId];
  const d = STATION_MAP[destId];
  if (!o || !d) return 'Central';
  const shared = o.lines.find((l) => d.lines.includes(l));
  return shared || o.lines[0];
}

function computeBaseDuration(originId, destId, mode) {
  const o = STATION_MAP[originId];
  const d = STATION_MAP[destId];
  if (!o || !d || originId === destId) return 15;
  const dist = Math.hypot(o.x - d.x, o.y - d.y);
  const trainMins = Math.max(10, Math.round(dist * 0.145));
  if (mode === 'BEST Bus Feeder') return Math.round(trainMins * 1.45) + 6;
  return trainMins;
}

function getCrowdEstimate(totalMinutes, serviceType) {
  const norm = ((totalMinutes % 1440) + 1440) % 1440;
  const h = norm / 60;
  const isMorningPeak = h >= 8 && h <= 11;
  const isEveningPeak = h >= 17.5 && h <= 21;
  const isMidDay = h > 11 && h < 17.5;

  let pct = 32;
  if (isMorningPeak || isEveningPeak) pct = serviceType.includes('Fast') ? 86 : 68;
  else if (isMidDay) pct = serviceType.includes('Fast') ? 58 : 34;
  else pct = serviceType.includes('Fast') ? 42 : 24;

  if (serviceType.includes('BEST')) pct = Math.max(20, pct - 12);

  if (pct >= 75) return { label: 'High Crowd', pct, color: 'text-rose-300 bg-rose-500/15 border-rose-500/30' };
  if (pct >= 50) return { label: 'Moderate Crowd', pct, color: 'text-amber-300 bg-amber-500/15 border-amber-500/30' };
  return { label: 'Low Crowd', pct, color: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' };
}

function generateCandidates({ origin, dest, timeStr, mode, weather, advisoryParsed, offsetMinutes = 0 }) {
  const startMin = parseTimeToMinutes(timeStr) + offsetMinutes;
  const baseDur = computeBaseDuration(origin, dest, mode);
  const weatherDelay = WEATHER_CONFIG[weather]?.baseDelay || 0;
  const line = getCommonLine(origin, dest);
  const isAffected = advisoryParsed.affectedLines.length === 0 ? false : advisoryParsed.affectedLines.includes(line);
  const advDelay = isAffected ? Math.round(advisoryParsed.extraDelay * 0.5) : 0;
  const totalDelay = weatherDelay + advDelay;

  const isBusOnly = mode === 'BEST Bus Feeder';
  const dirLabel = (STATION_MAP[origin]?.y || 0) < (STATION_MAP[dest]?.y || 0) ? `${dest} Fast` : `${dest} Up`;

  const options = isBusOnly
    ? [
        { id: 'c1', offset: 3, service: 'BEST AC Express (A-302)', track: 'Road', dur: baseDur, delay: Math.round(totalDelay * 0.8), note: 'Direct feeder corridor' },
        { id: 'c2', offset: 11, service: 'BEST Ordinary (303)', track: 'Road', dur: baseDur + 8, delay: Math.round(totalDelay * 0.6), note: 'Lower crowd, more stops' },
        { id: 'c3', offset: 19, service: 'BEST AC Ring Shuttle', track: 'Road', dur: baseDur + 4, delay: Math.round(totalDelay * 0.5), note: 'Recommended in heavy rain' },
      ]
    : [
        {
          id: 'c1',
          offset: 4,
          service: `Fast Local (${dirLabel})`,
          track: 'Fast',
          dur: Math.max(8, baseDur - 4) + totalDelay,
          delay: totalDelay,
          note: isAffected && advisoryParsed.isDiverted ? 'Diverted via slow line' : totalDelay === 0 ? 'On Time' : `Running ${totalDelay} mins late`,
        },
        {
          id: 'c2',
          offset: 10,
          service: `Slow Local (${dest} Slow)`,
          track: 'Slow',
          dur: baseDur + 4 + Math.round(totalDelay * 0.55),
          delay: Math.round(totalDelay * 0.55),
          note: Math.round(totalDelay * 0.55) > 0 ? `Minor ${Math.round(totalDelay * 0.55)}-min delay expected` : 'Smooth corridor flow',
        },
        {
          id: 'c3',
          offset: 18,
          service: `Fast Local (${dirLabel})`,
          track: 'Fast',
          dur: Math.max(8, baseDur - 3) + Math.max(0, totalDelay - 2),
          delay: Math.max(0, totalDelay - 2),
          note: Math.max(0, totalDelay - 2) > 0 ? `Running ${Math.max(0, totalDelay - 2)} mins late` : 'Next fast departure',
        },
      ];

  return options.map((opt) => {
    const depMin = startMin + opt.offset;
    const etaMin = depMin + opt.dur;
    const crowd = getCrowdEstimate(depMin, opt.service);
    return {
      ...opt,
      line,
      depMin,
      etaMin,
      depFormatted: formatMinutesTo12H(depMin),
      etaFormatted: formatMinutesTo12H(etaMin),
      crowd,
      direction: (STATION_MAP[origin]?.y || 0) < (STATION_MAP[dest]?.y || 0) ? 'Up (CSMT/Churchgate)' : 'Down',
    };
  });
}

function generateScheduleBoard(origin, dest, timeStr, weather, advisoryParsed) {
  const startMin = parseTimeToMinutes(timeStr);
  const baseDur = computeBaseDuration(origin, dest, 'Suburban Rail Only');
  const weatherDelay = WEATHER_CONFIG[weather]?.baseDelay || 0;
  const line = getCommonLine(origin, dest);
  const isAffected = advisoryParsed.affectedLines.includes(line);
  const advDelay = isAffected ? Math.round(advisoryParsed.extraDelay * 0.45) : 0;

  const rows = [];
  for (let i = 0; i < 10; i++) {
    const depMin = startMin + i * 7 + 2;
    const isFast = i % 2 === 0;
    const track = isFast ? 'Fast' : 'Slow';
    const dir = i % 3 === 0 ? 'Down' : 'Up (CSMT/Churchgate)';
    const delay = (isFast ? weatherDelay + advDelay : Math.round((weatherDelay + advDelay) * 0.6));
    const dur = Math.max(8, (isFast ? baseDur - 3 : baseDur + 5) + delay);
    const service = `${isFast ? 'Fast' : 'Slow'} Local (${line} #${101 + i * 3})`;
    rows.push({
      id: `sch-${i}`,
      depMin,
      depFormatted: formatMinutesTo12H(depMin),
      etaFormatted: formatMinutesTo12H(depMin + dur),
      dur,
      delay,
      track,
      direction: dir,
      service,
      line,
      crowd: getCrowdEstimate(depMin, service),
    });
  }
  return rows;
}

function downloadICS({ origin, dest, route, bufferMins, weather }) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');

  const toICSDate = (totalMinutes) => {
    const extraDay = Math.floor(totalMinutes / 1440);
    const dt = new Date(y, now.getMonth(), now.getDate() + extraDay);
    const norm = ((totalMinutes % 1440) + 1440) % 1440;
    const hh = String(Math.floor(norm / 60)).padStart(2, '0');
    const mm = String(norm % 60).padStart(2, '0');
    return `${dt.getFullYear()}${String(dt.getMonth() + 1).padStart(2, '0')}${String(dt.getDate()).padStart(2, '0')}T${hh}${mm}00`;
  };

  const dtStart = toICSDate(route.depMin);
  const dtEnd = toICSDate(route.etaMin + bufferMins);

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AURA Commute Intelligence//Mumbai//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:aura-${Date.now()}@mumbai-commute`,
    `DTSTAMP:${y}${m}${d}T120000Z`,
    `DTSTART;TZID=Asia/Kolkata:${dtStart}`,
    `DTEND;TZID=Asia/Kolkata:${dtEnd}`,
    `SUMMARY:Commute: ${origin} to ${dest} (${route.service})`,
    `DESCRIPTION:Planned via AURA Commute Intelligence.\\nWeather: ${weather}\\nBuffer: +${bufferMins} mins\\nExpected ETA: ${route.etaFormatted}`,
    `LOCATION:${origin} Station -> ${dest} Station, Mumbai`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `aura-commute-${origin}-${dest}.ics`.toLowerCase();
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================================
// 3. ERROR BOUNDARY
// ============================================================================

class WorkspaceErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 rounded-2xl bg-slate-900/80 border border-rose-500/40 text-center max-w-lg mx-auto my-12">
          <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-white mb-1">Planner Recovery Mode</h2>
          <p className="text-sm text-slate-400 mb-5">{this.state.message}</p>
          <button
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset?.();
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-violet-500 to-pink-500 text-white text-sm font-medium hover:opacity-90 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Reset Planner
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// 4. INTERACTIVE SVG CORRIDOR MAP COMPONENT
// ============================================================================

function MumbaiCorridorMap({ origin, dest, onSelectStation, activeStationId, compact = false, affectedLines = [] }) {
  const activeRouteIds = useMemo(() => {
    const line = getCommonLine(origin, dest);
    const list = LINE_PATHS[line] || [];
    const i1 = list.indexOf(origin);
    const i2 = list.indexOf(dest);
    if (i1 !== -1 && i2 !== -1) {
      const [start, end] = i1 < i2 ? [i1, i2] : [i2, i1];
      return list.slice(start, end + 1);
    }
    return [origin, dest];
  }, [origin, dest]);

  const routePolyline = activeRouteIds
    .map((id) => STATION_MAP[id])
    .filter(Boolean)
    .map((s) => `${s.x},${s.y}`)
    .join(' ');

  return (
    <div className={`relative w-full overflow-hidden rounded-xl bg-[#070B16] border border-slate-800 ${compact ? 'h-56' : 'h-[470px]'}`}>
      {/* Subtle grid background */}
      <svg className="w-full h-full" viewBox="100 20 480 465" preserveAspectRatio="xMidYMid meet">
        <defs>
          <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(51,65,85,0.28)" strokeWidth="0.6" />
          </pattern>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <rect x="80" y="0" width="540" height="500" fill="url(#grid)" />

        {/* Subtle Mumbai peninsula silhouette */}
        <path
          d="M 135 20 L 210 20 L 235 90 L 315 110 L 365 200 L 360 320 L 280 420 L 235 480 L 175 475 L 155 390 L 185 280 L 160 150 Z"
          fill="rgba(30,41,59,0.4)"
          stroke="rgba(71,85,105,0.3)"
          strokeWidth="1"
        />

        {/* Corridor Lines */}
        {Object.entries(LINE_PATHS).map(([lineName, ids]) => {
          const pts = ids.map((id) => `${STATION_MAP[id].x},${STATION_MAP[id].y}`).join(' ');
          const isAffected = affectedLines.includes(lineName);
          return (
            <polyline
              key={lineName}
              points={pts}
              fill="none"
              stroke={LINE_COLORS[lineName]}
              strokeWidth={compact ? 2.5 : 3.2}
              strokeOpacity={isAffected ? 0.95 : 0.45}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}

        {/* Highlighted Active Route Path */}
        {activeRouteIds.length >= 2 && (
          <polyline
            points={routePolyline}
            fill="none"
            stroke="#67E8F9"
            strokeWidth={compact ? 4 : 5}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="8 6"
            filter="url(#glow)"
            className="animate-pulse"
          />
        )}

        {/* Station Nodes */}
        {STATIONS.map((st) => {
          const isEndpoint = st.id === origin || st.id === dest;
          const isSelected = st.id === activeStationId;
          const inRoute = activeRouteIds.includes(st.id);
          const showLabel = !compact || isEndpoint || ['Thane', 'Bhandup', 'Kurla', 'Dadar', 'CSMT'].includes(st.id);

          return (
            <g
              key={st.id}
              onClick={() => onSelectStation?.(st.id)}
              className="cursor-pointer"
            >
              {isEndpoint && (
                <circle
                  cx={st.x}
                  cy={st.y}
                  r={compact ? 11 : 12}
                  fill="none"
                  stroke={st.id === origin ? '#8B5CF6' : '#06B6D4'}
                  strokeWidth="2"
                  opacity="0.7"
                />
              )}
              <circle
                cx={st.x}
                cy={st.y}
                r={isEndpoint ? 6.5 : isSelected ? 6 : inRoute ? 4.5 : 3.8}
                fill={
                  st.id === origin
                    ? '#A855F7'
                    : st.id === dest
                    ? '#22D3EE'
                    : isSelected
                    ? '#FBBF24'
                    : '#F8FAFC'
                }
                stroke="#0B1020"
                strokeWidth="1.5"
              />
              {showLabel && (
                <text
                  x={st.x + (st.x > 350 ? 10 : st.x < 210 ? -10 : 9)}
                  y={st.y + 4}
                  textAnchor={st.x < 210 ? 'end' : 'start'}
                  fill={isEndpoint ? '#FFFFFF' : '#CBD5E1'}
                  fontSize={compact ? 11 : 10.5}
                  fontWeight={isEndpoint ? '700' : '500'}
                  fontFamily="Inter, sans-serif"
                >
                  {st.name}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Map Legend */}
      <div className="absolute bottom-2 left-2 flex flex-wrap gap-2 bg-slate-950/80 backdrop-blur px-2.5 py-1 rounded-lg border border-slate-800 text-[10px] text-slate-300">
        {Object.entries(LINE_COLORS).map(([line, color]) => (
          <span key={line} className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
            {line}
          </span>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 5. MAIN APP COMPONENT
// ============================================================================

export default function App() {
  const [activeTab, setActiveTab] = useState('workbench');
  const [step, setStep] = useState(2); // Default to Step 2 so candidate cards show immediately like the mockup
  const [origin, setOrigin] = useState('Bhandup');
  const [dest, setDest] = useState('CSMT');
  const [timeStr, setTimeStr] = useState('12:30');
  const [mode, setMode] = useState('All Transit (Train + BEST)');
  const [weather, setWeather] = useState('Normal');
  const [advisoryText, setAdvisoryText] = useState(SAMPLE_ADVISORIES.sunday);
  const [selectedRouteId, setSelectedRouteId] = useState('c1');
  const [bufferMins, setBufferMins] = useState(10);
  const [timeShiftMins, setTimeShiftMins] = useState(0);

  // Interactive Map state
  const [mapActiveStation, setMapActiveStation] = useState('Kurla');

  // Schedule Filters
  const [schSearch, setSchSearch] = useState('');
  const [schTrack, setSchTrack] = useState('All');
  const [schDir, setSchDir] = useState('All');
  const [schCrowd, setSchCrowd] = useState('All');

  // Ping Studio format
  const [pingPlatform, setPingPlatform] = useState('WhatsApp');

  // Feedback / A11y
  const [toast, setToast] = useState('');
  const [ariaAnnouncement, setAriaAnnouncement] = useState('');

  // Saved Trips (safe localStorage)
  const [savedTrips, setSavedTrips] = useState(() => {
    try {
      const raw = localStorage.getItem('aura_saved_trips_v2');
      if (!raw) return DEFAULT_SAVED_TRIPS;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed.slice(0, 5) : DEFAULT_SAVED_TRIPS;
    } catch {
      return DEFAULT_SAVED_TRIPS;
    }
  });

  // Restore URL query params on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qOrigin = params.get('origin');
      const qDest = params.get('dest');
      const qTime = params.get('time');
      const qWeather = params.get('weather');
      if (qOrigin && STATION_MAP[qOrigin]) setOrigin(qOrigin);
      if (qDest && STATION_MAP[qDest]) setDest(qDest);
      if (qTime && /^\d{2}:\d{2}$/.test(qTime)) setTimeStr(qTime);
      if (qWeather && WEATHER_CONFIG[qWeather]) setWeather(qWeather);
    } catch {
      // Ignore malformed URL params
    }
  }, []);

  // Persist savedTrips
  useEffect(() => {
    try {
      localStorage.setItem('aura_saved_trips_v2', JSON.stringify(savedTrips));
    } catch {
      // Ignore quota errors
    }
  }, [savedTrips]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setAriaAnnouncement(msg);
    setTimeout(() => setToast(''), 2500);
  }, []);

  const copyText = useCallback(
    async (text, successMsg = 'Copied to clipboard!') => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(successMsg);
      }
    },
    [showToast]
  );

  // Derived analytics
  const advisoryParsed = useMemo(() => parseAdvisoryText(advisoryText), [advisoryText]);
  const isSameStation = origin === dest;
  const startMinutes = parseTimeToMinutes(timeStr);
  const lateNightWarning = isLateNightRisk(startMinutes);

  const candidates = useMemo(() => {
    if (isSameStation) return [];
    return generateCandidates({ origin, dest, timeStr, mode, weather, advisoryParsed, offsetMinutes: 0 });
  }, [origin, dest, timeStr, mode, weather, advisoryParsed, isSameStation]);

  const selectedRoute = useMemo(
    () => candidates.find((c) => c.id === selectedRouteId) || candidates[0] || null,
    [candidates, selectedRouteId]
  );

  const simCandidates = useMemo(() => {
    if (isSameStation) return [];
    return generateCandidates({ origin, dest, timeStr, mode, weather, advisoryParsed, offsetMinutes: timeShiftMins });
  }, [origin, dest, timeStr, mode, weather, advisoryParsed, isSameStation, timeShiftMins]);

  const scheduleBoard = useMemo(() => {
    if (isSameStation) return [];
    return generateScheduleBoard(origin, dest, timeStr, weather, advisoryParsed);
  }, [origin, dest, timeStr, weather, advisoryParsed, isSameStation]);

  const filteredSchedule = useMemo(() => {
    return scheduleBoard.filter((row) => {
      if (schTrack !== 'All' && row.track !== schTrack) return false;
      if (schDir !== 'All' && row.direction !== schDir) return false;
      if (schCrowd !== 'All' && !row.crowd.label.toLowerCase().startsWith(schCrowd.toLowerCase())) return false;
      if (schSearch && !`${row.service} ${row.depFormatted} ${row.line}`.toLowerCase().includes(schSearch.toLowerCase())) return false;
      return true;
    });
  }, [scheduleBoard, schTrack, schDir, schCrowd, schSearch]);

  const baseDryDuration = useMemo(() => computeBaseDuration(origin, dest, mode), [origin, dest, mode]);

  const handleSwap = () => {
    setOrigin(dest);
    setDest(origin);
    setAriaAnnouncement(`Swapped stations: now ${dest} to ${origin}`);
  };

  const handleSaveCurrent = () => {
    if (isSameStation) {
      showToast('Select two different stations before saving.');
      return;
    }
    const label = `${origin} ↔ ${dest} (${formatMinutesTo12H(startMinutes)})`;
    if (savedTrips.some((t) => t.origin === origin && t.dest === dest && t.time === timeStr)) {
      showToast('This route is already saved.');
      return;
    }
    const next = [{ id: `trip-${Date.now()}`, label, origin, dest, time: timeStr, mode }, ...savedTrips].slice(0, 5);
    setSavedTrips(next);
    showToast('Saved current trip to your shortcuts.');
  };

  const handleDeleteTrip = (id) => {
    setSavedTrips((prev) => prev.filter((t) => t.id !== id));
    showToast('Removed saved trip.');
  };

  const applyPreset = (preset) => {
    if (preset === 'sunday') {
      setOrigin('Bhandup');
      setDest('CSMT');
      setTimeStr('12:30');
      setMode('All Transit (Train + BEST)');
      setWeather('Normal');
      setAdvisoryText(SAMPLE_ADVISORIES.sunday);
      setStep(2);
      showToast('Loaded Sunday Mega-Block Test');
    } else if (preset === 'rush') {
      setOrigin('Thane');
      setDest('Dadar');
      setTimeStr('08:45');
      setMode('Suburban Rail Only');
      setWeather('Light Rain');
      setAdvisoryText(SAMPLE_ADVISORIES.weekday);
      setStep(2);
      showToast('Loaded Morning Rush Peak');
    } else if (preset === 'best') {
      setOrigin('Bhandup');
      setDest('Ghatkopar');
      setTimeStr('09:30');
      setMode('BEST Bus Feeder');
      setWeather('Heavy Rain / Waterlogging');
      setAdvisoryText(SAMPLE_ADVISORIES.monsoon);
      setStep(2);
      showToast('Loaded BEST Feeder Commute');
    }
  };

  const handleShareUrl = () => {
    const base = `${window.location.origin}${window.location.pathname}`;
    const q = new URLSearchParams({ origin, dest, time: timeStr, weather }).toString();
    copyText(`${base}?${q}`, 'Shareable route link copied!');
  };

  const buildPingMessage = () => {
    const r = selectedRoute || candidates[0];
    if (!r) return 'No active route selected.';
    const lineStatus = advisoryParsed.count > 0 ? `${advisoryParsed.count} active advisory(s)` : 'All lines normal';
    const etaBuffered = formatMinutesTo12H(r.etaMin + bufferMins);

    if (pingPlatform === 'Slack') {
      return `*AURA Commute Brief* :train:\n• *Route:* ${origin} → ${dest} (${r.service})\n• *Departure:* \`${r.depFormatted}\` | *ETA:* \`${r.etaFormatted}\` (with +${bufferMins}m buffer: \`${etaBuffered}\`)\n• *Weather:* ${weather} | *Status:* ${r.note}\n• *Crowd (est.):* ${r.crowd.label} (${r.crowd.pct}%) | *Network:* ${lineStatus}`;
    }
    if (pingPlatform === 'Teams') {
      return `**AURA Commute Update**\nRoute: ${origin} → ${dest} via ${r.service}\nDeparture: ${r.depFormatted} | Expected Arrival: ${r.etaFormatted} (+${bufferMins}m buffer → ${etaBuffered})\nCondition: ${weather} | Advisory Status: ${r.note}\nHeuristic Crowd Estimate: ${r.crowd.label} (${r.crowd.pct}%)`;
    }
    return `🚆 *AURA Commute Update*\n*${origin} → ${dest}* (${r.service})\n🕒 Depart: ${r.depFormatted} | ETA: ${r.etaFormatted}\n🛡️ Buffer (+${bufferMins}m): Reach by ${etaBuffered}\n🌧️ Weather: ${weather}\n⚠️ Status: ${r.note} | Crowd: ${r.crowd.label} (${r.crowd.pct}% est.)`;
  };

  const handleReset = () => {
    setOrigin('Bhandup');
    setDest('CSMT');
    setTimeStr('12:30');
    setMode('All Transit (Train + BEST)');
    setWeather('Normal');
    setAdvisoryText(SAMPLE_ADVISORIES.sunday);
    setStep(2);
    setActiveTab('workbench');
  };

  const navTabs = [
    { id: 'workbench', label: 'Route Workbench', icon: Sliders },
    { id: 'map', label: 'Interactive Map', icon: MapPin },
    { id: 'schedules', label: 'Live Schedules', icon: Clock },
    { id: 'diff', label: 'Disruption Diff & Simulator', icon: Activity },
    { id: 'ping', label: 'Status Ping Studio', icon: Send },
  ];

  const activeStation = STATION_MAP[mapActiveStation] || STATIONS[0];

  return (
    <div className="min-h-screen bg-[#0B1020] text-slate-100 font-sans selection:bg-violet-500/30 selection:text-white overflow-x-hidden">
      {/* Screen reader live region */}
      <div className="sr-only" aria-live="polite" role="status">
        {ariaAnnouncement}
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900/95 border border-cyan-400/50 text-cyan-200 text-xs font-medium shadow-2xl backdrop-blur">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Ambient background glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -left-24 w-96 h-96 bg-violet-600/15 rounded-full blur-[110px]" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 bg-cyan-500/12 rounded-full blur-[110px]" />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto px-3 sm:px-6 py-4 space-y-4">
        {/* ================= TOP NAVIGATION BAR ================= */}
        <header className="rounded-2xl bg-slate-900/75 backdrop-blur-xl border border-slate-800/90 px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xl">
          {/* Brand */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 p-[1.5px]">
              <div className="w-full h-full rounded-[10px] bg-slate-950 flex items-center justify-center">
                <Train className="w-5 h-5 text-cyan-300" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold tracking-tight text-white">
                  AURA COMMUTE INTELLIGENCE
                </span>
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  AI
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Mumbai Commute Disruption Diff &amp; Reroute Simulator
              </p>
            </div>
          </div>

          {/* Center Tabs */}
          <nav className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0 no-scrollbar" aria-label="Main navigation">
            {navTabs.map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-500/25 to-cyan-500/20 text-white border border-violet-400/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </nav>

          {/* Right Status + Share */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex flex-col items-end px-3 py-1 rounded-lg bg-slate-950/70 border border-slate-800">
              <div className="flex items-center gap-1.5 text-[11px] font-medium">
                <span className={`w-2 h-2 rounded-full ${advisoryParsed.count > 0 ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                <span className="text-slate-200">
                  All Lines Active | {advisoryParsed.count} {advisoryParsed.count === 1 ? 'Advisory' : 'Advisories'}
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {origin} → {dest} | {formatMinutesTo12H(startMinutes)}
              </span>
            </div>
            <button
              onClick={handleShareUrl}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-xs font-medium text-slate-100 transition cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-cyan-300" />
              Export / Share
            </button>
          </div>
        </header>

        {/* Late-Night First/Last Train Risk Warning Banner */}
        {lateNightWarning && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/40 px-4 py-2.5 flex items-center gap-3 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Last Train Risk (Late-Night Window):</strong> Departures between <code className="font-mono">11:45 PM</code> and <code className="font-mono">12:30 AM</code> IST may miss connecting suburban rail legs. Consider switching to an earlier departure or <strong>BEST Night Bus</strong> fallback.
            </span>
          </div>
        )}

        {/* ================= MAIN WORKSPACE ================= */}
        <WorkspaceErrorBoundary onReset={handleReset}>
          {/* TAB 1: ROUTE WORKBENCH */}
          {activeTab === 'workbench' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              {/* Main Left Panel */}
              <div className="xl:col-span-8 rounded-2xl bg-slate-900/72 backdrop-blur-xl border border-slate-800/90 p-4 sm:p-5 space-y-5 shadow-xl">
                {/* Header + Quick Presets */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h1 className="text-sm font-bold tracking-wider uppercase text-slate-100">
                    Trip Planner &amp; Time Selector
                  </h1>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => applyPreset('sunday')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-800/80 hover:bg-violet-500/20 border border-slate-700 hover:border-violet-400/50 text-slate-200 transition cursor-pointer"
                    >
                      Sunday Mega-Block Test
                    </button>
                    <button
                      onClick={() => applyPreset('rush')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-800/80 hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400/50 text-slate-200 transition cursor-pointer"
                    >
                      Morning Rush Peak
                    </button>
                    <button
                      onClick={() => applyPreset('best')}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-800/80 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-400/50 text-slate-200 transition cursor-pointer"
                    >
                      BEST Feeder Commute
                    </button>
                  </div>
                </div>

                {/* Saved Trips Bar */}
                <div className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[11px] font-medium text-slate-400 px-1">Saved Trips:</span>
                  {savedTrips.map((trip) => (
                    <div
                      key={trip.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] text-slate-200"
                    >
                      <button
                        onClick={() => {
                          setOrigin(trip.origin);
                          setDest(trip.dest);
                          setTimeStr(trip.time);
                          setMode(trip.mode || 'All Transit (Train + BEST)');
                          setStep(2);
                          showToast(`Loaded: ${trip.label}`);
                        }}
                        className="hover:text-cyan-300 transition cursor-pointer"
                      >
                        {trip.label}
                      </button>
                      <button
                        onClick={() => handleDeleteTrip(trip.id)}
                        aria-label={`Delete ${trip.label}`}
                        className="text-slate-500 hover:text-rose-400 ml-0.5 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={handleSaveCurrent}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-[11px] font-medium text-violet-200 transition cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Save Current
                  </button>
                </div>

                {/* 3-Step Interactive Stepper */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { num: 1, title: '1. Where & When' },
                    { num: 2, title: '2. Choose Your Ride' },
                    { num: 3, title: '3. Adjust & Lock Plan' },
                  ].map((s) => {
                    const active = step === s.num;
                    const done = step > s.num;
                    return (
                      <button
                        key={s.num}
                        onClick={() => setStep(s.num)}
                        className={`flex flex-col items-center gap-1.5 py-2.5 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-gradient-to-r from-violet-500/20 to-cyan-500/15 border-violet-400/50 text-white'
                            : done
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            active
                              ? 'bg-gradient-to-r from-violet-500 to-cyan-400 text-white'
                              : done
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {done ? <Check className="w-3.5 h-3.5" /> : s.num}
                        </span>
                        <span className="text-[11px] font-medium">{s.title}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Station Inputs + Swap */}
                <div className="relative space-y-2.5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <Train className="w-4 h-4 text-violet-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <label className="block text-[10px] uppercase tracking-wider text-slate-500">Origin</label>
                          <select
                            value={origin}
                            onChange={(e) => setOrigin(e.target.value)}
                            className="w-full bg-transparent text-sm font-medium text-white focus:outline-none cursor-pointer"
                          >
                            {STATIONS.map((s) => (
                              <option key={s.id} value={s.id} className="bg-slate-900">
                                {s.fullName}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                        {STATION_MAP[origin]?.lines[0]}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <label className="block text-[10px] uppercase tracking-wider text-slate-500">Destination</label>
                          <select
                            value={dest}
                            onChange={(e) => setDest(e.target.value)}
                            className="w-full bg-transparent text-sm font-medium text-white focus:outline-none cursor-pointer"
                          >
                            {STATIONS.map((s) => (
                              <option key={s.id} value={s.id} className="bg-slate-900">
                                {s.fullName}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                        {STATION_MAP[dest]?.lines[0]}
                      </span>
                    </div>
                  </div>

                  {/* Glowing Swap Button */}
                  <button
                    onClick={handleSwap}
                    title="Swap Origin and Destination"
                    aria-label="Swap Origin and Destination"
                    className="md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 mx-auto flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-violet-500 to-cyan-400 text-white shadow-lg shadow-violet-500/30 hover:scale-105 transition cursor-pointer"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                  </button>
                </div>

                {isSameStation && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    Origin and destination cannot be the same station. Please choose a different station.
                  </div>
                )}

                {/* Time & Transit Mode */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-2.5">
                    <Clock className="w-4 h-4 text-indigo-300 shrink-0" />
                    <div className="flex-1">
                      <label className="block text-[10px] uppercase tracking-wider text-slate-500">Departure Time (IST)</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="time"
                          value={timeStr}
                          onChange={(e) => setTimeStr(e.target.value)}
                          className="bg-transparent text-sm font-mono font-medium text-white focus:outline-none"
                        />
                        <button
                          onClick={() => setTimeStr('23:55')}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
                        >
                          Test 11:55 PM
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-2.5">
                    <Bus className="w-4 h-4 text-pink-300 shrink-0" />
                    <div className="flex-1">
                      <label className="block text-[10px] uppercase tracking-wider text-slate-500">Transit Mode</label>
                      <select
                        value={mode}
                        onChange={(e) => setMode(e.target.value)}
                        className="w-full bg-transparent text-sm font-medium text-white focus:outline-none cursor-pointer"
                      >
                        <option className="bg-slate-900">All Transit (Train + BEST)</option>
                        <option className="bg-slate-900">Suburban Rail Only</option>
                        <option className="bg-slate-900">BEST Bus Feeder</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Monsoon / Weather Mode Toggle */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">Monsoon / Weather Mode</span>
                    <span className="text-[10px] text-slate-500">{WEATHER_CONFIG[weather].riskNote}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {Object.entries(WEATHER_CONFIG).map(([key, cfg]) => {
                      const active = weather === key;
                      return (
                        <button
                          key={key}
                          onClick={() => setWeather(key)}
                          className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                            active
                              ? key.includes('Heavy')
                                ? 'bg-amber-500/15 border-amber-400/50 text-amber-100'
                                : key.includes('Light')
                                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-100'
                                : 'bg-indigo-500/15 border-indigo-400/50 text-white'
                              : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 text-xs font-semibold">
                            {key === 'Normal' ? <Sun className="w-3.5 h-3.5" /> : key === 'Light Rain' ? <CloudRain className="w-3.5 h-3.5 text-cyan-300" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
                            {cfg.label}
                          </div>
                          <div className="text-[10px] opacity-75 mt-0.5">{cfg.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Step 1 Action Button */}
                {step === 1 && !isSameStation && (
                  <div className="flex justify-end">
                    <button
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 text-white text-xs font-semibold shadow-lg hover:opacity-95 transition cursor-pointer"
                    >
                      Find Candidate Departures <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Step 2: Candidate Departure Cards */}
                {step === 2 && !isSameStation && (
                  <div className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">
                        Select candidate departure for <span className="font-mono text-cyan-300">{formatMinutesTo12H(startMinutes)}</span>
                      </span>
                      <span className="text-[10px] text-slate-500">Crowd % is a heuristic estimate</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {candidates.map((c) => {
                        const isSelected = selectedRoute?.id === c.id;
                        return (
                          <div
                            key={c.id}
                            onClick={() => setSelectedRouteId(c.id)}
                            className={`p-3.5 rounded-xl border transition cursor-pointer flex flex-col justify-between gap-3 ${
                              isSelected
                                ? 'bg-slate-800/80 border-cyan-400/60 shadow-lg shadow-cyan-500/10'
                                : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div>
                              <div className="text-sm font-mono font-bold text-white">{c.depFormatted}</div>
                              <div className="text-xs font-medium text-slate-300 mt-0.5">{c.service}</div>
                              <div className="flex items-center justify-between mt-2.5 text-[11px] font-mono text-slate-400">
                                <span>{c.dur} mins</span>
                                <span>ETA {c.etaFormatted}</span>
                              </div>
                              <div className="mt-2.5">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-medium ${c.crowd.color}`}>
                                  {c.crowd.label} ({c.crowd.pct}%)
                                </span>
                              </div>
                              <p className={`text-[11px] mt-2 ${c.delay > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                                {c.note}
                              </p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRouteId(c.id);
                              }}
                              className={`w-full py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                                isSelected
                                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-700'
                              }`}
                            >
                              {isSelected ? 'Selected' : 'Select Route'}
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        onClick={() => {
                          setStep(3);
                          showToast(`Locked ${selectedRoute?.service}`);
                        }}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-500 text-white text-xs font-semibold shadow-lg hover:opacity-95 transition cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" />
                        Lock Trip Plan &amp; View Diff Simulator
                      </button>
                    </div>
                  </div>
                )}

                {/* Step 3: Adjust & Lock Plan */}
                {step === 3 && selectedRoute && !isSameStation && (
                  <div className="p-4 rounded-xl bg-slate-950/75 border border-emerald-500/30 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">Trip Locked</span>
                        <h3 className="text-base font-bold text-white">
                          {origin} → {dest} · {selectedRoute.service}
                        </h3>
                      </div>
                      <div className="text-right font-mono">
                        <div className="text-sm font-bold text-cyan-300">{selectedRoute.depFormatted} → {formatMinutesTo12H(selectedRoute.etaMin + bufferMins)}</div>
                        <div className="text-[11px] text-slate-400">Includes +{bufferMins}m buffer</div>
                      </div>
                    </div>

                    {/* Buffer Slider */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>Safety Buffer Window</span>
                        <span className="font-mono text-cyan-300">+{bufferMins} mins</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="30"
                        step="5"
                        value={bufferMins}
                        onChange={(e) => setBufferMins(Number(e.target.value))}
                        className="w-full accent-violet-500 cursor-pointer"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => {
                          downloadICS({ origin, dest, route: selectedRoute, bufferMins, weather });
                          showToast('Downloaded .ics calendar invite!');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5 text-cyan-300" /> Download .ics Invite
                      </button>
                      <button
                        onClick={() => copyText(buildPingMessage(), 'Commute brief copied!')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-white cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-violet-300" /> Copy WhatsApp/Slack Brief
                      </button>
                      <button
                        onClick={() => setActiveTab('diff')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-violet-500 to-pink-500 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Activity className="w-3.5 h-3.5" /> View Diff Simulator
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Sidebar: Intelligent Advisory Hub */}
              <aside className="xl:col-span-4 space-y-4">
                <div className="rounded-2xl bg-slate-900/72 backdrop-blur-xl border border-slate-800/90 p-4 space-y-3 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-white">Intelligent Advisory Hub</h2>
                    <button
                      onClick={() => setActiveTab('map')}
                      className="text-[11px] text-cyan-300 hover:underline cursor-pointer"
                    >
                      Expand Map
                    </button>
                  </div>

                  <MumbaiCorridorMap
                    origin={origin}
                    dest={dest}
                    compact
                    affectedLines={advisoryParsed.affectedLines}
                    onSelectStation={(stId) => {
                      setMapActiveStation(stId);
                      setActiveTab('map');
                    }}
                  />
                </div>

                <div className="rounded-2xl bg-slate-900/72 backdrop-blur-xl border border-slate-800/90 p-4 space-y-3 shadow-xl">
                  <h3 className="text-xs font-bold text-slate-200">Raw Advisory Input &amp; Sample Packs</h3>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => setAdvisoryText(SAMPLE_ADVISORIES.sunday)}
                      className="px-2 py-1 rounded text-[10px] font-medium bg-violet-500/20 text-violet-200 border border-violet-500/30 hover:bg-violet-500/30 cursor-pointer"
                    >
                      Sunday Mega-Block Pack
                    </button>
                    <button
                      onClick={() => setAdvisoryText(SAMPLE_ADVISORIES.weekday)}
                      className="px-2 py-1 rounded text-[10px] font-medium bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                    >
                      Weekday Peak Delays
                    </button>
                    <button
                      onClick={() => setAdvisoryText(SAMPLE_ADVISORIES.monsoon)}
                      className="px-2 py-1 rounded text-[10px] font-medium bg-amber-500/15 text-amber-200 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
                    >
                      Monsoon Waterlogging Alert
                    </button>
                  </div>
                  <textarea
                    value={advisoryText}
                    onChange={(e) => setAdvisoryText(e.target.value)}
                    rows={4}
                    className="w-full rounded-xl bg-slate-950/80 border border-slate-800 p-2.5 text-[11px] font-mono text-slate-200 focus:outline-none focus:border-violet-400/50 resize-none"
                    placeholder="Paste rail/BEST advisory notices here..."
                  />
                </div>

                <div className="rounded-2xl bg-slate-900/72 backdrop-blur-xl border border-slate-800/90 p-4 space-y-2 shadow-xl">
                  <h3 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" /> Real-Time Impact Summary
                  </h3>
                  <ul className="text-[11px] text-slate-300 space-y-1.5">
                    <li>• <strong>Active Line:</strong> {getCommonLine(origin, dest)} Line ({advisoryParsed.isDiverted ? 'Fast diverted to Slow' : 'Standard schedule'})</li>
                    <li>• <strong>Weather Impact:</strong> {weather} (+{WEATHER_CONFIG[weather].baseDelay} min baseline)</li>
                    <li>• <strong>Alternate Suggested:</strong> BEST Bus Feeder from {origin} (W)</li>
                  </ul>
                </div>
              </aside>
            </div>
          )}

          {/* TAB 2: INTERACTIVE MAP */}
          {activeTab === 'map' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 rounded-2xl bg-slate-900/72 backdrop-blur-xl border border-slate-800/90 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-cyan-300" /> Interactive Mumbai Corridor Map
                  </h2>
                  <span className="text-xs text-slate-400">Click any station node to inspect</span>
                </div>
                <MumbaiCorridorMap
                  origin={origin}
                  dest={dest}
                  activeStationId={mapActiveStation}
                  affectedLines={advisoryParsed.affectedLines}
                  onSelectStation={setMapActiveStation}
                />
              </div>

              <div className="lg:col-span-4 rounded-2xl bg-slate-900/72 backdrop-blur-xl border border-slate-800/90 p-4 space-y-4">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">Station Details</span>
                  <h3 className="text-lg font-bold text-white mt-0.5">{activeStation.fullName}</h3>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {activeStation.lines.map((l) => (
                      <span key={l} className="px-2 py-0.5 rounded text-[10px] font-medium border border-slate-700 bg-slate-800 text-slate-200">
                        {l} Line
                      </span>
                    ))}
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                        activeStation.waterlogRisk === 'Critical' || activeStation.waterlogRisk === 'High'
                          ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                          : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      }`}
                    >
                      Waterlog Risk: {activeStation.waterlogRisk}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setOrigin(activeStation.id);
                      showToast(`Origin set to ${activeStation.name}`);
                    }}
                    className="py-2 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-xs font-medium text-violet-200 cursor-pointer"
                  >
                    Set as Origin
                  </button>
                  <button
                    onClick={() => {
                      setDest(activeStation.id);
                      showToast(`Destination set to ${activeStation.name}`);
                    }}
                    className="py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-medium text-cyan-200 cursor-pointer"
                  >
                    Set as Destination
                  </button>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-slate-300">Next Heuristic Departures</h4>
                  {[4, 11, 19].map((offset, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 text-xs">
                      <span className="font-mono text-white">{formatMinutesTo12H(startMinutes + offset)}</span>
                      <span className="text-slate-400">{idx % 2 === 0 ? 'Fast Local' : 'Slow Local'}</span>
                      <span className="text-emerald-300 text-[11px]">Active</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE SCHEDULES */}
          {activeTab === 'schedules' && (
            <div className="rounded-2xl bg-slate-900/72 backdrop-blur-xl border border-slate-800/90 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-white">Live Departure Board: {origin} → {dest}</h2>
                  <p className="text-xs text-slate-400">Heuristic schedule synced with {weather} weather mode</p>
                </div>
                <div className="relative w-full md:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={schSearch}
                    onChange={(e) => setSchSearch(e.target.value)}
                    placeholder="Search train, line, time..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-400/50"
                  />
                </div>
              </div>

              {/* Filters */}
              <div className="flex flex-wrap gap-3 text-[11px]">
                <div className="flex items-center gap-1">
                  <span className="text-slate-500 mr-1">Track:</span>
                  {['All', 'Fast', 'Slow'].map((v) => (
                    <button
                      key={v}
                      onClick={() => setSchTrack(v)}
                      className={`px-2.5 py-1 rounded-md border cursor-pointer ${schTrack === v ? 'bg-violet-500/25 border-violet-400/50 text-white' : 'bg-slate-950/60 border-slate-800 text-slate-400'}`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-slate-500 mr-1">Direction:</span>
                  {['All', 'Up (CSMT/Churchgate)', 'Down'].map((v) => (
                    <button
                      key={v}
                      onClick={() => setSchDir(v)}
                      className={`px-2.5 py-1 rounded-md border cursor-pointer ${schDir === v ? 'bg-cyan-500/20 border-cyan-400/50 text-white' : 'bg-slate-950/60 border-slate-800 text-slate-400'}`}
                    >
                      {v === 'Up (CSMT/Churchgate)' ? 'Up' : v}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-slate-500 mr-1">Crowd:</span>
                  {['All', 'Low', 'Moderate', 'High'].map((v) => (
                    <button
                      key={v}
                      onClick={() => setSchCrowd(v)}
                      className={`px-2.5 py-1 rounded-md border cursor-pointer ${schCrowd === v ? 'bg-amber-500/20 border-amber-400/50 text-white' : 'bg-slate-950/60 border-slate-800 text-slate-400'}`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2.5 px-3">Depart</th>
                      <th className="py-2.5 px-3">Service</th>
                      <th className="py-2.5 px-3">Track</th>
                      <th className="py-2.5 px-3">ETA</th>
                      <th className="py-2.5 px-3">Crowd (est.)</th>
                      <th className="py-2.5 px-3">Delay</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSchedule.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-400">
                          No departures match the current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredSchedule.map((row) => (
                        <tr key={row.id} className="border-b border-slate-800/60 hover:bg-slate-800/30 transition">
                          <td className="py-2.5 px-3 font-mono font-semibold text-white">{row.depFormatted}</td>
                          <td className="py-2.5 px-3 text-slate-200">{row.service}</td>
                          <td className="py-2.5 px-3">{row.track}</td>
                          <td className="py-2.5 px-3 font-mono text-cyan-300">{row.etaFormatted}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded border text-[10px] ${row.crowd.color}`}>
                              {row.crowd.label} ({row.crowd.pct}%)
                            </span>
                          </td>
                          <td className={`py-2.5 px-3 font-mono ${row.delay > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                            {row.delay > 0 ? `+${row.delay}m` : 'On Time'}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              onClick={() => {
                                setTimeStr(`${String(Math.floor(((row.depMin % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(((row.depMin % 60) + 60) % 60).padStart(2, '0')}`);
                                setActiveTab('workbench');
                                setStep(2);
                                showToast(`Loaded ${row.service}`);
                              }}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-violet-500/30 border border-slate-700 text-[11px] text-slate-200 cursor-pointer"
                            >
                              Select
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: DISRUPTION DIFF & SIMULATOR */}
          {activeTab === 'diff' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-900/72 border border-emerald-500/30 p-5 space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">Baseline Normal Commute</span>
                  <h3 className="text-lg font-bold text-white">{origin} → {dest}</h3>
                  <div className="text-3xl font-mono font-bold text-emerald-300">{baseDryDuration} mins</div>
                  <p className="text-xs text-slate-400">Dry-weather standard timetable with zero active advisories.</p>
                </div>

                <div className="rounded-2xl bg-slate-900/72 border border-amber-500/30 p-5 space-y-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400">Current Disrupted Commute</span>
                  <h3 className="text-lg font-bold text-white">{origin} → {dest}</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-mono font-bold text-amber-300">
                      {simCandidates[0]?.dur ?? baseDryDuration} mins
                    </span>
                    <span className="text-sm font-mono text-rose-300">
                      (+{Math.max(0, (simCandidates[0]?.dur ?? baseDryDuration) - baseDryDuration)}m delta)
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Weather: <strong>{weather}</strong> (+{WEATHER_CONFIG[weather].baseDelay}m) · Advisory delay: +{advisoryParsed.extraDelay > 0 ? Math.round(advisoryParsed.extraDelay * 0.5) : 0}m
                  </p>
                </div>
              </div>

              {/* Time Shift Simulator */}
              <div className="rounded-2xl bg-slate-900/72 border border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">Time-Shift Departure Simulator</h3>
                  <span className="font-mono text-xs text-cyan-300">
                    {timeShiftMins === 0 ? 'Current Time' : timeShiftMins > 0 ? `+${timeShiftMins}m later` : `${timeShiftMins}m earlier`}
                    {' '}({formatMinutesTo12H(startMinutes + timeShiftMins)})
                  </span>
                </div>
                <input
                  type="range"
                  min="-60"
                  max="60"
                  step="15"
                  value={timeShiftMins}
                  onChange={(e) => setTimeShiftMins(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                  {simCandidates.map((sc) => (
                    <div key={sc.id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
                      <div className="font-mono font-bold text-white">{sc.depFormatted} → {sc.etaFormatted}</div>
                      <div className="text-slate-300">{sc.service}</div>
                      <span className={`inline-block px-2 py-0.5 rounded border text-[10px] ${sc.crowd.color}`}>
                        {sc.crowd.label} ({sc.crowd.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: STATUS PING STUDIO */}
          {activeTab === 'ping' && (
            <div className="rounded-2xl bg-slate-900/72 border border-slate-800 p-5 space-y-4 max-w-3xl mx-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-white">Status Ping Studio</h2>
                  <p className="text-xs text-slate-400">Share clean live commute updates with colleagues or family</p>
                </div>
                <div className="flex gap-1">
                  {['WhatsApp', 'Slack', 'Teams'].map((p) => (
                    <button
                      key={p}
                      onClick={() => setPingPlatform(p)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        pingPlatform === p
                          ? 'bg-gradient-to-r from-violet-500/25 to-cyan-500/20 border-violet-400/50 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <pre className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed">
                {buildPingMessage()}
              </pre>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => copyText(buildPingMessage(), `${pingPlatform} brief copied!`)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-500 to-pink-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-4 h-4" /> Copy {pingPlatform} Brief
                </button>
                {selectedRoute && (
                  <button
                    onClick={() => {
                      downloadICS({ origin, dest, route: selectedRoute, bufferMins, weather });
                      showToast('Downloaded .ics calendar invite!');
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-medium cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-cyan-300" /> Download .ics Calendar Invite
                  </button>
                )}
              </div>
            </div>
          )}
        </WorkspaceErrorBoundary>
      </div>
    </div>
  );
}