import React from 'react';
import { Crown, DollarSign, ShieldAlert, Sparkles, Truck, Users, X } from 'lucide-react';
import { TruckModelId } from '../types/game';
import { TRUCK_CATALOG } from '../world/worldData';

interface DonateShopModalProps {
  isOpen: boolean;
  usdBalance: number;
  moneyUah: number;
  unlockedTrucks: TruckModelId[];
  radarDetectorOwned: boolean;
  onTopUpUsd: (amountUsd: number) => void;
  onBuyTitanTruck: () => void;
  onBuyRadar: () => void;
  onBuyUahPack: (costUsd: number, uahAmount: number) => void;
  onBuyVipDrivers: () => void;
  onClose: () => void;
}

export const DonateShopModal: React.FC<DonateShopModalProps> = ({
  isOpen,
  usdBalance,
  moneyUah,
  unlockedTrucks,
  radarDetectorOwned,
  onTopUpUsd,
  onBuyTitanTruck,
  onBuyRadar,
  onBuyUahPack,
  onBuyVipDrivers,
  onClose,
}) => {
  if (!isOpen) return null;

  const titan = TRUCK_CATALOG.kenworth_w900l;
  const hasTitan = unlockedTrucks.includes('kenworth_w900l');
  const titanPrice = titan.donatePriceUsd ?? 19.99;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#101620] border border-amber-500/40 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-[#0d121a]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
              <DollarSign className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                Донат-Магазин (USD $)
              </h2>
              <p className="text-xs text-slate-400 font-mono-num truncate">
                Ваш баланс: <span className="text-emerald-400 font-bold">${usdBalance.toFixed(2)}</span> · Капитал компании: {moneyUah.toLocaleString('ru-RU')} ₴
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

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* USD Wallet Top-Up Strip */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-white">Пополнение счёта в долларах ($)</div>
              <div className="text-xs text-slate-400">
                Демо-касса для тестирования покупок без реального списания карты
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {[5, 15, 25, 50].map((amt) => (
                <button
                  key={amt}
                  onClick={() => onTopUpUsd(amt)}
                  className="min-h-[42px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono-num text-xs font-bold cursor-pointer"
                >
                  +${amt}
                </button>
              ))}
            </div>
          </div>

          {/* Featured Top Donate Truck */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-900 border border-amber-400/60 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                <Crown className="w-4 h-4" />
                <span>ЭКСКЛЮЗИВНЫЙ ТОП-ТЯГАЧ</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-white">{titan.name}</h3>
              <p className="text-xs text-slate-300 max-w-xl">{titan.subtitle}</p>
              <div className="flex items-center gap-4 text-xs font-mono-num text-amber-300 pt-1">
                <span>{titan.baseHp} л.с.</span>
                <span>·</span>
                <span>Макс. {titan.maxSpeedKmh} км/ч</span>
                <span>·</span>
                <span>Бак {titan.tankBaseLiters} л</span>
                <span>·</span>
                <span>Золото-титан обвес</span>
              </div>
            </div>

            <button
              disabled={hasTitan || usdBalance < titanPrice}
              onClick={onBuyTitanTruck}
              className={`min-h-[52px] px-6 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer ${
                hasTitan
                  ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40 cursor-default'
                  : usdBalance >= titanPrice
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Truck className="w-5 h-5" />
              <span>{hasTitan ? 'Уже в гараже' : `Купить за $${titanPrice.toFixed(2)}`}</span>
            </button>
          </div>

          {/* Other USD Items */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* Radar Jammer */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <ShieldAlert className="w-4 h-4 text-sky-400" />
                  <span>Антирадар ДПС «Спектр»</span>
                </div>
                <p className="text-xs text-slate-400">
                  Блокирует все дорожные радары постов ДПС — никаких штрафов и погонь за превышение скорости.
                </p>
              </div>
              <button
                disabled={radarDetectorOwned || usdBalance < 2.99}
                onClick={onBuyRadar}
                className={`min-h-[44px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                  radarDetectorOwned
                    ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-500/40 cursor-default'
                    : usdBalance >= 2.99
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {radarDetectorOwned ? 'Установлен на тягач' : 'Купить за $2.99'}
              </button>
            </div>

            {/* VIP Drivers Pack */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Users className="w-4 h-4 text-amber-400" />
                  <span>Элитный экипаж (2 водителя)</span>
                </div>
                <p className="text-xs text-slate-400">
                  Мгновенно выпускает на трассы 2 элитных профи 5-го уровня без лицензии на тягачах Volvo FH16 и Peterbilt 379. Высокая ставка: <span className="text-amber-300 font-semibold">38% с рейса + 4 200 ₴/смена</span>.
                </p>
              </div>
              <button
                disabled={usdBalance < 7.99}
                onClick={onBuyVipDrivers}
                className={`min-h-[44px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                  usdBalance >= 7.99
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                Нанять за $7.99
              </button>
            </div>

            {/* Currency Pack 1 */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Кейс «Старт» · 75 000 ₴</span>
                </div>
                <p className="text-xs text-slate-400">
                  Пополнение игрового счёта компании в гривнах для тюнинга и найма.
                </p>
              </div>
              <button
                disabled={usdBalance < 1.99}
                onClick={() => onBuyUahPack(1.99, 75000)}
                className={`min-h-[44px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                  usdBalance >= 1.99
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                Обменять $1.99 → 75 000 ₴
              </button>
            </div>

            {/* Currency Pack 2 */}
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Сейф «Магнат» · 250 000 ₴</span>
                </div>
                <p className="text-xs text-slate-400">
                  Хватит на покупку собственной автобазы в городе или нового тягача.
                </p>
              </div>
              <button
                disabled={usdBalance < 4.99}
                onClick={() => onBuyUahPack(4.99, 250000)}
                className={`min-h-[44px] w-full rounded-lg text-xs font-bold cursor-pointer ${
                  usdBalance >= 4.99
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                Обменять $4.99 → 250 000 ₴
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
