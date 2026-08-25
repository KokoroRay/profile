import { useEffect, useState } from 'react';

// ── Animated visualizations for each tech group ──

// Linux: terminal boot sequence
function LinuxViz() {
  const [lines, setLines] = useState([]);
  const seq = [
    '$ uname -a',
    'Linux forest 6.8.0 #1 SMP x86_64 GNU/Linux',
    '$ systemctl status nginx',
    '● nginx.service — loaded: active (running)',
    '$ uptime',
    ' up 42 days, load average: 0.08, 0.05, 0.01',
    '✓ everything is green',
  ];
  useEffect(() => {
    let i = 0;
    const iv = setInterval(() => {
      setLines(seq.slice(0, i + 1));
      i += 1;
      if (i >= seq.length) clearInterval(iv);
    }, 420);
    return () => clearInterval(iv);
  }, []);
  return (
    <div className="rounded-2xl bg-[#0f1f14] p-4 mono text-[12px] leading-6 min-h-[180px]">
      {lines.map((l, i) => (
        <div key={i} className={l.startsWith('$') ? 'text-emerald-300 font-bold' : l.startsWith('✓') ? 'text-emerald-400' : 'text-emerald-100/70'}>{l}</div>
      ))}
    </div>
  );
}

// Docker: stacked layers building up
function DockerViz() {
  const layers = ['FROM node:20-alpine', 'WORKDIR /app', 'COPY package*.json', 'RUN npm ci', 'COPY . .', 'CMD ["npm","start"]'];
  const [n, setN] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setN(v => (v >= layers.length ? 0 : v + 1)), 700);
    return () => clearInterval(iv);
  }, []);
  return (
    <div className="flex flex-col-reverse gap-1.5 min-h-[180px] justify-start">
      {layers.slice(0, n).map((l, i) => (
        <div key={i} className="mono text-[11px] font-bold px-3 py-2 rounded-lg text-white flex items-center gap-2" style={{ background: `hsl(${200 + i * 12}, 70%, ${45 + i * 4}%)`, animation: 'slidein .3s ease' }}>
          <span className="material-symbols-rounded" style={{ fontSize: 14 }}>layers</span>{l}
        </div>
      ))}
      <style>{`@keyframes slidein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}

// K8s: pods orbiting a node
function K8sViz() {
  return (
    <div className="relative h-[180px] flex items-center justify-center">
      <div className="absolute w-28 h-28 rounded-full border-2 border-dashed border-emerald-300 animate-[spin_14s_linear_infinite]" />
      <div className="absolute w-16 h-16 rounded-full bg-emerald-600 flex items-center justify-center text-white">
        <span className="material-symbols-rounded" style={{ fontSize: 22 }}>hub</span>
      </div>
      {[0, 1, 2, 3].map(i => (
        <div key={i} className="absolute w-9 h-9 rounded-xl bg-sky-500 flex items-center justify-center text-white" style={{ animation: `orbit 6s linear infinite`, animationDelay: `${-i * 1.5}s` }}>
          <span className="material-symbols-rounded" style={{ fontSize: 16 }}>deployed_code</span>
        </div>
      ))}
      <style>{`@keyframes orbit{from{transform:rotate(0deg) translateX(56px) rotate(0deg)}to{transform:rotate(360deg) translateX(56px) rotate(-360deg)}}`}</style>
    </div>
  );
}

// CI/CD: moving runner along stages
function CicdViz() {
  const stages = ['commit', 'build', 'test', 'deploy'];
  const [pos, setPos] = useState(0);
  useEffect(() => { const iv = setInterval(() => setPos(p => (p + 1) % stages.length), 900); return () => clearInterval(iv); }, []);
  return (
    <div className="flex items-center justify-between min-h-[180px] px-2">
      {stages.map((s, i) => (
        <div key={s} className="flex items-center gap-2 flex-1">
          <div className={`flex flex-col items-center gap-1 transition-all ${i === pos ? 'scale-110' : ''}`}>
            <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${i === pos ? 'bg-amber-400 text-white' : i < pos ? 'bg-emerald-500 text-white' : 'bg-white border border-emerald-900/10 text-emerald-300'}`}>
              <span className="material-symbols-rounded" style={{ fontSize: 20 }}>{i === pos ? 'rocket_launch' : i < pos ? 'check' : 'hourglass_empty'}</span>
            </div>
            <span className="mono text-[10px] font-bold">{s}</span>
          </div>
          {i < stages.length - 1 && <div className="flex-1 h-0.5 mx-1 rounded-full bg-emerald-900/8 overflow-hidden"><div className="h-full bg-emerald-500 transition-all duration-700" style={{ width: i < pos ? '100%' : '0%' }} /></div>}
        </div>
      ))}
    </div>
  );
}

// Observability: animated metric bars + sparkline
function ObsViz() {
  const [vals, setVals] = useState([40, 60, 30, 70, 50]);
  useEffect(() => { const iv = setInterval(() => setVals(v => v.map(() => 20 + Math.random() * 70)), 800); return () => clearInterval(iv); }, []);
  return (
    <div className="min-h-[180px] flex flex-col justify-center gap-4">
      <div className="flex items-end gap-3 h-24">
        {vals.map((v, i) => (
          <div key={i} className="flex-1 rounded-t-lg transition-all duration-500" style={{ height: `${v}%`, background: `hsl(${150 + i * 10}, 70%, ${45 + v / 8}%)` }} />
        ))}
      </div>
      <div className="mono text-[11px] text-emerald-700/60 flex justify-between">
        <span>CPU {(vals[0] / 10).toFixed(1)}%</span><span>MEM {(vals[1] / 10).toFixed(1)}Gi</span><span>REQ {Math.round(vals[2] * 12)}/s</span><span>p99 {Math.round(vals[3])}ms</span>
      </div>
    </div>
  );
}

