import React, { useEffect, useState } from 'react';
import { Flag, Globe, Send, Truck, Users, Wifi, WifiOff, X } from 'lucide-react';
import { OnlineChatMessage, RemotePlayer } from '../network/multiplayerClient';
import { ConvoyState, OnlineRaceState } from '../types/game';
import { WORLD_LOCATIONS } from '../world/worldData';

interface MultiplayerModalProps {
  isOpen: boolean;
  status: 'disconnected' | 'connecting' | 'connected';
  currentRoomId: string | null;
  selfId: string | null;
  callsign: string;
  moneyUah: number;
  remotePlayers: RemotePlayer[];
  chatMessages: OnlineChatMessage[];
  onlineRace: OnlineRaceState | null;
  convoy: ConvoyState | null;
  onChangeCallsign: (name: string) => void;
  onConnectRoom: (roomId: string) => void;
  onDisconnect: () => void;
  onSendChat: (text: string) => void;
  onCreateRace: (fromCityId: string, toCityId: string, stakeUah: number) => void;
  onJoinRace: () => void;
  onClearRace: () => void;
  onCreateConvoy: (targetCityId: string) => void;
  onJoinConvoy: () => void;
  onLeaveConvoy: () => void;
  onClose: () => void;
}

const PRESET_ROOMS = ['KYIV-M05', 'UA-CONVOY', 'ODESA-PORT'];

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  isOpen,
  status,
  currentRoomId,
  selfId,
  callsign,
  moneyUah,
  remotePlayers,
  chatMessages,
  onlineRace,
  convoy,
  onChangeCallsign,
  onConnectRoom,
  onDisconnect,
  onSendChat,
  onCreateRace,
  onJoinRace,
  onClearRace,
  onCreateConvoy,
  onJoinConvoy,
  onLeaveConvoy,
  onClose,
}) => {
  const cities = WORLD_LOCATIONS.filter((l) => l.type === 'city');
  const [roomInput, setRoomInput] = useState(currentRoomId || 'KYIV-M05');
  const [chatText, setChatText] = useState('');
  const [activeRooms, setActiveRooms] = useState<Array<{ roomId: string; players: number }>>([]);
  const [raceFrom, setRaceFrom] = useState(cities[0]?.id ?? 'city_kyiv');
  const [raceTo, setRaceTo] = useState(cities[3]?.id ?? 'city_odesa');
  const [raceStake, setRaceStake] = useState(15000);
  const [convoyDest, setConvoyDest] = useState(cities[3]?.id ?? 'city_odesa');

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/rooms')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.rooms)) setActiveRooms(data.rooms);
      })
      .catch(() => {});
  }, [isOpen, status]);

  if (!isOpen) return null;

  const isJoinedRace = !!(
    onlineRace &&
    selfId &&
    onlineRace.participants.some((p) => p.id === selfId)
  );

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendChat(chatText.trim());
    setChatText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#101620] border border-sky-500/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center shrink-0">
              <Globe className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-white truncate">
                Сетевая игра по сети (Онлайн-Конвой)
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {status === 'connected'
                  ? `Подключено к комнате ${currentRoomId} · Игроков онлайн: ${remotePlayers.length + 1}`
                  : status === 'connecting'
                  ? 'Подключение к серверу...'
                  : 'Войдите в комнату, чтобы видеть друзей на трассе в 3D и общаться по рации'}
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
          {/* Connection Panel */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Ваш позывной на трассе</label>
                <input
                  type="text"
                  maxLength={20}
                  value={callsign}
                  onChange={(e) => onChangeCallsign(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm"
                  placeholder="Дальнобой-77"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Код комнаты / Сервер</label>
                <input
                  type="text"
                  maxLength={24}
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                  className="w-full h-11 px-3 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono-num text-sm"
                  placeholder="TRASSA-1"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {PRESET_ROOMS.map((r) => {
                const activeCount = activeRooms.find((ar) => ar.roomId === r)?.players ?? 0;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoomInput(r)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-mono-num border cursor-pointer ${
                      roomInput === r
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {r} {activeCount > 0 ? `(${activeCount})` : ''}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-1">
              {status === 'connected' ? (
                <button
                  onClick={onDisconnect}
                  className="min-h-[44px] px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
                >
                  <WifiOff className="w-4 h-4" />
                  <span>Отключиться от сети</span>
                </button>
              ) : (
                <button
                  onClick={() => onConnectRoom(roomInput)}
                  className="min-h-[44px] px-5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer"
                >
                  <Wifi className="w-4 h-4" />
                  <span>Подключиться и ехать онлайн</span>
                </button>
              )}
            </div>
          </div>

          {/* Active Players & CB Radio Online Chat */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Users className="w-4 h-4 text-sky-400" />
                <span>Игроки в комнате ({remotePlayers.length + (status === 'connected' ? 1 : 0)})</span>
              </div>
              {status !== 'connected' ? (
                <p className="text-xs text-slate-400">
                  Подключитесь к комнате, чтобы увидеть других водителей в 3D мире.
                </p>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-amber-500/40 text-xs flex justify-between">
                    <span className="font-bold text-amber-400">{callsign} (Вы)</span>
                    <span className="text-slate-400">В сети</span>
                  </div>
                  {remotePlayers.map((rp) => (
                    <div
                      key={rp.id}
                      className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs flex justify-between items-center"
                    >
                      <div>
                        <div className="font-semibold text-white">{rp.playerName}</div>
                        <div className="text-slate-400">{rp.companyName}</div>
                      </div>
                      <span className="font-mono-num text-sky-400">{rp.speedKmh} км/ч</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between gap-3">
              <div className="text-sm font-bold text-white">СВ-Рация онлайн</div>
              <div className="flex-1 min-h-[120px] max-h-44 overflow-y-auto space-y-1.5 text-xs bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                {chatMessages.length === 0 ? (
                  <div className="text-slate-500">Сообщений в эфире пока нет...</div>
                ) : (
                  chatMessages.map((m) => (
                    <div key={m.id}>
                      <span className="font-bold text-sky-400">{m.senderName}: </span>
                      <span className="text-slate-200">{m.text}</span>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleChatSubmit} className="flex gap-2">
                <input
                  type="text"
                  maxLength={140}
                  disabled={status !== 'connected'}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Сказать в рацию..."
                  className="flex-1 h-10 px-3 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={status !== 'connected'}
                  className="min-w-[44px] h-10 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* Shared Online Convoy (+30% freight bonus) */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-emerald-500/40 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Truck className="w-4 h-4 text-emerald-400" />
                <span>Сетевой конвой колонной (+30% к оплате рейса)</span>
              </div>
              {convoy && (
                <span className="text-xs font-bold text-emerald-400">
                  Цель: г. {cities.find((c) => c.id === convoy.targetCityId)?.name}
                </span>
              )}
            </div>

            {status !== 'connected' ? (
              <p className="text-xs text-slate-400">
                Подключитесь к сетевой комнате, чтобы собрать конвой с друзьями и получать +30% за совместную доставку в целевой город.
              </p>
            ) : !convoy ? (
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
                <div className="flex-1">
                  <label className="block text-[11px] text-slate-400 mb-1">Целевой город колонны</label>
                  <select
                    value={convoyDest}
                    onChange={(e) => setConvoyDest(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        г. {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  onClick={() => onCreateConvoy(convoyDest)}
                  className="h-10 px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Создать конвой (+30%)
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="text-xs text-slate-300">
                  Участники колонны ({convoy.members.length}):{' '}
                  {convoy.members.map((m) => `${m.name} (${m.truckName})`).join(', ')}
                </div>
                <div className="flex items-center gap-2">
                  {convoy.members.some((m) => m.id === selfId) ? (
                    <button
                      onClick={onLeaveConvoy}
                      className="min-h-[36px] px-3.5 rounded-lg bg-rose-600/80 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Выйти из конвоя
                    </button>
                  ) : (
                    <button
                      onClick={onJoinConvoy}
                      className="min-h-[36px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      Вступить в конвой (+30% к грузу)
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* PvP Online Highway Races */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/40 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Flag className="w-4 h-4 text-cyan-400" />
                <span>Онлайн-гонка на трассе (PvP на ставку)</span>
              </div>
              <span className="font-mono-num text-xs text-amber-400 font-bold">
                Ваш баланс: {moneyUah.toLocaleString('ru-RU')} ₴
              </span>
            </div>

            {status !== 'connected' ? (
              <p className="text-xs text-slate-400">
                Подключитесь к сетевой комнате выше, чтобы запускать PvP-гонки и участвовать в заездах на гривны.
              </p>
            ) : !onlineRace ? (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Старт</label>
                  <select
                    value={raceFrom}
                    onChange={(e) => setRaceFrom(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        г. {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Финиш</label>
                  <select
                    value={raceTo}
                    onChange={(e) => setRaceTo(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        г. {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Ставка (₴)</label>
                  <select
                    value={raceStake}
                    onChange={(e) => setRaceStake(Number(e.target.value))}
                    className="w-full h-10 px-2.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white font-mono-num"
                  >
                    <option value={10000}>10 000 ₴</option>
                    <option value={15000}>15 000 ₴</option>
                    <option value={25000}>25 000 ₴</option>
                    <option value={50000}>50 000 ₴</option>
                  </select>
                </div>
                <button
                  disabled={raceFrom === raceTo || moneyUah < raceStake}
                  onClick={() => {
                    onCreateRace(raceFrom, raceTo, raceStake);
                    onClose();
                  }}
                  className="h-10 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Создать гонку
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="font-bold text-white">
                    Маршрут: г. {cities.find((c) => c.id === onlineRace.fromCityId)?.name} → г.{' '}
                    {cities.find((c) => c.id === onlineRace.toCityId)?.name}
                  </div>
                  <div className="font-mono-num text-amber-400 font-bold">
                    Призовой банк: {onlineRace.potUah.toLocaleString('ru-RU')} ₴
                  </div>
                </div>
                <div className="text-xs text-slate-400">
                  Участники ({onlineRace.participants.length}):{' '}
                  {onlineRace.participants.map((p) => p.name).join(', ')}
                </div>

                {onlineRace.status === 'active' ? (
                  isJoinedRace ? (
                    <div className="text-xs font-bold text-cyan-300">
                      Вы участвуете в заезде! Доберитесь первым до финишного города.
                    </div>
                  ) : (
                    <button
                      disabled={moneyUah < onlineRace.stakeUah}
                      onClick={() => {
                        onJoinRace();
                        onClose();
                      }}
                      className="min-h-[40px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Участвовать в гонке (Ставка {onlineRace.stakeUah.toLocaleString('ru-RU')} ₴)
                    </button>
                  )
                ) : (
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-xs font-bold text-emerald-400">
                      Победитель: {onlineRace.winnerName} · Выигрыш{' '}
                      {onlineRace.potUah.toLocaleString('ru-RU')} ₴
                    </span>
                    <button
                      onClick={onClearRace}
                      className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white cursor-pointer"
                    >
                      Сбросить гонку
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
