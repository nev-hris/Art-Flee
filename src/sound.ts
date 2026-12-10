/* =====================================================================
   SOUND & MUSIC
   ---------------------------------------------------------------------
   All audio files live in public/assets/audio/. To swap a sound, drop in a
   new file with the same name, or change the path in the lists below.
   If a file is missing, the game plays a simple generated beep instead,
   so nothing ever breaks.
   ===================================================================== */
import { save } from './save';
import { asset } from './utils';

const AUDIO_DIR = asset('assets/audio/');

// Sound effects: name -> files (one is picked at random), a volume,
// optionally "start" to skip silence at the beginning of a file,
// and "length" to play only that many seconds of it
const SFX_FILES: Record<string, { files: string[]; vol: number; start?: number; length?: number }> = {
  click:      { files: ['sfx/click.mp3'], vol: 0.7 },
  step:       { files: ['sfx/step.mp3'], vol: 2.2, start: 0.15, length: 0.15 },   // just the one soft tap at 0.15 s (the file is quiet, so vol is above 1)
  scribble:   { files: ['sfx/scribble.mp3'], vol: 0.6 },       // loops while you draw
  pickup:     { files: ['sfx/keycard.mp3'], vol: 0.8 },        // keycard
  door:       { files: ['sfx/door.mp3'], vol: 0.7 },
  denied:     { files: ['sfx/locked.mp3'], vol: 0.8 },         // door without the keycard
  swapDone:   { files: ['sfx/swap-done.mp3'], vol: 0.9 },      // painting swapped
  checkpoint: { files: ['sfx/checkpoint.mp3'], vol: 0.7 },
  exitOpen:   { files: ['sfx/exit-open.mp3'], vol: 0.8 },
  bark:       { files: ['sfx/bark-1.mp3', 'sfx/bark-2.mp3'], vol: 0.6 },   // a dog spots you
  huh:        { files: ['sfx/huh.mp3'], vol: 0.6 },            // a dog lost you
  bonk:       { files: ['sfx/bonk.mp3'], vol: 0.9 },           // bumped by a roomba
  caught:     { files: ['sfx/caught.mp3'], vol: 0.8 },
  win:        { files: ['music/level_clear.mp3'], vol: 0.8 },  // level complete
};

// Music: looping themes and one-shot jingles
const MUSIC_FILES: Record<string, string> = {
  menu:    'music/menu_theme.mp3',
  level:   'music/level_theme.mp3',     // plays a little faster while a dog chases you
  victory: 'music/victory_jingle.mp3',  // the newspaper ending
};
const CHASE_SPEED = 1.12;               // how much faster the level theme plays during a chase

// What Sound.play() gives back, so a looping sound can be stopped later
export interface SoundHandle { src: AudioBufferSourceNode; gain: GainNode }

