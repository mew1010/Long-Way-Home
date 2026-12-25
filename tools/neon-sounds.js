// Gerçekçi araba sürüş oyunu için prosedürel ses sentezleyici (saf ES modülü)
const PI = Math.PI, TAU = 2 * PI;

// Tohumlu PRNG (Mulberry32)
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Biquad filtre (lp, hp, bp, pk)
function bq(type, sr, fc, q = 0.707, db = 0) {
  const f = Math.min(Math.max(fc, 15), sr * 0.45), w = TAU * f / sr, cw = Math.cos(w), sw = Math.sin(w), al = sw / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lp') { b0 = b2 = (1 - cw) / 2; b1 = 1 - cw; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (type === 'hp') { b0 = b2 = (1 + cw) / 2; b1 = -(1 + cw); a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * cw; a2 = 1 - al; }
  else { const A = Math.pow(10, db / 40); b0 = 1 + al * A; b1 = -2 * cw; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * cw; a2 = 1 - al / A; }
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, z1: 0, z2: 0 };
}

function step(f, x) {
  const y = f.b0 * x + f.z1;
  f.z1 = f.b1 * x - f.a1 * y + f.z2; f.z2 = f.b2 * x - f.a2 * y;
  return y;
}

function filt(buf, type, sr, fc, q, db) {
  const f = bq(type, sr, fc, q, db);
  for (let i = 0; i < buf.length; i++) buf[i] = step(f, buf[i]);
  return buf;
}

// Hızlı sönümlü modal rezonatör (döngü içinde sin/exp yok)
function addMode(buf, sr, start, freq, decay, amp, wrap = false) {
  if (freq >= sr * 0.46) return;
  const n = buf.length, len = Math.min(n, Math.ceil(7 * sr / decay));
  const r = Math.exp(-decay / sr), w = TAU * freq / sr, c = r * Math.cos(w), s = r * Math.sin(w);
  for (let i = 0, u = amp, v = 0; i < len; i++) {
    let idx = start + i;
    if (idx >= n) { if (!wrap) break; idx %= n; }
    buf[idx] += v;
    const nu = c * u - s * v; v = s * u + c * v; u = nu;
  }
}

// Eşit güçlü uç-baş çapraz geçişli dikişsiz loop üretici
function loopGen(sr, sec, xfSec, fn) {
  const len = Math.round(sr * sec), xf = Math.round(sr * xfSec), raw = new Float32Array(len + xf);
  fn(raw, len, xf);
  const out = new Float32Array(len); out.set(raw.subarray(0, len));
  for (let i = 0; i < xf; i++) {
    const t = i / xf;
    out[i] = raw[i] * Math.sin(t * PI * 0.5) + raw[len + i] * Math.cos(t * PI * 0.5);
  }
  return out;
}

// DC temizle ve tepe değeri 0.9'a normalize et
function finish(buf, loop, rpm) {
  let sum = 0, peak = 0;
  for (let i = 0; i < buf.length; i++) sum += buf[i];
  const mean = sum / buf.length;
  for (let i = 0; i < buf.length; i++) {
    const v = buf[i] - mean; buf[i] = v;
    const a = v < 0 ? -v : v; if (a > peak) peak = a;
  }
  if (peak > 1e-9) { const g = 0.9 / peak; for (let i = 0; i < buf.length; i++) buf[i] *= g; }
  return rpm ? { data: buf, loop, rpm } : { data: buf, loop };
}

