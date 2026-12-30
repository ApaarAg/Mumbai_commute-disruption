/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { 
  ArrowRightLeft, 
  Clock, 
  MapPin, 
  CheckCircle2, 
  BookmarkCheck,
  ArrowRight,
  AlertTriangle,
  Copy,
  Check
} from 'lucide-react';
import { serviceWindow, CAUTION, FIRST, LAST } from '../engine/serviceWindow';
import { CORRIDOR_STATIONS, formatClock, parseClock } from '../services/commuteAnalyzer';
import { CommuteModeFilter, ScheduleRow } from '../types/commute';
import { StationSelect } from './StationSelect';
import { areSameStation, SAME_STATION_ERROR } from '../utils/stationSelect';
import { CROWD_DISCLAIMER, estimateCrowdComfort, type CrowdLevel } from '../utils/crowdComfort';
import { COPY_ERROR_MESSAGE, copyTextToClipboard } from '../utils/clipboard';
import { formatCommuteBrief } from '../utils/commuteBrief';

const CROWD_BADGE_CLASSES: Record<CrowdLevel, string> = {
  Low: 'bg-emerald-950/60 text-emerald-300 border-emerald-800',
  Moderate: 'bg-amber-950/60 text-amber-300 border-amber-800',
  High: 'bg-rose-950/60 text-rose-300 border-rose-800',
};

interface TripPlannerPanelProps {
  origin: string;
  setOrigin: (s: string) => void;
  destination: string;
  setDestination: (s: string) => void;
  onSwapStations: () => void;
  travelTime: string;
  setTravelTime: (t: string) => void;
  bufferMinutes: number;
  setBufferMinutes: (b: number) => void;
  modeFilter: CommuteModeFilter;
  setModeFilter: (m: CommuteModeFilter) => void;
  schedules: ScheduleRow[];
  selectedTrip: ScheduleRow | null;
  onSelectTrip: (trip: ScheduleRow) => void;
  requestedStep?: { step: number; nonce: number } | null;
  onStepRequestHandled?: () => void;
  onLockPlan: () => void;
}

