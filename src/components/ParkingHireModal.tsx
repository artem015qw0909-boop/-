import React, { useMemo } from 'react';
import { Lock, MapPin, Moon, Skull, UserCheck, Users, X } from 'lucide-react';
import { CargoContract, DriverCandidate, WorldLocation } from '../types/game';
import { generateShadowCargo, TRUCK_CATALOG, WORLD_LOCATIONS } from '../world/worldData';

interface ParkingHireModalProps {
  isOpen: boolean;
  parkingLocation: WorldLocation | null;
  candidates: DriverCandidate[];
  hiredCandidateIds: string[];
  money: number;
  driverLicenseUnlocked: boolean;
  activeCargo: CargoContract | null;
  isNight: boolean;
  onHireDriver: (candidate: DriverCandidate) => void;
  onAcceptShadowCargo: (cargo: CargoContract) => void;
  onClose: () => void;
}

export const ParkingHireModal: React.FC<ParkingHireModalProps> = ({
  isOpen,
  parkingLocation,
  candidates,
  hiredCandidateIds,
  money,
  driverLicenseUnlocked,
  activeCargo,
  isNight,
  onHireDriver,
  onAcceptShadowCargo,
  onClose,
}) => {
  const shadowCargo = useMemo(() => {
    if (!parkingLocation) return null;
    return generateShadowCargo(parkingLocation);
  }, [parkingLocation]);

  if (!isOpen || !parkingLocation) return null;

  const localCandidates = candidates.filter(
    (c) => c.parkingId === parkingLocation.id && !hiredCandidateIds.includes(c.id)
  );
  const shadowDest = shadowCargo
    ? WORLD_LOCATIONS.find((l) => l.id === shadowCargo.toCityId)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#101620] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                {parkingLocation.name}
              </h2>
              <p className="text-xs text-slate-400 font-mono-num truncate">
                Биржа водителей на стоянке · Баланс: {money.toLocaleString('ru-RU')} ₴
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

        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {!driverLicenseUnlocked && (
            <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/50 flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-100 space-y-1">
                <div className="font-bold text-amber-300">
                  Требуется лицензия работодателя (найм заблокирован)
                </div>
                <p>
                  Придите ПЕРВЫМ в грузовом рейсе среди фур на своём тягаче, чтобы получить лицензию
                  перевозчика и открыть найм водителей на стоянках. (VIP-водителей в Донат-магазине $ можно нанимать сразу без лицензии.)
                </p>
              </div>
            </div>
          )}

          {localCandidates.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-900/80 border border-slate-800 text-center space-y-2">
              <MapPin className="w-8 h-8 text-sky-400 mx-auto" />
              <div className="text-base font-bold text-white">
                Все водители с этой стоянки уже приняты в вашу компанию
              </div>
              <p className="text-xs text-slate-400">
                Поезжайте на другие стоянки на карте («Житомир-М06», «Умань-М05», «Яремче (Карпати)», «Запоріжжя-Степ»), чтобы расширить штат.
              </p>
            </div>
          ) : (
            localCandidates.map((cand) => {
              const truck = TRUCK_CATALOG[cand.truckModel];
              const canHire = driverLicenseUnlocked && money >= cand.hireCost;
              return (
                <div
                  key={cand.id}
                  className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="text-base font-bold text-white">{cand.name}</span>
                      <span className="text-xs font-semibold text-amber-400">
                        Опыт: {'★'.repeat(cand.experience)}
                      </span>
                      <span className="text-xs text-slate-400">·</span>
                      <span className="text-xs text-slate-300">
                        Место #{cand.bayIndex + 1} на этой стоянке
                      </span>
                    </div>
                    <div className="text-xs text-sky-300 font-medium">
                      Тягач: {truck.name} · Забирает {cand.salaryPercent}% с рейса
                    </div>
                    <p className="text-xs text-slate-400 italic">«{cand.quote}»</p>
                  </div>

                  <button
                    disabled={!canHire}
                    onClick={() => onHireDriver(cand)}
                    className={`min-h-[46px] px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer ${
                      canHire
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {!driverLicenseUnlocked ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Нужна лицензия</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-4 h-4" />
                        <span>Нанять · {cand.hireCost.toLocaleString('ru-RU')} ₴</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}

          {/* Shadow Contraband Night Run */}
          {shadowCargo && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-[#1c1018] to-[#111827] border border-rose-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-400">
                  <Moon className="w-4 h-4" />
                  <span>ТЕНЕВОЙ РЕЙС · ОСОБЫЙ РИСК {isNight ? '(НОЧНОЙ ТАРИФ)' : ''}</span>
                </div>
                <div className="text-sm font-bold text-white">
                  {shadowCargo.cargoName} → г. {shadowDest?.name}
                </div>
                <div className="text-xs text-slate-300 font-mono-num">
                  Оплата {shadowCargo.reward.toLocaleString('ru-RU')} ₴ + бонус{' '}
                  {shadowCargo.bonusReward.toLocaleString('ru-RU')} ₴ · Возможна засада бандитов!
                </div>
              </div>
              <button
                disabled={!!activeCargo}
                onClick={() => onAcceptShadowCargo(shadowCargo)}
                className="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <Skull className="w-4 h-4" />
                <span>{activeCargo ? 'Прицеп занят' : 'Взять теневой груз'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
