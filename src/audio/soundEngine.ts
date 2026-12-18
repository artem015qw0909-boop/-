import { PlayerSettings } from '../types/game';

const FEMALE_VOICE_RE =
  /irina|svetlana|milena|elena|anna|katya|tatyana|natalia|yulia|olga|maria|oksana|lesya|kateryna|female|woman|жен/i;
const MALE_VOICE_RE =
  /pavel|dmitry|maxim|yuri|aleksandr|alexander|andrey|oleg|ostap|taras|mykola|sergey|ivan|male|муж/i;

export function triggerHaptic(pattern: number | number[], enabled = true) {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // ignore unsupported browsers
  }
}

class TruckSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private oscPrimary: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private muted = false;
  private cbVoiceEnabled = true;
  private initialized = false;
  private lastSignalTime = 0;

  private engineVol = 0.8;
  private sfxVol = 0.85;
  private radioVol = 0.9;

  public init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.26;
      this.masterGain.connect(this.ctx.destination);

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 180;
      this.filter.Q.value = 2.0;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.35 * this.engineVol;

      this.oscPrimary = this.ctx.createOscillator();
      this.oscPrimary.type = 'sawtooth';
      this.oscPrimary.frequency.value = 42;

      this.oscSub = this.ctx.createOscillator();
      this.oscSub.type = 'triangle';
      this.oscSub.frequency.value = 21;

      this.oscPrimary.connect(this.filter);
      this.oscSub.connect(this.filter);
      this.filter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.oscPrimary.start();
      this.oscSub.start();
      this.initialized = true;
    } catch {
      // Audio context blocked until user interaction
    }
  }

  public applySettings(settings: PlayerSettings) {
    this.engineVol = settings.engineVolume;
    this.sfxVol = settings.sfxVolume;
    this.radioVol = settings.radioVolume;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : 0.26, this.ctx.currentTime, 0.05);
    }
    if (mute && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public setCbVoiceEnabled(enabled: boolean) {
    this.cbVoiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public playRadioSquelch(opening = true) {
    if (this.muted || !this.cbVoiceEnabled || this.radioVol <= 0.02) return;
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 0.09;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (opening ? 0.55 : 0.4);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = opening ? 1900 : 1200;
      bp.Q.value = 1.6;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18 * this.radioVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    } catch {
      // ignore
    }
  }

  private pickMaleSlavicVoice(voices: SpeechSynthesisVoice[], voiceIndex: number): SpeechSynthesisVoice | null {
    const slavic = voices.filter((v) => {
      const l = v.lang.toLowerCase();
      return l.startsWith('uk') || l.startsWith('ru');
    });
    const pool = slavic.length > 0 ? slavic : voices;
    if (pool.length === 0) return null;

    const explicitMale = pool.filter((v) => MALE_VOICE_RE.test(v.name) && !FEMALE_VOICE_RE.test(v.name));
    if (explicitMale.length > 0) {
      return explicitMale[voiceIndex % explicitMale.length];
    }

    const nonFemale = pool.filter((v) => !FEMALE_VOICE_RE.test(v.name));
    if (nonFemale.length > 0) {
      return nonFemale[voiceIndex % nonFemale.length];
    }

    return pool[voiceIndex % pool.length];
  }

  public speakCbSpeaker(
    speakerName: string,
    text: string,
    pitch = 0.8,
    rate = 1.0,
    voiceIndex = 0,
    queue = false
  ) {
    if (this.muted || !this.cbVoiceEnabled || this.radioVol <= 0.02) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (!queue) synth.cancel();

      const cleaned = `${speakerName}: ${text}`
        .replace(/₴/g, ' гривен')
        .replace(/\$/g, ' долларов')
        .replace(/км\/год|км\/ч/g, ' километров в час');

      const utter = new SpeechSynthesisUtterance(cleaned);
      const voices = synth.getVoices();
      const chosenVoice = this.pickMaleSlavicVoice(voices, voiceIndex);
      if (chosenVoice) {
        utter.voice = chosenVoice;
        utter.lang = chosenVoice.lang || 'ru-RU';
      } else {
        utter.lang = 'ru-RU';
      }

      // Strictly keep pitch deep male (0.72..0.88)
      utter.rate = Math.max(0.88, Math.min(1.12, rate));
      utter.pitch = Math.max(0.72, Math.min(0.88, pitch));
      utter.volume = Math.min(1, 0.92 * this.radioVol);

      utter.onstart = () => this.playRadioSquelch(true);
      utter.onend = () => this.playRadioSquelch(false);

      synth.speak(utter);
    } catch {
      // SpeechSynthesis unavailable
    }
  }

  public updateEngine(rpm: number, throttle: number, speedMs: number, braking: boolean) {
    if (!this.initialized || !this.ctx || !this.oscPrimary || !this.oscSub || !this.filter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const baseFreq = 26 + (rpm / 2600) * 62;
    this.oscPrimary.frequency.setTargetAtTime(baseFreq, now, 0.05);
    this.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);

    const cutoff = 135 + throttle * 310 + Math.abs(speedMs) * 7;
    this.filter.frequency.setTargetAtTime(Math.min(950, cutoff), now, 0.08);

    const vol = (0.28 + throttle * 0.34 + (braking ? 0.08 : 0)) * this.engineVol;
    this.engineGain.gain.setTargetAtTime(vol, now, 0.06);
  }

  public playHorn(pitchScale = 1.0) {
    if (this.muted || this.sfxVol <= 0.02) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.55 * this.sfxVol, now + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      g.connect(this.masterGain);

      const o1 = this.ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(175 * pitchScale, now);

      const o2 = this.ctx.createOscillator();
      o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(220 * pitchScale, now);

      o1.connect(g);
      o2.connect(g);
      o1.start(now);
      o2.start(now);
      o1.stop(now + 0.74);
      o2.stop(now + 0.74);
    } catch {
      // ignore
    }
  }

  public playCouplingClank() {
    if (this.muted || this.sfxVol <= 0.02) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      // Metallic fifth-wheel clank
      const o = this.ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(190, now);
      o.frequency.exponentialRampToValueAtTime(68, now + 0.16);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.55 * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.22);

      // Pneumatic brake line hiss
      const dur = 0.28;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.45));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      const hg = this.ctx.createGain();
      hg.gain.setValueAtTime(0.24 * this.sfxVol, now + 0.1);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.1 + dur);
      noise.connect(hp);
      hp.connect(hg);
      hg.connect(this.masterGain);
      noise.start(now + 0.1);
    } catch {
      // ignore
    }
  }

  public playSirenPulse() {
    if (this.muted || this.sfxVol <= 0.02) return;
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.28 * this.sfxVol, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      g.connect(this.masterGain);

      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.linearRampToValueAtTime(980, now + 0.35);
      osc.frequency.linearRampToValueAtTime(640, now + 0.72);

      osc.connect(g);
      osc.start(now);
      osc.stop(now + 0.75);
    } catch {
      // ignore
    }
  }

  public playTurnSignalTick(high = true) {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (now - this.lastSignalTime < 0.08) return;
    this.lastSignalTime = now;
    try {
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.16 * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      g.connect(this.masterGain);

      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(high ? 920 : 680, now);
      osc.connect(g);
      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // ignore
    }
  }

  public playTirePop() {
    if (this.muted || this.sfxVol <= 0.02) return;
    this.init();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.35);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'highpass';
      lp.frequency.value = 380;

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.68 * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start(now);
    } catch {
      // ignore
    }
  }

  public playCollisionCrash(intensity = 0.8) {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 0.32;
      const bufferSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(480, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(Math.min(0.65, intensity * 0.55) * this.sfxVol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public playThunder() {
    if (this.muted || this.sfxVol <= 0.02 || !this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const dur = 2.2;
      const bufferSize = Math.floor(this.ctx.sampleRate * dur);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.48));
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(140, now);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, now);
      g.gain.linearRampToValueAtTime(0.45 * this.sfxVol, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);

      noise.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      noise.start(now);
    } catch {
      // ignore
    }
  }

  public dispose() {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      this.oscPrimary?.stop();
      this.oscSub?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.initialized = false;
  }
}

export const soundEngine = new TruckSoundEngine();