export const Sound = {
  ctx: null as AudioContext | null,
  master: null as GainNode | null,
  sfxBus: null as GainNode | null,
  musicBus: null as GainNode | null,
  noiseBuf: null as AudioBuffer | null,
  buffers: {} as Record<string, AudioBuffer>,   // file path -> decoded audio

  // Browsers only allow audio after the first click/tap/key press
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC() as AudioContext;
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = save.sfx;
    this.sfxBus.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = save.music;
    this.musicBus.connect(this.master);
    // one second of white noise for the backup sounds
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, len);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.loadAll();
  },

  // Download and decode every file. Missing files are simply skipped.
  loadAll() {
    const paths = new Set(Object.values(MUSIC_FILES));
    for (const def of Object.values(SFX_FILES)) def.files.forEach(f => paths.add(f));
    const jobs = [...paths].map(path =>
      fetch(AUDIO_DIR + path)
        .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); })
        .then(data => this.ctx!.decodeAudioData(data))
        .then(buf => { this.buffers[path] = buf; })
        .catch(() => console.warn('Sound file not found, using a beep instead:', path)));
    // start the music as soon as its file is ready
    return Promise.all(jobs).then(() => Music.play(Music.wanted));
  },

  setSfxVolume(v: number)   { if (this.sfxBus) this.sfxBus.gain.value = v; },
  setMusicVolume(v: number) { if (this.musicBus) this.musicBus.gain.value = v; },

  // Play a sound effect by name, e.g. Sound.play('door').
  // With { loop: true } it keeps going until you call Sound.stop() on what it returns.
  play(name: string, { loop = false } = {}): SoundHandle | null {
    if (!this.ctx || !this.sfxBus) return null;
    const def = SFX_FILES[name];
    const loaded = def ? def.files.map(f => this.buffers[f]).filter(Boolean) : [];
    if (loaded.length === 0) {                  // no file yet: use the generated backup
      if (BACKUP_SOUNDS[name]) BACKUP_SOUNDS[name]();
      return null;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = loaded[Math.floor(Math.random() * loaded.length)];
    src.loop = loop;
    if (!loop) src.playbackRate.value = 0.94 + Math.random() * 0.12;   // tiny pitch wobble so repeats don't sound robotic
    const gain = this.ctx.createGain();
    gain.gain.value = def.vol;
    src.connect(gain).connect(this.sfxBus);
    src.start(0, def.start || 0, loop ? undefined : def.length);
    return { src, gain };
  },

  // Quickly fade out a sound started with play()
  stop(sound: SoundHandle | null) {
    if (!sound || !this.ctx) return;
    const t = this.ctx.currentTime;
    sound.gain.gain.setTargetAtTime(0, t, 0.03);
    sound.src.stop(t + 0.2);
  },

  // A simple beep: frequency, length, and options (used by the backup sounds)
  tone(freq: number, dur = 0.15, { type = 'sine' as OscillatorType, vol = 0.25, to = 0, delay = 0 } = {}) {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.sfxBus);
    osc.start(t); osc.stop(t + dur + 0.05);
  },

  // A burst of filtered noise (scratchy / whooshy sounds)
  noise(dur = 0.1, { vol = 0.2, freq = 1000, to = 0, q = 1, filter = 'bandpass' as BiquadFilterType, delay = 0 } = {}) {
    if (!this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = filter; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(gain).connect(this.sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  },
};

// Generated backup sounds, used only when a sound file is missing
const BACKUP_SOUNDS: Record<string, () => void> = {
  click()      { Sound.tone(520, 0.06, { type: 'square', vol: 0.08 }); },
  step()       { Sound.noise(0.05, { vol: 0.1, freq: 380, filter: 'lowpass' }); },
  scribble()   { Sound.noise(0.05 + Math.random() * 0.06, { vol: 0.25, freq: 2500 + Math.random() * 3500, q: 4 }); },
  pickup()     { Sound.tone(880, 0.12, { type: 'triangle', vol: 0.2 }); Sound.tone(1320, 0.2, { type: 'triangle', vol: 0.2, delay: 0.08 }); },
  door()       { Sound.noise(0.6, { vol: 0.3, freq: 700, to: 120, filter: 'lowpass' }); },
  denied()     { Sound.tone(220, 0.12, { type: 'square', vol: 0.1 }); Sound.tone(165, 0.2, { type: 'square', vol: 0.1, delay: 0.12 }); },
  swapDone()   { [523, 659, 784].forEach((f, i) => Sound.tone(f, 0.2, { type: 'triangle', vol: 0.2, delay: i * 0.08 })); },
  checkpoint() { Sound.tone(660, 0.3, { vol: 0.2, to: 990 }); },
  exitOpen()   { [392, 523, 659].forEach(f => Sound.tone(f, 0.7, { type: 'triangle', vol: 0.12 })); },
  win()        { [523, 659, 784, 1047].forEach((f, i) => Sound.tone(f, 0.25, { type: 'square', vol: 0.08, delay: i * 0.12 })); },
  caught()     { Sound.tone(440, 0.5, { type: 'sawtooth', vol: 0.12, to: 110 }); },
  bark()       { for (const d of [0, 0.16]) { Sound.noise(0.1, { vol: 0.3, freq: 1100, q: 2, delay: d }); Sound.tone(520, 0.1, { type: 'square', vol: 0.1, to: 320, delay: d }); } },
  bonk()       { Sound.tone(180, 0.18, { type: 'triangle', vol: 0.3, to: 80 }); Sound.noise(0.12, { vol: 0.25, freq: 300, filter: 'lowpass' }); },
  huh()        { Sound.tone(300, 0.2, { type: 'triangle', vol: 0.12, to: 440 }); },
};

// Background music: one looping theme at a time, with soft fades
export const Music = {
  wanted: 'menu' as string | null,     // the theme that should be playing
  playing: null as { name: string; source: AudioBufferSourceNode; gain: GainNode } | null,
  chasing: false,

  play(name: string | null) {
    this.wanted = name;
    const ctx = Sound.ctx;
    if (!ctx || !name || !Sound.buffers[MUSIC_FILES[name]]) return;   // not ready yet, it starts after loading
    if (this.playing && this.playing.name === name) return;          // already playing
    this.stop(0.8);
    const t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + 0.6);
    gain.connect(Sound.musicBus!);
    const source = this.loop(MUSIC_FILES[name], gain, t);
    this.chasing = false;
    this.playing = { name, source, gain };
  },

  loop(path: string, output: AudioNode, when: number) {
    const src = Sound.ctx!.createBufferSource();
    src.buffer = Sound.buffers[path];
    src.loop = true;
    src.connect(output);
    src.start(when);
    return src;
  },

  // Fade out whatever is playing
  stop(fade = 0.5) {
    if (!this.playing || !Sound.ctx) return;
    const { gain, source } = this.playing;
    const t = Sound.ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + fade);
    source.stop(t + fade + 0.05);
    this.playing = null;
  },

  // Speed the level theme up a little during a chase, and back down after
  setChase(on: boolean) {
    if (on === this.chasing || !this.playing || this.playing.name !== 'level' || !Sound.ctx) return;
    this.chasing = on;
    this.playing.source.playbackRate.setTargetAtTime(on ? CHASE_SPEED : 1, Sound.ctx.currentTime, on ? 0.2 : 0.8);
  },

  // Quieter music while the game is paused
  duck(on: boolean) {
    if (Sound.musicBus && Sound.ctx) Sound.musicBus.gain.setTargetAtTime(save.music * (on ? 0.35 : 1), Sound.ctx.currentTime, 0.1);
  },

  // Stop the theme, play a short tune once, then (optionally) start another theme
  jingle(name: string, thenPlay: string | null = null) {
    this.stop(0.3);
    this.wanted = thenPlay;
    const buf = Sound.buffers[MUSIC_FILES[name] || (SFX_FILES[name] && SFX_FILES[name].files[0])];
    if (!buf || !Sound.ctx || !Sound.musicBus) { Sound.play(name); if (thenPlay) setTimeout(() => this.play(thenPlay), 1500); return; }
    const src = Sound.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(Sound.musicBus);
    src.start();
    if (thenPlay) src.onended = () => { if (this.wanted === thenPlay) this.play(thenPlay); };
  },
};

// Start audio on the first click / tap / key press
window.addEventListener('pointerdown', () => Sound.init());
window.addEventListener('keydown', () => Sound.init());
// Pause all audio while the tab or app is in the background
document.addEventListener('visibilitychange', () => {
  if (!Sound.ctx) return;
  if (document.hidden) Sound.ctx.suspend(); else Sound.ctx.resume();
});
