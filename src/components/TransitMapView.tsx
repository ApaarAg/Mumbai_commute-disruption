/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { SCHEMATIC_NODES, CORRIDOR_LINES, CORRIDOR_STATIONS, BEST_BUS_ROUTES } from '../data/mumbaiTransitData';
import { MapSegmentAlert, TimeShiftOption, WeatherMode } from '../types/commute';
import { RouteStatusBadge, ServiceTypeBadge } from './BestRouteBadges';
import { WaterloggingDetails, WaterloggingLayer, WaterloggingLegend } from './WaterloggingLayer';
import { usableHotspots } from '../data/waterloggingHotspots';
import { getWaterloggingHubInfo } from '../services/waterloggingRisk';
import { COPY_ERROR_MESSAGE, copyTextToClipboard } from '../utils/clipboard';
import { MapPin, ArrowRight, ShieldAlert, X, Train, Clock, AlertTriangle, Layers, Info, Check } from 'lucide-react';

interface TransitMapViewProps {
  origin: string;
  setOrigin: (s: string) => void;
  destination: string;
  setDestination: (s: string) => void;
  mapAlerts: MapSegmentAlert[];
  timeShifts: TimeShiftOption[];
  weatherMode?: WeatherMode;
  onJumpView?: (viewId: number) => void;
}