// 1. 4 silindirli 4 zamanlı eski coupe motoru (tam sayıda 720° çevrim)
function makeEngine(sr, rpm, load, seed) {
  const rng = makeRng(seed), fCyc = rpm / 120;
  const nCyc = Math.max(4, Math.round(1.75 * fCyc)), N = Math.round(nCyc * sr / fCyc);
  const rn = Math.min(1, Math.max(0, (rpm - 900) / 5100));
  const exc = new Float32Array(N), intEnv = new Float32Array(N), valve = new Float32Array(N);
  // Silindirler arası küçük genlik/faz/genişlik farkları (1-3-4-2)
  const cAmp = [1.0, 0.92, 1.07, 0.96], cOff = [0, 0.0024, -0.0019, 0.0015], cWid = [1.0, 1.05, 0.95, 1.02];
  const spCyc = N / nCyc, spFire = spCyc * 0.25;
  for (let c = 0; c < nCyc; c++) {
    for (let k = 0; k < 4; k++) {
      // Çevrimden çevrime yanma değişkenliği
      const aJit = 1 + (rng() - 0.5) * (load ? 0.14 : 0.25), tJit = (rng() - 0.5) * 0.0025;
      const pos = Math.floor(((c + k * 0.25 + cOff[k] + tJit + nCyc) % nCyc) * spCyc);
      const dur = Math.max(12, Math.floor(spFire * (load ? 0.88 : 1.08) * cWid[k] * (1 + (rng() - 0.5) * 0.1)));
      const amp = cAmp[k] * aJit * (load ? 1.0 : 0.65), skew = load ? 0.62 : 0.82;
      // Egzoz basınç darbesi (yumuşak yükseliş + seyrekleşme çukuru)
      for (let i = 0; i < dur; i++) {
        const u = i / dur;
        const p = Math.sin(PI * Math.pow(u, skew)) * Math.exp(-3.1 * u) - 0.28 * Math.sin(TAU * u) * Math.exp(-2.4 * u);
        exc[(pos + i) % N] += p * amp; intEnv[(pos + i) % N] += Math.sin(PI * u) * amp;
      }
      if (!load && rpm >= 1800 && rng() < 0.15) { // Gaz kesikte hafif egzoz fokurdaması
        const bDur = Math.floor(spFire * 0.85);
        for (let i = 0; i < bDur; i++) exc[(pos + i) % N] += Math.sin(PI * i / bDur) * Math.exp(-3.4 * i / bDur) * 0.45;
      }
      // Mekanik supap tıkırtısı (düşük seviyeli)
      const vAmp = (load ? 0.017 : 0.012) * (1 - 0.35 * rn);
      addMode(valve, sr, pos, 1450 + rng() * 450, 440, vAmp, true);
      addMode(valve, sr, (pos + Math.floor(spFire * 0.48)) % N, 1900 + rng() * 500, 520, vAmp * 0.7, true);
    }
  }
  // Emme gürültüsü (ateşlemeyle genlik modüleli)
  const inBp = bq('bp', sr, 230 + 290 * rn, 1.15), inG = load ? (0.26 + 0.24 * rn) : (0.04 + 0.04 * rn);
  for (let i = 0; i < N; i++) exc[i] += step(inBp, rng() * 2 - 1) * (0.25 + 0.75 * Math.min(1.5, intEnv[i])) * inG;
  // Egzoz borusu gecikme hattı rezonansı (yansımalı) + susturucu LP
  const d1 = Math.max(8, Math.round(sr * 0.0086)), d2 = Math.max(4, Math.round(sr * 0.0037));
  const dl1 = new Float32Array(d1), dl2 = new Float32Array(d2);
  let p1 = 0, p2 = 0, fb1 = 0, fb2 = 0;
  const g1 = load ? -0.45 : -0.52, g2 = 0.28, mFc = (load ? 360 : 280) + rn * (load ? 340 : 210);
  const lp1 = bq('lp', sr, mFc, 0.78), lp2 = bq('lp', sr, mFc * 1.12, 0.65);
  const body = bq('pk', sr, 155 + rn * 95, 1.0, load ? 6.5 : 5.0), hp = bq('hp', sr, 54, 0.707), vLp = bq('lp', sr, 2200, 0.707);
  const out = new Float32Array(N), warm = Math.min(N, Math.round(sr * 0.25));
  for (let i = -warm; i < N; i++) {
    const idx = (i + N) % N;
    fb1 += 0.36 * (dl1[p1] - fb1); fb2 += 0.44 * (dl2[p2] - fb2);
    const pipe = exc[idx] + fb1 * g1 + fb2 * g2;
    dl1[p1] = pipe; p1 = (p1 + 1) % d1; dl2[p2] = pipe; p2 = (p2 + 1) % d2;
    const y = step(hp, step(body, step(lp2, step(lp1, Math.tanh(pipe * (load ? 2.1 : 1.35)))))) + step(vLp, valve[idx]);
    if (i >= 0) out[i] = y;
  }
  return finish(out, true, rpm);
}

