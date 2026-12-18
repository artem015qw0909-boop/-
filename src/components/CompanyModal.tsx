import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Compass, RefreshCw, Shield, Star, Trophy, Truck, Warehouse, X } from 'lucide-react';
import {
  CompanyState,
  EmblemId,
  HiredDriver,
  LeaderboardEntry,
  LeaseState,
  TruckModelId,
} from '../types/game';
import { AI_COMPETITOR_COMPANIES, TRUCK_CATALOG, WORLD_LOCATIONS } from '../world/worldData';

interface CompanyModalProps {
  isOpen: boolean;
  isOnboarding: boolean;
  company: CompanyState;
  money: number;
  lease: LeaseState | null;
  ownedTruckModel: TruckModelId;
  unlockedTrucks: TruckModelId[];
  hiredDrivers: HiredDriver[];
  policeImmunitySec: number;
  banditImmunitySec: number;
  hasActiveRace: boolean;
  onSaveCompany: (updated: CompanyState) => void;
  onBuyBase: (cityId: string, price: number) => void;
  onAssignDriverRoute: (driverId: string, destCityId: string | null) => void;
  onAssignDriverTruck: (driverId: string, truckModel: TruckModelId) => void;
  onMakePoliceDeal: (action: 'immunity' | 'sabotage_rival') => void;
  onMakeBanditDeal: (action: 'immunity' | 'sabotage_rival') => void;
  onResetGame?: () => void;
  onClose: () => void;
}

const COMPANY_COLORS = [
  { name: 'Янтарный', primary: '#f59e0b', accent: '#1e293b' },
  { name: 'Магистральный', primary: '#2563eb', accent: '#f8fafc' },
  { name: 'Алый', primary: '#dc2626', accent: '#fde047' },
  { name: 'Изумрудный', primary: '#059669', accent: '#f8fafc' },
  { name: 'Сталь', primary: '#475569', accent: '#38bdf8' },
  { name: 'Бордо', primary: '#9f1239', accent: '#f59e0b' },
];

const EMBLEMS: Array<{ id: EmblemId; label: string; Icon: React.FC<{ className?: string }> }> = [
  { id: 'eagle', label: 'Орёл', Icon: Compass },
  { id: 'wheel', label: 'Колесо', Icon: Truck },
  { id: 'star', label: 'Звезда', Icon: Star },
  { id: 'bear', label: 'Север', Icon: Building2 },
  { id: 'shield', label: 'Щит', Icon: Shield },
];

