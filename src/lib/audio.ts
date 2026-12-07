/** Small Web Audio helpers: generated ambient sound and a soft chime. No external files. */
let ctx: AudioContext | null = null;
function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export type SoundKey = 'rain' | 'ocean' | 'brown' | 'white';
export const SOUNDS: { id: SoundKey; label: string }[] = [
  { id: 'rain', label: 'Rain' },
  { id: 'ocean', label: 'Ocean waves' },
  { id: 'brown', label: 'Deep hum' },
  { id: 'white', label: 'Soft static' },
];

function noiseBuffer(c: AudioContext, kind: 'white' | 'pink' | 'brown') {
  const len = c.sampleRate * 4;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w * 0.5;
    else if (kind === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    else {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
  }
  return buf;
}

let current: { stop: () => void; setVolume: (v: number) => void } | null = null;
let currentKind: SoundKey | null = null;
export const currentSound = () => currentKind;

export function playAmbient(kind: SoundKey, volume = 0.5) {
  stopAmbient();
  const c = getCtx();
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, kind === 'white' ? 'white' : kind === 'brown' || kind === 'ocean' ? 'brown' : 'pink');
  src.loop = true;
  const filter = c.createBiquadFilter();
  const gain = c.createGain();
  const master = c.createGain();
  master.gain.value = 0;
  master.gain.linearRampToValueAtTime(volume, c.currentTime + 1.2);
  if (kind === 'rain') { filter.type = 'highpass'; filter.frequency.value = 900; }
  else if (kind === 'white') { filter.type = 'lowpass'; filter.frequency.value = 3000; gain.gain.value = 0.4; }
  else { filter.type = 'lowpass'; filter.frequency.value = kind === 'ocean' ? 700 : 400; }
  src.connect(filter).connect(gain).connect(master).connect(c.destination);
  let lfo: OscillatorNode | null = null;
  if (kind === 'ocean') {
    gain.gain.value = 0.6;
    lfo = c.createOscillator();
    lfo.frequency.value = 0.09;
    const depth = c.createGain();
    depth.gain.value = 0.45;
    lfo.connect(depth).connect(gain.gain);
    lfo.start();
  }
  src.start();
  currentKind = kind;
  current = {
    stop: () => {
      master.gain.cancelScheduledValues(c.currentTime);
      master.gain.setValueAtTime(master.gain.value, c.currentTime);
      master.gain.linearRampToValueAtTime(0, c.currentTime + 0.4);
      setTimeout(() => { try { src.stop(); lfo?.stop(); } catch { /* noop */ } }, 450);
    },
    setVolume: (v) => master.gain.setTargetAtTime(v, c.currentTime, 0.1),
  };
}
export function setAmbientVolume(v: number) { current?.setVolume(v); }
export function stopAmbient() { current?.stop(); current = null; currentKind = null; }

export function chime() {
  try {
    const c = getCtx();
    [523.25, 659.25, 783.99].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = c.currentTime + i * 0.18;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 1.7);
    });
  } catch { /* audio unavailable */ }
}