// 2. Çarpışmalar (hafif/orta/ağır) ve cam kırılması
function addGlass(buf, sr, start, dur, count, amp, rng) {
  for (let k = 0; k < count; k++) {
    const t = start + Math.floor(Math.pow(rng(), 1.6) * dur * sr);
    if (t < buf.length) addMode(buf, sr, t, 2200 + rng() * 6800, 28 + rng() * 65, amp * (0.3 + 0.7 * rng()));
  }
}

function makeCrash(sr, tier, seed) {
  const rng = makeRng(seed), dur = tier === 0 ? 0.55 : tier === 1 ? 1.05 : 2.1, N = Math.round(sr * dur), buf = new Float32Array(N);
  // Alt frekans tok darbe
  const thud = Math.round(sr * (tier === 0 ? 0.09 : tier === 1 ? 0.16 : 0.26)), f0 = tier === 0 ? 115 : tier === 1 ? 92 : 74;
  for (let i = 0, ph = 0; i < thud && i < N; i++) {
    const t = i / sr; ph += TAU * (f0 * Math.exp(-t * 14) + 34) / sr;
    buf[i] += Math.sin(ph) * Math.exp(-t * (tier === 0 ? 28 : 13)) * (tier === 2 ? 1.3 : 0.9);
  }
  // Modal sentez: inharmonik sac/metal modları
  for (let h = 0, nHits = tier === 0 ? 1 : tier === 1 ? 3 : 5; h < nHits; h++) {
    const pos = h === 0 ? 0 : Math.floor((0.03 + h * 0.08 + rng() * 0.05) * sr);
    for (let m = 0, nM = tier === 0 ? 7 : tier === 1 ? 12 : 16; m < nM; m++) {
      addMode(buf, sr, pos, (160 + rng() * (tier === 0 ? 1400 : 2800)) * (1 + 0.15 * m), 12 + rng() * 38, (0.35 / (1 + h * 0.4)) * (0.4 + 0.6 * rng()));
    }
  }
  // Sac ezilmesi gürültü patlamaları
  const nBuf = new Float32Array(N), nLen = Math.round(sr * (tier === 0 ? 0.38 : tier === 1 ? 0.62 : 0.95));
  for (let i = 0; i < nLen && i < N; i++) {
    const t = i / nLen; nBuf[i] = (rng() * 2 - 1) * Math.pow(1 - t, tier === 0 ? 1.6 : 2.1) * (0.55 + 0.45 * Math.sin(t * 42 + rng() * 0.6));
  }
  filt(nBuf, 'bp', sr, tier === 0 ? 950 : 720, 0.75);
  for (let i = 0; i < N; i++) buf[i] += nBuf[i] * (tier === 0 ? 0.85 : 1.1);
  // Ağır kazada cam kırılması + saçılan parçalar
  if (tier === 2) addGlass(buf, sr, Math.floor(0.06 * sr), 0.7, 55, 0.22, rng);
  for (let d = 0, nDeb = tier === 0 ? 3 : tier === 1 ? 10 : 28; d < nDeb; d++) {
    const pos = Math.floor((0.18 + Math.pow(rng(), 1.2) * (dur - 0.35)) * sr);
    if (pos < N) addMode(buf, sr, pos, 550 + rng() * 3400, 22 + rng() * 60, 0.16 * (0.3 + 0.7 * rng()));
  }
  return finish(buf, false);
}

