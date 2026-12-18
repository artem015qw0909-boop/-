import React, { useMemo, useState } from 'react';
import { Check, Droplets, Fuel, Sparkles, X } from 'lucide-react';
import { WorldLocation } from '../types/game';

interface GasStationModalProps {
  isOpen: boolean;
  station: WorldLocation | null;
  fuel: number;
  maxFuel: number;
  moneyUah: number;
  hasBaseDiscount: boolean;
  isCar: boolean;
  onRefuel: (liters: number, costUah: number, isPremiumGrade: boolean) => void;
  onClose: () => void;
}

export const GasStationModal: React.FC<GasStationModalProps> = ({
  isOpen,
  station,
  fuel,
  maxFuel,
  moneyUah,
  hasBaseDiscount,
  isCar,
  onRefuel,
  onClose,
}) => {
  const missing = Math.max(0, Math.round(maxFuel - fuel));
  const [liters, setLiters] = useState<number>(Math.max(10, missing));
  const [grade, setGrade] = useState<'standard' | 'euro'>('standard');

  const safeLiters = Math.min(missing, Math.max(0, liters));
  const basePrice = hasBaseDiscount ? 32 : 48;
  const pricePerLiter = grade === 'euro' ? basePrice + 10 : basePrice;
  const totalCost = Math.round(safeLiters * pricePerLiter);

  const quickPresets = useMemo(
    () =>
      [25, 50, 100, missing]
        .filter((v, i, arr) => v > 0 && arr.indexOf(v) === i)
        .slice(0, 4),
    [missing]
  );

  if (!isOpen || !station) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="w-full max-w-lg rounded-2xl bg-[#101620] border border-rose-500/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-[#0d121a]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
              <Fuel className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                {station.name}
              </h2>
              <p className="text-xs text-slate-400 font-mono-num truncate">
                В баке: {fuel} / {maxFuel} л · Баланс: {moneyUah.toLocaleString('ru-RU')} ₴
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

        <div className="p-5 space-y-5">
          {missing < 2 ? (
            <div className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 text-center space-y-2">
              <div className="text-base font-bold text-emerald-300">Топливный бак полон!</div>
              <p className="text-xs text-slate-300">Счастливого пути без пробок и гвоздя!</p>
            </div>
          ) : (
            <>
              {/* Fuel Grade Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setGrade('standard')}
                  className={`p-3.5 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${
                    grade === 'standard'
                      ? 'bg-amber-500/15 border-amber-400'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span className="flex items-center gap-1.5">
                      <Droplets className="w-4 h-4 text-amber-400" />
                      {isCar ? 'Бензин А-95' : 'Дизель Стандарт'}
                    </span>
                    <span className="font-mono-num text-amber-300">{basePrice} ₴/л</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {hasBaseDiscount
                      ? 'Корпоративная скидка автобаз активна'
                      : 'Надёжное топливо для ежедневных рейсов'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setGrade('euro')}
                  className={`p-3.5 rounded-xl border text-left space-y-1 cursor-pointer transition-colors ${
                    grade === 'euro'
                      ? 'bg-emerald-500/15 border-emerald-400'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      {isCar ? 'А-98 + Присадка' : 'Евро-Дизель + Присадка'}
                    </span>
                    <span className="font-mono-num text-emerald-300">{basePrice + 10} ₴/л</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    +10% мощности тяги на подъёмах и -12% расхода (3 мин)
                  </p>
                </button>
              </div>

              {/* Liters Slider + Presets */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold">Объём дозаправки</span>
                  <span className="font-mono-num text-base font-bold text-white">
                    {safeLiters} л
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={missing}
                  value={safeLiters}
                  onChange={(e) => setLiters(Number(e.target.value))}
                  className="w-full accent-rose-500 cursor-pointer"
                />
                <div className="flex flex-wrap gap-2">
                  {quickPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setLiters(preset)}
                      className={`min-h-[36px] px-3 rounded-lg text-xs font-mono-num font-bold border cursor-pointer ${
                        safeLiters === preset
                          ? 'bg-rose-500 text-white border-rose-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {preset === missing ? `До полного (${missing} л)` : `+${preset} л`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Receipt Summary */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">К оплате по чеку</div>
                  <div className="font-mono-num text-2xl font-bold text-amber-400">
                    {totalCost.toLocaleString('ru-RU')} ₴
                  </div>
                </div>
                <button
                  disabled={safeLiters <= 0 || moneyUah < totalCost}
                  onClick={() => {
                    onRefuel(safeLiters, totalCost, grade === 'euro');
                    onClose();
                  }}
                  className="min-h-[48px] px-6 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Заправить</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