export const CompanyModal: React.FC<CompanyModalProps> = ({
  isOpen,
  isOnboarding,
  company,
  money,
  lease,
  ownedTruckModel,
  unlockedTrucks,
  hiredDrivers,
  policeImmunitySec,
  banditImmunitySec,
  hasActiveRace,
  onSaveCompany,
  onBuyBase,
  onAssignDriverRoute,
  onAssignDriverTruck,
  onMakePoliceDeal,
  onMakeBanditDeal,
  onResetGame,
  onClose,
}) => {
  const [name, setName] = useState(company.name || 'ДніпроТранс');
  const [emblemId, setEmblemId] = useState<EmblemId>(company.emblemId || 'shield');
  const [primaryColor, setPrimaryColor] = useState(company.primaryColor || '#f59e0b');
  const [accentColor, setAccentColor] = useState(company.accentColor || '#1e293b');
  const [tab, setTab] = useState<'overview' | 'drivers' | 'deals' | 'bases' | 'leaderboard' | 'settings'>(
    isOnboarding ? 'settings' : 'overview'
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingLb, setLoadingLb] = useState(false);

  useEffect(() => {
    setName(company.name || 'ТрансЭкспресс');
    setEmblemId(company.emblemId || 'shield');
    setPrimaryColor(company.primaryColor || '#f59e0b');
    setAccentColor(company.accentColor || '#1e293b');
  }, [isOpen, company]);

  const loadLeaderboard = useCallback(() => {
    setLoadingLb(true);
    fetch('/api/leaderboard')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.entries)) setLeaderboard(d.entries);
      })
      .catch(() => {})
      .finally(() => setLoadingLb(false));
  }, []);

  useEffect(() => {
    if (isOpen && tab === 'leaderboard') {
      loadLeaderboard();
    }
  }, [isOpen, tab, loadLeaderboard]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'ТрансЭкспресс';
    onSaveCompany({
      ...company,
      created: true,
      name: cleanName,
      emblemId,
      primaryColor,
      accentColor,
    });
    if (isOnboarding) {
      onClose();
    } else {
      setTab('overview');
    }
  };

  const ActiveEmblem = EMBLEMS.find((e) => e.id === emblemId)?.Icon ?? Shield;
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#101620] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
              style={{ backgroundColor: primaryColor }}
            >
              <ActiveEmblem className="w-6 h-6 text-slate-950" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white tracking-wide truncate">
                {isOnboarding ? 'Создание транспортной компании' : company.name}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {isOnboarding
                  ? 'Задайте название, эмблему и фирменную ливрею вашего автопарка'
                  : `День ${company.foundedDay} · Баланс: ${money.toLocaleString('ru-RU')} ₴ · Водителей: ${hiredDrivers.length} · Автобаз: ${company.ownedBases.length}`}
              </p>
            </div>
          </div>

          {!isOnboarding && (
            <button
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {!isOnboarding && (
          <div className="flex items-center gap-1 px-5 py-2.5 bg-[#0c1119] border-b border-slate-800 overflow-x-auto">
            <button
              onClick={() => setTab('overview')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'overview' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Сводка
            </button>
            <button
              onClick={() => setTab('drivers')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'drivers' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Штат ({hiredDrivers.length})
            </button>
            <button
              onClick={() => setTab('deals')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'deals' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Звʼязки (ДПС/Братки)
            </button>
            <button
              onClick={() => setTab('bases')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'bases' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Автобазы ({company.ownedBases.length})
            </button>
            <button
              onClick={() => setTab('leaderboard')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'leaderboard' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Лидеры
            </button>
            <button
              onClick={() => setTab('settings')}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'settings' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              Ливрея
            </button>
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {tab === 'overview' && !isOnboarding && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Капитал</div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-amber-400">
                    {money.toLocaleString('ru-RU')} ₴
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Общая выручка</div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-emerald-400">
                    {company.totalRevenue.toLocaleString('ru-RU')} ₴
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Рейсов</div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-white">
                    {company.totalDeliveries}
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <div className="text-xs text-slate-400">Автопарк</div>
                  <div className="mt-1 font-mono-num text-lg font-bold text-sky-400">
                    {1 + hiredDrivers.length} тяг.
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-300">Лицензия найма</div>
                  <span
                    className={`text-xs font-bold ${
                      company.driverLicenseUnlocked ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {company.driverLicenseUnlocked ? 'Получена' : 'Придите 1-м в гонке'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-300">Выплачено зарплат</div>
                  <span className="text-xs font-bold text-rose-400 font-mono-num">
                    -{company.totalSalariesPaid.toLocaleString('ru-RU')} ₴
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-300">Кубок Украины</div>
                  <span className="text-xs font-bold text-sky-400 font-mono-num">
                    {company.diamondCupWins} / 3 этапов
                  </span>
                </div>
              </div>

              {lease && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/50 flex items-center justify-between text-xs">
                  <span className="text-amber-200 font-semibold">
                    Лизинг авто ({TRUCK_CATALOG[lease.modelId].name}) · удержание {lease.repayRatePercent}% с фрахта
                  </span>
                  <span className="font-mono-num font-bold text-amber-400">
                    Остаток долга: {lease.remainingDebtUah.toLocaleString('ru-RU')} ₴
                  </span>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="text-sm font-semibold text-white">Ваш флагманский тягач</div>
                <div className="text-sm text-slate-300">
                  {TRUCK_CATALOG[ownedTruckModel].name} · {TRUCK_CATALOG[ownedTruckModel].baseHp} л.с.
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Придите ПЕРВЫМ в грузовом рейсе среди фур, чтобы открыть лицензию найма водителей на стоянках. VIP-водители из Донат-магазина $ работают без лицензии, но требуют повышенной зарплаты.
                </p>
              </div>
            </>
          )}

          {tab === 'drivers' && !isOnboarding && (
            <div className="space-y-3">
              {hiredDrivers.length === 0 ? (
                <div className="p-6 rounded-xl bg-slate-900/70 border border-slate-800 text-center space-y-2">
                  <div className="text-base font-semibold text-slate-200">
                    У вас пока нет нанятых водителей
                  </div>
                  <p className="text-sm text-slate-400">
                    Заезжайте на стоянки («Житомир-М06», «Умань-М05», «Яремче (Карпати)», «Запоріжжя-Степ»), чтобы нанять водителей.
                  </p>
                </div>
              ) : (
                hiredDrivers.map((drv) => {
                  const fromName = cities.find((l) => l.id === drv.fromCityId)?.name ?? 'Старт';
                  const toName = cities.find((l) => l.id === drv.toCityId)?.name ?? '—';
                  const fleetTrucks = unlockedTrucks.filter(
                    (id) => TRUCK_CATALOG[id].vehicleClass === 'truck'
                  );
                  return (
                    <div
                      key={drv.id}
                      className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-white">{drv.name}</span>
                          {drv.isVip && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-bold text-amber-300">
                              VIP
                            </span>
                          )}
                          <span className="text-xs text-amber-400">★{drv.experience}</span>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs text-slate-400">
                            {TRUCK_CATALOG[drv.truckModel].name}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300">
                          Текущий рейс: {fromName} → {toName} · {drv.cargoName}
                        </div>
                        <div className="text-[11px] text-rose-300 font-mono-num">
                          Оплата: {drv.salaryPercent}% с фрахта + {drv.shiftSalaryUah.toLocaleString('ru-RU')} ₴/смена (выплачено {drv.salariesPaidTotal.toLocaleString('ru-RU')} ₴)
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="text-xs text-slate-400">Маршрут:</span>
                          <select
                            value={drv.assignedDestCityId || ''}
                            onChange={(e) =>
                              onAssignDriverRoute(drv.id, e.target.value || null)
                            }
                            className="h-8 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          >
                            <option value="">Автовыбор диспетчера</option>
                            {cities.map((c) => (
                              <option key={c.id} value={c.id}>
                                г. {c.name}
                              </option>
                            ))}
                          </select>

                          <span className="text-xs text-slate-400">Тягач:</span>
                          <select
                            value={drv.truckModel}
                            onChange={(e) =>
                              onAssignDriverTruck(drv.id, e.target.value as TruckModelId)
                            }
                            className="h-8 px-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                          >
                            {(fleetTrucks.includes(drv.truckModel)
                              ? fleetTrucks
                              : [drv.truckModel, ...fleetTrucks]
                            ).map((tid) => (
                              <option key={tid} value={tid}>
                                {TRUCK_CATALOG[tid].name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <div className="text-xs text-slate-400">Прибыль ({drv.tripsCompleted} рейсов)</div>
                        <div className="font-mono-num text-base font-bold text-emerald-400">
                          +{drv.earningsTotal.toLocaleString('ru-RU')} ₴
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {tab === 'deals' && !isOnboarding && (
            <div className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                Конкуренты на трассе периодически договариваются с патрулями ДПС и братками против вас. Здесь вы можете договориться сами — купить зелёный коридор или притормозить лидера грузовой гонки!
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-xl bg-slate-900/90 border border-sky-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-sky-300">Договор с ДПС: Зелёный коридор</div>
                    <p className="mt-1 text-xs text-slate-400">
                      180 секунд патрули и камеры ДПС не выписывают штрафы и не преследуют вашу фуру.
                    </p>
                  </div>
                  <button
                    disabled={money < 12000 || policeImmunitySec > 20}
                    onClick={() => onMakePoliceDeal('immunity')}
                    className="min-h-[42px] w-full rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {policeImmunitySec > 0
                      ? `Активно (${policeImmunitySec}с)`
                      : 'Договориться · 12 000 ₴'}
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/90 border border-sky-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-sky-300">Проверка ДПС лидера гонки</div>
                    <p className="mt-1 text-xs text-slate-400">
                      Инспекторы останавливают лидирующую фуру конкурента на трассе (+18с / откат назад).
                    </p>
                  </div>
                  <button
                    disabled={!hasActiveRace || money < 18000}
                    onClick={() => onMakePoliceDeal('sabotage_rival')}
                    className="min-h-[42px] w-full rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    {!hasActiveRace ? 'Только во время гонки за груз' : 'Устроить проверку · 18 000 ₴'}
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/90 border border-orange-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-orange-300">Перемирие с братками</div>
                    <p className="mt-1 text-xs text-slate-400">
                      240 секунд бандиты не устраивают засады, не подрезают и не пробивают вам колёса.
                    </p>
                  </div>
                  <button
                    disabled={money < 14000 || banditImmunitySec > 20}
                    onClick={() => onMakeBanditDeal('immunity')}
                    className="min-h-[42px] w-full rounded-lg bg-orange-500 hover:bg-orange-400 disabled:opacity-40 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    {banditImmunitySec > 0
                      ? `Перемирие (${banditImmunitySec}с)`
                      : 'Заплатить крыше · 14 000 ₴'}
                  </button>
                </div>

                <div className="p-4 rounded-xl bg-slate-900/90 border border-orange-500/40 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-orange-300">Перехват конкурента братками</div>
                    <p className="mt-1 text-xs text-slate-400">
                      Братки подрезают и жёстко тормозят лидера гонки соперников, отдавая вам 1-е место.
                    </p>
                  </div>
                  <button
                    disabled={!hasActiveRace || money < 22000}
                    onClick={() => onMakeBanditDeal('sabotage_rival')}
                    className="min-h-[42px] w-full rounded-lg bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    {!hasActiveRace ? 'Только во время гонки за груз' : 'Заказать перехват · 22 000 ₴'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'bases' && !isOnboarding && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {cities.map((city) => {
                const owned = company.ownedBases.includes(city.id);
                const price = city.basePriceUah ?? 150000;
                const canAfford = money >= price;
                return (
                  <div
                    key={city.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                      owned
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-slate-900/90 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <Warehouse className="w-4 h-4 text-amber-400" />
                          <span>Автобаза г. {city.name}</span>
                        </h3>
                        {owned && <span className="text-xs font-bold text-emerald-400">В собственности</span>}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Даёт +25% к выплатам за рейсы в этот город (вам и вашим водителям).
                      </p>
                    </div>
                    <button
                      disabled={owned || !canAfford}
                      onClick={() => onBuyBase(city.id, price)}
                      className={`min-h-[44px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                        owned
                          ? 'bg-slate-800 text-emerald-400 cursor-default'
                          : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {owned ? 'База активна (+25% к фрахту)' : `Купить базу · ${price.toLocaleString('ru-RU')} ₴`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'leaderboard' && !isOnboarding && (() => {
            const aiEntries: LeaderboardEntry[] = AI_COMPETITOR_COMPANIES.map((ai) => ({
              companyName: ai.name,
              callsign: ai.callsign,
              moneyUah: 0,
              totalRevenue: ai.totalRevenue,
              totalDeliveries: ai.totalDeliveries,
              ownedBasesCount: ai.ownedBasesCount,
              truckName: TRUCK_CATALOG[ai.truckModel].name,
              isAi: true,
              updatedAt: Date.now(),
            }));
            const merged = [...leaderboard, ...aiEntries].sort(
              (a, b) => b.totalRevenue + b.moneyUah - (a.totalRevenue + a.moneyUah)
            );
            return (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Рейтинг компаний и конкурентов</span>
                  </div>
                  <button
                    onClick={loadLeaderboard}
                    className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingLb ? 'animate-spin' : ''}`} />
                    <span>Обновить</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {merged.map((entry, idx) => {
                    const isMe = entry.companyName.toLowerCase() === company.name.toLowerCase();
                    return (
                      <div
                        key={entry.companyName}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                          isMe
                            ? 'bg-amber-500/15 border-amber-400/60'
                            : 'bg-slate-900/90 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-7 h-7 rounded-lg bg-slate-800 font-mono-num text-xs font-bold text-amber-400 flex items-center justify-center shrink-0">
                            #{idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-white truncate">
                              {entry.companyName}{' '}
                              {isMe ? '(Вы)' : entry.isAi ? '· [ТК Трассы]' : ''}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              {entry.callsign} · {entry.truckName} · Баз: {entry.ownedBasesCount} · Рейсов: {entry.totalDeliveries}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono-num text-sm font-bold text-emerald-400">
                            {(entry.totalRevenue + entry.moneyUah).toLocaleString('ru-RU')} ₴
                          </div>
                          <div className="text-[11px] text-slate-500">Общий оборот</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {(tab === 'settings' || isOnboarding) && (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Название транспортной компании
                </label>
                <input
                  type="text"
                  maxLength={28}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Например: ДніпроТранс"
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Эмблема компании
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {EMBLEMS.map(({ id, label, Icon }) => (
                    <button
                      type="button"
                      key={id}
                      onClick={() => setEmblemId(id)}
                      className={`min-h-[54px] p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs transition-colors cursor-pointer ${
                        emblemId === id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Фирменный цвет автопарка
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                  {COMPANY_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c.primary}
                      onClick={() => {
                        setPrimaryColor(c.primary);
                        setAccentColor(c.accent);
                      }}
                      className={`min-h-[48px] p-2 rounded-xl border flex items-center gap-2 text-xs font-medium transition-colors cursor-pointer ${
                        primaryColor === c.primary
                          ? 'border-white bg-slate-800 text-white'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-md shrink-0 border border-white/20"
                        style={{ backgroundColor: c.primary }}
                      />
                      <span className="truncate">{c.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
              >
                {isOnboarding ? 'Создать компанию и выехать в рейс' : 'Сохранить бренд компании'}
              </button>

              {!isOnboarding && onResetGame && (
                <button
                  type="button"
                  onClick={onResetGame}
                  className="w-full h-10 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Начать карьеру заново (без сохранения)
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
