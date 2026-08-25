import { useEffect, useRef, useState, useMemo, Suspense } from 'react';
import CanopyWorld, { TOOL_DEFS } from './three/CanopyWorld';
import Music from './components/Music';
import Elaina from './components/Elaina';
import Arcade from './components/Arcade';
import StackShowcase from './components/StackShowcase';

// simple confetti burst
function useConfetti() {
  const [bits, setBits] = useState([]);
  const burst = (x, y) => {
    const id = Date.now();
    const arr = Array.from({ length: 14 }).map((_, i) => ({ id: id + i, x, y, dx: (Math.random() - 0.5) * 220, dy: -Math.random() * 180 - 60, r: Math.random() * 360, c: ['#22c55e', '#facc15', '#38bdf8', '#fb923c', '#a78bfa'][i % 5] }));
    setBits(b => [...b, ...arr]);
    setTimeout(() => setBits(b => b.filter(p => p.id < id || p.id >= id + 14)), 1200);
  };
  const layer = bits.length ? (
    <div className="fixed inset-0 pointer-events-none z-[90] overflow-hidden">
      {bits.map(b => (
        <span key={b.id} className="absolute w-2 h-2 rounded-sm" style={{ left: b.x, top: b.y, background: b.c, transform: `rotate(${b.r}deg)`, animation: `confetti 1s cubic-bezier(.22,1,.36,1) forwards`, '--dx': `${b.dx}px`, '--dy': `${b.dy}px` }} />
      ))}
      <style>{`@keyframes confetti{to{transform:translate(var(--dx),var(--dy)) rotate(720deg);opacity:0}}`}</style>
    </div>
  ) : null;
  return [layer, burst];
}

