import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CargoMarketModal } from './components/CargoMarketModal';
import { CompanyModal } from './components/CompanyModal';
import { DonateShopModal } from './components/DonateShopModal';
import { DrivingHUD } from './components/DrivingHUD';
import { GarageTuningModal } from './components/GarageTuningModal';
import { GasStationModal } from './components/GasStationModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { ParkingHireModal } from './components/ParkingHireModal';
import { SettingsModal } from './components/SettingsModal';
import { WorldMapModal } from './components/WorldMapModal';
import {
  multiplayerClient,
  OnlineChatMessage,
  RemotePlayer,
} from './network/multiplayerClient';
import { TouchInputRef, TruckWorldCanvas, WorldControllerAPI } from './three/TruckWorldCanvas';
import {
  CameraMode,
  CargoContract,
  CBRadioEntry,
  CompanyState,
  ConvoyState,
  DriverCandidate,
  GameHUDState,
  GraphicsQuality,
  HiredDriver,
  LeaseState,
  OnlineRaceState,
  PlayerSettings,
  SaveGameData,
  TransmissionMode,
  TruckModelId,
  TruckTuning,
  WeatherType,
  WorldLocation,
} from './types/game';
import {
  CbWorldIntel,
  findRoadPath,
  generateRealCbDialogue,
  generateReplyToPlayer,
  generateUrgentCbCargo,
  getLiveTrafficIntelLines,
  getParkingBayTransform,
  INITIAL_DRIVER_CANDIDATES,
  TRUCK_CATALOG,
  WORLD_LOCATIONS,
} from './world/worldData';

// Clear any legacy localStorage saves on boot (no persistent save by user request)
try {
  localStorage.removeItem('dalnoboy2_empire_save_v1');
  localStorage.removeItem('dalnoboy2_empire_save_v2');
  localStorage.removeItem('dalnoboy2_empire_save_v3');
} catch {
  // ignore storage restrictions
}

const DEFAULT_START_STATE: SaveGameData = {
  money: 60000,
  usdBalance: 10,
  radarDetectorOwned: false,
  company: {
    created: false,
    name: 'ДніпроТранс',
    emblemId: 'shield',
    primaryColor: '#f59e0b',
    accentColor: '#1e293b',
    foundedDay: 1,
    totalRevenue: 0,
    totalSalariesPaid: 0,
    totalDeliveries: 0,
    ownedBases: [],
    driverLicenseUnlocked: false,
    diamondCupWins: 0,
  },
  ownedTruckModel: 'zil_5423',
  unlockedTrucks: ['zil_5423'],
  tuning: {
    engineLevel: 1,
    gearboxLevel: 1,
    suspensionLevel: 1,
    tiresLevel: 1,
    tankLevel: 1,
    cabColor: '#2563eb',
    liveryEnabled: true,
    bullbar: false,
    lightbar: false,
    chromeExhaust: false,
    spoiler: false,
  },
  hiredDrivers: [],
  hiredCandidateIds: [],
  playerX: 0,
  playerZ: -960,
  playerYaw: Math.PI,
  fuel: 420,
  damage: 0,
  fatigue: 0,
  timeOfDay: 10.5,
  dayCount: 1,
};

