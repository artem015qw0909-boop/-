import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BedDouble,
  Building2,
  Camera,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  DollarSign,
  Flag,
  Fuel,
  Gamepad2,
  Gauge,
  Globe,
  Lightbulb,
  Map as MapIcon,
  Mic,
  Navigation,
  Radio,
  Send,
  ShieldAlert,
  Skull,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { RemotePlayer } from '../network/multiplayerClient';
import { TouchInputRef } from '../three/TruckWorldCanvas';
import {
  CargoContract,
  CBRadioEntry,
  CompanyState,
  ConvoyState,
  GameHUDState,
  GraphicsQuality,
  HiredDriver,
  LeaseState,
  OnlineRaceState,
  TurnSignalMode,
} from '../types/game';
import { ROAD_EDGES, ROAD_NODES, WORLD_LOCATIONS } from '../world/worldData';
import { PWAInstallButton } from './PWAInstallButton';

interface DrivingHUDProps {
  hud: GameHUDState;
  company: CompanyState;
  hiredDrivers: HiredDriver[];
  remotePlayers: RemotePlayer[];
  onlineConnected: boolean;
  onlineRace: OnlineRaceState | null;
  convoy: ConvoyState | null;
  lease: LeaseState | null;
  pedalScale: number;
  gpsTargetId: string | null;
  muted: boolean;
  cbVoiceEnabled: boolean;
  showTouchControls: boolean;
  gyroEnabled: boolean;
  graphicsQuality: GraphicsQuality;
  cbMessage: string | null;
  cbLog: CBRadioEntry[];
  urgentOrder: CargoContract | null;
  touchInputsRef: React.MutableRefObject<TouchInputRef>;
  onToggleCamera: () => void;
  onToggleHeadlights: () => void;
  onToggleWipers: () => void;
  onToggleHandbrake: () => void;
  onToggleMute: () => void;
  onToggleCbVoice: () => void;
  onToggleTouchControls: () => void;
  onToggleGyro: () => void;
  onCycleGraphicsQuality: () => void;
  onToggleCruiseControl: () => void;
  onSetTurnSignal: (mode: TurnSignalMode) => void;
  onToggleTransmission: () => void;
  onShiftGear: (delta: 1 | -1) => void;
  onCycleWeather: () => void;
  onSendCbMessage: (text: string) => void;
  onPayFine: () => void;
  onPayBanditRansom: () => void;
  onCallRoadsideRepair: () => void;
  onTowToNearestSto: () => void;
  onCoupleTrailer: () => void;
  onRestAtParking: () => void;
  onAcceptUrgentOrder: () => void;
  onDismissUrgentOrder: () => void;
  onTriggerHorn: () => void;
  onOpenMap: () => void;
  onOpenCompany: () => void;
  onOpenGarage: () => void;
  onOpenMultiplayer: () => void;
  onOpenDonateShop: () => void;
  onOpenSettings: () => void;
  onOpenLocationAction: () => void;
}

