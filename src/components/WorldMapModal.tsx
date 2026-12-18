import React, { useState } from 'react';
import { MapPin, Navigation, X } from 'lucide-react';
import { RemotePlayer } from '../network/multiplayerClient';
import { CargoContract, HiredDriver, OnlineRaceState, RivalRacerInfo, WorldLocation } from '../types/game';
import {
  BANDIT_ZONES,
  DPS_CHECKPOINTS,
  ROAD_EDGES,
  ROAD_NODES,
  WEIGH_STATIONS,
  WORLD_HALF_SIZE,
  WORLD_LOCATIONS,
} from '../world/worldData';

interface WorldMapModalProps {
  isOpen: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  hiredDrivers: HiredDriver[];
  rivalRacers?: RivalRacerInfo[];
  remotePlayers: RemotePlayer[];
  activeCargo: CargoContract | null;
  onlineRace?: OnlineRaceState | null;
  gpsTargetId: string | null;
  gpsPathIds?: string[];
  companyColor: string;
  onSetGpsTarget: (locId: string | null) => void;
  onFastTravel: (loc: WorldLocation) => void;
  onClose: () => void;
}

const toSvg = (val: number) => ((val + WORLD_HALF_SIZE) / (WORLD_HALF_SIZE * 2)) * 800;

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  isOpen,
  playerX,
  playerZ,
  playerYaw,
  hiredDrivers,
  rivalRacers = [],
  remotePlayers,
  activeCargo,
  onlineRace,
  gpsTargetId,
  gpsPathIds = [],
  companyColor,
  onSetGpsTarget,
  onFastTravel,
  onClose,
}) => {
  const [selectedLoc, setSelectedLoc] = useState<WorldLocation | null>(
    WORLD_LOCATIONS.find((l) => l.id === gpsTargetId) ?? WORLD_LOCATIONS[0]
  );

  if (!isOpen) return null;

  const px = toSvg(playerX);
  const pz = toSvg(playerZ);
  const playerDeg = (-playerYaw * 180) / Math.PI + 180;
  const gpsSvgPoints =
    gpsPathIds.length > 0
      ? [
          `${px},${pz}`,
          ...gpsPathIds
            .map((id) => ROAD_NODES[id])
            .filter(Boolean)
            .map((n) => `${toSvg(n.x)},${toSvg(n.z)}`),
        ].join(' ')
      : '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-[#101620] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Карта дорог и спутниковый GPS
            </h2>
            <p className="text-xs text-slate-400">
              Города · Стоянки (P) · Посты ДПС · Ваши водители ({hiredDrivers.length}) · Онлайн ({remotePlayers.length})
            </p>
          </div>
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 overflow-hidden">
          <div className="lg:col-span-2 bg-[#0a1017] p-3 flex items-center justify-center overflow-hidden">
            <svg viewBox="0 0 800 800" className="w-full h-full max-h-[64vh] rounded-xl border border-slate-800 bg-[#121c16]">
              {/* Dnipro Reservoir & Black Sea Gulf */}
              <circle cx={toSvg(180)} cy={toSvg(-220)} r={42} fill="#183f57" opacity={0.9} />
              <rect x={0} y={toSvg(1720)} width={800} height={120} fill="#133a52" opacity={0.92} />

              {ROAD_EDGES.map((edge, idx) => {
                const a = ROAD_NODES[edge.from];
                const b = ROAD_NODES[edge.to];
                return (
                  <line
                    key={idx}
                    x1={toSvg(a.x)}
                    y1={toSvg(a.z)}
                    x2={toSvg(b.x)}
                    y2={toSvg(b.z)}
                    stroke={
                      edge.isSecretShortcut
                        ? '#a3e635'
                        : edge.surface === 'asphalt'
                        ? '#475569'
                        : '#785d40'
                    }
                    strokeWidth={edge.isSecretShortcut ? 4 : edge.surface === 'asphalt' ? 7 : 5}
                    strokeDasharray={edge.isSecretShortcut ? '6 5' : undefined}
                    strokeLinecap="round"
                  />
                );
              })}

              {gpsSvgPoints && (
                <polyline
                  points={gpsSvgPoints}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth={5}
                  strokeDasharray="10 6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* DPS Speed Posts */}
              {DPS_CHECKPOINTS.map((post) => (
                <g key={post.id}>
                  <rect
                    x={toSvg(post.x) - 5}
                    y={toSvg(post.z) - 5}
                    width={10}
                    height={10}
                    rx={2}
                    fill="#3b82f6"
                    stroke="#ef4444"
                    strokeWidth={2}
                  />
                </g>
              ))}

              {/* Bandit Ambush Zones */}
              {BANDIT_ZONES.map((bz) => {
                const bx = toSvg(bz.x);
                const bzz = toSvg(bz.z);
                return (
                  <polygon
                    key={bz.id}
                    points={`${bx},${bzz - 7} ${bx + 7},${bzz + 6} ${bx - 7},${bzz + 6}`}
                    fill="#ef4444"
                    stroke="#090d14"
                    strokeWidth={2}
                  />
                );
              })}

              {/* Weigh Stations */}
              {WEIGH_STATIONS.map((ws) => {
                const wx = toSvg(ws.x);
                const wz = toSvg(ws.z);
                return (
                  <g key={ws.id} transform={`translate(${wx}, ${wz}) rotate(45)`}>
                    <rect
                      x={-5}
                      y={-5}
                      width={10}
                      height={10}
                      fill="#facc15"
                      stroke="#0f172a"
                      strokeWidth={2}
                    />
                  </g>
                );
              })}

              {/* Locations */}
              {WORLD_LOCATIONS.map((loc) => {
                const lx = toSvg(loc.x);
                const lz = toSvg(loc.z);
                const isDest = activeCargo?.toCityId === loc.id;
                const isRaceDest = onlineRace?.status === 'active' && onlineRace.toCityId === loc.id;
                const isGps = gpsTargetId === loc.id;
                const isSelected = selectedLoc?.id === loc.id;

                const fill =
                  loc.type === 'city'
                    ? '#22c55e'
                    : loc.type === 'parking'
                    ? '#38bdf8'
                    : loc.type === 'sto'
                    ? '#f59e0b'
                    : '#fb7185';

                return (
                  <g
                    key={loc.id}
                    onClick={() => setSelectedLoc(loc)}
                    className="cursor-pointer"
                  >
                    {(isDest || isRaceDest || isGps || isSelected) && (
                      <circle
                        cx={lx}
                        cy={lz}
                        r={isDest || isRaceDest ? 18 : 14}
                        fill="none"
                        stroke={isRaceDest ? '#22d3ee' : isDest ? '#4ade80' : '#facc15'}
                        strokeWidth={2.5}
                      />
                    )}
                    <circle cx={lx} cy={lz} r={loc.type === 'city' ? 9 : 6.5} fill={fill} stroke="#0f172a" strokeWidth={2} />
                    {loc.type === 'parking' && (
                      <text
                        x={lx}
                        y={lz + 3.5}
                        textAnchor="middle"
                        fontSize="8"
                        fontWeight="bold"
                        fill="#0f172a"
                      >
                        P
                      </text>
                    )}
                    <text
                      x={lx}
                      y={lz - 12}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      fill="#f8fafc"
                      paintOrder="stroke"
                      stroke="#090d14"
                      strokeWidth="3"
                    >
                      {loc.name}
                    </text>
                  </g>
                );
              })}

              {/* Hired Drivers */}
              {hiredDrivers.map((drv) => {
                const dx = toSvg(drv.x);
                const dz = toSvg(drv.z);
                return (
                  <g key={drv.id}>
                    <circle cx={dx} cy={dz} r={7} fill={companyColor} stroke="#ffffff" strokeWidth={2} />
                    <text
                      x={dx}
                      y={dz + 17}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#fde68a"
                      paintOrder="stroke"
                      stroke="#090d14"
                      strokeWidth="3"
                    >
                      {drv.name.split(' ')[0]}
                    </text>
                  </g>
                );
              })}

              {/* Remote Online Players */}
              {remotePlayers.map((rp) => {
                const rx = toSvg(rp.x);
                const rz = toSvg(rp.z);
                return (
                  <g key={rp.id}>
                    <circle cx={rx} cy={rz} r={7.5} fill="#22d3ee" stroke="#0f172a" strokeWidth={2} />
                    <text
                      x={rx}
                      y={rz - 11}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#67e8f9"
                      paintOrder="stroke"
                      stroke="#090d14"
                      strokeWidth="3"
                    >
                      {rp.playerName}
                    </text>
                  </g>
                );
              })}

              {/* Rival Race Trucks */}
              {rivalRacers.map((racer) => {
                const rx = toSvg(racer.x);
                const rz = toSvg(racer.z);
                return (
                  <g key={racer.id}>
                    <polygon
                      points={`${rx},${rz - 7} ${rx + 7},${rz + 5} ${rx - 7},${rz + 5}`}
                      fill="#f97316"
                      stroke="#0f172a"
                      strokeWidth={2}
                    />
                    <text
                      x={rx}
                      y={rz + 15}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fill="#fdba74"
                      paintOrder="stroke"
                      stroke="#090d14"
                      strokeWidth="3"
                    >
                      {racer.name}
                    </text>
                  </g>
                );
              })}

              {/* Player Arrow */}
              <g transform={`translate(${px}, ${pz}) rotate(${playerDeg})`}>
                <polygon points="0,-13 9,10 0,5 -9,10" fill="#fbbf24" stroke="#0f172a" strokeWidth={2} />
              </g>
            </svg>
          </div>

          <div className="p-4 border-t lg:border-t-0 lg:border-l border-slate-800 bg-[#0d131c] flex flex-col justify-between gap-4 overflow-y-auto">
            {selectedLoc ? (
              <div className="space-y-4">
                <div>
                  <div className="text-xs font-bold text-amber-400">
                    {selectedLoc.type === 'city'
                      ? 'ГОРОД / БАЗА ГРУЗОВ'
                      : selectedLoc.type === 'parking'
                      ? 'СТОЯНКА / НАЙМ ВОДИТЕЛЕЙ'
                      : selectedLoc.type === 'sto'
                      ? 'СТО / ТЮНИНГ'
                      : 'ЗАПРАВКА АЗС'}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white mt-1">
                    {selectedLoc.name}
                  </h3>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {selectedLoc.description}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    onClick={() => {
                      onSetGpsTarget(gpsTargetId === selectedLoc.id ? null : selectedLoc.id);
                    }}
                    className="min-h-[44px] w-full rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>
                      {gpsTargetId === selectedLoc.id ? 'Снять GPS-маркер' : 'Проложить GPS-курс'}
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      onFastTravel(selectedLoc);
                      onClose();
                    }}
                    className="min-h-[44px] w-full rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center justify-center gap-2 border border-slate-700 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>Быстрый перегон на место</span>
                  </button>
                </div>
              </div>
            ) : null}

            <div className="pt-3 border-t border-slate-800 space-y-1.5 text-xs text-slate-400">
              <div className="font-semibold text-slate-300">Обозначения:</div>
              <div>Бирюзовый пунктир — Проложенный маршрут GPS</div>
              <div>Салатовый пунктир — Секретная лесная срезка (в обход ДПС)</div>
              <div>Зелёный круг — Город и база грузов</div>
              <div>Синий (P) — Стоянка найма и ночёвки</div>
              <div>Сине-красный квадрат — Пост ДПС</div>
              <div>Красный треугольник — Опасная зона (бандиты)</div>
              <div>Оранжевый треугольник — Соперники в гонке за груз</div>
              <div>Жёлтый ромб — Весовой контроль</div>
              <div>Жёлтая стрелка — Ваш транспорт</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