export const TripPlannerPanel: React.FC<TripPlannerPanelProps> = ({
  origin,
  setOrigin,
  destination,
  setDestination,
  onSwapStations,
  travelTime,
  setTravelTime,
  bufferMinutes,
  setBufferMinutes,
  modeFilter,
  setModeFilter,
  schedules,
  selectedTrip,
  onSelectTrip,
  requestedStep = null,
  onStepRequestHandled,
  onLockPlan,
}) => {
  const [plannerStep, setPlannerStep] = useState<number>(1);
  const [stationValidationError, setStationValidationError] = useState<string | null>(null);
  const [copiedTripId, setCopiedTripId] = useState<string | null>(null);
  const [copyErrorTripId, setCopyErrorTripId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);
  const lastHandledStepNonceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!requestedStep || requestedStep.nonce === lastHandledStepNonceRef.current) return;
    lastHandledStepNonceRef.current = requestedStep.nonce;
    setPlannerStep(requestedStep.step);
    onStepRequestHandled?.();
  }, [requestedStep, onStepRequestHandled]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const handleCopySummary = async (event: React.MouseEvent<HTMLButtonElement>, sch: ScheduleRow) => {
    event.stopPropagation();
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopyErrorTripId(null);

    const result = await copyTextToClipboard(formatCommuteBrief(sch, origin, destination));
    if (!isMountedRef.current) return;

    if (result.ok) {
      setCopyErrorTripId(null);
      setCopiedTripId(sch.id);
      copyTimerRef.current = window.setTimeout(() => {
        if (!isMountedRef.current) return;
        setCopiedTripId(null);
        copyTimerRef.current = null;
      }, 2000);
    } else {
      setCopiedTripId(null);
      setCopyErrorTripId(sch.id);
    }
  };
  const isSameStation = areSameStation(origin, destination);

  const currentSliderMin = parseClock(travelTime) ?? 750;

  const stationOptions = [...new Set(Object.values(CORRIDOR_STATIONS).flat())];
  const detectNearestStation = () => {
    if (!navigator.geolocation) { window.alert('Location detection is not available in this browser.'); return; }
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const known: Record<string, [number, number]> = { CSMT:[18.9398,72.8355], Byculla:[18.9766,72.8330], Dadar:[19.0180,72.8438], Matunga:[19.0274,72.8501], Sion:[19.0390,72.8619], Kurla:[19.0651,72.8791], Ghatkopar:[19.0865,72.9081], Vikhroli:[19.1112,72.9280], Kanjurmarg:[19.1290,72.9285], Bhandup:[19.1438,72.9370], Mulund:[19.1726,72.9565], Thane:[19.1860,72.9750], Churchgate:[18.9322,72.8264], Bandra:[19.0544,72.8402], Andheri:[19.1197,72.8464], Borivali:[19.2290,72.8570], Vashi:[19.0771,72.9986], Panvel:[18.9894,73.1175] };
      const nearest = Object.entries(known).map(([name,[lat,lon]]) => ({ name, d: (lat-coords.latitude)**2 + (lon-coords.longitude)**2 })).sort((a,b) => a.d-b.d)[0];
      if (nearest) setOrigin(nearest.name);
    }, () => window.alert('Could not read your location. Check browser location permission.'), { enableHighAccuracy: true, timeout: 10000 });
  };

  const handlePlannerSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (areSameStation(origin, destination)) {
      setStationValidationError(SAME_STATION_ERROR);
      return;
    }
    setStationValidationError(null);
    setPlannerStep(2);
  };

  const handleSliderChange = (val: number) => {
    setTravelTime(formatClock(val));
  };

  const adjustMinutes = (delta: number) => {
    const newMins = currentSliderMin + delta;
    setTravelTime(formatClock(newMins));
  };

  const baseMins = currentSliderMin;
  const startWindowMins = baseMins - bufferMinutes;
  const endWindowMins = baseMins + bufferMinutes;
  const exactWindowText = `${formatClock(startWindowMins)} – ${formatClock(endWindowMins)}`;

  // Ensure we always have at least 3 candidate schedules even if backend/service returns empty
  const candidateSchedules = schedules.length > 0 ? schedules : [
    {
      id: 'fallback-1',
      mode: 'Train' as const,
      lineOrRoute: 'Fast Local (CSMT Fast)',
      scheduledDeparture: travelTime,
      adjustedDeparture: travelTime,
      durationMins: 38,
      adjustedDurationMins: 42,
      status: 'On Time' as const,
      statusNote: 'On Time (Diverted via slow line)',
      platformOrFrequency: 'Platform 2',
      stopByStop: [{ station: origin, timeOffsetMins: 0 }, { station: destination, timeOffsetMins: 42 }]
    },
    {
      id: 'fallback-2',
      mode: 'Train' as const,
      lineOrRoute: 'Slow Local (CSMT Slow)',
      scheduledDeparture: formatClock(currentSliderMin + 6),
      adjustedDeparture: formatClock(currentSliderMin + 6),
      durationMins: 46,
      adjustedDurationMins: 50,
      status: 'Delayed' as const,
      statusNote: 'Minor 4-min delay expected',
      platformOrFrequency: 'Platform 1',
      stopByStop: [{ station: origin, timeOffsetMins: 0 }, { station: destination, timeOffsetMins: 50 }]
    },
    {
      id: 'fallback-3',
      mode: 'Train' as const,
      lineOrRoute: 'Fast Local (CSMT Fast)',
      scheduledDeparture: formatClock(currentSliderMin + 14),
      adjustedDeparture: formatClock(currentSliderMin + 14),
      durationMins: 39,
      adjustedDurationMins: 45,
      status: 'Delayed' as const,
      statusNote: 'Running 6 mins late',
      platformOrFrequency: 'Platform 3',
      stopByStop: [{ station: origin, timeOffsetMins: 0 }, { station: destination, timeOffsetMins: 45 }]
    }
  ];

  // The simulator refreshes its schedule around a selected departure. An
  // old row ID can then point to a different time or even a previous trip.
  const matchingRides = candidateSchedules.filter(row =>
    parseClock(row.adjustedDeparture) === currentSliderMin && (modeFilter === 'All' || row.mode === modeFilter)
  );
  const ride = matchingRides.find(row => row.id === selectedTrip?.id) ?? matchingRides[0];
  const risks = isSameStation || modeFilter === 'BEST' ? [] : serviceWindow(
    origin, destination, currentSliderMin, ride ?? { mode: 'Train', adjustedDurationMins: 45 }
  );

  // Round down to a slider step before the final risky boarding.
  const lastBoarding = risks.at(-1);
  const earlier = lastBoarding && currentSliderMin >= FIRST
    ? Math.floor((CAUTION - 1 - (lastBoarding.ready - currentSliderMin)) / 5) * 5
    : null;

  return (
    <div className="bg-[#111827]/80 backdrop-blur-xl rounded-3xl p-6 border border-slate-800 shadow-2xl space-y-6">
      
      {/* Step-by-Step Trip Builder Progress Bar */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs font-bold">
          <div className="flex items-center space-x-2">
            <span className={`w-7 h-7 rounded-xl flex items-center justify-center ${plannerStep === 1 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-800 text-slate-400'}`}>1</span>
            <span className={plannerStep === 1 ? 'text-white' : 'text-slate-400'}>1. Where & When</span>
          </div>
          <span className="text-slate-700">---</span>
          <div className="flex items-center space-x-2">
            <span className={`w-7 h-7 rounded-xl flex items-center justify-center ${plannerStep === 2 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-800 text-slate-400'}`}>2</span>
            <span className={plannerStep === 2 ? 'text-white' : 'text-slate-400'}>2. Choose Your Ride</span>
          </div>
          <span className="text-slate-700">---</span>
          <div className="flex items-center space-x-2">
            <span className={`w-7 h-7 rounded-xl flex items-center justify-center ${plannerStep === 3 ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'bg-slate-800 text-slate-400'}`}>3</span>
            <span className={plannerStep === 3 ? 'text-white' : 'text-slate-400'}>3. Adjust & Lock Plan</span>
          </div>
        </div>

        <div role="status" aria-live="polite" aria-atomic="true">
          {risks.length > 0 && (
            <div className="mt-4 rounded-2xl border border-amber-700 bg-amber-950/70 p-4 text-xs leading-relaxed text-amber-100">
              <strong className="flex items-center gap-2 text-sm text-amber-300">
                <AlertTriangle aria-hidden="true" className="h-4 w-4" /> Last Train Risk
              </strong>
              <ul className="my-2 space-y-1">
                {risks.map(risk => (
                  <li key={risk.station}>
                    <b>{risk.station} · {risk.corridor}</b> — {risk.buffer > 0
                      ? `arrive ${formatClock(risk.arrival)}, allow ${risk.buffer} min to transfer, ready at `
                      : 'depart at '}
                    {formatClock(risk.ready)}{risk.ready >= 1440 ? ' next day' : ''} IST.
                    {risk.outside ? ' Outside estimated service hours.' : ' Last trains may be limited.'}
                  </li>
                ))}
              </ul>
              <p>
                {earlier !== null && earlier >= FIRST
                  ? `Try leaving by ${formatClock(earlier)} IST. `
                  : 'Consider waiting for morning service. '}
                Check road options or confirm whether a BEST night bus serves this route.
              </p>
              <p className="mt-1 text-amber-200/90">Estimated rail hours: {formatClock(FIRST)} to {formatClock(LAST)} IST. Confirm actual departures before travel.</p>
            </div>
          )}
        </div>

        {/* STEP 1 — Where & When */}
        {plannerStep === 1 && (
          <div className="space-y-5 animate-fadeIn pt-2">
            <form
              id="trip-planner-form"
              onSubmit={handlePlannerSubmit}
              className="grid grid-cols-1 sm:grid-cols-[1fr,auto,1fr] gap-3 items-center"
            >
              <div>
                <label htmlFor="trip-origin" className="block text-xs font-semibold text-slate-400 mb-1">Origin Station</label>
                <StationSelect
                  id="trip-origin"
                  value={origin}
                  options={stationOptions}
                  onChange={(station) => {
                    setOrigin(station);
                    if (!areSameStation(station, destination)) setStationValidationError(null);
                  }}
                />
                <button type="button" onClick={detectNearestStation} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-sky-800 bg-sky-950/40 px-2.5 py-1.5 text-[11px] font-bold text-sky-300"><MapPin className="h-3.5 w-3.5"/>Detect Nearest Station</button>
              </div>

              <div className="flex justify-center pt-5">
                <button
                  type="button"
                  onClick={onSwapStations}
                  aria-label="Swap origin and destination stations (Alt+S)"
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-indigo-900/50 text-indigo-300 border border-slate-700 transition-all shadow-md"
                  title="Swap origin and destination stations"
                >
                  <ArrowRightLeft className="w-4 h-4 sm:rotate-90" />
                </button>
              </div>

              <div>
                <label htmlFor="trip-destination" className="block text-xs font-semibold text-slate-400 mb-1">Destination Station</label>
                <StationSelect
                  id="trip-destination"
                  value={destination}
                  options={stationOptions}
                  onChange={(station) => {
                    setDestination(station);
                    if (!areSameStation(origin, station)) setStationValidationError(null);
                  }}
                />
              </div>
            </form>

            {/* Mode & Time Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Transit Mode</label>
                <select
                  value={modeFilter}
                  onChange={(e) => setModeFilter(e.target.value as CommuteModeFilter)}
                  className="w-full bg-[#0b0f19] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="All">All Transit (Train + BEST)</option>
                  <option value="Train">Suburban Local Only</option>
                  <option value="BEST">BEST Bus Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Buffer Window</label>
                <select
                  value={bufferMinutes}
                  onChange={(e) => setBufferMinutes(Number(e.target.value))}
                  className="w-full bg-[#0b0f19] border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value={15}>±15 mins</option>
                  <option value={30}>±30 mins</option>
                  <option value={60}>±60 mins</option>
                </select>
              </div>
            </div>

            {/* Interactive Time Controls */}
            <div className="p-4 rounded-2xl bg-[#0b0f19] border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-slate-200">
                <span className="flex items-center space-x-1.5"><Clock className="w-4 h-4 text-indigo-400" /><span>Departure Time: {travelTime}</span></span>
                <span className="text-slate-400 font-mono text-[11px]">Active Window: {exactWindowText}</span>
              </div>

              <input
                type="range"
                aria-label="Departure time (IST)"
                aria-valuetext={travelTime}
                min="0"
                max="1435"
                step="5"
                value={currentSliderMin}
                onChange={(e) => handleSliderChange(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center space-x-1">
                  <button onClick={() => adjustMinutes(-30)} className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-[11px] font-bold text-slate-300 hover:bg-slate-700">-30m</button>
                  <button onClick={() => adjustMinutes(-15)} className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-[11px] font-bold text-slate-300 hover:bg-slate-700">-15m</button>
                  <button onClick={() => adjustMinutes(15)} className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-[11px] font-bold text-slate-300 hover:bg-slate-700">+15m</button>
                  <button onClick={() => adjustMinutes(30)} className="px-2 py-1 bg-slate-800 border border-slate-700 rounded text-[11px] font-bold text-slate-300 hover:bg-slate-700">+30m</button>
                </div>

                <div className="flex items-center space-x-1">
                  <button onClick={() => setTravelTime('08:45 AM')} className="px-2.5 py-1 bg-indigo-950/60 text-indigo-300 border border-indigo-800 rounded text-[10px] font-bold">08:45 AM Rush</button>
                  <button onClick={() => setTravelTime('12:30 PM')} className="px-2.5 py-1 bg-indigo-950/60 text-indigo-300 border border-indigo-800 rounded text-[10px] font-bold">12:30 PM Sunday</button>
                  <button onClick={() => setTravelTime('06:15 PM')} className="px-2.5 py-1 bg-indigo-950/60 text-indigo-300 border border-indigo-800 rounded text-[10px] font-bold">06:15 PM Peak</button>
                </div>
              </div>
            </div>

            {(stationValidationError || isSameStation) && (
              <p
                role="alert"
                className="text-xs font-semibold text-rose-300 bg-rose-950/60 border border-rose-800 rounded-xl px-3.5 py-2"
              >
                {SAME_STATION_ERROR}
              </p>
            )}

            <button
              type="submit"
              form="trip-planner-form"
              disabled={isSameStation}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:opacity-95 disabled:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs shadow-lg transition-all flex items-center justify-center space-x-2"
            >
              <span>Next: Choose Your Ride</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2 — Choose Your Ride */}
        {plannerStep === 2 && (
          <div className="space-y-4 animate-fadeIn pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">Select candidate departure for {travelTime}:</span>
              <button onClick={() => setPlannerStep(1)} className="text-xs text-indigo-400 font-bold hover:underline">← Back to Where & When</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {candidateSchedules.slice(0, 3).map((sch) => {
                const isSelected = ride?.id === sch.id;
                const departure = parseClock(sch.adjustedDeparture);
                const atRisk = departure !== null && modeFilter !== 'BEST' &&
                  serviceWindow(origin, destination, departure, sch).length > 0;
                const crowd = estimateCrowdComfort(sch, origin, destination);
                const isCopied = copiedTripId === sch.id;
                const hasCopyError = copyErrorTripId === sch.id;
                return (
                  <div
                    key={sch.id}
                    onClick={() => { onSelectTrip(sch); setTravelTime(sch.adjustedDeparture); }}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between space-y-3 ${
                      isSelected 
                        ? 'bg-indigo-950/60 border-indigo-500 ring-2 ring-indigo-500/40 shadow-xl' 
                        : 'bg-[#0b0f19] border-slate-800 hover:bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5 mb-1">
                        <span className="font-bold text-xs text-white">{sch.lineOrRoute}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                          sch.status === 'On Time' ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}>
                          {sch.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{sch.statusNote}</p>
                      {atRisk && <p className="mt-1 text-xs font-bold text-amber-300">Last Train Risk</p>}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-800">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Departure:</span>
                        <span className="font-black text-white">{sch.adjustedDeparture}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Duration:</span>
                        <span className="font-bold text-slate-200">{sch.adjustedDurationMins} mins</span>
                      </div>
                      {crowd && (
                        <div className="pt-1">
                          <span
                            title={crowd.reason}
                            className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${CROWD_BADGE_CLASSES[crowd.level]}`}
                          >
                            {crowd.label}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onSelectTrip(sch); setTravelTime(sch.adjustedDeparture); }}
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${
                          isSelected ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select Route'}
                      </button>

                      <button
                        type="button"
                        onClick={(event) => void handleCopySummary(event, sch)}
                        aria-label={isCopied ? `Summary copied for ${sch.lineOrRoute}` : `Copy summary for ${sch.lineOrRoute}`}
                        className={`w-full py-1.5 rounded-xl border text-[11px] font-bold transition-colors flex items-center justify-center gap-1.5 ${
                          isCopied
                            ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        {isCopied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>{isCopied ? 'Copied!' : 'Copy Summary'}</span>
                      </button>

                      {hasCopyError && (
                        <p role="alert" className="text-[10px] font-semibold text-rose-300 text-center">
                          {COPY_ERROR_MESSAGE}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-[10px] text-slate-400 leading-relaxed">{CROWD_DISCLAIMER}</p>

            <button
              onClick={() => { setPlannerStep(3); onLockPlan(); }}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white font-bold text-xs shadow-lg transition-all flex items-center justify-center space-x-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Lock Trip Plan & View Diff Simulator</span>
            </button>
          </div>
        )}

        {/* STEP 3 — Adjust & Lock Plan */}
        {plannerStep === 3 && (
          <div className="space-y-4 animate-fadeIn pt-2 text-center py-6">
            <div className="w-14 h-14 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-700 flex items-center justify-center mx-auto mb-3 shadow-lg">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-base font-black text-white">Trip Plan Locked Successfully!</h3>
            <p className="text-xs text-slate-300 max-w-md mx-auto">
              Your active trip (<strong className="text-white">{origin} → {destination} at {travelTime}</strong>) has been synchronized across the Interactive Map, Live Schedules, and Disruption Diff Simulator.
            </p>
            {ride && (
              <div className="max-w-md mx-auto p-3 rounded-2xl bg-[#0b0f19] border border-slate-800 text-xs flex items-center justify-between gap-2 text-left">
                <div>
                  <span className="font-bold text-white block">{ride.lineOrRoute}</span>
                  <span className="text-[11px] text-slate-400">{ride.platformOrFrequency} · {ride.statusNote}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-indigo-950/80 text-indigo-300 border border-indigo-800 text-[10px] font-black shrink-0">
                  {ride.status}
                </span>
              </div>
            )}

            <div className="pt-4 flex items-center justify-center space-x-3">
              <button
                onClick={() => setPlannerStep(1)}
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700"
              >
                Edit Trip Parameters
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};
