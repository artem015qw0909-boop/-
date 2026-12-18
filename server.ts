import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface NetworkPlayerState {
  id: string;
  roomId: string;
  playerName: string;
  companyName: string;
  truckModel: string;
  cabColor: string;
  companyColor: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hasTrailer: boolean;
  trailerX: number;
  trailerZ: number;
  trailerYaw: number;
  speedKmh: number;
  headlightsOn: boolean;
  updatedAt: number;
}

interface RoomClient {
  ws: WebSocket;
  player: NetworkPlayerState;
}

interface RoomRaceState {
  raceId: string;
  roomId: string;
  status: 'waiting' | 'active' | 'finished';
  fromCityId: string;
  toCityId: string;
  stakeUah: number;
  potUah: number;
  participants: Array<{ id: string; name: string; companyName: string }>;
  winnerId: string | null;
  winnerName: string | null;
  startedAt: number;
}

interface LeaderboardRecord {
  companyName: string;
  callsign: string;
  moneyUah: number;
  totalRevenue: number;
  totalDeliveries: number;
  ownedBasesCount: number;
  truckName: string;
  updatedAt: number;
}

const VALID_MODELS = new Set([
  'zil_5423',
  'kamaz_54115',
  'maz_6422',
  'kraz_255',
  'kraz_6443',
  'kamaz_5490',
  'daf_xf',
  'man_tgx',
  'volvo_fh',
  'actros_mp4',
  'scania_r730',
  'scania_s770',
  'peterbilt_379',
  'freightliner_coronado',
  'kenworth_w900l',
  'car_lada_sport',
  'car_volga_v8',
  'car_bmw_m5',
  'car_gelandewagen',
]);

interface RoomConvoyState {
  convoyId: string;
  leaderId: string;
  leaderName: string;
  targetCityId: string;
  bonusPercent: number;
  members: Array<{ id: string; name: string; truckName: string }>;
}

const VALID_CITY_IDS = new Set([
  'city_kyiv',
  'city_lviv',
  'city_bukovel',
  'city_odesa',
  'city_dnipro',
  'city_poltava',
  'city_kharkiv',
]);

function sanitizeStr(val: unknown, maxLen: number, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().replace(/[<>]/g, '').slice(0, maxLen);
  return trimmed || fallback;
}

function sanitizeColor(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val)) return val;
  return fallback;
}