function makeGlass(sr, seed) {
  const rng = makeRng(seed), N = Math.round(sr * 0.85), buf = new Float32Array(N);
  for (let i = 0; i < Math.round(sr * 0.035); i++) buf[i] = (rng() * 2 - 1) * Math.exp(-i / (sr * 0.008));
  filt(buf, 'hp', sr, 1800, 0.7); addGlass(buf, sr, 0, 0.65, 90, 0.3, rng);
  return finish(buf, false);
}

// 3. Bariyer sürtme, lastik, çakıl, rüzgâr, yağmur
function makeScrape(sr, seed) {
  const rng = makeRng(seed), f1 = bq('bp', sr, 680, 4.5), f2 = bq('bp', sr, 1420, 6.0), f3 = bq('bp', sr, 2380, 5.0);
  let mod = 0;
  return finish(loopGen(sr, 2.0, 0.3, (raw) => {
    for (let i = 0; i < raw.length; i++) {
      mod += 0.002 * ((rng() * 2 - 1) - mod);
      const n = (rng() * 2 - 1) * (0.65 + 0.35 * Math.sin(TAU * 7.5 * i / sr) + mod * 6);
      raw[i] = step(f1, n) * 1.1 + step(f2, n) * 0.85 + step(f3, n) * 0.6 + n * 0.09;
    }
  }), true);
}

function makeTyreRoll(sr, seed) {
  const rng = makeRng(seed), lp = bq('lp', sr, 420, 0.65), pk = bq('pk', sr, 185, 1.4, 5), hp = bq('hp', sr, 42, 0.7);
  let p0 = 0, p1 = 0;
  return finish(loopGen(sr, 2.0, 0.3, (raw) => {
    for (let i = 0; i < raw.length; i++) {
      const w = rng() * 2 - 1; p0 = 0.96 * p0 + w * 0.04; p1 = 0.78 * p1 + w * 0.22;
      raw[i] = step(hp, step(pk, step(lp, p0 * 3.2 + p1 * 0.85)));
    }
  }), true);
}

function makeSkid(sr, seed) {
  const rng = makeRng(seed), freqs = [870, 1340, 2110, 3050], amps = [0.65, 1.0, 0.55, 0.28], ph = new Float64Array(4), nBp = bq('bp', sr, 1500, 1.2);
  let jit = 0;
  return finish(loopGen(sr, 1.8, 0.28, (raw) => {
    for (let i = 0; i < raw.length; i++) {
      const t = i / sr; jit += 0.008 * ((rng() * 2 - 1) - jit);
      const vib = 1 + 0.018 * Math.sin(TAU * 9.5 * t) + 0.012 * Math.sin(TAU * 16.3 * t) + jit * 0.14;
      let s = step(nBp, rng() * 2 - 1) * 0.35;
      for (let k = 0; k < 4; k++) {
        ph[k] += TAU * freqs[k] * vib * (1 + 0.006 * Math.sin(TAU * (5 + k * 2.7) * t)) / sr;
        s += Math.sin(ph[k]) * amps[k] * (0.7 + 0.3 * Math.sin(TAU * (4.1 + k * 3.1) * t));
      }
      raw[i] = Math.tanh(s * 0.75);
    }
  }), true);
}

function makeGravel(sr, seed) {
  const rng = makeRng(seed), lp = bq('lp', sr, 260, 0.7);
  const buf = loopGen(sr, 2.0, 0.3, (raw) => { for (let i = 0; i < raw.length; i++) raw[i] = step(lp, rng() * 2 - 1) * 0.45; });
  for (let k = 0; k < 340; k++) addMode(buf, sr, Math.floor(rng() * buf.length), 750 + rng() * 3200, 90 + rng() * 190, 0.18 + rng() * 0.45, true);
  return finish(buf, true);
}

