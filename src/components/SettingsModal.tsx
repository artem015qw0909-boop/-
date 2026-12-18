import React from 'react';
import { Sliders, Volume2, X } from 'lucide-react';
import {
  CameraMode,
  GraphicsQuality,
  PlayerSettings,
  TransmissionMode,
} from '../types/game';

interface SettingsModalProps {
  isOpen: boolean;
  settings: PlayerSettings;
  graphicsQuality: GraphicsQuality;
  transmissionMode: TransmissionMode;
  cameraMode: CameraMode;
  onChangeSettings: (next: PlayerSettings) => void;
  onChangeGraphics: (q: GraphicsQuality) => void;
  onChangeTransmission: (t: TransmissionMode) => void;
  onChangeCamera: (c: CameraMode) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  graphicsQuality,
  transmissionMode,
  cameraMode,
  onChangeSettings,
  onChangeGraphics,
  onChangeTransmission,
  onChangeCamera,
  onClose,
}) => {
  if (!isOpen) return null;

  const update = (patch: Partial<PlayerSettings>) => {
    onChangeSettings({ ...settings, ...patch });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-[#101620] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800 bg-[#0d121a]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-white">Настройки звука и управления</h2>
              <p className="text-xs text-slate-400">Раздельные каналы громкости, графика и сенсорные педали</p>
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
          {/* Audio Channels */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3.5">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Volume2 className="w-4 h-4 text-amber-400" />
              <span>Звук и рация</span>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Громкость двигателя</span>
                <span className="font-mono-num text-amber-400">{Math.round(settings.engineVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.engineVolume}
                onChange={(e) => update({ engineVolume: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Спецэффекты (сигнал, ДПС, удары, прокол)</span>
                <span className="font-mono-num text-amber-400">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.sfxVolume}
                onChange={(e) => update({ sfxVolume: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Голос СВ-Рации (канал 15)</span>
                <span className="font-mono-num text-amber-400">{Math.round(settings.radioVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.radioVolume}
                onChange={(e) => update({ radioVolume: Number(e.target.value) })}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Mobile Controls & Sensitivity */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3.5">
            <div className="text-sm font-bold text-white">Управление и телефон</div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Размер сенсорных педалей и кнопок руля</span>
                <span className="font-mono-num text-sky-400">{Math.round(settings.pedalScale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={settings.pedalScale}
                onChange={(e) => update({ pedalScale: Number(e.target.value) })}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Чувствительность руля</span>
                <span className="font-mono-num text-sky-400">{settings.steerSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={settings.steerSensitivity}
                onChange={(e) => update({ steerSensitivity: Number(e.target.value) })}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Чувствительность гироскопа (наклон)</span>
                <span className="font-mono-num text-sky-400">{settings.gyroSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.8}
                step={0.1}
                value={settings.gyroSensitivity}
                onChange={(e) => update({ gyroSensitivity: Number(e.target.value) })}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => update({ hapticsEnabled: !settings.hapticsEnabled })}
              className={`w-full min-h-[40px] px-3 rounded-lg border text-xs font-bold flex items-center justify-between cursor-pointer ${
                settings.hapticsEnabled
                  ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
            >
              <span>Виброотклик при авариях, сцепке и проколах (Android)</span>
              <span>{settings.hapticsEnabled ? 'ВКЛ' : 'ВЫКЛ'}</span>
            </button>
          </div>

          {/* Quick Modes */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="text-sm font-bold text-white">Графика, КПП и камера</div>

            <div className="grid grid-cols-3 gap-2">
              {(['high', 'medium', 'low'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => onChangeGraphics(q)}
                  className={`min-h-[38px] rounded-lg text-xs font-bold border cursor-pointer ${
                    graphicsQuality === q
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  {q === 'high' ? 'Выс. (+зеркала)' : q === 'medium' ? 'Средняя' : 'Низкая (FPS)'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['auto', 'manual'] as TransmissionMode[]).map((t) => (
                <button
                  key={t}
                  onClick={() => onChangeTransmission(t)}
                  className={`min-h-[38px] rounded-lg text-xs font-bold border cursor-pointer ${
                    transmissionMode === t
                      ? 'bg-sky-500 text-slate-950 border-sky-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  {t === 'auto' ? 'АКПП (Автомат)' : 'МКПП (Механика)'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['cockpit', 'chase', 'orbit'] as CameraMode[]).map((c) => (
                <button
                  key={c}
                  onClick={() => onChangeCamera(c)}
                  className={`min-h-[38px] rounded-lg text-xs font-bold border cursor-pointer ${
                    cameraMode === c
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-950 text-slate-300 border-slate-800'
                  }`}
                >
                  {c === 'cockpit' ? 'Из кабины' : c === 'chase' ? '3-е лицо' : 'Свободная'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
