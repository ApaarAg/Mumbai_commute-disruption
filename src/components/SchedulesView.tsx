/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ScheduleRow } from '../types/commute';
import { formatCount } from '../utils/formatCount';
import { estimateCrowdComfort, type CrowdLevel } from '../utils/crowdComfort';

interface SchedulesViewProps {
  schedules: ScheduleRow[];
  origin: string;
  destination: string;
  travelTime: string;
}

export const SchedulesView: React.FC<SchedulesViewProps> = ({
  schedules, travelTime, origin, destination,
}) => {
  const [serviceFilter, setServiceFilter] = useState<'All' | 'Train' | 'BEST'>('All');
  const [trackFilter, setTrackFilter] = useState<'All' | 'Fast' | 'Slow'>('All');
  const [directionFilter, setDirectionFilter] = useState<'All' | 'Up' | 'Down'>('All');
  const [crowdFilter, setCrowdFilter] = useState<'All' | CrowdLevel>('All');
  const [selectedRow, setSelectedRow] = useState<ScheduleRow | null>(null);

  const fallbackSchedules: ScheduleRow[] = schedules.length > 0 ? schedules : [
    {
      id: 'sch-1',
      mode: 'Train',
      lineOrRoute: 'Central Fast Local',
      scheduledDeparture: travelTime,
      adjustedDeparture: travelTime,
      durationMins: 38,
      adjustedDurationMins: 42,
      status: 'On Time',
      statusNote: 'On Time (Diverted via slow line)',
      platformOrFrequency: 'Platform 2'
    },
    {
      id: 'sch-2',
      mode: 'Train',
      lineOrRoute: 'Central Slow Local',
      scheduledDeparture: '08:45 AM',
      adjustedDeparture: '08:50 AM',
      durationMins: 46,
      adjustedDurationMins: 50,
      status: 'Delayed',
      statusNote: 'Minor 4-min delay expected',
      platformOrFrequency: 'Platform 1'
    },
    {
      id: 'sch-3',
      mode: 'BEST',
      lineOrRoute: '398 Ltd',
      scheduledDeparture: '09:00 AM',
      adjustedDeparture: '09:00 AM',
      durationMins: 35,
      adjustedDurationMins: 35,
      status: 'Available',
      statusNote: 'Regular feeder operation',
      platformOrFrequency: 'Every 12 mins'
    }
  ];

  const visibleSchedules = fallbackSchedules.filter(row => {
    if (serviceFilter !== 'All' && row.mode !== serviceFilter) return false;
    if (trackFilter !== 'Fast' && trackFilter !== 'Slow' && trackFilter !== 'All') return true;
    if (trackFilter === 'Fast' && !row.lineOrRoute.toLowerCase().includes('fast')) return false;
    if (trackFilter === 'Slow' && !row.lineOrRoute.toLowerCase().includes('slow')) return false;
    if (crowdFilter !== 'All') {
      const crowd = estimateCrowdComfort(row, origin, destination);
      if (crowd?.level !== crowdFilter) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header bar */}
      <div className="bg-[#111827]/80 backdrop-blur-xl rounded-3xl p-6 border border-slate-800 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-black text-white uppercase tracking-wider">INTELLIGENT SCHEDULE WORKBENCH</h2>
          <p className="text-xs text-slate-400">Suburban railway & BEST bus live operational timetable</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Filter schedules by service" className="flex items-center space-x-1 bg-[#0b0f19] p-1 rounded-2xl border border-slate-800 text-xs font-bold">
            <button type="button" onClick={() => setServiceFilter('All')} className={`px-3 py-2 rounded-xl transition-all ${serviceFilter === 'All' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}>All Services</button>
            <button type="button" onClick={() => setServiceFilter('Train')} className={`px-3 py-2 rounded-xl transition-all ${serviceFilter === 'Train' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}>Suburban Trains</button>
            <button type="button" onClick={() => setServiceFilter('BEST')} className={`px-3 py-2 rounded-xl transition-all ${serviceFilter === 'BEST' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'}`}>BEST Buses</button>
          </div>
        </div>
      </div>

      {/* Advanced Filter Toolbar: Track, Direction, Crowd */}
      <div className="bg-[#111827]/80 backdrop-blur-xl rounded-2xl p-4 border border-slate-800 shadow-xl flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center space-x-2">
          <span className="text-slate-400 font-bold">Track:</span>
          {(['All', 'Fast', 'Slow'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTrackFilter(t)}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${trackFilter === t ? 'bg-indigo-600 text-white' : 'bg-[#0b0f19] text-slate-400 border border-slate-800'}`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-slate-400 font-bold">Direction:</span>
          {(['All', 'Up', 'Down'] as const).map(d => (
            <button
              key={d}
              onClick={() => setDirectionFilter(d)}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${directionFilter === d ? 'bg-indigo-600 text-white' : 'bg-[#0b0f19] text-slate-400 border border-slate-800'}`}
            >
              {d}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-slate-400 font-bold">Crowd:</span>
          {(['All', 'Low', 'Moderate', 'High'] as const).map(c => (
            <button
              key={c}
              onClick={() => setCrowdFilter(c)}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${crowdFilter === c ? 'bg-indigo-600 text-white' : 'bg-[#0b0f19] text-slate-400 border border-slate-800'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {formatCount(visibleSchedules.length, 'available schedule row', 'available schedule rows')}.
      </p>

      {/* Schedules Table */}
      <div className="bg-[#111827]/80 backdrop-blur-xl rounded-3xl p-6 border border-slate-800 shadow-2xl space-y-4">
        <h3 className="text-sm font-black text-white">Live Timetable & Candidate Departures</h3>

        <div className="overflow-x-auto rounded-2xl border border-slate-800">
          <table className="w-full min-w-[900px] table-fixed text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-bold bg-[#0b0f19]/80">
                <th className="w-[22%] p-3.5">Service</th>
                <th className="w-[16%] p-3.5">Route</th>
                <th className="w-[12%] p-3.5">Scheduled</th>
                <th className="w-[12%] p-3.5">Adjusted ETA</th>
                <th className="w-[26%] p-3.5">Platform / Line Note</th>
                <th className="w-[12%] p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {visibleSchedules.map((row) => {
                const crowd = estimateCrowdComfort(row, origin, destination);
                return (
                  <tr key={row.id} onClick={() => setSelectedRow(row)} className="hover:bg-indigo-950/40 transition-colors cursor-pointer">
                    <td className="p-3.5 font-bold text-white">
                      <button type="button" onClick={() => setSelectedRow(row)} className="text-left hover:underline text-indigo-300">
                        {row.lineOrRoute}
                      </button>
                    </td>
                    <td className="p-3.5 text-slate-300">{origin} → {destination}</td>
                    <td className="p-3.5 font-mono text-slate-400">{row.scheduledDeparture}</td>
                    <td className="p-3.5 font-mono font-bold text-white">{row.adjustedDeparture}</td>
                    <td className="p-3.5 text-slate-300 truncate">{row.platformOrFrequency} · {row.statusNote} ({crowd?.label ?? 'Moderate'} Crowd)</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-indigo-950/80 text-indigo-300 border border-indigo-800">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
