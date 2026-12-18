import React, { useState } from 'react';
import { Check, Wrench, X } from 'lucide-react';
import { LeaseState, TruckModelId, TruckTuning } from '../types/game';
import { TRUCK_CATALOG } from '../world/worldData';

interface GarageTuningModalProps {
  isOpen: boolean;
  money: number;
  ownedTruckModel: TruckModelId;
  unlockedTrucks: TruckModelId[];
  tuning: TruckTuning;
  damage: number;
  lease: LeaseState | null;
  onUpgradePart: (part: 'engineLevel' | 'gearboxLevel' | 'suspensionLevel' | 'tiresLevel' | 'tankLevel', cost: number, nextLevel: number) => void;
  onToggleVisual: (key: 'liveryEnabled' | 'bullbar' | 'lightbar' | 'chromeExhaust' | 'spoiler', cost: number) => void;
  onChangeCabColor: (color: string) => void;
  onBuyOrSelectTruck: (modelId: TruckModelId, cost: number) => void;
  onLeaseVehicle: (modelId: TruckModelId, downPayment: number, totalPrice: number) => void;
  onRepairTruck: (cost: number) => void;
  onOpenDonateShop: () => void;
  onClose: () => void;
}

const CAB_COLORS = [
  '#2563eb',
  '#d97706',
  '#dc2626',
  '#059669',
  '#0f172a',
  '#e2e8f0',
  '#7c3aed',
  '#be123c',
];

