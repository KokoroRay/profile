import { useEffect, useState, useRef, useMemo } from 'react';

// ── lofi chill tracks — each is a different scale/pattern/BPM ──
const TRACKS = [
  { id: 'bloom', name: 'Bloom Lo-Fi', bpm: 82, scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], pattern: [0, -1, 2, 3, 4, -1, 3, 2, 5, -1, 4, 2, 0, -1, -1, -1], swing: 0.30, desc: 'Êm như nắng sớm trong vườn' },
  { id: 'rain', name: 'Rain on Leaves', bpm: 76, scale: [220.0, 246.94, 277.18, 329.63, 369.99, 440.0], pattern: [0, 1, -1, 2, 1, -1, 3, -1, 4, 3, 2, -1, 5, 4, 0, -1], swing: 0.34, desc: 'Mưa nhẹ — chill & tập trung' },
  { id: 'star', name: 'Star Canopy', bpm: 92, scale: [329.63, 369.99, 415.30, 493.88, 554.37, 659.25], pattern: [5, -1, 4, -1, 3, 4, 2, -1, 5, -1, 3, 2, 4, -1, 1, 0], swing: 0.26, desc: 'Lấp lánh, bay bổng hơn' },
];

export default function Music() {
  const ctxRef = useRef(null);
  const nodesRef = useRef(null);
  const [on, setOn] = useState(false);
  const [vol, setVol] = useState(0.32);
  const [trackId, setTrackId] = useState('bloom');

  const ensure = () => {
    if (ctxRef.current) return ctxRef.current;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    const c = new C(); ctxRef.current = c; return c;
  };

  const build = async (tid) => {
    const track = TRACKS.find(t => t.id === tid) || TRACKS[0];
    const ctx = ensure(); if (!ctx) return;
    if (ctx.state === 'suspended') await ctx.resume();
    if (nodesRef.current) try { nodesRef.current.cleanup(); } catch {}

    const master = ctx.createGain(); master.gain.value = vol;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5800;
    master.connect(lp); lp.connect(ctx.destination);

    // pad — quieter for rain, brighter for star
    const padVol = tid === 'rain' ? 0.022 : 0.032;
    const padFreqs = tid === 'star' ? [164.81, 220.0, 329.63] : [130.81, 164.81, 196.0];
    const padOscs = padFreqs.map(f => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = ctx.createGain(); g.gain.value = padVol;
      const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 900;
      o.connect(l).connect(g).connect(master); o.start(); return { o };
    });

    // wind
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.18;
    const wind = ctx.createBufferSource(); wind.buffer = buf; wind.loop = true;
    const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = tid === 'rain' ? 520 : 380;
    const wg = ctx.createGain(); wg.gain.value = tid === 'rain' ? 0.16 : 0.09;
    wind.connect(wf).connect(wg).connect(master); wind.start();
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.06;
    const lg = ctx.createGain(); lg.gain.value = 60; lfo.connect(lg).connect(wf.frequency); lfo.start();

    // music-box sequencer
    let stopped = false;
    let step = 0;
    let nextTime = ctx.currentTime + 0.12;
    const stepDur = 60 / track.bpm;
    const pluck = (freq, t) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq;
      const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = freq * 2;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(0.045, t + 0.012); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      const l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 4200;
      o.connect(g).connect(l).connect(master); o2.connect(g2).connect(l);
      o.start(t); o.stop(t + 0.8); o2.start(t); o2.stop(t + 0.6);
    };
    const tick = setInterval(() => {
      if (stopped) return;
      while (nextTime < ctx.currentTime + 0.4) {
        const idx = track.pattern[step % track.pattern.length];
        if (idx >= 0) pluck(track.scale[idx], nextTime);
        step += 1; nextTime += stepDur;
      }
    }, 80);

    // birds
    const bird = () => {
      if (stopped || !ctxRef.current) return;
      const o = ctx.createOscillator(); o.type = 'sine';
      const base = 1650 + Math.random() * 600;
      o.frequency.setValueAtTime(base, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(base + 700, ctx.currentTime + 0.12);
      const g = ctx.createGain(); g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      o.connect(g).connect(master); o.start(); o.stop(ctx.currentTime + 0.2);
      setTimeout(bird, 5000 + Math.random() * 7000);
    };
    setTimeout(bird, 3000);

    nodesRef.current = {
      master,
      cleanup() { stopped = true; clearInterval(tick); try { wind.stop(); } catch {} try { lfo.stop(); } catch {} padOscs.forEach(({ o }) => { try { o.stop(); } catch {} }); try { master.disconnect(); } catch {} try { lp.disconnect(); } catch {} },
    };
    setOn(true);
  };

  const start = () => build(trackId);
  const stop = async () => {
    if (nodesRef.current) { nodesRef.current.cleanup(); nodesRef.current = null; }
    if (ctxRef.current && ctxRef.current.state !== 'closed') await ctxRef.current.suspend();
    setOn(false);
  };

  useEffect(() => { if (on) build(trackId); }, [trackId]);

  useEffect(() => { if (nodesRef.current && ctxRef.current) nodesRef.current.master.gain.linearRampToValueAtTime(vol, ctxRef.current.currentTime + 0.15); }, [vol]);
  useEffect(() => () => { if (nodesRef.current) nodesRef.current.cleanup(); if (ctxRef.current) try { ctxRef.current.close(); } catch {} }, []);

  return (
    <div className="ambient">
      <div className="flex items-center gap-1 glass rounded-full p-1 pr-2">
        <button type="button" className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors ${on ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-900 border border-emerald-900/10'}`} onClick={on ? stop : start}>
          <span className="material-symbols-rounded" style={{ fontSize: 16 }}>{on ? 'music_note' : 'music_off'}</span>
          {on ? 'Đang phát' : 'Nhạc vườn'}
        </button>
        <select value={trackId} onChange={e => setTrackId(e.target.value)} className="mono text-[11px] font-bold bg-transparent outline-none cursor-pointer">
          {TRACKS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <span className={`w-2 h-2 rounded-full ml-1 ${on ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-300'}`} />
      </div>
      <label className="ambient-vol"><input type="range" min={0} max={1} step={0.01} value={vol} onChange={e => setVol(Number(e.target.value))} aria-label="volume" /></label>
    </div>
  );
}
