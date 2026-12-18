import React, { useMemo } from 'react';
import { Package, Timer, Trophy, Truck, X } from 'lucide-react';
import { CargoContract, VehicleClass, WorldLocation } from '../types/game';
import {
  generateCargoForCity,
  generateCupStageCargo,
  WORLD_LOCATIONS,
} from '../world/worldData';

interface CargoMarketModalProps {
  isOpen: boolean;
  city: WorldLocation | null;
  ownedBases: string[];
  diamondCupWins: number;
  vehicleClass: VehicleClass;
  activeCargo: CargoContract | null;
  onAcceptCargo: (cargo: CargoContract) => void;
  onCancelCargo: () => void;
  onClose: () => void;
}

export const CargoMarketModal: React.FC<CargoMarketModalProps> = ({
  isOpen,
  city,
  ownedBases,
  diamondCupWins,
  vehicleClass,
  activeCargo,
  onAcceptCargo,
  onCancelCargo,
  onClose,
}) => {
  const contracts = useMemo(() => {
    if (!city) return [];
    return generateCargoForCity(city.id, ownedBases, vehicleClass);
  }, [city, ownedBases, vehicleClass]);

  const cupCargo = useMemo(() => {
    if (!city || diamondCupWins >= 3 || vehicleClass === 'car') return null;
    return generateCupStageCargo(city.id, diamondCupWins);
  }, [city, diamondCupWins, vehicleClass]);

  if (!isOpen || !city) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#101620] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
              <Package className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                {vehicleClass === 'car'
                  ? `Курьерская биржа · г. ${city.name}`
                  : `База грузов · г. ${city.name}`}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {vehicleClass === 'car'
                  ? 'Вы на легковом авто — доступны быстрые курьерские пакеты'
                  : ownedBases.includes(city.id)
                  ? 'Ваша автобаза активна (+25% к фрахту) · Док-зона +35%'
                  : city.description}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-3.5">
          {activeCargo && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-amber-400">ТЕКУЩИЙ КОНТРАКТ В ПРИЦЕПЕ</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {activeCargo.cargoName} → г.{' '}
                  {WORLD_LOCATIONS.find((l) => l.id === activeCargo.toCityId)?.name}
                </div>
              </div>
              <button
                onClick={onCancelCargo}
                className="min-h-[42px] px-4 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                Сбросить груз
              </button>
            </div>
          )}

          {cupCargo && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-sky-950/80 to-indigo-950/80 border border-sky-400/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>ЧЕМПИОНАТ «КУБОК УКРАИНЫ» · ЭТАП {diamondCupWins + 1} / 3</span>
                </div>
                <div className="text-base font-bold text-white">
                  {cupCargo.cargoName} → г.{' '}
                  {WORLD_LOCATIONS.find((l) => l.id === cupCargo.toCityId)?.name}
                </div>
                <div className="text-xs font-mono-num text-emerald-400 font-bold">
                  Фрахт {cupCargo.reward.toLocaleString('ru-RU')} ₴ + бонус{' '}
                  {cupCargo.bonusReward.toLocaleString('ru-RU')} ₴ (за 3 этапа: кубок +150 000 ₴!)
                </div>
              </div>
              <button
                disabled={!!activeCargo}
                onClick={() => onAcceptCargo(cupCargo)}
                className="min-h-[44px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                <span>На старт этапа</span>
              </button>
            </div>
          )}

          {contracts.map((c) => {
            const dest = WORLD_LOCATIONS.find((l) => l.id === c.toCityId);
            return (
              <div
                key={c.id}
                className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-bold text-white">{c.cargoName}</span>
                    <span className="text-xs font-mono-num text-slate-400">· {c.weightTons} т</span>
                  </div>
                  <div className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
                    <span>Назначение: г. {dest?.name}</span>
                    <span>·</span>
                    <span className="font-mono-num">Дистанция: {c.distanceMeters} м</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono-num pt-1">
                    <span className="text-emerald-400 font-bold">
                      Фрахт: {c.reward.toLocaleString('ru-RU')} ₴
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-amber-400 flex items-center gap-1">
                      <Timer className="w-3.5 h-3.5" />
                      Бонус +{c.bonusReward.toLocaleString('ru-RU')} ₴ ({c.bonusTimeLimitSec}с)
                    </span>
                  </div>
                </div>

                <button
                  disabled={!!activeCargo}
                  onClick={() => onAcceptCargo(c)}
                  className={`min-h-[46px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer ${
                    activeCargo
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                  <span>{c.isCarExpress ? 'Взять посылку' : 'Прицепить и ехать'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
