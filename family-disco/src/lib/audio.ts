/** Sons synthétisés à la volée (WebAudio) : aucun fichier musical, donc aucun droit à gérer. Jamais lancé sans action explicite. */
let ctx: AudioContext | null = null;
let timer: number | null = null;
let master: GainNode | null = null;

function ac() {
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0.18; master.connect(ctx.destination); }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
function tone(f: number, t: number, dur: number, type: OscillatorType, vol: number) {
  const a = ac(); const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master!); o.start(t); o.stop(t + dur);
}
function kick(t: number) {
  const a = ac(); const o = a.createOscillator(); const g = a.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + .12);
  g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.0001, t + .25);
  o.connect(g); g.connect(master!); o.start(t); o.stop(t + .26);
}
const BASS = [55, 55, 82.4, 55, 65.4, 65.4, 98, 65.4]; // A1 / C2 : boucle disco originale

export function startAmbience() {
  if (timer !== null) return;
  const a = ac(); const bpm = 116; const step = 60 / bpm / 2; let n = 0; let next = a.currentTime + .05;
  timer = window.setInterval(() => {
    while (next < a.currentTime + .3) {
      if (n % 2 === 0) kick(next);
      if (n % 2 === 1) tone(9000, next, .04, 'square', .05);       // contretemps
      if (n % 4 === 2) tone(1800, next, .08, 'sawtooth', .04);     // clap léger
      tone(BASS[n % 8], next, step * .9, 'sawtooth', .22);
      if (n % 8 === 0) { tone(440, next, step * 3, 'triangle', .06); tone(554, next, step * 3, 'triangle', .05); }
      next += step; n++;
    }
  }, 80);
}
export function stopAmbience() { if (timer !== null) { clearInterval(timer); timer = null; } }

export function blip(kind: 'good' | 'bad' | 'win' | 'tick') {
  const a = ac(); const t = a.currentTime;
  if (kind === 'good') { tone(660, t, .12, 'triangle', .5); tone(990, t + .1, .2, 'triangle', .5); }
  else if (kind === 'bad') { tone(180, t, .3, 'sawtooth', .4); }
  else if (kind === 'tick') { tone(1200, t, .04, 'square', .15); }
  else { [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .12, .3, 'triangle', .5)); }
}