export const GarageTuningModal: React.FC<GarageTuningModalProps> = ({
  isOpen,
  money,
  ownedTruckModel,
  unlockedTrucks,
  tuning,
  damage,
  lease,
  onUpgradePart,
  onToggleVisual,
  onChangeCabColor,
  onBuyOrSelectTruck,
  onLeaseVehicle,
  onRepairTruck,
  onOpenDonateShop,
  onClose,
}) => {
  const [tab, setTab] = useState<'perf' | 'visual' | 'trucks'>('perf');
  const [classFilter, setClassFilter] = useState<'truck' | 'car'>('truck');

  if (!isOpen) return null;

  const spec = TRUCK_CATALOG[ownedTruckModel];
  const currentHp = Math.round(spec.baseHp * (1 + (tuning.engineLevel - 1) * 0.28));
  const currentMaxSpeed = Math.round(spec.maxSpeedKmh * (1 + (tuning.engineLevel - 1) * 0.08));
  const repairCost = Math.round(damage * 95);

  const perfUpgrades: Array<{
    key: 'engineLevel' | 'gearboxLevel' | 'suspensionLevel' | 'tiresLevel' | 'tankLevel';
    title: string;
    desc: string;
    maxLevel: number;
    levelNames: string[];
    costs: number[];
  }> = [
    {
      key: 'engineLevel',
      title: 'Двигатель и турбонаддув',
      desc: 'Увеличивает мощность (л.с.), тягу в гору и максимальную скорость',
      maxLevel: 4,
      levelNames: ['Сток', 'Форсированный', 'Турбо-V8', 'Прототип 700'],
      costs: [0, 8500, 18000, 34000],
    },
    {
      key: 'gearboxLevel',
      title: 'Коробка передач (КПП)',
      desc: 'Быстрый разгон с тяжёлым прицепом и оптимальные обороты',
      maxLevel: 3,
      levelNames: ['5-ступенчатая', '6-ступенчатая', '8-ст. Спортивная'],
      costs: [0, 6500, 14500],
    },
    {
      key: 'suspensionLevel',
      title: 'Тормоза и пневмоподвеска',
      desc: 'Уменьшает тормозной путь с грузом и крен кабины в поворотах',
      maxLevel: 3,
      levelNames: ['Стандарт', 'Усиленная пневмо', 'Гоночная пневмо'],
      costs: [0, 5500, 12000],
    },
    {
      key: 'tiresLevel',
      title: 'Шины и сцепление',
      desc: 'Уверенная управляемость на грунтовке, в поворотах и на бездорожье',
      maxLevel: 3,
      levelNames: ['Шоссейные', 'Вседорожные', 'Спорт-протектор'],
      costs: [0, 4800, 10500],
    },
    {
      key: 'tankLevel',
      title: 'Топливные баки',
      desc: 'Увеличивает запас хода между АЗС на длинных маршрутах',
      maxLevel: 3,
      levelNames: [`${spec.tankBaseLiters} л`, `${spec.tankBaseLiters + 200} л`, `${spec.tankBaseLiters + 400} л`],
      costs: [0, 3600, 7800],
    },
  ];

  const visualAddons: Array<{
    key: 'bullbar' | 'lightbar' | 'chromeExhaust' | 'spoiler' | 'liveryEnabled';
    title: string;
    desc: string;
    cost: number;
  }> = [
    {
      key: 'bullbar',
      title: 'Хромированный кенгурятник',
      desc: 'Силовой передний бампер, видимый на тягаче в 3D',
      cost: 3200,
    },
    {
      key: 'lightbar',
      title: 'Верхняя люстра прожекторов',
      desc: '4 мощных прожектора на крыше — усиливает свет фар ночью',
      cost: 4100,
    },
    {
      key: 'chromeExhaust',
      title: 'Двойной хром-выхлоп',
      desc: 'Вертикальные выхлопные трубы позади кабины',
      cost: 3500,
    },
    {
      key: 'spoiler',
      title: 'Аэродинамический спойлер',
      desc: 'Обтекатель на крыше кабины в цвет кузова',
      cost: 2900,
    },
    {
      key: 'liveryEnabled',
      title: 'Фирменная полоса компании',
      desc: 'Окраска бортов в фирменный цвет вашей компании',
      cost: 1500,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#101620] border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Wrench className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                СТО · Тюнинг и Автосалон
              </h2>
              <p className="text-xs text-slate-400 font-mono-num truncate">
                {spec.name} · {currentHp} л.с. · {currentMaxSpeed} км/ч · Баланс: {money.toLocaleString('ru-RU')} ₴
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {damage > 0 && (
              <button
                onClick={() => onRepairTruck(repairCost)}
                disabled={money < repairCost}
                className="min-h-[44px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
              >
                Ремонт ({damage}%) · {repairCost.toLocaleString('ru-RU')} ₴
              </button>
            )}
            <button
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-5 py-2.5 bg-[#0c1119] border-b border-slate-800 overflow-x-auto">
          <button
            onClick={() => setTab('perf')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'perf' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Агрегаты и физика
          </button>
          <button
            onClick={() => setTab('visual')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'visual' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Обвес и покраска
          </button>
          <button
            onClick={() => setTab('trucks')}
            className={`min-h-[40px] px-4 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'trucks' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Автосалон (Тягачи и Легковые)
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {tab === 'perf' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {perfUpgrades.map((u) => {
                const lvl = tuning[u.key];
                const isMax = lvl >= u.maxLevel;
                const nextCost = isMax ? 0 : u.costs[lvl];
                const canAfford = money >= nextCost;

                return (
                  <div
                    key={u.key}
                    className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">{u.title}</h3>
                        <span className="font-mono-num text-xs text-amber-400">
                          Ур. {lvl}/{u.maxLevel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{u.desc}</p>
                      <div className="mt-2.5 text-xs text-slate-200 font-medium">
                        Установлено: {u.levelNames[lvl - 1]}
                      </div>
                    </div>

                    <button
                      disabled={isMax || !canAfford}
                      onClick={() => onUpgradePart(u.key, nextCost, lvl + 1)}
                      className={`min-h-[44px] w-full rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        isMax
                          ? 'bg-slate-800 text-emerald-400 cursor-default'
                          : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isMax
                        ? 'Максимальный уровень'
                        : `Улучшить до «${u.levelNames[lvl]}» · ${nextCost.toLocaleString('ru-RU')} ₴`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'visual' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
                <div className="text-sm font-bold text-white mb-3">Покраска кабины (бесплатно)</div>
                <div className="flex flex-wrap gap-2.5">
                  {CAB_COLORS.map((hex) => (
                    <button
                      key={hex}
                      onClick={() => onChangeCabColor(hex)}
                      className={`w-11 h-11 rounded-xl border-2 transition-transform cursor-pointer ${
                        tuning.cabColor === hex ? 'border-white scale-105' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Цвет ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {visualAddons.map((addon) => {
                  const installed = tuning[addon.key];
                  const canAfford = money >= addon.cost;
                  return (
                    <div
                      key={addon.key}
                      className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <h3 className="text-sm font-bold text-white">{addon.title}</h3>
                        <p className="mt-1 text-xs text-slate-400">{addon.desc}</p>
                      </div>
                      <button
                        onClick={() => onToggleVisual(addon.key, installed ? 0 : addon.cost)}
                        disabled={!installed && !canAfford}
                        className={`min-h-[44px] w-full rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          installed
                            ? 'bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-emerald-500/30'
                            : canAfford
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {installed ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Установлено (нажмите, чтобы снять)</span>
                          </>
                        ) : (
                          <span>Установить · {addon.cost.toLocaleString('ru-RU')} ₴</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'trucks' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    onClick={() => setClassFilter('truck')}
                    className={`min-h-[38px] px-4 rounded-lg text-xs font-bold border cursor-pointer ${
                      classFilter === 'truck'
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    Тягачи ({(Object.keys(TRUCK_CATALOG) as TruckModelId[]).filter((id) => TRUCK_CATALOG[id].vehicleClass === 'truck').length} моделей)
                  </button>
                  <button
                    onClick={() => setClassFilter('car')}
                    className={`min-h-[38px] px-4 rounded-lg text-xs font-bold border cursor-pointer ${
                      classFilter === 'car'
                        ? 'bg-sky-500 text-slate-950 border-sky-400'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    Легковые авто ({(Object.keys(TRUCK_CATALOG) as TruckModelId[]).filter((id) => TRUCK_CATALOG[id].vehicleClass === 'car').length} модели)
                  </button>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-emerald-300 font-semibold">
                    В гараже: {unlockedTrucks.length} ед.
                  </span>
                </div>

                {lease && (
                  <div className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/50 text-xs font-mono-num text-amber-300">
                    Активный лизинг ({TRUCK_CATALOG[lease.modelId].name}): долг{' '}
                    {lease.remainingDebtUah.toLocaleString('ru-RU')} ₴
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {(Object.keys(TRUCK_CATALOG) as TruckModelId[])
                  .filter((id) => TRUCK_CATALOG[id].vehicleClass === classFilter)
                  .map((id) => {
                    const item = TRUCK_CATALOG[id];
                    const isUnlocked = unlockedTrucks.includes(id);
                    const isActive = ownedTruckModel === id;
                    const isDonateOnly = Boolean(item.donatePriceUsd && !isUnlocked);
                    const canAfford = money >= item.price;
                    const downPayment = Math.round(item.price * 0.25);
                    const canAffordLease = Boolean(item.canLease && !isUnlocked && !lease && money >= downPayment);

                    const bodyLabel =
                      item.cabStyle === 'longnose'
                        ? 'Капотный'
                        : item.cabStyle === 'cabover'
                        ? 'Бескапотный'
                        : item.cabStyle === 'suv'
                        ? 'Внедорожник'
                        : item.cabStyle === 'coupe'
                        ? 'Спорт-седан'
                        : 'Седан';

                    return (
                      <div
                        key={id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          isActive
                            ? 'bg-amber-500/10 border-amber-400'
                            : isDonateOnly
                            ? 'bg-amber-500/5 border-amber-500/40'
                            : 'bg-slate-900/90 border-slate-800'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-bold text-white">{item.name}</h3>
                            <span className="text-xs text-slate-400">{bodyLabel}</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">{item.subtitle}</p>
                          <div className="mt-3 flex items-center gap-3 text-xs font-mono-num text-slate-300">
                            <span>{item.baseHp} л.с.</span>
                            <span>·</span>
                            <span>{item.maxSpeedKmh} км/ч</span>
                            <span>·</span>
                            <span>Бак {item.tankBaseLiters} л</span>
                          </div>
                        </div>

                        {isDonateOnly ? (
                          <button
                            onClick={() => {
                              onClose();
                              onOpenDonateShop();
                            }}
                            className="min-h-[44px] w-full rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors cursor-pointer"
                          >
                            Донат-Магазин (${item.donatePriceUsd?.toFixed(2)})
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <button
                              disabled={isActive || (!isUnlocked && !canAfford)}
                              onClick={() => onBuyOrSelectTruck(id, isUnlocked ? 0 : item.price)}
                              className={`min-h-[44px] w-full rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                                  : isUnlocked
                                  ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                  : canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              {isActive
                                ? 'Выбран сейчас'
                                : isUnlocked
                                ? item.vehicleClass === 'car'
                                  ? 'Сесть за руль авто'
                                  : 'Пересесть на этот тягач'
                                : `Купить за ${item.price.toLocaleString('ru-RU')} ₴`}
                            </button>

                            {!isUnlocked && item.canLease && (
                              <button
                                disabled={!canAffordLease}
                                onClick={() => onLeaseVehicle(id, downPayment, item.price)}
                                className={`min-h-[38px] w-full rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                  canAffordLease
                                    ? 'bg-slate-800 hover:bg-slate-700 border-amber-500/50 text-amber-300'
                                    : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                                }`}
                              >
                                {lease
                                  ? 'Погасите текущий лизинг'
                                  : `Взять в лизинг (взнос 25%: ${downPayment.toLocaleString('ru-RU')} ₴)`}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