function makeWind(sr, seed) {
  const rng = makeRng(seed), lp = bq('lp', sr, 380, 0.7), bp = bq('bp', sr, 620, 2.2), hp = bq('hp', sr, 45, 0.7);
  return finish(loopGen(sr, 2.5, 0.45, (raw) => {
    for (let i = 0; i < raw.length; i++) {
      const t = i / sr, g = 0.72 + 0.28 * Math.sin(TAU * 0.4 * t) + 0.12 * Math.sin(TAU * 1.1 * t + 1.2), n = rng() * 2 - 1;
      raw[i] = step(hp, (step(lp, n) * 1.1 + step(bp, n) * 0.22) * g);
    }
  }), true);
}

function makeRainRoof(sr, seed) {
  const rng = makeRng(seed), lp = bq('lp', sr, 1400, 0.7), hp = bq('hp', sr, 160, 0.7);
  const buf = loopGen(sr, 2.5, 0.35, (raw) => { for (let i = 0; i < raw.length; i++) raw[i] = step(hp, step(lp, rng() * 2 - 1)) * 0.25; });
  for (let k = 0; k < 420; k++) addMode(buf, sr, Math.floor(rng() * buf.length), 260 + rng() * 980, 48 + rng() * 95, 0.15 + rng() * 0.45, true);
  return finish(buf, true);
}

// 4. Ortam sesleri: orman (8 s), gece (6 s), deniz (10 s), kasaba (8 s)
function makeForest(sr, seed) {
  const rng = makeRng(seed), bp = bq('bp', sr, 750, 0.65);
  const buf = loopGen(sr, 8, 0.6, (raw) => {
    for (let i = 0; i < raw.length; i++) raw[i] = step(bp, rng() * 2 - 1) * (0.55 + 0.45 * Math.sin(TAU * 0.125 * i / sr)) * 0.38;
  });
  for (let b = 0; b < 11; b++) { // Uzak kuş cıvıltıları
    const base = Math.floor(rng() * buf.length), f0 = 2300 + rng() * 1900, notes = 2 + Math.floor(rng() * 3);
    for (let j = 0; j < notes; j++) {
      const st = (base + Math.floor((j * 0.13 + rng() * 0.04) * sr)) % buf.length, d = Math.floor((0.055 + rng() * 0.06) * sr), sw = (rng() - 0.35) * 900;
      for (let i = 0, ph = 0; i < d; i++) {
        const u = i / d; ph += TAU * (f0 + sw * u + 120 * Math.sin(TAU * 18 * u)) / sr;
        buf[(st + i) % buf.length] += Math.sin(ph) * Math.sin(PI * u) * 0.24;
      }
    }
  }
  return finish(buf, true);
}

function makeNight(sr, seed) {
  const rng = makeRng(seed), lp = bq('lp', sr, 320, 0.7);
  const buf = loopGen(sr, 6, 0.5, (raw) => { for (let i = 0; i < raw.length; i++) raw[i] = step(lp, rng() * 2 - 1) * 0.16; });
  for (const [fc, tr, rt, amp] of [[4180, 21, 1.5, 0.28], [4490, 24, 2.0, 0.22], [3920, 19, 1.0, 0.18]]) {
    const ph0 = rng() * TAU;
    for (let i = 0; i < buf.length; i++) {
      const t = i / sr, grp = Math.max(0, Math.sin(TAU * rt * t + ph0) - 0.15) / 0.85;
      buf[i] += Math.sin(TAU * fc * t) * grp * Math.max(0, Math.sin(TAU * tr * t)) * amp;
    }
  }
  return finish(buf, true);
}