function finiteNum(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const rooms = new Map<string, Map<string, RoomClient>>();
  const roomRaces = new Map<string, RoomRaceState>();
  const roomConvoys = new Map<string, RoomConvoyState>();
  const leaderboard = new Map<string, LeaderboardRecord>();

  const broadcastToRoom = (roomId: string, payload: unknown, excludeId?: string) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const raw = JSON.stringify(payload);
    for (const [pid, client] of room.entries()) {
      if (pid === excludeId) continue;
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(raw);
      }
    }
  };

  const leaveConvoy = (roomId: string, pid: string) => {
    const convoy = roomConvoys.get(roomId);
    if (!convoy) return;
    convoy.members = convoy.members.filter((m) => m.id !== pid);
    if (convoy.members.length === 0) {
      roomConvoys.delete(roomId);
      broadcastToRoom(roomId, { type: 'convoy:update', convoy: null });
    } else {
      if (convoy.leaderId === pid) {
        convoy.leaderId = convoy.members[0].id;
        convoy.leaderName = convoy.members[0].name;
      }
      broadcastToRoom(roomId, { type: 'convoy:update', convoy });
    }
  };

  wss.on('connection', (ws) => {
    const playerId = crypto.randomUUID();
    let currentRoomId: string | null = null;

    ws.on('message', (data) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;

      if (type === 'join') {
        const roomId = sanitizeStr(msg.roomId, 24, 'TRASSA-1').toUpperCase();

        if (currentRoomId && rooms.has(currentRoomId)) {
          const oldRoom = rooms.get(currentRoomId)!;
          oldRoom.delete(playerId);
          leaveConvoy(currentRoomId, playerId);
          broadcastToRoom(currentRoomId, { type: 'player:left', id: playerId });
          if (oldRoom.size === 0) {
            rooms.delete(currentRoomId);
            roomRaces.delete(currentRoomId);
            roomConvoys.delete(currentRoomId);
          }
        }

        if (!rooms.has(roomId)) {
          rooms.set(roomId, new Map());
        }
        const room = rooms.get(roomId)!;
        if (room.size >= 32) {
          ws.send(JSON.stringify({ type: 'error', message: 'Комната переполнена (макс. 32 игрока)' }));
          return;
        }

        currentRoomId = roomId;
        const modelRaw =
          typeof msg.truckModel === 'string' && VALID_MODELS.has(msg.truckModel)
            ? msg.truckModel
            : 'zil_5423';

        const playerState: NetworkPlayerState = {
          id: playerId,
          roomId,
          playerName: sanitizeStr(msg.playerName, 20, 'Водитель'),
          companyName: sanitizeStr(msg.companyName, 24, 'Частник'),
          truckModel: modelRaw,
          cabColor: sanitizeColor(msg.cabColor, '#2563eb'),
          companyColor: sanitizeColor(msg.companyColor, '#f59e0b'),
          x: finiteNum(msg.x, 0),
          y: finiteNum(msg.y, 0.2),
          z: finiteNum(msg.z, 540),
          yaw: finiteNum(msg.yaw, Math.PI),
          hasTrailer: Boolean(msg.hasTrailer),
          trailerX: finiteNum(msg.trailerX, 0),
          trailerZ: finiteNum(msg.trailerZ, 546),
          trailerYaw: finiteNum(msg.trailerYaw, Math.PI),
          speedKmh: finiteNum(msg.speedKmh, 0),
          headlightsOn: Boolean(msg.headlightsOn),
          updatedAt: Date.now(),
        };

        room.set(playerId, { ws, player: playerState });

        const existingPlayers = Array.from(room.values())
          .filter((c) => c.player.id !== playerId)
          .map((c) => c.player);

        ws.send(
          JSON.stringify({
            type: 'welcome',
            playerId,
            roomId,
            players: existingPlayers,
            race: roomRaces.get(roomId) ?? null,
            convoy: roomConvoys.get(roomId) ?? null,
          })
        );

        broadcastToRoom(roomId, { type: 'player:joined', player: playerState }, playerId);
      } else if (type === 'state' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;

        const p = client.player;
        if (typeof msg.truckModel === 'string' && VALID_MODELS.has(msg.truckModel)) {
          p.truckModel = msg.truckModel;
        }
        p.playerName = sanitizeStr(msg.playerName, 20, p.playerName);
        p.companyName = sanitizeStr(msg.companyName, 24, p.companyName);
        p.cabColor = sanitizeColor(msg.cabColor, p.cabColor);
        p.companyColor = sanitizeColor(msg.companyColor, p.companyColor);
        p.x = finiteNum(msg.x, p.x);
        p.y = finiteNum(msg.y, p.y);
        p.z = finiteNum(msg.z, p.z);
        p.yaw = finiteNum(msg.yaw, p.yaw);
        p.hasTrailer = Boolean(msg.hasTrailer);
        p.trailerX = finiteNum(msg.trailerX, p.trailerX);
        p.trailerZ = finiteNum(msg.trailerZ, p.trailerZ);
        p.trailerYaw = finiteNum(msg.trailerYaw, p.trailerYaw);
        p.speedKmh = finiteNum(msg.speedKmh, 0);
        p.headlightsOn = Boolean(msg.headlightsOn);
        p.updatedAt = Date.now();

        broadcastToRoom(currentRoomId, { type: 'player:state', player: p }, playerId);
      } else if (type === 'chat' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;
        const text = sanitizeStr(msg.text, 140, '');
        if (!text) return;

        broadcastToRoom(currentRoomId, {
          type: 'chat:message',
          id: crypto.randomUUID(),
          senderId: playerId,
          senderName: client.player.playerName,
          companyName: client.player.companyName,
          text,
          timestamp: Date.now(),
        });
      } else if (type === 'horn' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;
        broadcastToRoom(
          currentRoomId,
          {
            type: 'horn:honk',
            id: playerId,
            x: client.player.x,
            z: client.player.z,
          },
          playerId
        );
      } else if (type === 'convoy:create' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;
        const targetCityId =
          typeof msg.targetCityId === 'string' && VALID_CITY_IDS.has(msg.targetCityId)
            ? msg.targetCityId
            : 'city_almazny';
        const truckName = sanitizeStr(msg.truckName, 36, client.player.truckModel);
        const convoy: RoomConvoyState = {
          convoyId: crypto.randomUUID(),
          leaderId: playerId,
          leaderName: client.player.playerName,
          targetCityId,
          bonusPercent: 30,
          members: [{ id: playerId, name: client.player.playerName, truckName }],
        };
        roomConvoys.set(currentRoomId, convoy);
        broadcastToRoom(currentRoomId, { type: 'convoy:update', convoy });
      } else if (type === 'convoy:join' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        const convoy = roomConvoys.get(currentRoomId);
        if (!client || !convoy) return;
        const truckName = sanitizeStr(msg.truckName, 36, client.player.truckModel);
        if (!convoy.members.some((m) => m.id === playerId)) {
          convoy.members.push({ id: playerId, name: client.player.playerName, truckName });
          broadcastToRoom(currentRoomId, { type: 'convoy:update', convoy });
        }
      } else if (type === 'convoy:leave' && currentRoomId) {
        leaveConvoy(currentRoomId, playerId);
      } else if (type === 'race:create' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        if (!client) return;
        const fromCityId =
          typeof msg.fromCityId === 'string' && VALID_CITY_IDS.has(msg.fromCityId)
            ? msg.fromCityId
            : 'city_yuzhny';
        const toCityId =
          typeof msg.toCityId === 'string' && VALID_CITY_IDS.has(msg.toCityId) && msg.toCityId !== fromCityId
            ? msg.toCityId
            : 'city_almazny';
        const stakeUah = Math.max(5000, Math.min(100000, Math.round(finiteNum(msg.stakeUah, 15000))));

        const race: RoomRaceState = {
          raceId: crypto.randomUUID(),
          roomId: currentRoomId,
          status: 'active',
          fromCityId,
          toCityId,
          stakeUah,
          potUah: stakeUah * 2,
          participants: [
            {
              id: playerId,
              name: client.player.playerName,
              companyName: client.player.companyName,
            },
          ],
          winnerId: null,
          winnerName: null,
          startedAt: Date.now(),
        };
        roomRaces.set(currentRoomId, race);
        broadcastToRoom(currentRoomId, { type: 'race:update', race });
      } else if (type === 'race:join' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        const race = roomRaces.get(currentRoomId);
        if (!client || !race || race.status !== 'active') return;
        if (!race.participants.some((p) => p.id === playerId)) {
          race.participants.push({
            id: playerId,
            name: client.player.playerName,
            companyName: client.player.companyName,
          });
          race.potUah = Math.max(race.stakeUah * 2, race.stakeUah * race.participants.length);
          broadcastToRoom(currentRoomId, { type: 'race:update', race });
        }
      } else if (type === 'race:finish' && currentRoomId) {
        const room = rooms.get(currentRoomId);
        const client = room?.get(playerId);
        const race = roomRaces.get(currentRoomId);
        if (!client || !race || race.status !== 'active') return;
        if (!race.participants.some((p) => p.id === playerId)) return;

        race.status = 'finished';
        race.winnerId = playerId;
        race.winnerName = client.player.playerName;
        broadcastToRoom(currentRoomId, { type: 'race:update', race });
      } else if (type === 'race:clear' && currentRoomId) {
        roomRaces.delete(currentRoomId);
        broadcastToRoom(currentRoomId, { type: 'race:update', race: null });
      }
    });

    ws.on('close', () => {
      if (currentRoomId && rooms.has(currentRoomId)) {
        const room = rooms.get(currentRoomId)!;
        room.delete(playerId);
        leaveConvoy(currentRoomId, playerId);
        broadcastToRoom(currentRoomId, { type: 'player:left', id: playerId });
        if (room.size === 0) {
          rooms.delete(currentRoomId);
          roomRaces.delete(currentRoomId);
          roomConvoys.delete(currentRoomId);
        }
      }
    });
  });

  // REST API endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.entries()).map(([roomId, members]) => ({
      roomId,
      players: members.size,
    }));
    res.json({ rooms: list });
  });

  app.get('/api/leaderboard', (_req, res) => {
    const entries = Array.from(leaderboard.values())
      .sort((a, b) => b.totalRevenue + b.moneyUah - (a.totalRevenue + a.moneyUah))
      .slice(0, 25);
    res.json({ entries });
  });

  app.post('/api/leaderboard', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const companyName = sanitizeStr(body.companyName, 28, '');
    if (!companyName) {
      res.status(400).json({ error: 'companyName required' });
      return;
    }
    const entry: LeaderboardRecord = {
      companyName,
      callsign: sanitizeStr(body.callsign, 20, 'Водитель'),
      moneyUah: Math.max(0, Math.round(finiteNum(body.moneyUah, 0))),
      totalRevenue: Math.max(0, Math.round(finiteNum(body.totalRevenue, 0))),
      totalDeliveries: Math.max(0, Math.round(finiteNum(body.totalDeliveries, 0))),
      ownedBasesCount: Math.max(0, Math.round(finiteNum(body.ownedBasesCount, 0))),
      truckName: sanitizeStr(body.truckName, 36, 'ЗИЛ-5423'),
      updatedAt: Date.now(),
    };
    leaderboard.set(companyName.toLowerCase(), entry);
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