export const DrivingHUD: React.FC<DrivingHUDProps> = ({
  hud,
  company,
  hiredDrivers,
  remotePlayers,
  onlineConnected,
  onlineRace,
  convoy,
  lease,
  pedalScale,
  gpsTargetId,
  muted,
  cbVoiceEnabled,
  showTouchControls,
  gyroEnabled,
  graphicsQuality,
  cbMessage,
  cbLog,
  urgentOrder,
  touchInputsRef,
  onToggleCamera,
  onToggleHeadlights,
  onToggleWipers,
  onToggleHandbrake,
  onToggleMute,
  onToggleCbVoice,
  onToggleTouchControls,
  onToggleGyro,
  onCycleGraphicsQuality,
  onToggleCruiseControl,
  onSetTurnSignal,
  onToggleTransmission,
  onShiftGear,
  onCycleWeather,
  onSendCbMessage,
  onPayFine,
  onPayBanditRansom,
  onCallRoadsideRepair,
  onTowToNearestSto,
  onCoupleTrailer,
  onRestAtParking,
  onAcceptUrgentOrder,
  onDismissUrgentOrder,
  onTriggerHorn,
  onOpenMap,
  onOpenCompany,
  onOpenGarage,
  onOpenMultiplayer,
  onOpenDonateShop,
  onOpenSettings,
  onOpenLocationAction,
}) => {
  const [cbDrawerOpen, setCbDrawerOpen] = useState(false);
  const [cbInput, setCbInput] = useState('');
  const [listeningMic, setListeningMic] = useState(false);

  const handleCbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cbInput.trim()) return;
    onSendCbMessage(cbInput.trim());
    setCbInput('');
  };

  const handleMicPtt = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      onSendCbMessage('Ребята, как обстановка на трассе, ДПС стоит?');
      return;
    }
    try {
      const rec = new Rec();
      rec.lang = 'ru-RU';
      rec.interimResults = false;
      setListeningMic(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript;
        if (transcript && transcript.trim()) {
          onSendCbMessage(transcript.trim());
        }
      };
      rec.onend = () => setListeningMic(false);
      rec.onerror = () => setListeningMic(false);
      rec.start();
    } catch {
      setListeningMic(false);
    }
  };
  const formatClock = (h: number) => {
    const hrs = Math.floor(h) % 24;
    const mins = Math.floor((h - Math.floor(h)) * 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  const navTarget = useMemo(() => {
    if (hud.activeCargo) {
      return WORLD_LOCATIONS.find((l) => l.id === hud.activeCargo!.toCityId) ?? null;
    }
    if (gpsTargetId) {
      return WORLD_LOCATIONS.find((l) => l.id === gpsTargetId) ?? null;
    }
    return null;
  }, [hud.activeCargo, gpsTargetId]);

  const navDistance = navTarget
    ? Math.round(Math.hypot(navTarget.x - hud.playerX, navTarget.z - hud.playerZ))
    : null;

  let navBearingDeg = 0;
  if (navTarget) {
    const dx = navTarget.x - hud.playerX;
    const dz = navTarget.z - hud.playerZ;
    const worldAngle = Math.atan2(dx, dz);
    const rel = worldAngle - hud.playerYaw;
    navBearingDeg = (-rel * 180) / Math.PI;
  }

  const minimapGpsPoints = useMemo(() => {
    if (!hud.gpsPathIds || hud.gpsPathIds.length === 0) return '';
    const pts = [`${hud.playerX},${hud.playerZ}`];
    for (const nid of hud.gpsPathIds) {
      const node = ROAD_NODES[nid];
      if (node) pts.push(`${node.x},${node.z}`);
    }
    return pts.join(' ');
  }, [hud.gpsPathIds, hud.playerX, hud.playerZ]);

  const cameraLabel =
    hud.cameraMode === 'cockpit'
      ? 'Кабина'
      : hud.cameraMode === 'chase'
      ? '3-е лицо'
      : 'Обзор';

  const weatherLabel =
    hud.weather === 'clear' ? 'Ясно' : hud.weather === 'rain' ? 'Дождь' : 'Туман/Лёд';

  const gfxLabel =
    graphicsQuality === 'high' ? 'Выс.' : graphicsQuality === 'medium' ? 'Сред.' : 'Низк.';

  const gearLabel = hud.gear === -1 ? 'R' : hud.gear === 0 ? 'N' : String(hud.gear);
  const fuelPct = Math.round((hud.fuel / Math.max(1, hud.maxFuel)) * 100);
  const rpmPct = Math.min(100, Math.round((hud.rpm / Math.max(1, hud.maxRpm)) * 100));
  const energyPct = Math.max(0, 100 - hud.fatigue);

  const setSteer = (val: number) => {
    touchInputsRef.current.steer = val;
  };
  const setThrottle = (val: number) => {
    touchInputsRef.current.throttle = val;
  };
  const setBrake = (val: number) => {
    touchInputsRef.current.brake = val;
  };

  const activeToast = cbMessage || hud.lastNotification;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {hud.fatigue >= 85 && (
        <div className="pointer-events-none fixed inset-0 border-[10px] border-rose-950/60" />
      )}

      {/* TOP REGION: Top-left stack (Minimap + GPS + Alerts/Chases) & Top-right Toolbar */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Column: Minimap, Balance, GPS, Urgent Orders & Chases (OUT OF CENTER SCREEN!) */}
        <div className="flex flex-col items-start gap-2 max-w-[335px] sm:max-w-[380px]">
          <div className="pointer-events-auto flex items-start gap-2">
            <button
              onClick={onOpenMap}
              className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-[#0c1119]/92 border border-slate-700/90 overflow-hidden relative shrink-0 cursor-pointer"
              title="Открыть карту"
            >
              <svg viewBox="-260 -260 520 520" className="w-full h-full">
                <g
                  transform={`rotate(${(hud.playerYaw * 180) / Math.PI - 180}) translate(${-hud.playerX}, ${-hud.playerZ})`}
                >
                  {ROAD_EDGES.map((edge, idx) => {
                    const a = ROAD_NODES[edge.from];
                    const b = ROAD_NODES[edge.to];
                    return (
                      <line
                        key={idx}
                        x1={a.x}
                        y1={a.z}
                        x2={b.x}
                        y2={b.z}
                        stroke={
                          edge.isSecretShortcut
                            ? '#a3e635'
                            : edge.surface === 'asphalt'
                            ? '#64748b'
                            : '#785d40'
                        }
                        strokeWidth={edge.isSecretShortcut ? 9 : 14}
                        strokeDasharray={edge.isSecretShortcut ? '14 10' : undefined}
                        strokeLinecap="round"
                      />
                    );
                  })}
                  {minimapGpsPoints && (
                    <polyline
                      points={minimapGpsPoints}
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth={10}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}
                  {WORLD_LOCATIONS.map((loc) => (
                    <circle
                      key={loc.id}
                      cx={loc.x}
                      cy={loc.z}
                      r={loc.type === 'city' ? 18 : 13}
                      fill={
                        loc.type === 'city'
                          ? '#22c55e'
                          : loc.type === 'parking'
                          ? '#38bdf8'
                          : loc.type === 'sto'
                          ? '#f59e0b'
                          : '#fb7185'
                      }
                    />
                  ))}
                  {hiredDrivers.map((drv) => (
                    <circle
                      key={drv.id}
                      cx={drv.x}
                      cy={drv.z}
                      r={13}
                      fill={company.primaryColor}
                      stroke="#ffffff"
                      strokeWidth={4}
                    />
                  ))}
                  {remotePlayers.map((rp) => (
                    <circle
                      key={rp.id}
                      cx={rp.x}
                      cy={rp.z}
                      r={14}
                      fill="#22d3ee"
                      stroke="#0f172a"
                      strokeWidth={4}
                    />
                  ))}
                  {hud.rivalRacers.map((racer) => (
                    <circle
                      key={racer.id}
                      cx={racer.x}
                      cy={racer.z}
                      r={13}
                      fill="#f97316"
                      stroke="#0f172a"
                      strokeWidth={3.5}
                    />
                  ))}
                </g>
                <polygon
                  points="0,-16 11,12 0,6 -11,12"
                  fill="#fbbf24"
                  stroke="#090d14"
                  strokeWidth={3}
                />
              </svg>
            </button>

            <div className="rounded-xl bg-[#0c1119]/92 border border-slate-700/80 px-3 py-2 space-y-0.5 min-w-[155px]">
              <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold truncate max-w-[180px]">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: company.primaryColor }}
                />
                <span className="truncate">{company.name || 'Моя компания'}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-mono-num text-base sm:text-lg font-bold text-amber-400 leading-tight">
                  {hud.money.toLocaleString('ru-RU')} ₴
                </span>
                <span className="font-mono-num text-xs font-bold text-emerald-400">
                  ${hud.usdBalance.toFixed(2)}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 font-mono-num">
                День {hud.dayCount} · {formatClock(hud.timeOfDay)} · Штат: {hiredDrivers.length}
              </div>
              {lease && (
                <div className="text-[10px] font-mono-num text-amber-300">
                  Лизинг долг: {lease.remainingDebtUah.toLocaleString('ru-RU')} ₴
                </div>
              )}
            </div>
          </div>

          {hud.isSecretTrail && (
            <div className="rounded-lg bg-lime-950/90 border border-lime-500/60 px-2.5 py-1 text-[11px] font-bold text-lime-300">
              Секретная лесная срезка (в обход ДПС и весовой)
            </div>
          )}

          {convoy && (
            <div className="rounded-lg bg-emerald-950/90 border border-emerald-500/60 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
              Конвой +30% ({convoy.members.length} экип.) → г.{' '}
              {WORLD_LOCATIONS.find((l) => l.id === convoy.targetCityId)?.name}
            </div>
          )}

          {/* Relocated GPS Course / Active Cargo */}
          {(hud.activeCargo || navTarget) && (
            <div className="pointer-events-auto rounded-xl bg-[#0c1119]/92 border border-slate-700/85 px-3 py-2 flex flex-col gap-1.5 text-xs shadow-lg w-full">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center shrink-0"
                  style={{ transform: `rotate(${navBearingDeg}deg)` }}
                >
                  <Navigation className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="min-w-0 flex-1">
                  {hud.activeCargo ? (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">
                          {hud.activeCargo.cargoName}
                        </span>
                        {hud.totalRacers > 1 && (
                          <span
                            className={`px-1.5 py-0.5 rounded font-mono-num text-[10px] font-bold shrink-0 ${
                              hud.playerRaceRank === 1
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                : 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                            }`}
                          >
                            Место {hud.playerRaceRank}/{hud.totalRacers}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] font-mono-num flex-wrap">
                        <span className="text-emerald-400">
                          г. {navTarget?.name} ({navDistance} м)
                        </span>
                        <span className="text-slate-500">·</span>
                        <span
                          className={
                            hud.activeCargo.bonusTimeLeftSec > 0
                              ? 'text-amber-400 font-bold'
                              : 'text-slate-500'
                          }
                        >
                          {hud.activeCargo.bonusTimeLeftSec > 0
                            ? `Бонус ${hud.activeCargo.bonusTimeLeftSec}с`
                            : 'Без бонуса'}
                        </span>
                        {hud.trailerKind === 'reefer' && (
                          <>
                            <span className="text-slate-500">·</span>
                            <span
                              className={
                                hud.reeferTempC > -10
                                  ? 'text-rose-400 font-bold'
                                  : 'text-sky-300 font-bold'
                              }
                            >
                              Реф {hud.reeferTempC.toFixed(1)}°C
                            </span>
                          </>
                        )}
                        {hud.dockingDistanceMeters !== null && (
                          <>
                            <span className="text-slate-500">·</span>
                            <span className="text-emerald-300 font-bold">
                              Док +35%: {hud.dockingDistanceMeters} м
                            </span>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-cyan-300 truncate">
                        GPS-курс: {navTarget?.name}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono-num text-slate-200">{navDistance} м</span>
                    </div>
                  )}
                </div>
              </div>

              {hud.activeCargo && !hud.activeCargo.isCarExpress && hud.couplingState === 'unhitched' && (
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                  <span className="text-[11px] font-bold text-amber-300">
                    Прицеп не сцеплен · {hud.hitchDistanceMeters ?? 0} м (подъедьте задом)
                  </span>
                  <button
                    onClick={onCoupleTrailer}
                    className="min-h-[28px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Сцепка [T]
                  </button>
                </div>
              )}

              {(hud.policeImmunitySec > 0 || hud.banditImmunitySec > 0) && (
                <div className="flex items-center gap-2 text-[10px] font-mono-num pt-1 border-t border-slate-800">
                  {hud.policeImmunitySec > 0 && (
                    <span className="text-sky-300">ДПС крыша: {hud.policeImmunitySec}с</span>
                  )}
                  {hud.banditImmunitySec > 0 && (
                    <span className="text-orange-300">Перемирие братков: {hud.banditImmunitySec}с</span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Relocated Urgent Order by CB Radio */}
          {urgentOrder && !hud.activeCargo && (
            <div className="pointer-events-auto rounded-xl bg-[#101824]/95 border border-amber-400/80 px-3 py-2.5 space-y-2 shadow-xl w-full">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="text-xs min-w-0">
                  <div className="font-bold text-amber-300">СРОЧНЫЙ ЗАКАЗ ПО РАЦИИ</div>
                  <div className="text-white truncate">
                    {urgentOrder.cargoName} → г.{' '}
                    {WORLD_LOCATIONS.find((l) => l.id === urgentOrder.toCityId)?.name} ·{' '}
                    <span className="font-mono-num text-emerald-400 font-bold">
                      {urgentOrder.reward.toLocaleString('ru-RU')} ₴
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onAcceptUrgentOrder}
                  className="min-h-[34px] flex-1 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  Взять рейс
                </button>
                <button
                  onClick={onDismissUrgentOrder}
                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
                >
                  Отбой
                </button>
              </div>
            </div>
          )}

          {/* Police Chase Alert (Top-Left) */}
          {hud.policeChaseActive && (
            <div className="pointer-events-auto rounded-xl bg-[#1a0b12]/95 border border-rose-500 px-3 py-2 space-y-2 shadow-xl w-full">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-rose-300">ПОГОНЯ ДПС</div>
                  <div className="text-slate-200 font-mono-num">
                    Штраф {hud.policeFineUah.toLocaleString('ru-RU')} ₴ · Отрыв{' '}
                    {Math.round(hud.policeEscapeProgress * 100)}%
                  </div>
                </div>
              </div>
              <button
                onClick={onPayFine}
                disabled={hud.money < hud.policeFineUah}
                className="min-h-[34px] w-full rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                {hud.money >= hud.policeFineUah
                  ? `Оплатить ${hud.policeFineUah.toLocaleString('ru-RU')} ₴`
                  : 'Мало ₴ — жмите на газ!'}
              </button>
            </div>
          )}

          {/* Bandit Ambush Alert (Top-Left) */}
          {hud.banditChaseActive && (
            <div className="pointer-events-auto rounded-xl bg-[#1c0c0b]/95 border border-orange-500 px-3 py-2 space-y-2 shadow-xl w-full">
              <div className="flex items-center gap-2">
                <Skull className="w-5 h-5 text-orange-400 shrink-0" />
                <div className="text-xs">
                  <div className="font-bold text-orange-300">ЗАСАДА БАНДИТОВ НА ТРАССЕ</div>
                  <div className="text-slate-200 font-mono-num">
                    Дань {hud.banditRansomUah.toLocaleString('ru-RU')} ₴ · Отрыв{' '}
                    {Math.round(hud.banditEscapeProgress * 100)}%
                  </div>
                </div>
              </div>
              <button
                onClick={onPayBanditRansom}
                disabled={hud.money < hud.banditRansomUah}
                className="min-h-[34px] w-full rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
              >
                {hud.money >= hud.banditRansomUah
                  ? `Откупиться ${hud.banditRansomUah.toLocaleString('ru-RU')} ₴`
                  : 'Мало ₴ — уходите от погони!'}
              </button>
            </div>
          )}

          {/* Breakdown Warning + Roadside Repair & Tow Truck */}
          {(hud.breakdown !== 'none' || hud.damage >= 45 || hud.fuel <= 5) && (
            <div className="pointer-events-auto rounded-xl bg-[#1a1208]/95 border border-amber-500 px-3 py-2 flex flex-wrap items-center justify-between gap-2 w-full shadow-lg">
              <div className="flex items-center gap-2 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-bold text-amber-300">
                  {hud.breakdown === 'tire'
                    ? 'Пробито колесо!'
                    : hud.breakdown === 'overheat'
                    ? 'Перегрев мотора!'
                    : hud.fuel <= 5
                    ? 'Мало топлива!'
                    : `Износ тягача ${hud.damage}%`}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {hud.breakdown !== 'none' && (
                  <button
                    onClick={onCallRoadsideRepair}
                    disabled={hud.money < 2500}
                    className="min-h-[32px] px-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-[11px] font-bold cursor-pointer"
                  >
                    Техпомощь 2 500 ₴
                  </button>
                )}
                <button
                  onClick={onTowToNearestSto}
                  disabled={hud.money < 3500}
                  className="min-h-[32px] px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-[11px] font-bold cursor-pointer"
                >
                  Эвакуатор → СТО
                </button>
              </div>
            </div>
          )}

          {onlineRace && (
            <div className="rounded-xl bg-[#0c1119]/92 border border-cyan-500/60 px-3 py-1.5 flex items-center gap-2 text-xs shadow-lg">
              <Flag className="w-4 h-4 text-cyan-400 shrink-0" />
              {onlineRace.status === 'active' ? (
                <span className="text-cyan-200 font-semibold">
                  PvP-Гонка → г.{' '}
                  {WORLD_LOCATIONS.find((l) => l.id === onlineRace.toCityId)?.name ?? 'Финиш'} ·{' '}
                  <span className="font-mono-num text-amber-400 font-bold">
                    {onlineRace.potUah.toLocaleString('ru-RU')} ₴
                  </span>
                </span>
              ) : (
                <span className="text-emerald-300 font-bold">
                  Победитель: {onlineRace.winnerName} (+{onlineRace.potUah.toLocaleString('ru-RU')} ₴)
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Toolbar + Compact CB Notification Banner */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end">
            <button
              onClick={onOpenDonateShop}
              className="min-h-[42px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <DollarSign className="w-4 h-4" />
              <span>Магазин $</span>
            </button>

            <button
              onClick={onOpenMultiplayer}
              className={`min-h-[42px] px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                onlineConnected
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-[#0c1119]/92 hover:bg-slate-800 border-slate-700/80 text-white'
              }`}
            >
              <Globe className="w-4 h-4 text-sky-400" />
              <span>{onlineConnected ? `Сеть (${remotePlayers.length + 1})` : 'Сеть'}</span>
            </button>

            <button
              onClick={onToggleCamera}
              className="min-h-[42px] px-3 rounded-lg bg-[#0c1119]/92 hover:bg-slate-800 border border-slate-700/80 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="Переключить камеру (C)"
            >
              <Camera className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">{cameraLabel}</span>
            </button>

            <button
              onClick={onCycleWeather}
              className="min-h-[42px] px-2.5 rounded-lg bg-[#0c1119]/92 hover:bg-slate-800 border border-slate-700/80 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="Сменить погоду"
            >
              {hud.weather === 'clear' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <CloudRain className="w-4 h-4 text-sky-300" />
              )}
              <span className="hidden md:inline">{weatherLabel}</span>
            </button>

            <button
              onClick={onCycleGraphicsQuality}
              className="min-h-[42px] px-2.5 rounded-lg bg-[#0c1119]/92 hover:bg-slate-800 border border-slate-700/80 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="Качество графики"
            >
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span className="hidden lg:inline">Графика: {gfxLabel}</span>
            </button>

            <button
              onClick={onOpenMap}
              className="min-h-[42px] px-3 rounded-lg bg-[#0c1119]/92 hover:bg-slate-800 border border-slate-700/80 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <MapIcon className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Карта</span>
            </button>

            <button
              onClick={onOpenCompany}
              className="min-h-[42px] px-3 rounded-lg bg-[#0c1119]/92 hover:bg-slate-800 border border-slate-700/80 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Компания</span>
            </button>

            <button
              onClick={onOpenGarage}
              className="min-h-[42px] px-3 rounded-lg bg-[#0c1119]/92 hover:bg-slate-800 border border-slate-700/80 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Тюнинг</span>
            </button>

            <button
              onClick={onToggleGyro}
              className={`min-h-[42px] px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                gyroEnabled
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-[#0c1119]/92 border-slate-700/80 text-slate-300'
              }`}
              title="Управление наклоном телефона (Гироскоп)"
            >
              <Smartphone className="w-4 h-4" />
              <span className="hidden xl:inline">{gyroEnabled ? 'Гиро: ВКЛ' : 'Гиро'}</span>
            </button>

            <button
              onClick={onToggleTouchControls}
              className={`min-h-[42px] min-w-[42px] rounded-lg border flex items-center justify-center cursor-pointer ${
                showTouchControls
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[#0c1119]/92 border-slate-700/80 text-slate-300'
              }`}
              title="Сенсорные педали и руль"
            >
              <Gamepad2 className="w-4 h-4" />
            </button>

            <button
              onClick={onToggleCbVoice}
              className={`min-h-[42px] px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                cbVoiceEnabled
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'bg-[#0c1119]/92 border-slate-700/80 text-slate-400'
              }`}
              title="Голосовая озвучка СВ-рации"
            >
              <Radio className="w-4 h-4" />
              <span className="hidden lg:inline">{cbVoiceEnabled ? 'Рация: Голос' : 'Рация: Тихо'}</span>
            </button>

            <button
              onClick={() => setCbDrawerOpen((v) => !v)}
              className={`min-h-[42px] px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                cbDrawerOpen
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-[#0c1119]/92 hover:bg-slate-800 border-slate-700/80 text-cyan-300'
              }`}
              title="Живой эфир СВ-рации (Канал 15)"
            >
              <Radio className="w-4 h-4" />
              <span>СВ-15 ({cbLog.length})</span>
            </button>

            <button
              onClick={onOpenSettings}
              className="min-h-[42px] min-w-[42px] rounded-lg bg-[#0c1119]/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 flex items-center justify-center cursor-pointer"
              title="Настройки звука и управления"
            >
              <Sliders className="w-4 h-4 text-amber-400" />
            </button>

            <button
              onClick={onToggleMute}
              className="min-h-[42px] min-w-[42px] rounded-lg bg-[#0c1119]/92 hover:bg-slate-800 border border-slate-700/80 text-slate-200 flex items-center justify-center cursor-pointer"
              title="Звук двигателя"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <PWAInstallButton />
          </div>

          {/* Non-delivery CB / status toast anchored top-right below toolbar */}
          {activeToast && !cbDrawerOpen && (
            <div className="rounded-xl bg-[#0c1119]/95 border border-sky-500/50 px-3.5 py-2 text-xs font-medium text-sky-200 max-w-sm text-right shadow-lg">
              Канал 15 СВ: {activeToast}
            </div>
          )}

          {/* Live Channel 15 CB Radio Interactive Drawer */}
          {cbDrawerOpen && (
            <div className="pointer-events-auto w-72 sm:w-80 rounded-xl bg-[#0c1119]/95 border border-cyan-500/50 p-3 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                <span>СВ-Эфир · Канал 15 АМ (Живое общение)</span>
                <button
                  onClick={() => setCbDrawerOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="max-h-40 overflow-y-auto space-y-1.5 bg-slate-950/90 rounded-lg p-2 border border-slate-800 text-[11px]">
                {cbLog.length === 0 ? (
                  <div className="text-slate-500">Нажмите кнопку или спросите коллег на канале...</div>
                ) : (
                  cbLog.slice(-12).map((entry) => (
                    <div key={entry.id} className="leading-snug">
                      <span className="text-slate-500 font-mono-num mr-1">[{entry.timeLabel}]</span>
                      <span
                        className={`font-bold ${
                          entry.kind === 'warning'
                            ? 'text-amber-400'
                            : entry.kind === 'player'
                            ? 'text-emerald-400'
                            : 'text-sky-400'
                        }`}
                      >
                        {entry.speaker}
                      </span>
                      <span className="text-slate-500"> ({entry.company}): </span>
                      <span className="text-slate-200">{entry.text}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {['Где ДПС?', 'Где бандиты?', 'Как гонка?'].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSendCbMessage(q)}
                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCbDrawerOpen(false);
                    onOpenCompany();
                  }}
                  className="px-2 py-1 rounded bg-amber-500/20 border border-amber-400/50 hover:bg-amber-500/30 text-[10px] font-bold text-amber-300 cursor-pointer"
                >
                  Звʼязки (Менты/Братки)
                </button>
              </div>

              <form onSubmit={handleCbSubmit} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleMicPtt}
                  className={`min-w-[34px] h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                    listeningMic
                      ? 'bg-rose-600 border-rose-400 text-white'
                      : 'bg-slate-800 border-slate-700 text-cyan-300'
                  }`}
                  title="Сказать голосом (РТТ)"
                >
                  <Mic className="w-3.5 h-3.5" />
                </button>
                <input
                  type="text"
                  maxLength={100}
                  value={cbInput}
                  onChange={(e) => setCbInput(e.target.value)}
                  placeholder="Выйти на 15-й канал..."
                  className="flex-1 h-8 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                />
                <button
                  type="submit"
                  className="min-w-[34px] h-8 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM REGION: Location Action Buttons (just above dashboard) + Controls + Dashboard */}
      <div className="flex flex-col gap-2">
        {hud.nearbyLocation && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
            <button
              onClick={onOpenLocationAction}
              className="min-h-[46px] px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-xl flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
            >
              {hud.nearbyLocation.type === 'gas' && <Fuel className="w-5 h-5" />}
              {hud.nearbyLocation.type === 'sto' && <Wrench className="w-5 h-5" />}
              <span>
                {hud.nearbyLocation.type === 'city' && `${hud.nearbyLocation.name}: База грузов [E]`}
                {hud.nearbyLocation.type === 'parking' &&
                  `${hud.nearbyLocation.name}: Стоянка и найм [E]`}
                {hud.nearbyLocation.type === 'sto' &&
                  `${hud.nearbyLocation.name}: Тюнинг и ремонт [E]`}
                {hud.nearbyLocation.type === 'gas' &&
                  `${hud.nearbyLocation.name}: Заправка АЗС [E]`}
              </span>
            </button>

            {hud.nearbyLocation.type === 'parking' && (
              <button
                onClick={onRestAtParking}
                className="min-h-[46px] px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm shadow-xl flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
              >
                <BedDouble className="w-5 h-5" />
                <span>Поспать 4 ч (Бодрость 100%)</span>
              </button>
            )}
          </div>
        )}

        <div className="flex items-end justify-between gap-2">
          {showTouchControls ? (
            <div
              className="pointer-events-auto flex items-center gap-2 touch-none origin-bottom-left"
              style={{ transform: `scale(${pedalScale})` }}
            >
              <button
                onPointerDown={() => setSteer(1)}
                onPointerUp={() => setSteer(0)}
                onPointerCancel={() => setSteer(0)}
                onPointerLeave={() => setSteer(0)}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#0c1119]/88 active:bg-amber-500 active:text-slate-950 border border-slate-600/80 text-white flex items-center justify-center touch-none cursor-pointer"
                aria-label="Поворот налево"
              >
                <ChevronLeft className="w-9 h-9" />
              </button>
              <button
                onPointerDown={() => setSteer(-1)}
                onPointerUp={() => setSteer(0)}
                onPointerCancel={() => setSteer(0)}
                onPointerLeave={() => setSteer(0)}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#0c1119]/88 active:bg-amber-500 active:text-slate-950 border border-slate-600/80 text-white flex items-center justify-center touch-none cursor-pointer"
                aria-label="Поворот направо"
              >
                <ChevronRight className="w-9 h-9" />
              </button>
            </div>
          ) : (
            <div className="hidden xl:block text-[11px] text-slate-300 bg-[#0c1119]/85 border border-slate-800 rounded-lg px-3 py-1.5">
              WASD — езда · T — сцепка · K — круиз · Z/X/B — поворотники · C — камера · L — фары · Space — ручник · E — база
            </div>
          )}

          {/* Instrument Dashboard */}
          <div className="pointer-events-auto mx-auto rounded-2xl bg-[#0c1119]/92 border border-slate-700/80 px-3 py-2 flex items-center gap-2 sm:gap-3 flex-wrap justify-center">
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono-num text-2xl sm:text-3xl font-bold text-white leading-none">
                {hud.speedKmh}
              </span>
              <span className="text-[11px] text-slate-400">км/ч</span>
              <span className="ml-1 px-2 py-0.5 rounded bg-slate-800 font-mono-num text-sm font-bold text-amber-400">
                {gearLabel}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={onToggleTransmission}
                className={`min-h-[38px] px-2 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  hud.transmissionMode === 'manual'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
                title="Переключить АКПП / МКПП"
              >
                {hud.transmissionMode === 'manual' ? 'МКПП' : 'АКПП'}
              </button>
              {hud.transmissionMode === 'manual' && (
                <>
                  <button
                    onClick={() => onShiftGear(-1)}
                    className="min-w-[32px] min-h-[38px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold cursor-pointer"
                  >
                    −
                  </button>
                  <button
                    onClick={() => onShiftGear(1)}
                    className="min-w-[32px] min-h-[38px] rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold cursor-pointer"
                  >
                    +
                  </button>
                </>
              )}
            </div>

            <div className="hidden sm:flex flex-col gap-1 w-36">
              <div className="flex justify-between text-[10px] font-mono-num text-slate-400">
                <span>RPM {hud.rpm}</span>
                <span className={fuelPct < 20 ? 'text-rose-400 font-bold' : ''}>
                  Бак {fuelPct}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    rpmPct > 84 ? 'bg-rose-500' : 'bg-amber-400'
                  }`}
                  style={{ width: `${rpmPct}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono-num text-slate-400">
                <span className={hud.damage >= 50 ? 'text-amber-400 font-bold' : ''}>
                  Износ {hud.damage}%
                </span>
                <span className={energyPct <= 20 ? 'text-rose-400 font-bold' : 'text-sky-300'}>
                  Бодр. {energyPct}%
                </span>
              </div>
            </div>

            {/* Turn Signals + Cruise Control */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => onSetTurnSignal(hud.turnSignal === 'left' ? 'off' : 'left')}
                className={`min-w-[34px] min-h-[38px] rounded-lg border text-xs font-bold cursor-pointer ${
                  hud.turnSignal === 'left' || hud.turnSignal === 'hazard'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title="Левый поворотник (Z)"
              >
                ◄
              </button>
              <button
                onClick={() => onSetTurnSignal(hud.turnSignal === 'hazard' ? 'off' : 'hazard')}
                className={`min-w-[34px] min-h-[38px] rounded-lg border text-xs font-bold cursor-pointer ${
                  hud.turnSignal === 'hazard'
                    ? 'bg-rose-600 text-white border-rose-400'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title="Аварийка (B)"
              >
                ▲
              </button>
              <button
                onClick={() => onSetTurnSignal(hud.turnSignal === 'right' ? 'off' : 'right')}
                className={`min-w-[34px] min-h-[38px] rounded-lg border text-xs font-bold cursor-pointer ${
                  hud.turnSignal === 'right' || hud.turnSignal === 'hazard'
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title="Правый поворотник (X)"
              >
                ►
              </button>

              <button
                onClick={onToggleCruiseControl}
                className={`min-h-[38px] px-2 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                  hud.cruiseControlSpeedKmh !== null
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
                title="Круиз-контроль (K)"
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>
                  {hud.cruiseControlSpeedKmh !== null ? `${hud.cruiseControlSpeedKmh}` : 'Круиз'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={onToggleHeadlights}
                className={`min-w-[38px] min-h-[38px] rounded-lg border flex items-center justify-center text-xs font-bold cursor-pointer ${
                  hud.headlightsOn
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title="Фары (L)"
              >
                <Lightbulb className="w-4 h-4" />
              </button>

              <button
                onClick={onToggleWipers}
                className={`min-w-[38px] min-h-[38px] px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                  hud.wipersOn
                    ? 'bg-sky-500 text-slate-950 border-sky-400'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title="Дворники"
              >
                Щётки
              </button>

              <button
                onClick={onToggleHandbrake}
                className={`min-w-[36px] min-h-[38px] px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                  hud.handbrakeOn
                    ? 'bg-rose-600 text-white border-rose-400'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title="Ручник (Space)"
              >
                P
              </button>

              <button
                onClick={onTriggerHorn}
                className="min-w-[38px] min-h-[38px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                title="Сигнал (H)"
              >
                Гудок
              </button>

              {(hud.breakdown !== 'none' || hud.damage >= 40) && (
                <button
                  onClick={onCallRoadsideRepair}
                  disabled={hud.money < 2500}
                  className="min-h-[38px] px-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Выездная техничка на трассе (2 500 ₴)"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">2.5к</span>
                </button>
              )}
            </div>
          </div>

          {showTouchControls && (
            <div
              className="pointer-events-auto flex items-end gap-2 touch-none origin-bottom-right"
              style={{ transform: `scale(${pedalScale})` }}
            >
              <button
                onPointerDown={() => setBrake(1)}
                onPointerUp={() => setBrake(0)}
                onPointerCancel={() => setBrake(0)}
                onPointerLeave={() => setBrake(0)}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-rose-950/90 active:bg-rose-500 border border-rose-500/60 text-white font-bold text-xs flex flex-col items-center justify-center touch-none cursor-pointer"
              >
                <span>ТОРМОЗ</span>
                <span className="text-[10px] text-rose-300">ЗАДН.</span>
              </button>
              <button
                onPointerDown={() => setThrottle(1)}
                onPointerUp={() => setThrottle(0)}
                onPointerCancel={() => setThrottle(0)}
                onPointerLeave={() => setThrottle(0)}
                className="w-16 h-20 sm:w-20 sm:h-24 rounded-2xl bg-emerald-950/90 active:bg-emerald-500 border border-emerald-500/60 text-white font-bold text-xs flex items-center justify-center touch-none cursor-pointer"
              >
                ГАЗ
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