function makeSea(sr, seed) {
  const rng = makeRng(seed), lp = bq('lp', sr, 240, 0.7), foam = bq('bp', sr, 1100, 0.65);
  return finish(loopGen(sr, 10, 0.8, (raw) => {
    for (let i = 0; i < raw.length; i++) {
      const t = i / sr, w1 = 0.5 + 0.5 * Math.sin(TAU * 0.2 * t), w2 = 0.5 + 0.5 * Math.sin(TAU * 0.3 * t + 2.1), n = rng() * 2 - 1;
      raw[i] = step(lp, n) * (0.25 + 0.55 * w1 * w1 + 0.25 * w2 * w2) * 1.4 + step(foam, n) * w1 * w1 * w1 * 0.45;
    }
  }), true);
}

function makeTown(sr, seed) {
  const rng = makeRng(seed), lp = bq('lp', sr, 220, 0.75), bp = bq('bp', sr, 520, 0.9), hp = bq('hp', sr, 38, 0.7);
  return finish(loopGen(sr, 8, 0.7, (raw) => {
    for (let i = 0; i < raw.length; i++) {
      const t = i / sr, d = 0.78 + 0.22 * Math.sin(TAU * 0.125 * t) + 0.12 * Math.sin(TAU * 0.375 * t + 1), n = rng() * 2 - 1;
      raw[i] = step(hp, (step(lp, n) * 1.3 + step(bp, n) * 0.25) * d);
    }
  }), true);
}

// 5. Kornalar, geçen araç, ağır dizel, pompa, sinyal rölesi
function makeHorn(sr, f1, f2, durSec, seed) {
  const rng = makeRng(seed), N = Math.round(sr * durSec), buf = new Float32Array(N);
  const w1 = TAU * Math.round(f1 * N / sr) / N, w2 = TAU * Math.round(f2 * N / sr) / N;
  const pk = bq('pk', sr, (f1 + f2) * 1.15, 1.6, 5), lp = bq('lp', sr, f2 * 5.0, 0.8), nLp = bq('lp', sr, 1800, 0.7);
  for (let i = 0; i < N; i++) {
    let s = 0;
    for (let h = 1; h <= 6; h++) s += (Math.sin(w1 * h * i) + Math.sin(w2 * h * i + 0.4)) * (h % 2 ? 1 : 0.65) / Math.pow(h, 0.85);
    buf[i] = Math.tanh(s * 0.55) + step(nLp, rng() * 2 - 1) * 0.03;
  }
  const out = new Float32Array(N), warm = Math.min(N, Math.round(sr * 0.1));
  for (let i = -warm; i < N; i++) { const v = step(lp, step(pk, buf[(i + N) % N])); if (i >= 0) out[i] = v; }
  return finish(out, true);
}

function makePassby(sr, seed) {
  const rng = makeRng(seed), lp = bq('lp', sr, 620, 0.65), bp = bq('bp', sr, 180, 1.3), hp = bq('hp', sr, 48, 0.7);
  return finish(loopGen(sr, 2.0, 0.35, (raw) => {
    for (let i = 0; i < raw.length; i++) { const n = rng() * 2 - 1; raw[i] = step(hp, step(lp, n) * 0.9 + step(bp, n) * 0.7); }
  }), true);
}

function makeTruckDiesel(sr, seed) {
  const rng = makeRng(seed), rpm = 1050, fCyc = rpm / 120, nCyc = Math.round(1.8 * fCyc), N = Math.round(nCyc * sr / fCyc), spCyc = N / nCyc;
  const exc = new Float32Array(N), knock = new Float32Array(N);
  for (let c = 0; c < nCyc; c++) {
    for (let k = 0; k < 6; k++) { // 6 silindir ağır dizel
      const pos = Math.floor(((c + k / 6 + (rng() - 0.5) * 0.002 + nCyc) % nCyc) * spCyc), dur = Math.floor(spCyc / 5.2), amp = 0.85 + rng() * 0.3;
      for (let i = 0; i < dur; i++) exc[(pos + i) % N] += Math.sin(PI * Math.pow(i / dur, 0.65)) * Math.exp(-2.9 * i / dur) * amp;
      addMode(knock, sr, pos, 950 + rng() * 450, 260, 0.2 * amp, true);
    }
  }
  const lp = bq('lp', sr, 240, 0.85), hp = bq('hp', sr, 44, 0.7), kLp = bq('lp', sr, 2200, 0.7);
  const out = new Float32Array(N), warm = Math.round(sr * 0.15);
  for (let i = -warm; i < N; i++) {
    const idx = (i + N) % N, v = step(hp, step(lp, Math.tanh(exc[idx] * 1.5))) + step(kLp, knock[idx]);
    if (i >= 0) out[i] = v;
  }
  return finish(out, true, rpm);
}

