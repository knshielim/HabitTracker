/** Focus soundscapes: brown / pink / white noise generated in real time via Web Audio. */
let ctx: AudioContext | null = null;
let node: AudioBufferSourceNode | null = null;
let gain: GainNode | null = null;

export type Noise = 'brown' | 'pink' | 'white';

function makeBuffer(a: AudioContext, kind: Noise) {
  const len = a.sampleRate * 4;
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w * 0.3;
    else if (kind === 'brown') {
      last = (last + 0.02 * w) / 1.02;
      d[i] = last * 3.5;
    } else {
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
      b6 = w * 0.115926;
    }
  }
  return buf;
}

export function startNoise(kind: Noise, volume = 0.35) {
  stopNoise();
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    node = ctx.createBufferSource();
    node.buffer = makeBuffer(ctx, kind);
    node.loop = true;
    gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 1.2);
    node.connect(gain).connect(ctx.destination);
    node.start();
  } catch {
    /* audio unsupported */
  }
}

export function stopNoise() {
  try {
    if (gain && ctx) gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    const n = node;
    setTimeout(() => n?.stop(), 350);
  } catch {
    /* ignore */
  }
  node = null;
}
