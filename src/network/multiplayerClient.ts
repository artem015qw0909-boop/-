import { ConvoyState, OnlineRaceState } from '../types/game';

export interface RemotePlayer {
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

export interface OnlineChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  companyName: string;
  text: string;
  timestamp: number;
}

export interface MultiplayerEvents {
  onStatusChange: (
    status: 'disconnected' | 'connecting' | 'connected',
    roomId: string | null,
    selfId: string | null
  ) => void;
  onPlayersSync: (players: RemotePlayer[]) => void;
  onChatMessage: (msg: OnlineChatMessage) => void;
  onHornHonk: (x: number, z: number) => void;
  onRaceUpdate: (race: OnlineRaceState | null) => void;
  onConvoyUpdate: (convoy: ConvoyState | null) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private selfId: string | null = null;
  private remotePlayers = new Map<string, RemotePlayer>();
  private events: MultiplayerEvents | null = null;
  private roomId: string | null = null;
  private reconnectTimer: number | null = null;
  private lastJoinPayload: Record<string, unknown> | null = null;
  private intentionallyClosed = false;

  public setEvents(events: MultiplayerEvents) {
    this.events = events;
  }

  public getSelfId(): string | null {
    return this.selfId;
  }

  public connect(roomId: string, initialPayload: Record<string, unknown>) {
    this.intentionallyClosed = false;
    this.roomId = roomId.trim().toUpperCase() || 'TRASSA-1';
    this.lastJoinPayload = initialPayload;

    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    this.events?.onStatusChange('connecting', this.roomId, null);

    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          type: 'join',
          roomId: this.roomId,
          ...this.lastJoinPayload,
        })
      );
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
        if (msg.type === 'welcome') {
          this.selfId = (msg.playerId as string) ?? null;
          this.remotePlayers.clear();
          const list = (msg.players as RemotePlayer[]) ?? [];
          for (const p of list) {
            this.remotePlayers.set(p.id, p);
          }
          this.events?.onStatusChange('connected', (msg.roomId as string) ?? this.roomId, this.selfId);
          this.events?.onPlayersSync(Array.from(this.remotePlayers.values()));
          this.events?.onRaceUpdate((msg.race as OnlineRaceState | null) ?? null);
          this.events?.onConvoyUpdate((msg.convoy as ConvoyState | null) ?? null);
        } else if (msg.type === 'player:joined') {
          const p = msg.player as RemotePlayer;
          if (p && !this.remotePlayers.has(p.id)) {
            this.remotePlayers.set(p.id, p);
            this.events?.onPlayersSync(Array.from(this.remotePlayers.values()));
          }
        } else if (msg.type === 'player:state') {
          const p = msg.player as RemotePlayer;
          if (p) {
            this.remotePlayers.set(p.id, p);
          }
        } else if (msg.type === 'player:left') {
          const id = msg.id as string;
          if (this.remotePlayers.delete(id)) {
            this.events?.onPlayersSync(Array.from(this.remotePlayers.values()));
          }
        } else if (msg.type === 'chat:message') {
          this.events?.onChatMessage(msg as unknown as OnlineChatMessage);
        } else if (msg.type === 'horn:honk') {
          this.events?.onHornHonk(Number(msg.x ?? 0), Number(msg.z ?? 0));
        } else if (msg.type === 'race:update') {
          this.events?.onRaceUpdate((msg.race as OnlineRaceState | null) ?? null);
        } else if (msg.type === 'convoy:update') {
          this.events?.onConvoyUpdate((msg.convoy as ConvoyState | null) ?? null);
        }
      } catch {
        // ignore malformed packets
      }
    };

    ws.onclose = () => {
      this.selfId = null;
      this.remotePlayers.clear();
      this.events?.onPlayersSync([]);
      this.events?.onRaceUpdate(null);
      this.events?.onConvoyUpdate(null);
      this.events?.onStatusChange('disconnected', null, null);
      if (!this.intentionallyClosed && this.roomId && this.lastJoinPayload) {
        this.reconnectTimer = window.setTimeout(() => {
          if (!this.intentionallyClosed && this.roomId && this.lastJoinPayload) {
            this.connect(this.roomId, this.lastJoinPayload);
          }
        }, 3000);
      }
    };

    ws.onerror = () => {
      // handled in onclose
    };
  }

  public disconnect() {
    this.intentionallyClosed = true;
    this.roomId = null;
    this.selfId = null;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.remotePlayers.clear();
    this.events?.onPlayersSync([]);
    this.events?.onRaceUpdate(null);
    this.events?.onConvoyUpdate(null);
    this.events?.onStatusChange('disconnected', null, null);
  }

  public sendState(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'state', ...payload }));
    }
  }

  public sendChat(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'chat', text }));
    }
  }

  public sendHorn() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'horn' }));
    }
  }

  public createConvoy(targetCityId: string, truckName: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'convoy:create', targetCityId, truckName }));
    }
  }

  public joinConvoy(truckName: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'convoy:join', truckName }));
    }
  }

  public leaveConvoy() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'convoy:leave' }));
    }
  }

  public createRace(fromCityId: string, toCityId: string, stakeUah: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'race:create', fromCityId, toCityId, stakeUah }));
    }
  }

  public joinRace() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'race:join' }));
    }
  }

  public finishRace() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'race:finish' }));
    }
  }

  public clearRace() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'race:clear' }));
    }
  }

  public getRemotePlayers(): RemotePlayer[] {
    return Array.from(this.remotePlayers.values());
  }
}

export const multiplayerClient = new MultiplayerClient();