function makePump(sr, seed) {
  const rng = makeRng(seed), N = Math.round(sr * 1.5), buf = new Float32Array(N);
  const k1 = Math.round(100 * N / sr), k2 = Math.round(150 * N / sr), lp = bq('lp', sr, 900, 0.7);
  for (let i = 0; i < N; i++) {
    const hum = Math.sin(TAU * k1 * i / N) * 0.5 + Math.sin(TAU * k2 * i / N) * 0.35 + Math.sin(TAU * k1 * 3 * i / N) * 0.15;
    buf[i] = hum * (0.75 + 0.25 * Math.sin(TAU * 18 * i / N)) + step(lp, rng() * 2 - 1) * 0.28;
  }
  return finish(buf, true);
}

function makeIndicator(sr, seed) {
  const rng = makeRng(seed), N = Math.round(sr * 0.11), buf = new Float32Array(N);
  addMode(buf, sr, 0, 1850, 240, 0.9); addMode(buf, sr, 0, 3400, 380, 0.65);
  addMode(buf, sr, Math.floor(0.018 * sr), 2400, 310, 0.45);
  for (let i = 0; i < Math.floor(0.004 * sr); i++) buf[i] += (rng() * 2 - 1) * (1 - i / (0.004 * sr)) * 0.5;
  return finish(buf, false);
}

export function render(sr = 32000) {
  const out = {};
  [900, 1800, 3000, 4500, 6000].forEach((r, i) => {
    out[`engine_on_${r}`] = makeEngine(sr, r, 1, 101 + i * 17);
    out[`engine_off_${r}`] = makeEngine(sr, r, 0, 201 + i * 17);
  });
  out.crash_light_1 = makeCrash(sr, 0, 301); out.crash_light_2 = makeCrash(sr, 0, 302);
  out.crash_mid_1 = makeCrash(sr, 1, 311); out.crash_mid_2 = makeCrash(sr, 1, 312); out.crash_mid_3 = makeCrash(sr, 1, 313);
  out.crash_heavy_1 = makeCrash(sr, 2, 321); out.crash_heavy_2 = makeCrash(sr, 2, 322); out.crash_heavy_3 = makeCrash(sr, 2, 323);
  out.scrape = makeScrape(sr, 401); out.glass = makeGlass(sr, 402);
  out.tyre_roll = makeTyreRoll(sr, 501); out.skid = makeSkid(sr, 502); out.gravel = makeGravel(sr, 503);
  out.wind = makeWind(sr, 601); out.rain_roof = makeRainRoof(sr, 602);
  out.ambient_forest_day = makeForest(sr, 701); out.ambient_night = makeNight(sr, 702);
  out.ambient_sea = makeSea(sr, 703); out.ambient_town = makeTown(sr, 704);
  out.horn_car = makeHorn(sr, 400, 500, 1.2, 801); out.horn_truck = makeHorn(sr, 185, 233, 1.5, 802);
  out.passby = makePassby(sr, 803); out.truck_diesel = makeTruckDiesel(sr, 804);
  out.pump = makePump(sr, 805); out.indicator = makeIndicator(sr, 806);
  return out;
}