export default function App() {
  const [money, setMoney] = useState(DEFAULT_START_STATE.money);
  const [usdBalance, setUsdBalance] = useState(DEFAULT_START_STATE.usdBalance);
  const [radarDetectorOwned, setRadarDetectorOwned] = useState(
    DEFAULT_START_STATE.radarDetectorOwned
  );
  const [company, setCompany] = useState<CompanyState>(DEFAULT_START_STATE.company);
  const [ownedTruckModel, setOwnedTruckModel] = useState<TruckModelId>(
    DEFAULT_START_STATE.ownedTruckModel
  );
  const [unlockedTrucks, setUnlockedTrucks] = useState<TruckModelId[]>(
    DEFAULT_START_STATE.unlockedTrucks
  );
  const [tuning, setTuning] = useState<TruckTuning>(DEFAULT_START_STATE.tuning);
  const [hiredDrivers, setHiredDrivers] = useState<HiredDriver[]>(DEFAULT_START_STATE.hiredDrivers);
  const [hiredCandidateIds, setHiredCandidateIds] = useState<string[]>(
    DEFAULT_START_STATE.hiredCandidateIds
  );

  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [weather, setWeather] = useState<WeatherType>('clear');
  const [transmissionMode, setTransmissionMode] = useState<TransmissionMode>('auto');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>('high');
  const [headlightsOn, setHeadlightsOn] = useState(false);
  const [wipersOn, setWipersOn] = useState(false);
  const [handbrakeOn, setHandbrakeOn] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cbVoiceEnabled, setCbVoiceEnabled] = useState(true);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState(() =>
    typeof window !== 'undefined' ? 'ontouchstart' in window || navigator.maxTouchPoints > 0 : false
  );

  const [activeCargo, setActiveCargo] = useState<CargoContract | null>(null);
  const [urgentCbOrder, setUrgentCbOrder] = useState<CargoContract | null>(null);
  const [gpsTargetId, setGpsTargetId] = useState<string | null>('city_odesa');
  const [cbMessage, setCbMessage] = useState<string | null>(null);
  const [lease, setLease] = useState<LeaseState | null>(null);
  const [playerSettings, setPlayerSettings] = useState<PlayerSettings>({
    engineVolume: 0.75,
    sfxVolume: 0.85,
    radioVolume: 0.9,
    pedalScale: 1.0,
    steerSensitivity: 1.0,
    gyroSensitivity: 1.0,
    hapticsEnabled: true,
  });
  const [cbLog, setCbLog] = useState<CBRadioEntry[]>([
    {
      id: 'cb_init_1',
      speaker: 'Тарас «Карпат»',
      company: 'ТК «Карпат-Експрес»',
      text: 'Усім привіт на 15-му каналі! Траса Київ — Одеса вільна, але біля Карпатського лісу знову чатує братва.',
      kind: 'rival',
      timeLabel: '10:30',
    },
  ]);

  // Multiplayer state
  const [playerCallsign, setPlayerCallsign] = useState('Дальнобой-01');
  const [onlineStatus, setOnlineStatus] = useState<'disconnected' | 'connecting' | 'connected'>(
    'disconnected'
  );
  const [currentRoomId, setCurrentRoomId] = useState<string | null>(null);
  const [onlineSelfId, setOnlineSelfId] = useState<string | null>(null);
  const [onlineRace, setOnlineRace] = useState<OnlineRaceState | null>(null);
  const [convoy, setConvoy] = useState<ConvoyState | null>(null);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayer[]>([]);
  const [chatMessages, setChatMessages] = useState<OnlineChatMessage[]>([]);

  // Modals
  const [companyModalOpen, setCompanyModalOpen] = useState(true);
  const [garageModalOpen, setGarageModalOpen] = useState(false);
  const [parkingModalOpen, setParkingModalOpen] = useState(false);
  const [cargoModalOpen, setCargoModalOpen] = useState(false);
  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [donateModalOpen, setDonateModalOpen] = useState(false);
  const [multiplayerModalOpen, setMultiplayerModalOpen] = useState(false);
  const [gasModalOpen, setGasModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const [hud, setHud] = useState<GameHUDState>({
    money: DEFAULT_START_STATE.money,
    usdBalance: DEFAULT_START_STATE.usdBalance,
    speedKmh: 0,
    rpm: 750,
    maxRpm: 2600,
    gear: 1,
    transmissionMode: 'auto',
    fuel: DEFAULT_START_STATE.fuel,
    maxFuel: 420,
    damage: DEFAULT_START_STATE.damage,
    fatigue: DEFAULT_START_STATE.fatigue,
    breakdown: 'none',
    cruiseControlSpeedKmh: null,
    turnSignal: 'off',
    gpsPathIds: [],
    isOffroad: false,
    isSecretTrail: false,
    headlightsOn: false,
    wipersOn: false,
    handbrakeOn: false,
    cameraMode: 'chase',
    weather: 'clear',
    timeOfDay: DEFAULT_START_STATE.timeOfDay,
    dayCount: DEFAULT_START_STATE.dayCount,
    playerX: DEFAULT_START_STATE.playerX,
    playerZ: DEFAULT_START_STATE.playerZ,
    playerYaw: DEFAULT_START_STATE.playerYaw,
    nearbyLocation: null,
    dockingDistanceMeters: null,
    dockingAligned: false,
    couplingState: 'none',
    hitchDistanceMeters: null,
    trailerKind: null,
    reeferTempC: -18,
    activeCargo: null,
    rivalProgress: 0,
    playerRaceRank: 1,
    totalRacers: 1,
    rivalRacers: [],
    policeChaseActive: false,
    policeFineUah: 0,
    policeEscapeProgress: 0,
    banditChaseActive: false,
    banditRansomUah: 0,
    banditEscapeProgress: 0,
    policeImmunitySec: 0,
    banditImmunitySec: 0,
    lastNotification: null,
  });

  const touchInputsRef = useRef<TouchInputRef>({ throttle: 0, brake: 0, steer: 0 });
  const gyroSteerRef = useRef(0);
  const controllerRef = useRef<WorldControllerAPI | null>(null);
  const cbTimeoutRef = useRef<number | null>(null);
  const paidRaceWinnerRef = useRef<string | null>(null);
  const playerPosRef = useRef({
    x: DEFAULT_START_STATE.playerX,
    z: DEFAULT_START_STATE.playerZ,
  });
  playerPosRef.current = { x: hud.playerX, z: hud.playerZ };

  const appendCbEntry = useCallback(
    (speaker: string, compName: string, text: string, kind: CBRadioEntry['kind']) => {
      const now = new Date();
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setCbLog((prev) => [
        ...prev.slice(-28),
        {
          id: `cb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          speaker,
          company: compName,
          text,
          kind,
          timeLabel,
        },
      ]);
    },
    []
  );

  // Silent status banner (NO voice narration of player actions per user request)
  const pushStatusBanner = useCallback((msg: string) => {
    setCbMessage(msg);
    if (cbTimeoutRef.current) window.clearTimeout(cbTimeoutRef.current);
    cbTimeoutRef.current = window.setTimeout(() => setCbMessage(null), 5500);
  }, []);

  const buildCbIntel = useCallback((): CbWorldIntel => {
    const live = controllerRef.current?.getLiveIntel() ?? { policePos: null, banditPos: null };
    const { policeLine, banditLine } = getLiveTrafficIntelLines(live.policePos, live.banditPos);
    const activeDestination = activeCargo
      ? WORLD_LOCATIONS.find((l) => l.id === activeCargo.toCityId)?.name
      : undefined;
    return {
      policeLine,
      banditLine,
      weather,
      playerName: playerCallsign,
      companyName: company.name || 'Моя ТК',
      activeDestination,
    };
  }, [activeCargo, weather, playerCallsign, company.name]);

  useEffect(() => {
    soundEngine.applySettings(playerSettings);
  }, [playerSettings]);

  // Gyroscope tilt steering listener (when enabled)
  useEffect(() => {
    if (!gyroEnabled) {
      gyroSteerRef.current = 0;
      return;
    }
    const handleOrient = (e: DeviceOrientationEvent) => {
      const gamma = typeof e.gamma === 'number' ? e.gamma : 0;
      const adjusted = Math.abs(gamma) < 4 ? 0 : gamma;
      gyroSteerRef.current = Math.max(-1, Math.min(1, (-adjusted / 30) * playerSettings.gyroSensitivity));
    };
    window.addEventListener('deviceorientation', handleOrient);
    return () => {
      gyroSteerRef.current = 0;
      window.removeEventListener('deviceorientation', handleOrient);
    };
  }, [gyroEnabled, playerSettings.gyroSensitivity]);

  const handleToggleGyro = useCallback(async () => {
    if (gyroEnabled) {
      setGyroEnabled(false);
      return;
    }
    try {
      const devOrient = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof devOrient?.requestPermission === 'function') {
        const res = await devOrient.requestPermission();
        if (res !== 'granted') {
          pushStatusBanner('Доступ к гироскопу отклонён браузером.');
          return;
        }
      }
      setGyroEnabled(true);
      pushStatusBanner('Гироскоп включён — рулите наклоном смартфона!');
    } catch {
      setGyroEnabled(true);
    }
  }, [gyroEnabled, pushStatusBanner]);

  // Wire Multiplayer WebSocket client events
  useEffect(() => {
    multiplayerClient.setEvents({
      onStatusChange: (status, roomId, selfId) => {
        setOnlineStatus(status);
        setCurrentRoomId(roomId);
        setOnlineSelfId(selfId);
      },
      onPlayersSync: (players) => {
        setRemotePlayers(players);
      },
      onChatMessage: (msg) => {
        setChatMessages((prev) => [...prev.slice(-39), msg]);
        soundEngine.speakCbSpeaker(msg.senderName, msg.text, 0.8, 1.0, 0, true);
      },
      onHornHonk: (x, z) => {
        const dist = Math.hypot(x - playerPosRef.current.x, z - playerPosRef.current.z);
        if (dist < 260) {
          soundEngine.playHorn(0.85);
        }
      },
      onRaceUpdate: (race) => {
        setOnlineRace(race);
        if (!race) return;
        const destName = WORLD_LOCATIONS.find((l) => l.id === race.toCityId)?.name ?? '';
        if (race.status === 'active') {
          pushStatusBanner(
            `Онлайн-гонка до г. ${destName}! Банк ${race.potUah.toLocaleString('ru-RU')} ₴.`
          );
        } else if (race.status === 'finished' && race.winnerId) {
          if (
            race.winnerId === multiplayerClient.getSelfId() &&
            paidRaceWinnerRef.current !== race.raceId
          ) {
            paidRaceWinnerRef.current = race.raceId;
            setMoney((m) => m + race.potUah);
            setCompany((prev) => ({ ...prev, totalRevenue: prev.totalRevenue + race.potUah }));
            pushStatusBanner(
              `Победа в онлайн-гонке! Зачислено +${race.potUah.toLocaleString('ru-RU')} ₴`
            );
          } else {
            pushStatusBanner(`Онлайн-гонка завершена! Победитель: ${race.winnerName}`);
          }
        }
      },
      onConvoyUpdate: (nextConvoy) => {
        setConvoy(nextConvoy);
      },
    });
  }, [pushStatusBanner]);

  // Dynamic weather cycle every ~110 seconds
  useEffect(() => {
    const order: WeatherType[] = ['clear', 'rain', 'fog_ice'];
    const id = window.setInterval(() => {
      setWeather((prev) => {
        const next = order[(order.indexOf(prev) + 1) % order.length];
        if (next === 'rain') {
          pushStatusBanner('Метеосводка: на трассе начался ливень! Включите щётки.');
        } else if (next === 'fog_ice') {
          pushStatusBanner('Внимание: плотный туман и скользкая трасса!');
        } else {
          pushStatusBanner('Погода прояснилась — трасса сухая.');
        }
        return next;
      });
    }, 110000);
    return () => window.clearInterval(id);
  }, [pushStatusBanner]);

  const anyModalOpen =
    companyModalOpen ||
    garageModalOpen ||
    parkingModalOpen ||
    cargoModalOpen ||
    mapModalOpen ||
    donateModalOpen ||
    multiplayerModalOpen ||
    gasModalOpen ||
    settingsModalOpen;

  // Real Live CB Channel 15 Male Driver Exchanges (Police & Bandit intel ONLY)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (anyModalOpen) return;
      const intel = buildCbIntel();
      const turns = generateRealCbDialogue(intel);
      const t0 = turns[0];
      if (t0) {
        appendCbEntry(t0.speaker.name, t0.speaker.company, t0.text, t0.kind);
        setCbMessage(`${t0.speaker.name}: ${t0.text}`);
        soundEngine.speakCbSpeaker(
          t0.speaker.name,
          t0.text,
          t0.speaker.pitch,
          t0.speaker.rate,
          t0.speaker.voiceIndex,
          true
        );
      }
      const t1 = turns[1];
      if (t1) {
        window.setTimeout(() => {
          appendCbEntry(t1.speaker.name, t1.speaker.company, t1.text, t1.kind);
          setCbMessage(`${t1.speaker.name}: ${t1.text}`);
          soundEngine.speakCbSpeaker(
            t1.speaker.name,
            t1.text,
            t1.speaker.pitch,
            t1.speaker.rate,
            t1.speaker.voiceIndex,
            false
          );
          if (cbTimeoutRef.current) window.clearTimeout(cbTimeoutRef.current);
          cbTimeoutRef.current = window.setTimeout(() => setCbMessage(null), 5500);
        }, 4200);
      }
    }, 34000);
    return () => window.clearInterval(id);
  }, [anyModalOpen, buildCbIntel, appendCbEntry]);

  // Driver Payroll Shift Upkeep (every 65s — VIP drivers charge significantly higher salaries!)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (anyModalOpen || hiredDrivers.length === 0) return;
      const totalShiftWages = hiredDrivers.reduce((acc, d) => acc + d.shiftSalaryUah, 0);
      if (totalShiftWages <= 0) return;
      setMoney((m) => Math.max(0, m - totalShiftWages));
      setCompany((prev) => ({
        ...prev,
        totalSalariesPaid: prev.totalSalariesPaid + totalShiftWages,
      }));
      setHiredDrivers((prev) =>
        prev.map((d) => ({
          ...d,
          salariesPaidTotal: d.salariesPaidTotal + d.shiftSalaryUah,
        }))
      );
      pushStatusBanner(
        `Зарплата экипажу (${hiredDrivers.length} водит.): -${totalShiftWages.toLocaleString('ru-RU')} ₴`
      );
    }, 65000);
    return () => window.clearInterval(id);
  }, [anyModalOpen, hiredDrivers, pushStatusBanner]);

  // Periodic Urgent CB Radio contracts on the highway (silent HUD notification, no robot voice)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (activeCargo || urgentCbOrder || anyModalOpen) return;
      const vClass = TRUCK_CATALOG[ownedTruckModel].vehicleClass;
      const offer = generateUrgentCbCargo(playerPosRef.current.x, playerPosRef.current.z, vClass);
      setUrgentCbOrder(offer);
    }, 52000);
    return () => window.clearInterval(id);
  }, [activeCargo, urgentCbOrder, anyModalOpen, ownedTruckModel]);

  // Sync Company to Server Leaderboard
  const syncLeaderboard = useCallback(
    (overrideMoney?: number, overrideComp?: CompanyState) => {
      const comp = overrideComp ?? company;
      if (!comp.created || !comp.name.trim()) return;
      fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: comp.name,
          callsign: playerCallsign,
          moneyUah: overrideMoney ?? money,
          totalRevenue: comp.totalRevenue,
          totalDeliveries: comp.totalDeliveries,
          ownedBasesCount: comp.ownedBases.length,
          truckName: TRUCK_CATALOG[ownedTruckModel].name,
        }),
      }).catch(() => {});
    },
    [company, playerCallsign, money, ownedTruckModel]
  );

  useEffect(() => {
    if (companyModalOpen && company.created) {
      syncLeaderboard();
    }
  }, [companyModalOpen, company.created, syncLeaderboard]);

  const handleToggleCamera = useCallback(() => {
    setCameraMode((prev) =>
      prev === 'chase' ? 'cockpit' : prev === 'cockpit' ? 'orbit' : 'chase'
    );
  }, []);

  const handleCycleWeather = useCallback(() => {
    const order: WeatherType[] = ['clear', 'rain', 'fog_ice'];
    setWeather((prev) => order[(order.indexOf(prev) + 1) % order.length]);
  }, []);

  const handleCycleGraphicsQuality = useCallback(() => {
    const order: GraphicsQuality[] = ['high', 'medium', 'low'];
    setGraphicsQuality((prev) => order[(order.indexOf(prev) + 1) % order.length]);
  }, []);

  const handleSendCbMessage = useCallback(
    (text: string) => {
      appendCbEntry(playerCallsign, company.name || 'Моя ТК', text, 'player');
      soundEngine.playRadioSquelch();
      if (onlineStatus === 'connected') {
        multiplayerClient.sendChat(text);
      }
      const intel = buildCbIntel();
      const reply = generateReplyToPlayer(text, intel);
      window.setTimeout(() => {
        appendCbEntry(reply.speaker.name, reply.speaker.company, reply.text, 'rival');
        setCbMessage(`${reply.speaker.name}: ${reply.text}`);
        soundEngine.speakCbSpeaker(
          reply.speaker.name,
          reply.text,
          reply.speaker.pitch,
          reply.speaker.rate,
          reply.speaker.voiceIndex,
          false
        );
        if (cbTimeoutRef.current) window.clearTimeout(cbTimeoutRef.current);
        cbTimeoutRef.current = window.setTimeout(() => setCbMessage(null), 5500);
      }, 1300);
    },
    [appendCbEntry, playerCallsign, company.name, onlineStatus, buildCbIntel]
  );

  const handleOpenLocationAction = useCallback(() => {
    const loc = hud.nearbyLocation;
    if (!loc) return;
    if (loc.type === 'city') {
      setCargoModalOpen(true);
    } else if (loc.type === 'parking') {
      setParkingModalOpen(true);
    } else if (loc.type === 'sto') {
      setGarageModalOpen(true);
    } else if (loc.type === 'gas') {
      setGasModalOpen(true);
    }
  }, [hud.nearbyLocation]);

  const handleRefuelFromGas = (liters: number, costUah: number, isPremiumGrade: boolean) => {
    if (money < costUah) return;
    setMoney((m) => m - costUah);
    controllerRef.current?.refuelPartial(liters, isPremiumGrade);
    pushStatusBanner(
      `Заправлено ${liters} л${isPremiumGrade ? ' (Евро + Присадка)' : ''} за ${costUah.toLocaleString('ru-RU')} ₴`
    );
  };

  // Delivery completion: hiring license ONLY unlocks on 1st place in race! Silent on CB voice.
  const handleCargoDelivered = useCallback(
    (cargo: CargoContract, wonBonus: boolean, wonDocking: boolean, wonFirstPlace: boolean) => {
      const baseMult = company.ownedBases.includes(cargo.toCityId) ? 1.25 : 1.0;
      const dockMult = wonDocking ? 1.35 : 1.0;
      const convoyMult =
        convoy && convoy.targetCityId === cargo.toCityId ? 1 + convoy.bonusPercent / 100 : 1.0;
      let totalPay = Math.round(
        (cargo.reward + (wonBonus ? cargo.bonusReward : 0)) * baseMult * dockMult * convoyMult
      );
      let nextCupWins = company.diamondCupWins;

      if (cargo.isCupStage) {
        nextCupWins = Math.min(3, company.diamondCupWins + 1);
        if (nextCupWins === 3 && company.diamondCupWins < 3) {
          totalPay += 150000;
        }
      }

      let netPay = totalPay;
      if (lease && lease.remainingDebtUah > 0) {
        const deduction = Math.min(
          lease.remainingDebtUah,
          Math.round(totalPay * (lease.repayRatePercent / 100))
        );
        netPay = Math.max(0, totalPay - deduction);
        const nextDebt = lease.remainingDebtUah - deduction;
        if (nextDebt <= 0) {
          setLease(null);
          pushStatusBanner('Поздравляем! Лизинг автомобиля полностью погашен!');
        } else {
          setLease({ ...lease, remainingDebtUah: nextDebt });
        }
      }

      const unlockedLicenseNow = !company.driverLicenseUnlocked && wonFirstPlace && !cargo.isCarExpress;
      const nextMoney = money + netPay;
      const nextCompany: CompanyState = {
        ...company,
        totalRevenue: company.totalRevenue + totalPay,
        totalDeliveries: company.totalDeliveries + 1,
        driverLicenseUnlocked:
          company.driverLicenseUnlocked || (wonFirstPlace && !cargo.isCarExpress),
        diamondCupWins: nextCupWins,
      };
      setActiveCargo(null);
      setMoney(nextMoney);
      setCompany(nextCompany);
      syncLeaderboard(nextMoney, nextCompany);

      if (unlockedLicenseNow) {
        pushStatusBanner('1-е место в гонке фур! Лицензия найма водителей получена!');
      } else if (!company.driverLicenseUnlocked && !cargo.isCarExpress) {
        pushStatusBanner('Груз сдан, но в гонке опередили конкуренты — для лицензии нужно 1-е место.');
      }
    },
    [company, convoy, lease, money, syncLeaderboard, pushStatusBanner]
  );

  // Hired drivers tick silently — stats visible inside Company -> Staff modal without CB spam
  const handleDriversTick = useCallback(
    (
      updatedDrivers: HiredDriver[],
      incomeDelta: number,
      deliveriesDelta: number,
      _msg: string | null
    ) => {
      setHiredDrivers(updatedDrivers);
      if (incomeDelta > 0) {
        setMoney((m) => m + incomeDelta);
        setCompany((prev) => ({
          ...prev,
          totalRevenue: prev.totalRevenue + incomeDelta,
          totalDeliveries: prev.totalDeliveries + deliveriesDelta,
        }));
      }
    },
    []
  );

  const handlePayFine = useCallback(
    (amount: number) => {
      if (money < amount) return false;
      setMoney((m) => m - amount);
      pushStatusBanner(`Штраф ДПС (${amount.toLocaleString('ru-RU')} ₴) оплачен.`);
      return true;
    },
    [money, pushStatusBanner]
  );

  const handleBanditPayRansom = useCallback(
    (amount: number) => {
      if (money < amount) return false;
      setMoney((m) => m - amount);
      pushStatusBanner(`Откуп бандитам (${amount.toLocaleString('ru-RU')} ₴) передан.`);
      return true;
    },
    [money, pushStatusBanner]
  );

  const handleRoadsideRepair = useCallback(
    (cost: number) => {
      if (money < cost) return false;
      setMoney((m) => m - cost);
      return true;
    },
    [money]
  );

  const handleWeighResult = useCallback(
    (amountDelta: number, message: string) => {
      setMoney((m) => Math.max(0, m + amountDelta));
      pushStatusBanner(message);
    },
    [pushStatusBanner]
  );

  const handleHireDriver = (cand: DriverCandidate) => {
    if (!company.driverLicenseUnlocked) {
      pushStatusBanner('Придите 1-м в грузовой гонке среди фур, чтобы получить лицензию найма!');
      return;
    }
    if (money < cand.hireCost || hiredCandidateIds.includes(cand.id)) return;
    const parking = WORLD_LOCATIONS.find((l) => l.id === cand.parkingId);
    if (!parking) return;

    const tf = getParkingBayTransform(parking, cand.bayIndex);
    const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
    const destCity = cities[Math.floor(Math.random() * cities.length)];
    const routeNodes = findRoadPath(parking.roadNodeId, destCity.roadNodeId);
    const cargoNames = ['Електроніка', 'Продукти', 'Будматеріали', 'Пальне', 'Спецтехніка'];

    const newDriver: HiredDriver = {
      id: cand.id,
      name: cand.name,
      experience: cand.experience,
      salaryPercent: cand.salaryPercent,
      shiftSalaryUah: cand.shiftSalaryUah,
      isVip: false,
      truckModel: cand.truckModel,
      status: 'driving',
      fromCityId: parking.id,
      toCityId: destCity.id,
      assignedDestCityId: null,
      cargoName: cargoNames[cand.experience % cargoNames.length],
      routeNodes,
      routeSegmentIndex: 0,
      segmentProgress: 0,
      x: tf.x,
      y: tf.y,
      z: tf.z,
      yaw: tf.yaw,
      speedKmh: 72,
      earningsTotal: 0,
      salariesPaidTotal: 0,
      tripsCompleted: 0,
    };

    setMoney((m) => m - cand.hireCost);
    setHiredCandidateIds((prev) => [...prev, cand.id]);
    setHiredDrivers((prev) => [...prev, newDriver]);
    setParkingModalOpen(false);
    pushStatusBanner(`${cand.name} принят в «${company.name}»!`);
  };

  const handleBuyBase = (cityId: string, price: number) => {
    if (money < price || company.ownedBases.includes(cityId)) return;
    const cityName = WORLD_LOCATIONS.find((c) => c.id === cityId)?.name ?? '';
    setMoney((m) => m - price);
    setCompany((prev) => ({
      ...prev,
      ownedBases: [...prev.ownedBases, cityId],
    }));
    pushStatusBanner(`Куплена автобаза в г. ${cityName}! +25% к выплатам за фрахт.`);
  };

  const handleAssignDriverRoute = (driverId: string, destCityId: string | null) => {
    setHiredDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, assignedDestCityId: destCityId } : d))
    );
    pushStatusBanner('Маршрут водителя обновлён диспетчером.');
  };

  const handleAssignDriverTruck = (driverId: string, truckModel: TruckModelId) => {
    setHiredDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, truckModel } : d))
    );
    pushStatusBanner(`Водителю выдан тягач ${TRUCK_CATALOG[truckModel].name}.`);
  };

  const handleMakePoliceDeal = (action: 'immunity' | 'sabotage_rival') => {
    const cost = action === 'immunity' ? 12000 : 18000;
    if (money < cost) return;
    const applied = controllerRef.current?.applyPoliceDeal(action);
    if (!applied) {
      pushStatusBanner('Нет активной гонки — сначала возьмите груз на бирже!');
      return;
    }
    setMoney((m) => m - cost);
    pushStatusBanner(
      action === 'immunity'
        ? 'Сделка с ДПС: зелёный коридор на 3 минуты (-12 000 ₴).'
        : 'ДПС остановила лидера конкурентов (-18 000 ₴).'
    );
  };

  const handleMakeBanditDeal = (action: 'immunity' | 'sabotage_rival') => {
    const cost = action === 'immunity' ? 14000 : 22000;
    if (money < cost) return;
    const applied = controllerRef.current?.applyBanditDeal(action);
    if (!applied) {
      pushStatusBanner('Нет активной гонки — сначала возьмите груз на бирже!');
      return;
    }
    setMoney((m) => m - cost);
    pushStatusBanner(
      action === 'immunity'
        ? 'Договор с братвой: защита на 4 минуты (-14 000 ₴).'
        : 'Братки перехватили фуру соперника (-22 000 ₴).'
    );
  };

  // Donate Shop Handlers (USD $) — VIP drivers bypass driver license requirement!
  const handleTopUpUsd = (amt: number) => {
    setUsdBalance((b) => Math.round((b + amt) * 100) / 100);
    pushStatusBanner(`Тестовый баланс пополнен на +$${amt.toFixed(2)}`);
  };

  const handleBuyTitanTruck = () => {
    const price = TRUCK_CATALOG.kenworth_w900l.donatePriceUsd ?? 19.99;
    if (usdBalance < price || unlockedTrucks.includes('kenworth_w900l')) return;
    setUsdBalance((b) => Math.round((b - price) * 100) / 100);
    setUnlockedTrucks((prev) => [...prev, 'kenworth_w900l']);
    setOwnedTruckModel('kenworth_w900l');
    setTuning((prev) => ({
      ...prev,
      cabColor: TRUCK_CATALOG.kenworth_w900l.defaultColor,
      chromeExhaust: true,
      bullbar: true,
      lightbar: true,
    }));
    setDonateModalOpen(false);
    pushStatusBanner('Эксклюзивный Kenworth W900L «Титан-900» доставлен в ваш гараж!');
  };

  const handleBuyRadar = () => {
    if (usdBalance < 2.99 || radarDetectorOwned) return;
    setUsdBalance((b) => Math.round((b - 2.99) * 100) / 100);
    setRadarDetectorOwned(true);
    pushStatusBanner('Антирадар «Спектр» установлен — посты ДПС больше не страшны!');
  };

  const handleBuyUahPack = (costUsd: number, uahAmount: number) => {
    if (usdBalance < costUsd) return;
    setUsdBalance((b) => Math.round((b - costUsd) * 100) / 100);
    setMoney((m) => m + uahAmount);
    pushStatusBanner(`На счёт компании зачислено +${uahAmount.toLocaleString('ru-RU')} ₴`);
  };

  const handleBuyVipDrivers = () => {
    if (usdBalance < 7.99) return;
    setUsdBalance((b) => Math.round((b - 7.99) * 100) / 100);
    const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
    const c1 = cities[0];
    const c2 = cities[3] ?? cities[1];
    const nowId = Date.now();
    // VIP donate drivers work immediately without license, BUT carry higher salary upkeep!
    const vip1: HiredDriver = {
      id: `vip_1_${nowId}`,
      name: 'Степан «Гетьман» VIP',
      experience: 5,
      salaryPercent: 38,
      shiftSalaryUah: 4200,
      isVip: true,
      truckModel: 'scania_s770',
      status: 'driving',
      fromCityId: c1.id,
      toCityId: c2.id,
      cargoName: 'Високоточне обладнання',
      routeNodes: findRoadPath(c1.roadNodeId, c2.roadNodeId),
      routeSegmentIndex: 0,
      segmentProgress: 0,
      x: c1.x,
      y: c1.y,
      z: c1.z,
      yaw: 0,
      speedKmh: 94,
      earningsTotal: 0,
      salariesPaidTotal: 0,
      tripsCompleted: 0,
    };
    const vip2: HiredDriver = {
      id: `vip_2_${nowId}`,
      name: 'Максим «Атаман» VIP',
      experience: 5,
      salaryPercent: 38,
      shiftSalaryUah: 4400,
      isVip: true,
      truckModel: 'peterbilt_379',
      status: 'driving',
      fromCityId: c2.id,
      toCityId: c1.id,
      cargoName: 'Промислові агрегати',
      routeNodes: findRoadPath(c2.roadNodeId, c1.roadNodeId),
      routeSegmentIndex: 0,
      segmentProgress: 0,
      x: c2.x,
      y: c2.y,
      z: c2.z,
      yaw: Math.PI,
      speedKmh: 96,
      earningsTotal: 0,
      salariesPaidTotal: 0,
      tripsCompleted: 0,
    };
    setHiredDrivers((prev) => [...prev, vip1, vip2]);
    setDonateModalOpen(false);
    pushStatusBanner('2 VIP-водителя выехали на магистрали без лицензии!');
  };

  // Garage / Tuning handlers
  const handleUpgradePart = (
    part: 'engineLevel' | 'gearboxLevel' | 'suspensionLevel' | 'tiresLevel' | 'tankLevel',
    cost: number,
    nextLevel: number
  ) => {
    if (money < cost) return;
    setMoney((m) => m - cost);
    setTuning((prev) => ({ ...prev, [part]: nextLevel }));
    pushStatusBanner('Тюнинг установлен!');
  };

  const handleToggleVisual = (
    key: 'liveryEnabled' | 'bullbar' | 'lightbar' | 'chromeExhaust' | 'spoiler',
    cost: number
  ) => {
    if (cost > 0 && money < cost) return;
    if (cost > 0) setMoney((m) => m - cost);
    setTuning((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleBuyOrSelectTruck = (modelId: TruckModelId, cost: number) => {
    if (cost > 0 && money < cost) return;
    if (cost > 0) {
      setMoney((m) => m - cost);
      setUnlockedTrucks((prev) => (prev.includes(modelId) ? prev : [...prev, modelId]));
    }
    if (TRUCK_CATALOG[modelId].vehicleClass === 'car' && activeCargo && !activeCargo.isCarExpress) {
      setActiveCargo(null);
    }
    setOwnedTruckModel(modelId);
    setTuning((prev) => ({ ...prev, cabColor: TRUCK_CATALOG[modelId].defaultColor }));
    pushStatusBanner(`Вы пересели за руль ${TRUCK_CATALOG[modelId].name}`);
  };

  const handleLeaseVehicle = (modelId: TruckModelId, downPayment: number, totalPrice: number) => {
    if (lease || money < downPayment) return;
    setMoney((m) => m - downPayment);
    setUnlockedTrucks((prev) => (prev.includes(modelId) ? prev : [...prev, modelId]));
    setLease({
      modelId,
      totalPriceUah: totalPrice,
      remainingDebtUah: totalPrice - downPayment,
      repayRatePercent: 30,
    });
    if (TRUCK_CATALOG[modelId].vehicleClass === 'car' && activeCargo && !activeCargo.isCarExpress) {
      setActiveCargo(null);
    }
    setOwnedTruckModel(modelId);
    setTuning((prev) => ({ ...prev, cabColor: TRUCK_CATALOG[modelId].defaultColor }));
    pushStatusBanner(
      `Оформлен лизинг на ${TRUCK_CATALOG[modelId].name}! Долг ${(totalPrice - downPayment).toLocaleString('ru-RU')} ₴.`
    );
  };

  const handleRepairTruck = (cost: number) => {
    const finalCost = company.ownedBases.length > 0 ? Math.round(cost * 0.6) : cost;
    if (money < finalCost) return;
    setMoney((m) => m - finalCost);
    controllerRef.current?.repairFull();
    pushStatusBanner('Тягач полностью отремонтирован!');
  };

  const handleConnectRoom = (roomId: string) => {
    multiplayerClient.connect(roomId, {
      playerName: playerCallsign,
      companyName: company.name,
      truckModel: ownedTruckModel,
      cabColor: tuning.cabColor,
      companyColor: company.primaryColor,
      x: hud.playerX,
      z: hud.playerZ,
      yaw: hud.playerYaw,
    });
  };

  const handleCreateRace = (fromCityId: string, toCityId: string, stakeUah: number) => {
    if (money < stakeUah) return;
    setMoney((m) => m - stakeUah);
    multiplayerClient.createRace(fromCityId, toCityId, stakeUah);
  };

  const handleJoinRace = () => {
    if (!onlineRace || money < onlineRace.stakeUah) return;
    setMoney((m) => m - onlineRace.stakeUah);
    multiplayerClient.joinRace();
  };

  return (
    <div className="w-screen h-screen relative overflow-hidden bg-[#0f141c]">
      <TruckWorldCanvas
        ownedTruckModel={ownedTruckModel}
        tuning={tuning}
        company={company}
        playerCallsign={playerCallsign}
        onlineConnected={onlineStatus === 'connected'}
        onlineSelfId={onlineSelfId}
        onlineRace={onlineRace}
        cameraMode={cameraMode}
        weather={weather}
        transmissionMode={transmissionMode}
        graphicsQuality={graphicsQuality}
        steerSensitivity={playerSettings.steerSensitivity}
        hapticsEnabled={playerSettings.hapticsEnabled}
        gpsTargetId={gpsTargetId}
        headlightsOn={headlightsOn}
        wipersOn={wipersOn}
        handbrakeOn={handbrakeOn}
        radarDetectorOwned={radarDetectorOwned}
        activeCargo={activeCargo}
        candidates={INITIAL_DRIVER_CANDIDATES}
        hiredCandidateIds={hiredCandidateIds}
        hiredDrivers={hiredDrivers}
        initialPos={{
          x: DEFAULT_START_STATE.playerX,
          z: DEFAULT_START_STATE.playerZ,
          yaw: DEFAULT_START_STATE.playerYaw,
          fuel: DEFAULT_START_STATE.fuel,
          damage: DEFAULT_START_STATE.damage,
          fatigue: DEFAULT_START_STATE.fatigue,
          timeOfDay: DEFAULT_START_STATE.timeOfDay,
          dayCount: DEFAULT_START_STATE.dayCount,
        }}
        money={money}
        usdBalance={usdBalance}
        paused={anyModalOpen}
        touchInputsRef={touchInputsRef}
        gyroSteerRef={gyroSteerRef}
        controllerRef={controllerRef}
        onHudUpdate={setHud}
        onCargoDelivered={handleCargoDelivered}
        onDriversTick={handleDriversTick}
        onPayFine={handlePayFine}
        onBanditPayRansom={handleBanditPayRansom}
        onRoadsideRepair={handleRoadsideRepair}
        onWeighResult={handleWeighResult}
        onOnlineRaceFinish={() => multiplayerClient.finishRace()}
        onToggleCamera={handleToggleCamera}
        onToggleHeadlights={() => setHeadlightsOn((v) => !v)}
        onToggleHandbrake={() => setHandbrakeOn((v) => !v)}
        onQuickInteract={handleOpenLocationAction}
      />

      <DrivingHUD
        hud={hud}
        company={company}
        hiredDrivers={hiredDrivers}
        remotePlayers={remotePlayers}
        onlineConnected={onlineStatus === 'connected'}
        onlineRace={onlineRace}
        convoy={convoy}
        lease={lease}
        pedalScale={playerSettings.pedalScale}
        gpsTargetId={gpsTargetId}
        muted={muted}
        cbVoiceEnabled={cbVoiceEnabled}
        showTouchControls={showTouchControls}
        gyroEnabled={gyroEnabled}
        graphicsQuality={graphicsQuality}
        cbMessage={cbMessage}
        cbLog={cbLog}
        urgentOrder={urgentCbOrder}
        touchInputsRef={touchInputsRef}
        onToggleCamera={handleToggleCamera}
        onToggleHeadlights={() => setHeadlightsOn((v) => !v)}
        onToggleWipers={() => setWipersOn((v) => !v)}
        onToggleHandbrake={() => setHandbrakeOn((v) => !v)}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          soundEngine.setMuted(next);
        }}
        onToggleCbVoice={() => {
          const next = !cbVoiceEnabled;
          setCbVoiceEnabled(next);
          soundEngine.setCbVoiceEnabled(next);
        }}
        onToggleTouchControls={() => setShowTouchControls((v) => !v)}
        onToggleGyro={handleToggleGyro}
        onCycleGraphicsQuality={handleCycleGraphicsQuality}
        onToggleCruiseControl={() => controllerRef.current?.toggleCruiseControl()}
        onSetTurnSignal={(mode) => controllerRef.current?.setTurnSignal(mode)}
        onToggleTransmission={() =>
          setTransmissionMode((m) => (m === 'auto' ? 'manual' : 'auto'))
        }
        onShiftGear={(delta) => controllerRef.current?.shiftGear(delta)}
        onCycleWeather={handleCycleWeather}
        onSendCbMessage={handleSendCbMessage}
        onPayFine={() => controllerRef.current?.payPoliceFine()}
        onPayBanditRansom={() => controllerRef.current?.payBanditRansom()}
        onCallRoadsideRepair={() => controllerRef.current?.callRoadsideRepair()}
        onTowToNearestSto={() => controllerRef.current?.towToNearestSto()}
        onCoupleTrailer={() => controllerRef.current?.coupleTrailerNow()}
        onRestAtParking={() => controllerRef.current?.restAtParking()}
        onAcceptUrgentOrder={() => {
          if (urgentCbOrder) {
            setActiveCargo(urgentCbOrder);
            setUrgentCbOrder(null);
            pushStatusBanner('Срочный заказ по рации принят! Время пошло!');
          }
        }}
        onDismissUrgentOrder={() => setUrgentCbOrder(null)}
        onTriggerHorn={() => controllerRef.current?.triggerHorn()}
        onOpenMap={() => setMapModalOpen(true)}
        onOpenCompany={() => setCompanyModalOpen(true)}
        onOpenGarage={() => setGarageModalOpen(true)}
        onOpenMultiplayer={() => setMultiplayerModalOpen(true)}
        onOpenDonateShop={() => setDonateModalOpen(true)}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenLocationAction={handleOpenLocationAction}
      />

      <CompanyModal
        isOpen={companyModalOpen}
        isOnboarding={!company.created}
        company={company}
        money={money}
        lease={lease}
        ownedTruckModel={ownedTruckModel}
        unlockedTrucks={unlockedTrucks}
        hiredDrivers={hiredDrivers}
        policeImmunitySec={hud.policeImmunitySec}
        banditImmunitySec={hud.banditImmunitySec}
        hasActiveRace={Boolean(activeCargo)}
        onSaveCompany={(updated) => {
          setCompany(updated);
          syncLeaderboard(money, updated);
          if (!company.created) {
            pushStatusBanner(
              `Компания «${updated.name}» открыта! Возьмите груз в Киеве и придите 1-м в гонке для лицензии.`
            );
          }
        }}
        onBuyBase={handleBuyBase}
        onAssignDriverRoute={handleAssignDriverRoute}
        onAssignDriverTruck={handleAssignDriverTruck}
        onMakePoliceDeal={handleMakePoliceDeal}
        onMakeBanditDeal={handleMakeBanditDeal}
        onResetGame={() => window.location.reload()}
        onClose={() => setCompanyModalOpen(false)}
      />

      <GarageTuningModal
        isOpen={garageModalOpen}
        money={money}
        ownedTruckModel={ownedTruckModel}
        unlockedTrucks={unlockedTrucks}
        tuning={tuning}
        damage={hud.damage}
        lease={lease}
        onUpgradePart={handleUpgradePart}
        onToggleVisual={handleToggleVisual}
        onChangeCabColor={(hex) => setTuning((prev) => ({ ...prev, cabColor: hex }))}
        onBuyOrSelectTruck={handleBuyOrSelectTruck}
        onLeaseVehicle={handleLeaseVehicle}
        onRepairTruck={handleRepairTruck}
        onOpenDonateShop={() => setDonateModalOpen(true)}
        onClose={() => setGarageModalOpen(false)}
      />

      <GasStationModal
        isOpen={gasModalOpen}
        station={hud.nearbyLocation?.type === 'gas' ? hud.nearbyLocation : null}
        fuel={hud.fuel}
        maxFuel={hud.maxFuel}
        moneyUah={money}
        hasBaseDiscount={company.ownedBases.length > 0}
        isCar={TRUCK_CATALOG[ownedTruckModel].vehicleClass === 'car'}
        onRefuel={handleRefuelFromGas}
        onClose={() => setGasModalOpen(false)}
      />

      <SettingsModal
        isOpen={settingsModalOpen}
        settings={playerSettings}
        graphicsQuality={graphicsQuality}
        transmissionMode={transmissionMode}
        cameraMode={cameraMode}
        onChangeSettings={setPlayerSettings}
        onChangeGraphics={setGraphicsQuality}
        onChangeTransmission={setTransmissionMode}
        onChangeCamera={setCameraMode}
        onClose={() => setSettingsModalOpen(false)}
      />

      <ParkingHireModal
        isOpen={parkingModalOpen}
        parkingLocation={hud.nearbyLocation?.type === 'parking' ? hud.nearbyLocation : null}
        candidates={INITIAL_DRIVER_CANDIDATES}
        hiredCandidateIds={hiredCandidateIds}
        money={money}
        driverLicenseUnlocked={company.driverLicenseUnlocked}
        activeCargo={activeCargo}
        isNight={hud.timeOfDay >= 19 || hud.timeOfDay <= 6.5}
        onHireDriver={handleHireDriver}
        onAcceptShadowCargo={(cargo) => {
          setActiveCargo(cargo);
          setParkingModalOpen(false);
          const dest = WORLD_LOCATIONS.find((l) => l.id === cargo.toCityId);
          pushStatusBanner(`Теневой груз взят! Держите курс в г. ${dest?.name ?? ''}.`);
        }}
        onClose={() => setParkingModalOpen(false)}
      />

      <CargoMarketModal
        isOpen={cargoModalOpen}
        city={hud.nearbyLocation?.type === 'city' ? hud.nearbyLocation : null}
        ownedBases={company.ownedBases}
        diamondCupWins={company.diamondCupWins}
        vehicleClass={TRUCK_CATALOG[ownedTruckModel].vehicleClass}
        activeCargo={activeCargo}
        onAcceptCargo={(cargo) => {
          setActiveCargo(cargo);
          setCargoModalOpen(false);
          const dest = WORLD_LOCATIONS.find((l) => l.id === cargo.toCityId);
          pushStatusBanner(`Заказ взят! Прицеп на погрузке, курс на г. ${dest?.name ?? ''}.`);
        }}
        onCancelCargo={() => {
          setActiveCargo(null);
          pushStatusBanner('Груз отменён.');
        }}
        onClose={() => setCargoModalOpen(false)}
      />

      <WorldMapModal
        isOpen={mapModalOpen}
        playerX={hud.playerX}
        playerZ={hud.playerZ}
        playerYaw={hud.playerYaw}
        hiredDrivers={hiredDrivers}
        rivalRacers={hud.rivalRacers}
        remotePlayers={remotePlayers}
        activeCargo={activeCargo}
        onlineRace={onlineRace}
        gpsTargetId={gpsTargetId}
        gpsPathIds={hud.gpsPathIds}
        companyColor={company.primaryColor}
        onSetGpsTarget={setGpsTargetId}
        onFastTravel={(loc: WorldLocation) => {
          controllerRef.current?.teleportToLocation(loc);
          pushStatusBanner(`Перегон выполнен: ${loc.name}`);
        }}
        onClose={() => setMapModalOpen(false)}
      />

      <DonateShopModal
        isOpen={donateModalOpen}
        usdBalance={usdBalance}
        moneyUah={money}
        unlockedTrucks={unlockedTrucks}
        radarDetectorOwned={radarDetectorOwned}
        onTopUpUsd={handleTopUpUsd}
        onBuyTitanTruck={handleBuyTitanTruck}
        onBuyRadar={handleBuyRadar}
        onBuyUahPack={handleBuyUahPack}
        onBuyVipDrivers={handleBuyVipDrivers}
        onClose={() => setDonateModalOpen(false)}
      />

      <MultiplayerModal
        isOpen={multiplayerModalOpen}
        status={onlineStatus}
        currentRoomId={currentRoomId}
        selfId={onlineSelfId}
        callsign={playerCallsign}
        moneyUah={money}
        remotePlayers={remotePlayers}
        chatMessages={chatMessages}
        onlineRace={onlineRace}
        convoy={convoy}
        onChangeCallsign={setPlayerCallsign}
        onConnectRoom={handleConnectRoom}
        onDisconnect={() => multiplayerClient.disconnect()}
        onSendChat={(text) => multiplayerClient.sendChat(text)}
        onCreateRace={handleCreateRace}
        onJoinRace={handleJoinRace}
        onClearRace={() => multiplayerClient.clearRace()}
        onCreateConvoy={(cityId) =>
          multiplayerClient.createConvoy(cityId, TRUCK_CATALOG[ownedTruckModel].name)
        }
        onJoinConvoy={() =>
          multiplayerClient.joinConvoy(TRUCK_CATALOG[ownedTruckModel].name)
        }
        onLeaveConvoy={() => multiplayerClient.leaveConvoy()}
        onClose={() => setMultiplayerModalOpen(false)}
      />
    </div>
  );
}