// Dev: code typing
function DevViz() {
  const code = 'func main() {\n  fmt.Println("Hello, forest!")\n  go grow()\n}';
  const [n, setN] = useState(0);
  useEffect(() => { const iv = setInterval(() => setN(v => (v >= code.length ? 0 : v + 1)), 40); return () => clearInterval(iv); }, []);
  return (
    <div className="rounded-2xl bg-[#0f1f14] p-4 mono text-[12px] leading-6 min-h-[180px] text-emerald-100 whitespace-pre">{code.slice(0, n)}<span className="animate-pulse text-emerald-400">▊</span></div>
  );
}

const GROUPS = [
  { title: 'Đất — OS & Shell', color: '#16a34a', icon: 'terminal', items: ['Linux', 'Ubuntu', 'Bash', 'Vim', 'systemd', 'SSH'], Viz: LinuxViz, blurb: 'Mọi thứ chạy trên đất. Gõ lệnh, xem hệ thống thở.' },
  { title: 'Thân — Containers', color: '#7c3aed', icon: 'hub', items: ['Docker', 'Kubernetes', 'Helm', 'ArgoCD', 'Harbor', 'containerd'], Viz: K8sViz, blurb: 'Pod xoay quanh node — tự hồi phục, tự cân bằng.' },
  { title: 'Nhựa sống — CI/CD', color: '#f59e0b', icon: 'lan', items: ['Jenkins', 'GitHub Actions', 'GitLab CI', 'n8n', 'SonarQube', 'Nexus'], Viz: CicdViz, blurb: 'Runner chạy qua từng stage — commit tới deploy.' },
  { title: 'Rễ ngầm — IaC & Net', color: '#0891b2', icon: 'layers', items: ['Terraform', 'Ansible', 'Nginx', 'Traefik', 'Kafka'], Viz: DockerViz, blurb: 'Hạ tầng được viết thành code — xếp tầng như Dockerfile.' },
  { title: 'Nắng — Observability', color: '#e11d48', icon: 'monitoring', items: ['Prometheus', 'Grafana', 'Loki', 'Alertmanager', 'Jaeger', 'ELK', 'Uptime Kuma'], Viz: ObsViz, blurb: 'Metrics nhảy múa — nhìn rừng lớn theo thời gian thực.' },
  { title: 'Hạt giống — Dev', color: '#16a34a', icon: 'code', items: ['Java / Spring Boot', 'Go', 'C# / .NET', 'Flutter / Dart', 'AWS (DVA)'], Viz: DevViz, blurb: 'Code là hạt — gõ là nảy mầm.' },
];

export default function StackShowcase() {
  const [open, setOpen] = useState(null);
  const g = open !== null ? GROUPS[open] : null;
  return (
    <section id="stack" className="max-w-[1160px] mx-auto px-6 pb-8 reveal">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 className="text-2xl font-extrabold tracking-tight text-emerald-950">Toàn bộ khu vườn</h2>
        <span className="mono text-[11px] tracking-widest text-emerald-700/40">BẤM ĐỂ XEM CÔNG NGHỆ "SỐNG"</span>
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {GROUPS.map((card, i) => (
          <button
            key={card.title}
            onClick={() => setOpen(open === i ? null : i)}
            className={`glass rounded-[20px] p-5 text-left transition-all hover:shadow-lg hover:-translate-y-0.5 ${open === i ? 'ring-2 ring-emerald-400' : ''}`}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: `${card.color}18`, color: card.color }}>
                <span className="material-symbols-rounded" style={{ fontSize: 18 }}>{card.icon}</span>
              </span>
              <span className="mono text-[11px] font-bold tracking-widest" style={{ color: card.color }}>{card.title}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {card.items.map(it => <span key={it} className="px-2.5 py-1 rounded-full bg-white border border-emerald-900/8 text-xs font-semibold text-emerald-900">{it}</span>)}
            </div>
            <div className="mt-3 mono text-[10px] text-emerald-700/40 flex items-center gap-1">
              <span className="material-symbols-rounded" style={{ fontSize: 13 }}>{open === i ? 'expand_less' : 'play_circle'}</span> {open === i ? 'thu gọn' : 'xem hoạt ảnh'}
            </div>
          </button>
        ))}
      </div>

      {g && (
        <div className="mt-4 glass-strong rounded-[24px] p-5 md:p-6" style={{ animation: 'fadeup .3s ease' }}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-extrabold flex items-center gap-2">
              <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: `${g.color}18`, color: g.color }}><span className="material-symbols-rounded" style={{ fontSize: 18 }}>{g.icon}</span></span>
              {g.title}
            </h3>
            <button onClick={() => setOpen(null)} className="mono text-[11px] px-3 py-1 rounded-full bg-white border border-emerald-900/10 hover:bg-emerald-50">đóng</button>
          </div>
          <p className="text-sm text-emerald-900/60 mb-4">{g.blurb}</p>
          <g.Viz />
        </div>
      )}
      <style>{`@keyframes fadeup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}`}</style>
    </section>
  );
}