export const TransitMapView: React.FC<TransitMapViewProps> = ({
  origin,
  setOrigin,
  destination,
  setDestination,
  mapAlerts,
  timeShifts,
  weatherMode = 'normal',
  onJumpView,
}) => {
  const [mapModeFilter, setMapModeFilter] = useState<'All' | 'Railway' | 'BEST'>('All');
  const [sliderTime, setSliderTime] = useState(750); // 12:30 PM in minutes
  const [showRailCorridors, setShowRailCorridors] = useState(true);
  const [showBestFeeders, setShowBestFeeders] = useState(true);
  const [onlyDisruptedSegments, setOnlyDisruptedSegments] = useState(false);
  const [pingCopied, setPingCopied] = useState(false);
  const [showWaterlogging, setShowWaterlogging] = useState(true);
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null);
  const [activeStationId, setActiveStationId] = useState<string>('Kurla');

  const selectedHotspot = showWaterlogging ? usableHotspots().find(spot => spot.id === selectedHotspotId) : undefined;
  const activeStationNode = SCHEMATIC_NODES.find(n => n.id.toLowerCase() === activeStationId.toLowerCase() || n.name.toLowerCase() === activeStationId.toLowerCase()) || SCHEMATIC_NODES[0];

  const handleCopyMapPing = async () => {
    const result = await copyTextToClipboard(`Route ${origin} → ${destination} is monitored via AURA Map.`);
    if (result.ok) {
      setPingCopied(true);
      window.setTimeout(() => setPingCopied(false), 2500);
    }
  };

  const [visibleRailCorridors, setVisibleRailCorridors] = useState(() =>
    CORRIDOR_LINES.filter(line => line.name !== 'BEST').map(line => line.name)
  );

  const getNodeCoord = (name: string) => {
    const found = SCHEMATIC_NODES.find(n => n.name.toLowerCase() === name.toLowerCase() || n.id.toLowerCase() === name.toLowerCase());
    return found ? { x: found.x, y: found.y } : { x: 500, y: 400 };
  };

  const isDisruptedSegment = (corridor: string, nodes: string[], from: string, to: string) =>
    mapAlerts.some(alert => {
      if (alert.corridor.toLowerCase() !== corridor.toLowerCase()) return false;
      const stationOrder = CORRIDOR_STATIONS[`${corridor} Line`] ?? nodes;
      const alertFromIndex = stationOrder.findIndex(node => node.toLowerCase() === alert.from.toLowerCase());
      const alertToIndex = stationOrder.findIndex(node => node.toLowerCase() === alert.to.toLowerCase());
      const segmentFromIndex = stationOrder.findIndex(node => node.toLowerCase() === from.toLowerCase());
      const segmentToIndex = stationOrder.findIndex(node => node.toLowerCase() === to.toLowerCase());
      if (alertFromIndex >= 0 && alertToIndex >= 0) {
        return Math.max(Math.min(segmentFromIndex, segmentToIndex), Math.min(alertFromIndex, alertToIndex)) <
          Math.min(Math.max(segmentFromIndex, segmentToIndex), Math.max(alertFromIndex, alertToIndex));
      }
      return (alert.from.toLowerCase() === from.toLowerCase() && alert.to.toLowerCase() === to.toLowerCase()) ||
        (alert.from.toLowerCase() === to.toLowerCase() && alert.to.toLowerCase() === from.toLowerCase());
    });

  const origCoord = getNodeCoord(origin);
  const destCoord = getNodeCoord(destination);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Interactive Map Workspace with dark glassmorphism */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Map View (col-span-8) */}
        <div className="lg:col-span-8 relative min-h-[720px] overflow-hidden bg-[#0b0f19] rounded-3xl border border-slate-800 shadow-2xl p-6 flex flex-col gap-4">
          <div className="relative flex-1 min-h-[580px]">
            
            {/* Top Right Floating Toolbar */}
            <div className="absolute top-0 right-0 z-20 bg-[#111827]/90 backdrop-blur-xl p-4 rounded-2xl border border-slate-800 shadow-2xl space-y-3 w-72 max-w-full text-slate-100">
              <div className="flex items-center space-x-1 bg-[#0b0f19] p-1 rounded-xl text-xs font-bold text-center border border-slate-800">
                <button
                  onClick={() => setMapModeFilter('Railway')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${mapModeFilter === 'Railway' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                >
                  RAIL
                </button>
                <button
                  onClick={() => setMapModeFilter('BEST')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${mapModeFilter === 'BEST' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                >
                  BUS
                </button>
                <button
                  onClick={() => setMapModeFilter('All')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${mapModeFilter === 'All' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}
                >
                  ALL TRANSIT
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                  <span>TIME SIMULATION</span>
                  <span className="font-mono text-indigo-400">12:30 PM</span>
                </div>
                <input
                  type="range"
                  min="480"
                  max="1200"
                  value={sliderTime}
                  onChange={(e) => setSliderTime(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Docked Legend */}
            <div className="absolute bottom-0 left-0 z-20 bg-[#111827]/90 backdrop-blur-xl p-4 rounded-2xl border border-slate-800 shadow-2xl text-xs space-y-2 w-72 max-w-full text-slate-300">
              <span className="font-black text-white block mb-1">Map Legend</span>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={showRailCorridors} onChange={event => setShowRailCorridors(event.target.checked)} className="rounded bg-slate-800 border-slate-700 text-indigo-600" />
                Show rail corridors
              </label>
              <label className="flex items-center gap-2 font-semibold cursor-pointer">
                <input type="checkbox" checked={showWaterlogging} onChange={event => setShowWaterlogging(event.target.checked)} className="rounded bg-slate-800 border-slate-700 text-indigo-600" />
                Show waterlogging hotspots
              </label>
              {showWaterlogging && <WaterloggingLegend />}
            </div>

            {/* SVG Map Canvas */}
            <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
              <svg viewBox="0 0 1000 850" preserveAspectRatio="xMidYMid meet" className="w-full h-full pointer-events-auto">
                {/* Corridor Lines */}
                {CORRIDOR_LINES.map((line) => {
                  if (line.name === 'BEST') return null;
                  const enabled = showRailCorridors && mapModeFilter !== 'BEST' && visibleRailCorridors.includes(line.name);

                  return (
                    <g key={line.name}>
                      {line.nodes.slice(0, -1).map((from, index) => {
                        const to = line.nodes[index + 1];
                        const disrupted = isDisruptedSegment(line.name, line.nodes, from, to);
                        return (
                          <line
                            key={`${from}-${to}`}
                            x1={getNodeCoord(from).x}
                            y1={getNodeCoord(from).y}
                            x2={getNodeCoord(to).x}
                            y2={getNodeCoord(to).y}
                            stroke={line.color}
                            strokeWidth={disrupted && onlyDisruptedSegments ? '8' : '6'}
                            strokeLinecap="round"
                            opacity={!enabled ? 0.15 : 0.85}
                            className="transition-opacity duration-300"
                          />
                        );
                      })}
                    </g>
                  );
                })}

                {/* Active Route Highlight with Glowing Animated Line */}
                <line
                  x1={origCoord.x}
                  y1={origCoord.y}
                  x2={destCoord.x}
                  y2={destCoord.y}
                  stroke="#67e8f9"
                  strokeWidth="10"
                  strokeLinecap="round"
                  opacity={0.9}
                  className="animate-pulse shadow-2xl"
                />

                {/* Station Nodes (Clickable!) */}
                {SCHEMATIC_NODES.map((node) => {
                  const isOrig = node.name.toLowerCase() === origin.toLowerCase();
                  const isDest = node.name.toLowerCase() === destination.toLowerCase();
                  const isSelected = node.name.toLowerCase() === activeStationId.toLowerCase();

                  return (
                    <g key={node.id} onClick={() => setActiveStationId(node.name)} className="cursor-pointer group">
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isOrig || isDest || isSelected ? 13 : 6}
                        fill={isOrig ? '#22c55e' : isDest ? '#a855f7' : isSelected ? '#FBBF24' : '#3b82f6'}
                        stroke="#ffffff"
                        strokeWidth="2.5"
                        className="transition-transform group-hover:scale-125"
                      />
                      <text
                        x={node.x}
                        y={node.y - 15}
                        fill="#f8fafc"
                        fontSize="11"
                        fontWeight="bold"
                        textAnchor="middle"
                        className="select-none drop-shadow-md"
                      >
                        {node.name}
                      </text>
                    </g>
                  );
                })}
                {showWaterlogging && <WaterloggingLayer selectedId={selectedHotspotId} onSelect={setSelectedHotspotId} weatherMode={weatherMode} />}
              </svg>
            </div>
          </div>

          {selectedHotspot && <WaterloggingDetails hotspot={selectedHotspot} onClose={() => setSelectedHotspotId(null)} weatherMode={weatherMode} />}
        </div>

        {/* Right Scrollable Detailed Station Inspector Panel (col-span-4) */}
        <div className="lg:col-span-4 bg-[#111827]/90 backdrop-blur-xl rounded-3xl border border-slate-800 shadow-2xl p-6 flex flex-col space-y-5 text-slate-100 max-h-[760px] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2.5">
              <div className="w-9 h-9 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                <MapPin className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400">Station Inspector</span>
                <h3 className="text-base font-black text-white">{activeStationNode.name}</h3>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold border border-slate-700">
              ID: {activeStationNode.id}
            </span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <span className="block text-slate-400 text-[11px] font-semibold mb-1">Corridors Served:</span>
              <div className="flex flex-wrap gap-1.5">
                {activeStationNode.corridors.map(c => (
                  <span key={c} className="px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-800 text-indigo-300 font-bold text-[10px]">
                    {c} Line
                  </span>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#0b0f19] border border-slate-800 space-y-2">
              <span className="font-bold text-white block">Platform &amp; Facility Status</span>
              <ul className="space-y-1.5 text-slate-300 font-medium">
                <li className="flex items-center justify-between">
                  <span>Foot Overbridges (FOB):</span>
                  <strong className="text-emerald-400">2 Active (Normal Flow)</strong>
                </li>
                <li className="flex items-center justify-between">
                  <span>Escalators &amp; Lifts:</span>
                  <strong className="text-emerald-400">Operational</strong>
                </li>
                <li className="flex items-center justify-between">
                  <span>Waterlogging Risk:</span>
                  <strong className="text-amber-400">Moderate / Low</strong>
                </li>
              </ul>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-800/60 space-y-1">
              <div className="flex items-center space-x-2 text-amber-300 font-bold">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>Active Station Advisories</span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Platform 2 concourse crowding expected between 08:30 AM – 10:30 AM due to scheduled maintenance on adjacent track.
              </p>
            </div>

            <div className="space-y-2">
              <span className="font-bold text-white block">Next Heuristic Departures</span>
              <div className="space-y-1.5">
                {[
                  { time: '12:34 PM', service: 'Fast Local (CSMT Fast)', track: 'Fast', crowd: 'Moderate' },
                  { time: '12:40 PM', service: 'Slow Local (CSMT Slow)', track: 'Slow', crowd: 'Low' },
                  { time: '12:48 PM', service: 'Fast Local (CSMT Fast)', track: 'Fast', crowd: 'High' },
                ].map((dep, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-[#0b0f19] border border-slate-800 flex items-center justify-between font-mono">
                    <div>
                      <strong className="text-white block">{dep.time}</strong>
                      <span className="text-[10px] text-slate-400">{dep.service}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 text-[10px] font-bold">
                      {dep.crowd} Crowd
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
            <button
              onClick={() => setOrigin(activeStationNode.name)}
              className="py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md transition-all text-center"
            >
              Set as Origin
            </button>
            <button
              onClick={() => setDestination(activeStationNode.name)}
              className="py-2.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition-all text-center"
            >
              Set as Destination
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