export default function App() {
  const [scroll, setScroll] = useState(0);
  const [foliage, setFoliage] = useState(3);
  const [hue, setHue] = useState(0);
  const [scale, setScale] = useState(1);
  const [activeSeed, setActiveSeed] = useState(null);
  const [activeTool, setActiveTool] = useState(null);
  const [toast, setToast] = useState('');
  const [confettiLayer, burst] = useConfetti();
  const [command, setCommand] = useState('');
  const [log, setLog] = useState([
    '$ canopy --help',
    '  Cây là server. Rừng là cluster.',
    '  Bấm cây · kéo thanh trượt · chạm orb · gõ lệnh dưới.',
  ]);

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setScroll(h > 0 ? Math.min(1, window.scrollY / h) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const obs = new IntersectionObserver((entries) => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { threshold: 0.14 });
    document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const pushLog = (line) => setLog(l => [...l.slice(-12), line]);

  const runCommand = (cmd) => {
    const c = cmd.trim().toLowerCase();
    if (!c) return;
    pushLog(`$ ${cmd}`);
    if (c === 'grow' || c === 'lớn') { setScale(s => Math.min(1.5, +(s + 0.12).toFixed(2))); pushLog('→ cây lớn thêm một nấc.'); }
    else if (c === 'shrink' || c === 'nhỏ') { setScale(s => Math.max(0.7, +(s - 0.12).toFixed(2))); pushLog('→ cây thu lại, gọn hơn.'); }
    else if (c === 'bloom' || c === 'nở') { setFoliage(f => Math.min(5, f + 1)); pushLog('→ thêm một tầng tán.'); }
    else if (c === 'prune' || c === 'tỉa') { setFoliage(f => Math.max(2, f - 1)); pushLog('→ tỉa bớt một tầng.'); }
    else if (c.startsWith('hue')) { const v = Number(c.split(' ')[1]); if (!Number.isNaN(v)) { setHue(((v % 360) + 360) % 360); pushLog(`→ hue = ${v}°`); } else pushLog('  hue <0-360>  ví dụ: hue 40'); }
    else if (c === 'clear') { setLog(['$ clear', '  vườn đã dọn.']); }
    else if (c === 'help' || c === '--help') { pushLog('  lệnh: grow, shrink, bloom, prune, hue <n>, clear'); }
    else { pushLog(`  không hiểu "${cmd}" — thử help`); }
    setCommand('');
  };

  const onTree = (seed) => {
    setActiveSeed(seed);
    const msgs = ['Một chiếc lá vừa rơi.', 'Rễ cựa mình.', 'Chim vừa bay qua tán.', 'Pod mới schedule.'];
    setToast(msgs[seed % msgs.length]);
    setTimeout(() => setToast(''), 1600);
    burst(window.innerWidth / 2 + (Math.random() - 0.5) * 200, window.innerHeight * 0.45);
    pushLog(`  › chạm cây #${String(seed).slice(0, 5)} — ${msgs[seed % msgs.length]}`);
  };

  const onTool = (t) => {
    setActiveTool(t);
    pushLog(`  ◆ ${t.name}: ${t.desc}`);
    setToast(`${t.name} — ${t.desc.slice(0, 42)}…`);
    setTimeout(() => setToast(''), 2200);
  };

  return (
    <>
      <Suspense fallback={null}>
        <CanopyWorld scroll={scroll} onTree={onTree} activeSeed={activeSeed} heroFoliage={foliage} heroHue={hue} heroScale={scale} activeTool={activeTool} onTool={onTool} />
      </Suspense>
      <Music />
      <Elaina />
      {confettiLayer}
      {toast && (
        <div className="fixed top-[68px] left-1/2 -translate-x-1/2 z-[70] glass-strong rounded-full px-5 py-2 text-sm font-medium text-emerald-900 pointer-events-none flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> {toast}
        </div>
      )}

      {/* nav — bright floating */}
      <nav className="fixed top-3 inset-x-3 md:inset-x-6 z-50 flex justify-center pointer-events-none">
        <div className="glass rounded-full px-2 py-2 flex items-center gap-1 pointer-events-auto max-w-full">
          <span className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white ml-1">
            <span className="material-symbols-rounded" style={{ fontSize: 18 }}>forest</span>
          </span>
          <span className="font-extrabold tracking-tight text-[13px] ml-1 hidden sm:inline">CANOPY</span>
          <span className="mono text-[10px] tracking-widest text-emerald-700/50 hidden lg:inline ml-2">BY RAY — THE LIVING INFRA</span>
          <span className="w-px h-6 bg-emerald-900/10 mx-2 hidden sm:block" />
          <a href="#play" className="px-3 py-1.5 rounded-full text-xs font-bold hover:bg-emerald-600 hover:text-white transition-colors">Chơi</a>
          <a href="#garden" className="px-3 py-1.5 rounded-full text-xs font-bold hover:bg-emerald-600 hover:text-white transition-colors hidden sm:inline">Vườn</a>
          <a href="#arcade" className="px-3 py-1.5 rounded-full text-xs font-bold hover:bg-emerald-600 hover:text-white transition-colors hidden sm:inline">Arcade</a>
          <a href="#stack" className="px-3 py-1.5 rounded-full text-xs font-bold hover:bg-emerald-600 hover:text-white transition-colors hidden sm:inline">Stack</a>
          <a href="#contact" className="ml-1 px-4 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors">Liên hệ</a>
        </div>
      </nav>
      <div className="fixed top-[58px] inset-x-0 h-[2px] z-40 bg-emerald-900/5">
        <div className="h-full bg-emerald-500 transition-all duration-150" style={{ width: `${scroll * 100}%` }} />
      </div>

      <div className="relative z-10 pt-[72px]">

        {/* HERO — bright, editorial, playful */}
        <section className="max-w-[1160px] mx-auto px-6 pt-6 pb-4">
          <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
            <div className="pt-2">
              <div className="pill bg-amber-100 text-amber-800 border border-amber-200">✦ Mùa mới — vườn vừa được tưới</div>
              <h1 className="mt-4 leading-[0.9]">
                <span className="serif block text-[13px] md:text-[14px] tracking-[0.28em] text-emerald-700/60 font-normal">THE LIVING INFRASTRUCTURE</span>
                <span className="block text-[44px] md:text-[64px] lg:text-[72px] font-extrabold tracking-tight text-emerald-950 leading-[0.88] mt-2">
                  Trồng hạ tầng<br />
                  <span className="text-emerald-600">như trồng rừng.</span>
                </span>
              </h1>
              <p className="mt-4 text-[16px] leading-relaxed text-emerald-900/60 max-w-[520px]">
                Ray — DevOps Engineer thích nắng. Không dựng máy lạnh, chỉ trồng hệ sinh thái tự tưới.
                Kéo thanh trượt, chạm cây, gõ lệnh — mọi thứ đều phản hồi ngay trong 3D.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#play" className="px-6 py-3 rounded-full bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-colors flex items-center gap-2">
                  Vào vườn <span className="material-symbols-rounded" style={{ fontSize: 18 }}>arrow_forward</span>
                </a>
                <a href="https://github.com/KokoroRay" target="_blank" rel="noreferrer" className="px-6 py-3 rounded-full glass font-bold hover:border-emerald-300 transition-colors flex items-center gap-2">
                  <span className="material-symbols-rounded" style={{ fontSize: 18 }}>code</span> GitHub
                </a>
              </div>
              <div className="mt-6 flex items-center gap-3 mono text-[11px] text-emerald-700/50">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> 55 cây</span>
                <span>·</span><span>8 orb công cụ</span><span>·</span><span>kéo để xoay · bấm để tương tác</span>
              </div>
            </div>

            {/* playground card — the tree customizer like tree.icqr.com */}
            <div id="play" className="glass-strong rounded-[28px] p-5 md:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-extrabold text-[15px] flex items-center gap-2"><span className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center"><span className="material-symbols-rounded" style={{ fontSize: 16 }}>tune</span></span> Vườn ươm</h2>
                <span className="pill bg-emerald-50 text-emerald-700 border border-emerald-200">Tương tác tức thì</span>
              </div>
              <p className="text-sm text-emerald-900/55 mb-4">Cây trung tâm là của bạn. Kéo các thanh dưới — cây trong 3D đổi ngay, như tree.icqr.com.</p>

              <div className="space-y-4">
                <label className="block">
                  <div className="flex justify-between mono text-[11px] font-bold tracking-widest text-emerald-700/60 mb-1.5"><span>TÁN — FOLIAGE</span><span className="text-emerald-700">{foliage} tầng</span></div>
                  <input type="range" min={2} max={5} value={foliage} onChange={e => setFoliage(Number(e.target.value))} className="w-full accent-emerald-600" />
                  <div className="flex justify-between mono text-[10px] text-emerald-700/40"><span>thưa</span><span>rậm</span></div>
                </label>
                <label className="block">
                  <div className="flex justify-between mono text-[11px] font-bold tracking-widest text-emerald-700/60 mb-1.5"><span>MÀU LÁ — HUE</span><span className="text-emerald-700">{hue}°</span></div>
                  <input type="range" min={0} max={360} value={hue} onChange={e => setHue(Number(e.target.value))} className="w-full accent-emerald-600" />
                </label>
                <label className="block">
                  <div className="flex justify-between mono text-[11px] font-bold tracking-widest text-emerald-700/60 mb-1.5"><span>CỠ CÂY — SCALE</span><span className="text-emerald-700">{scale.toFixed(2)}×</span></div>
                  <input type="range" min={0.7} max={1.5} step={0.01} value={scale} onChange={e => setScale(Number(e.target.value))} className="w-full accent-emerald-600" />
                </label>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <button onClick={() => { setFoliage(5); setHue(18); setScale(1.25); burst(window.innerWidth * 0.7, window.innerHeight * 0.4); pushLog('  › preset: Mùa Thu'); }} className="rounded-2xl bg-amber-500 text-white font-bold py-2.5 text-sm hover:bg-amber-600 transition-colors">🍂 Mùa Thu</button>
                <button onClick={() => { setFoliage(3); setHue(0); setScale(1); pushLog('  › preset: Xuân'); }} className="rounded-2xl bg-emerald-600 text-white font-bold py-2.5 text-sm hover:bg-emerald-700 transition-colors">🌿 Xuân</button>
                <button onClick={() => { setFoliage(2); setHue(195); setScale(0.9); pushLog('  › preset: Sương'); }} className="rounded-2xl bg-sky-500 text-white font-bold py-2.5 text-sm hover:bg-sky-600 transition-colors">🌫️ Sương</button>
              </div>

              <div className="mt-4 mono text-[11px] text-emerald-700/45">Gợi ý: bấm các orb màu bay quanh cây để xem từng công cụ DevOps.</div>
            </div>
          </div>
        </section>

        {/* Garden + terminal split */}
        <section id="garden" className="max-w-[1160px] mx-auto px-6 py-8 grid lg:grid-cols-[1.15fr_0.85fr] gap-6">
          {/* garden cards */}
          <div className="space-y-4 reveal">
            <div className="glass-strong rounded-[24px] p-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center"><span className="material-symbols-rounded text-emerald-700" style={{ fontSize: 18 }}>eco</span></span>
                <h3 className="font-extrabold">Vườn là cluster</h3>
                <span className="ml-auto pill bg-emerald-50 text-emerald-700 border border-emerald-200">Tầng 1 — Gốc</span>
              </div>
              <p className="text-sm leading-relaxed text-emerald-900/60">Linux là đất. Mỗi cây là một service — rụng lá thì tự mọc lại. Bấm thử một cây trong 3D, xem nó nảy lên và rơi confetti.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Linux','Bash','systemd','SSH','Vim'].map(t => <span key={t} className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">{t}</span>)}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="glass rounded-[20px] p-5">
                <div className="w-8 h-8 rounded-full bg-sky-100 flex items-center justify-center mb-3"><span className="material-symbols-rounded text-sky-700" style={{ fontSize: 18 }}>deployed_code</span></div>
                <h4 className="font-bold text-sm">CI/CD như gió mùa</h4>
                <p className="text-xs leading-relaxed text-emerald-900/55 mt-1.5">Jenkins, GitHub Actions, GitLab CI — mỗi commit là một hạt giống bay qua các luống, nảy mầm thành deploy.</p>
                <div className="mt-3 flex gap-1.5 flex-wrap">{['Jenkins','GitHub Actions','GitLab CI','n8n'].map(t => <span key={t} className="mono text-[10px] px-2 py-1 rounded-full bg-white border border-emerald-900/10">{t}</span>)}</div>
              </div>
              <div className="glass rounded-[20px] p-5">
                <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center mb-3"><span className="material-symbols-rounded text-amber-700" style={{ fontSize: 18 }}>monitoring</span></div>
                <h4 className="font-bold text-sm">Quan sát như nắng</h4>
                <p className="text-xs leading-relaxed text-emerald-900/55 mt-1.5">Prometheus đo, Grafana nhìn, Loki nhớ. Không có nắng, rừng không biết mình đang lớn hay héo.</p>
                <div className="mt-3 flex gap-1.5 flex-wrap">{['Prometheus','Grafana','Loki','Jaeger'].map(t => <span key={t} className="mono text-[10px] px-2 py-1 rounded-full bg-white border border-emerald-900/10">{t}</span>)}</div>
              </div>
            </div>
            <div className="glass rounded-[20px] p-5 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center shrink-0"><span className="material-symbols-rounded text-violet-700">hub</span></div>
              <div>
                <div className="font-bold text-sm">Kubernetes — người làm vườn</div>
                <div className="text-xs text-emerald-900/55">Tự tưới, tự tỉa, tự nhân giống. 8 orb bay quanh cây trung tâm — chạm vào từng orb để xem vai trò của nó.</div>
              </div>
            </div>
          </div>

          {/* terminal */}
          <div className="glass-strong rounded-[24px] overflow-hidden flex flex-col min-h-[420px] reveal">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-emerald-900/5 bg-emerald-50/60">
              <span className="w-3 h-3 rounded-full bg-red-400" /><span className="w-3 h-3 rounded-full bg-amber-400" /><span className="w-3 h-3 rounded-full bg-emerald-400" />
              <span className="mono text-xs font-bold tracking-widest text-emerald-700/60 ml-2">canopy — zsh</span>
              <span className="ml-auto mono text-[10px] text-emerald-700/40">gõ lệnh rồi Enter</span>
            </div>
            <div className="flex-1 p-4 mono text-[12px] leading-relaxed overflow-auto max-h-[280px] bg-[#f7fef8]">
              {log.map((line, i) => (
                <div key={i} className={line.startsWith('$') ? 'text-emerald-700 font-bold' : line.startsWith('  ›') || line.startsWith('  ◆') ? 'text-emerald-900' : 'text-emerald-900/60'}>{line}</div>
              ))}
            </div>
            <div className="px-3 py-3 border-t border-emerald-900/5 flex gap-2 bg-white">
              <span className="mono text-emerald-600 font-bold pt-2">$</span>
              <input
                value={command}
                onChange={e => setCommand(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') runCommand(command); }}
                placeholder="gõ: grow, bloom, hue 40, help …"
                className="flex-1 mono text-sm outline-none placeholder:text-emerald-900/30 py-2"
              />
              <button onClick={() => runCommand(command)} className="px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">Chạy</button>
            </div>
            {activeTool && (
              <div className="mx-3 mb-3 rounded-2xl p-4 flex gap-3 items-start" style={{ background: `${activeTool.color}14`, border: `1px solid ${activeTool.color}30` }}>
                <span className="w-8 h-8 rounded-full flex items-center justify-center shrink-0" style={{ background: activeTool.color, color: '#fff' }}><span className="material-symbols-rounded" style={{ fontSize: 16 }}>hub</span></span>
                <div>
                  <div className="font-bold text-sm" style={{ color: activeTool.color }}>{activeTool.name}</div>
                  <div className="text-xs leading-relaxed text-emerald-900/65">{activeTool.desc}</div>
                </div>
                <button onClick={() => setActiveTool(null)} className="ml-auto mono text-[10px] px-2 py-1 rounded-full bg-white border border-black/5">đóng</button>
              </div>
            )}
          </div>
        </section>

        <Arcade onEvent={(k) => { setToast(k === 'pipeline' ? 'Pipeline Rush — bạn sắp pipeline như gió!' : k === 'logs' ? 'Log Hunter — mắt đại bàng!' : 'Pod Keeper — giữ pod giỏi ghê!'); setTimeout(() => setToast(''), 2200); burst(window.innerWidth / 2, window.innerHeight * 0.5); }} />

        <StackShowcase />

        {/* Contact — bright CTA */}
        <section id="contact" className="max-w-[1160px] mx-auto px-6 pb-10 reveal">
          <div className="rounded-[32px] p-8 md:p-10 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #14532d 0%, #16a34a 55%, #86efac 100%)' }}>
            <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -left-10 -bottom-10 w-72 h-72 rounded-full bg-amber-200/20 blur-3xl" />
            <div className="relative">
              <p className="mono text-[11px] tracking-[0.28em] text-white/70">CANOPY — NƠI GẶP NHAU</p>
              <h2 className="text-4xl md:text-5xl font-extrabold text-white leading-tight mt-2">Cùng trồng<br />tương lai?</h2>
              <p className="text-white/80 mt-3 max-w-xl text-[14px] leading-relaxed">Mình là Ray — DevOps Engineer chăm hạ tầng như chăm vườn. Nếu bạn tìm người coi production là một hệ sinh thái, mình sẵn sàng.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="mailto:tamnguyen.engineer.work@gmail.com" className="px-7 py-3 rounded-full bg-white text-emerald-800 font-bold hover:bg-emerald-50 transition-colors">Gửi email</a>
                <a href="https://www.linkedin.com/in/tam-nguyen-68aa672a9/" target="_blank" rel="noreferrer" className="px-7 py-3 rounded-full bg-emerald-950 text-white font-bold hover:bg-black transition-colors">LinkedIn</a>
                <a href="https://github.com/KokoroRay" target="_blank" rel="noreferrer" className="px-7 py-3 rounded-full bg-white/15 text-white font-bold border border-white/20 hover:bg-white/25 transition-colors">GitHub</a>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 mono text-[11px]">
                {[
                  ['Email', 'tamnguyen.engineer.work@gmail.com', 'mailto:tamnguyen.engineer.work@gmail.com'],
                  ['GitHub', 'KokoroRay', 'https://github.com/KokoroRay'],
                  ['LinkedIn', 'tam-nguyen-68aa672a9', 'https://www.linkedin.com/in/tam-nguyen-68aa672a9/'],
                  ['Zalo', '0933561709', 'tel:0933561709'],
                ].map(([l, v, h]) => (
                  <a key={l} href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="px-3 py-1.5 rounded-full bg-white/15 text-white/90 border border-white/15 hover:bg-white/25 transition-colors">{l}: {v}</a>
                ))}
              </div>
            </div>
          </div>
        </section>

        <footer className="max-w-[1160px] mx-auto px-6 pb-8 mono text-[11px] text-emerald-800/40 flex flex-wrap gap-4 justify-between border-t border-emerald-900/5 pt-6">
          <span>© 2025 Ray — Canopy. Bấm cây · kéo thanh trượt · gõ lệnh · chạm orb.</span>
          <span>Three.js · R3F · Vite · Tailwind</span>
        </footer>
      </div>
    </>
  );
}
