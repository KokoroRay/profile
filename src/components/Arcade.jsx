import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

/* ─────────────────────────────────────────────────────────────
   K8s Sandbox — a real, command-driven 3D cluster (k8sgames-style)
   Type kubectl in the terminal; pods render on nodes in 3D.
   ───────────────────────────────────────────────────────────── */

const NODE_COUNT = 3;
const POD_COLORS = ['#38bdf8', '#a78bfa', '#f59e0b', '#34d399', '#fb7185', '#facc15'];

function NodePlatform({ index }) {
  const x = (index - (NODE_COUNT - 1) / 2) * 3.4;
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[2.6, 0.12, 2.6]} />
        <meshStandardMaterial color="#16a34a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <boxGeometry args={[2.6, 0.02, 2.6]} />
        <meshStandardMaterial color="#4ade80" emissive="#4ade80" emissiveIntensity={0.25} transparent opacity={0.6} />
      </mesh>
      {/* label plate */}
      <mesh position={[0, 0.02, 1.45]}>
        <boxGeometry args={[1.4, 0.05, 0.3]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
    </group>
  );
}

function Pod({ position, color, id }) {
  const g = useRef();
  const [hover, setHover] = useState(false);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.position.y = position[1] + Math.sin(clock.getElapsedTime() * 1.4 + id) * 0.05;
    const s = hover ? 1.12 : 1;
    g.current.scale.lerp(new THREE.Vector3(s, s, s), 0.15);
  });
  return (
    <group ref={g} position={position}
      onPointerOver={() => { setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = 'auto'; }}>
      <mesh castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hover ? 0.6 : 0.2} roughness={0.35} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.25} />
      </mesh>
    </group>
  );
}

// Distribute pods across nodes, 2x2 grid per node, stacked.
function PodField({ deployments }) {
  const pods = useMemo(() => {
    const out = [];
    let colorIdx = 0;
    Object.entries(deployments).forEach(([name, count]) => {
      for (let i = 0; i < count; i += 1) {
        const node = i % NODE_COUNT;
        const slot = Math.floor(i / NODE_COUNT);
        const nx = (node - (NODE_COUNT - 1) / 2) * 3.4;
        const col = slot % 2;
        const row = Math.floor(slot / 2) % 2;
        const stack = Math.floor(slot / 4);
        out.push({
          id: `${name}-${i}`,
          color: POD_COLORS[colorIdx % POD_COLORS.length],
          position: [nx + (col - 0.5) * 0.9, 0.5 + stack * 0.6, (row - 0.5) * 0.9],
        });
      }
      colorIdx += 1;
    });
    return out;
  }, [deployments]);
  return <>{pods.map(p => <Pod key={p.id} {...p} />)}</>;
}

function K8sScene({ deployments }) {
  return (
    <Canvas shadows dpr={[1, 1.6]} camera={{ position: [0, 5.5, 7.5], fov: 45 }} gl={{ antialias: true }}>
      <color attach="background" args={['#0a1628']} />
      <fog attach="fog" args={['#0a1628', 10, 22]} />
      <ambientLight intensity={0.5} color="#bfdbfe" />
      <directionalLight position={[5, 9, 4]} intensity={1.3} color="#e0f2fe" castShadow />
      <hemisphereLight args={['#1e3a5f', '#0a1628', 0.5]} />
      {/* grid floor */}
      <gridHelper args={[24, 24, '#1e3a5f', '#15294a']} position={[0, -0.02, 0]} />
      {Array.from({ length: NODE_COUNT }).map((_, i) => <NodePlatform key={i} index={i} />)}
      <PodField deployments={deployments} />
    </Canvas>
  );
}

/* ── command parser ── */
function K8sSandbox({ onWin }) {
  const [deployments, setDeployments] = useState({});
  const [log, setLog] = useState([
    '$ kubectl get deployments',
    'No resources found in default namespace.',
    '  → Gõ: kubectl create deployment web',
  ]);
  const [cmd, setCmd] = useState('');
  const [missions, setMissions] = useState({ create: false, scale: false, multi: false });
  const logRef = useRef(null);

  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [log]);
  const push = (...lines) => setLog(l => [...l, ...lines].slice(-40));

  const checkMissions = (deps) => {
    const names = Object.keys(deps);
    const next = { ...missions };
    if (names.length >= 1) next.create = true;
    if (Object.values(deps).some(v => v >= 2)) next.scale = true;
    if (names.length >= 2) next.multi = true;
    setMissions(next);
    if (next.create && next.scale && next.multi) onWin?.();
  };

  const run = () => {
    const raw = cmd.trim();
    if (!raw) return;
    push(`$ ${raw}`);
    const parts = raw.split(/\s+/);
    const c = parts[0].toLowerCase();

    if (c === 'kubectl' || c === 'k') {
      const sub = (parts[1] || '').toLowerCase();
      if (sub === 'get') {
        const what = (parts[2] || '').toLowerCase();
        if (what === 'deployments' || what === 'deploy') {
          const names = Object.keys(deployments);
          if (!names.length) push('No resources found in default namespace.');
          else {
            push('NAME      READY   UP-TO-DATE   AVAILABLE');
            names.forEach(n => push(`${n.padEnd(9)} ${deployments[n]}/${deployments[n]}   ${deployments[n]}            ${deployments[n]}`));
          }
        } else if (what === 'pods' || what === 'po') {
          const total = Object.values(deployments).reduce((a, b) => a + b, 0);
          if (!total) push('No resources found in default namespace.');
          else {
            push('NAME                    READY   STATUS    NODE');
            let i = 0;
            Object.entries(deployments).forEach(([n, count]) => {
              for (let k = 0; k < count; k += 1) { push(`${(n + '-' + Math.random().toString(36).slice(2, 7)).padEnd(23)} 1/1     Running   node-${(i % NODE_COUNT) + 1}`); i += 1; }
            });
          }
        } else if (what === 'nodes') {
          push('NAME     STATUS   ROLES');
          for (let i = 1; i <= NODE_COUNT; i += 1) push(`node-${i}   Ready    worker`);
        } else push(`error: unknown resource "${parts[2] || ''}"`);
      } else if (sub === 'create') {
        // kubectl create deployment <name>
        const name = parts[3] || `app-${Object.keys(deployments).length + 1}`;
        if (deployments[name]) push(`error: deployment "${name}" already exists`);
        else {
          setDeployments(d => { const n = { ...d, [name]: 1 }; checkMissions(n); return n; });
          push(`deployment.apps/${name} created`);
        }
      } else if (sub === 'scale') {
        // kubectl scale deployment <name> --replicas=N
        const name = parts[3];
        const repFlag = parts.find(p => p.startsWith('--replicas'));
        const n = repFlag ? parseInt(repFlag.split('=')[1], 10) : NaN;
        if (!name || !deployments[name]) push(`error: deployment "${name || ''}" not found`);
        else if (Number.isNaN(n) || n < 0) push('error: use --replicas=N');
        else {
          setDeployments(d => { const nd = { ...d, [name]: Math.min(12, n) }; checkMissions(nd); return nd; });
          push(`deployment.apps/${name} scaled to ${Math.min(12, n)}`);
        }
      } else if (sub === 'delete') {
        const name = parts[3];
        if (!name || !deployments[name]) push(`error: deployment "${name || ''}" not found`);
        else { setDeployments(d => { const nd = { ...d }; delete nd[name]; return nd; }); push(`deployment.apps "${name}" deleted`); }
      } else if (sub === 'help' || sub === '--help') {
        push('  kubectl create deployment <name>', '  kubectl scale deployment <name> --replicas=N', '  kubectl delete deployment <name>', '  kubectl get deployments | pods | nodes');
      } else push(`error: unknown command "kubectl ${sub}" — try kubectl help`);
    } else if (c === 'clear') setLog([]);
    else if (c === 'help') push('  kubectl create deployment web', '  kubectl scale deployment web --replicas=3', '  kubectl get pods', '  kubectl delete deployment web', '  clear');
    else push(`command not found: ${c} — try "help"`);
    setCmd('');
  };

  const allDone = missions.create && missions.scale && missions.multi;

  return (
    <div className="grid lg:grid-cols-[1fr_1.2fr] gap-4">
      {/* mission panel */}
      <div className="glass rounded-2xl p-4">
        <div className="mono text-[10px] font-bold tracking-widest text-emerald-700/50 mb-2">MISSION — SANDBOX L1</div>
        <h4 className="font-extrabold text-sm mb-3">Tự vận hành cluster</h4>
        <div className="space-y-2">
          {[
            { k: 'create', label: 'Tạo 1 deployment (kubectl create deployment web)' },
            { k: 'scale', label: 'Scale 1 deployment lên ≥2 replicas' },
            { k: 'multi', label: 'Có ≥2 deployment chạy song song' },
          ].map(m => (
            <div key={m.k} className="flex items-start gap-2 text-xs">
              <span className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${missions[m.k] ? 'bg-emerald-500 text-white' : 'bg-white border border-emerald-900/15'}`}>
                {missions[m.k] && <span className="material-symbols-rounded" style={{ fontSize: 12 }}>check</span>}
              </span>
              <span className={missions[m.k] ? 'line-through text-emerald-700/40' : 'text-emerald-900/70'}>{m.label}</span>
            </div>
          ))}
        </div>
        {allDone && <div className="mt-3 rounded-xl bg-emerald-600 text-white text-center py-2 mono text-xs font-bold">✓ Sandbox L1 hoàn thành — bạn là admin rồi!</div>}
        <div className="mt-3 glass rounded-xl p-3 mono text-[11px] leading-relaxed text-emerald-900/60">
          <b>Cho bạn bè:</b> Mỗi <b>khối màu</b> là một <b>pod</b>, mỗi <b>sàn xanh</b> là một <b>node</b>. Gõ <span className="text-emerald-700 font-bold">kubectl scale web --replicas=6</span> và xem pod nhân lên, tự chia đều 3 node — đó là cách Kubernetes cân bằng tải.
        </div>
      </div>

      {/* 3D + terminal */}
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl overflow-hidden border border-emerald-900/10 h-[260px]">
          <K8sScene deployments={deployments} />
        </div>
        <div className="rounded-2xl overflow-hidden border border-emerald-900/10 bg-[#0a1628]">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" /><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="mono text-[10px] tracking-widest text-emerald-200/50 ml-1">terminal — kubectl</span>
          </div>
          <div ref={logRef} className="p-3 mono text-[11px] leading-5 text-emerald-100/80 h-[120px] overflow-auto">
            {log.map((l, i) => <div key={i} className={l.startsWith('$') ? 'text-emerald-300 font-bold' : l.startsWith('error') ? 'text-red-400' : l.startsWith('  →') ? 'text-emerald-400/70' : ''}>{l}</div>)}
          </div>
          <div className="px-3 py-2 border-t border-white/5 flex gap-2">
            <span className="mono text-emerald-400 font-bold pt-1.5">$</span>
            <input value={cmd} onChange={e => setCmd(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') run(); }} placeholder="kubectl create deployment web" className="flex-1 mono text-xs bg-transparent outline-none placeholder:text-emerald-200/25 text-emerald-50 py-1.5" />
            <button onClick={run} className="px-3 py-1 rounded-lg bg-emerald-500 text-white text-xs font-bold hover:bg-emerald-400">Run</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   Docker Sandbox — type docker commands; layers & containers render
   ───────────────────────────────────────────────────────────── */
const DOCKERFILE = [
  { cmd: 'FROM node:20-alpine', stable: true },
  { cmd: 'WORKDIR /app', stable: true },
  { cmd: 'COPY package*.json ./', stable: true },
  { cmd: 'RUN npm ci', stable: true },
  { cmd: 'COPY . .', stable: false },
  { cmd: 'RUN npm run build', stable: false },
  { cmd: 'CMD ["npm","start"]', stable: true },
];

function DockerSandbox({ onWin }) {
  const [built, setBuilt] = useState([]);
  const [images, setImages] = useState([]);
  const [containers, setContainers] = useState([]);
  const [log, setLog] = useState(['$ docker build -t myapp .', '  → Gõ lệnh trên để build, rồi docker run myapp']);
  const [cmd, setCmd] = useState('');
  const [building, setBuilding] = useState(false);
  const logRef = useRef(null);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [log]);
  const push = (...l) => setLog(x => [...x, ...l].slice(-40));

  const build = (tag) => {
    if (building) return;
    setBuilding(true);
    setBuilt([]);
    push(`$ docker build -t ${tag} .`);
    let i = 0;
    const iv = setInterval(() => {
      if (i >= DOCKERFILE.length) {
        clearInterval(iv);
        setBuilding(false);
        setImages(im => [...im.filter(x => x !== tag), tag]);
        push(`Successfully built ${Math.random().toString(16).slice(2, 10)}`, `Successfully tagged ${tag}:latest`);
        onWin?.();
        return;
      }
      const layer = DOCKERFILE[i];
      setBuilt(b => [...b, layer]);
      push(`Step ${i + 1}/${DOCKERFILE.length} : ${layer.cmd}`, layer.stable ? '  ---> Using cache' : '  ---> Running...');
      i += 1;
    }, 420);
  };

  const run = () => {
    const raw = cmd.trim();
    if (!raw) return;
    push(`$ ${raw}`);
    const parts = raw.split(/\s+/);
    const c = parts[0].toLowerCase();
    if (c === 'docker') {
      const sub = (parts[1] || '').toLowerCase();
      if (sub === 'build') {
        const tagFlag = parts.indexOf('-t');
        const tag = tagFlag >= 0 ? parts[tagFlag + 1] : 'app';
        build(tag || 'app');
      } else if (sub === 'run') {
        const img = parts[2] || images[0];
        if (!images.includes(img)) push(`Unable to find image '${img}:latest' — build trước đã!`);
        else {
          const id = Math.random().toString(16).slice(2, 10);
          setContainers(cs => [...cs, { id, img }]);
          push(`${id}`, `${img} container started on port 3000`);
        }
      } else if (sub === 'images') {
        if (!images.length) push('REPOSITORY   TAG   IMAGE ID');
        else { push('REPOSITORY   TAG      IMAGE ID'); images.forEach(im => push(`${im.padEnd(12)} latest   ${Math.random().toString(16).slice(2, 10)}`)); }
      } else if (sub === 'ps') {
        if (!containers.length) push('CONTAINER ID   IMAGE   STATUS');
        else { push('CONTAINER ID   IMAGE   STATUS'); containers.forEach(ct => push(`${ct.id}   ${ct.img}   Up`)); }
      } else if (sub === 'stop') {
        setContainers(cs => cs.slice(0, -1));
        push(containers.length ? 'container stopped' : 'no running containers');
      } else if (sub === 'help') push('  docker build -t <name> .', '  docker run <name>', '  docker images', '  docker ps', '  docker stop');
      else push(`docker: unknown command "${sub}"`);
    } else if (c === 'clear') setLog([]);
    else if (c === 'help') push('  docker build -t myapp .', '  docker run myapp', '  docker images', '  docker ps');
    else push(`command not found: ${c}`);
    setCmd('');
  };

  return (
    <div className="grid lg:grid-cols-[1fr_1.2fr] gap-4">
      <div className="glass rounded-2xl p-4">
        <div className="mono text-[10px] font-bold tracking-widest text-emerald-700/50 mb-2">MISSION — DOCKER</div>
        <h4 className="font-extrabold text-sm mb-3">Build & chạy container</h4>
        <div className="space-y-1.5 mb-3">
          {DOCKERFILE.map((l, i) => {
            const done = built.length > i;
            return (
              <div key={i} className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg mono text-[11px] transition-all ${done ? 'bg-emerald-50 border border-emerald-200' : 'bg-white border border-emerald-900/8'}`}>
                <span className="material-symbols-rounded" style={{ fontSize: 14, color: done ? '#16a34a' : '#cbd5e1' }}>{done ? 'check_circle' : 'radio_button_unchecked'}</span>
                <span className={done ? 'text-emerald-900' : 'text-emerald-900/50'}>{l.cmd}</span>
                <span className="ml-auto mono text-[9px] px-1.5 py-0.5 rounded" style={{ background: l.stable ? '#dcfce7' : '#fef3c7', color: l.stable ? '#15803d' : '#92400e' }}>{l.stable ? 'cache' : 'run'}</span>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {images.map(im => <span key={im} className="px-2.5 py-1 rounded-full bg-sky-100 border border-sky-200 text-xs font-bold text-sky-800 flex items-center gap-1"><span className="material-symbols-rounded" style={{ fontSize: 14 }}>image</span>{im}</span>)}
          {containers.map(ct => <span key={ct.id} className="px-2.5 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-1"><span className="material-symbols-rounded" style={{ fontSize: 14 }}>play_circle</span>{ct.img}</span>)}
        </div>
        <div className="mt-3 glass rounded-xl p-3 mono text-[11px] leading-relaxed text-emerald-900/60">
          <b>Cho bạn bè:</b> Docker build từng <b>tầng</b> (layer). Tầng <b>stable</b> (FROM, COPY package.json) được <b>cache</b> — sửa code không phải cài lại deps. Gõ <span className="text-sky-700 font-bold">docker build -t myapp .</span> rồi <span className="text-sky-700 font-bold">docker run myapp</span>.
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl overflow-hidden border border-emerald-900/10 bg-[#0a1628]">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-400" /><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            <span className="mono text-[10px] tracking-widest text-emerald-200/50 ml-1">terminal — docker</span>
          </div>
          <div ref={logRef} className="p-3 mono text-[11px] leading-5 text-emerald-100/80 h-[180px] overflow-auto">
            {log.map((l, i) => <div key={i} className={l.startsWith('$') ? 'text-sky-300 font-bold' : l.startsWith('error') || l.startsWith('Unable') ? 'text-red-400' : l.startsWith('  --->') ? 'text-emerald-300/70' : ''}>{l}</div>)}
          </div>
          <div className="px-3 py-2 border-t border-white/5 flex gap-2">
            <span className="mono text-sky-400 font-bold pt-1.5">$</span>
            <input value={cmd} onChange={e => setCmd(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') run(); }} placeholder="docker build -t myapp ." className="flex-1 mono text-xs bg-transparent outline-none placeholder:text-emerald-200/25 text-emerald-50 py-1.5" />
            <button onClick={run} className="px-3 py-1 rounded-lg bg-sky-500 text-white text-xs font-bold hover:bg-sky-400">Run</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
   CI/CD Sandbox — type git push; watch the pipeline run with logs
   ───────────────────────────────────────────────────────────── */
const STAGES = [
  { id: 'build', icon: 'deployed_code', logs: ['npm ci', 'npm run build', '✓ bundle 1.2MB'] },
  { id: 'test', icon: 'bug_report', logs: ['running 42 tests', '42 passed, 0 failed'] },
  { id: 'scan', icon: 'shield', logs: ['scanning deps', '0 critical, 1 low'] },
  { id: 'deploy', icon: 'rocket_launch', logs: ['kubectl apply -f .', 'rolling update', '✓ live at /'] },
];

function CicdSandbox({ onWin }) {
  const [stage, setStage] = useState(-1); // -1 idle, 0..3 running, 4 done
  const [log, setLog] = useState(['$ git push origin main', '  → Gõ lệnh trên để kích hoạt pipeline']);
  const [cmd, setCmd] = useState('');
  const [running, setRunning] = useState(false);
  const logRef = useRef(null);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [log]);
  const push = (...l) => setLog(x => [...x, ...l].slice(-40));

  const start = () => {
    if (running) return;
    setRunning(true);
    setStage(0);
    push('$ git push origin main', 'Enumerating objects: 12, done.', '→ Triggering pipeline #42 ...');
    let s = 0;
    const runStage = () => {
      if (s >= STAGES.length) { setStage(4); setRunning(false); push('✓ Pipeline #42 succeeded — deployed!'); onWin?.(); return; }
      setStage(s);
      push(`[${STAGES[s].id}] starting...`);
      let li = 0;
      const iv = setInterval(() => {
        if (li >= STAGES[s].logs.length) {
          clearInterval(iv);
          push(`[${STAGES[s].id}] ✓ done`);
          s += 1;
          setTimeout(runStage, 300);
          return;
        }
        push(`  ${STAGES[s].logs[li]}`);
        li += 1;
      }, 380);
    };
    setTimeout(runStage, 400);
  };

  const run = () => {
    const raw = cmd.trim();
    if (!raw) return;
    push(`$ ${raw}`);
    const parts = raw.split(/\s+/);
    const c = parts[0].toLowerCase();
    if (c === 'git' && parts[1] === 'push') start();
    else if (c === 'git' && parts[1] === 'status') push('On branch main', 'Your branch is up to date with origin/main.');
    else if (c === 'git' && parts[1] === 'log') push('a1b2c3 (HEAD) feat: add forest', 'd4e5f6 fix: water the pods', '9a8b7c init: plant the seed');
    else if (c === 'clear') setLog([]);
    else if (c === 'help') push('  git push origin main   → chạy pipeline', '  git status', '  git log');
    else push(`command not found: ${c} — thử "git push"`);
    setCmd('');
  };

  return (
    <div className="grid lg:grid-cols-[1fr_1.2fr] gap-4">
      <div className="glass rounded-2xl p-4">
        <div className="mono text-[10px] font-bold tracking-widest text-emerald-700/50 mb-2">MISSION — CI/CD</div>
        <h4 className="font-extrabold text-sm mb-3">Đẩy code, xem pipeline chạy</h4>
        <div className="flex items-center gap-1 mb-4 flex-wrap">
          {STAGES.map((st, i) => {
            const state = stage > i || stage === 4 ? 'done' : stage === i ? 'run' : 'wait';
            return (
              <div key={st.id} className="flex items-center gap-1">
                <div className={`flex flex-col items-center gap-1 ${state === 'run' ? 'scale-110' : ''} transition-all`}>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${state === 'done' ? 'bg-emerald-500 text-white' : state === 'run' ? 'bg-amber-400 text-white animate-pulse' : 'bg-white border border-emerald-900/10 text-emerald-300'}`}>
                    <span className="material-symbols-rounded" style={{ fontSize: 20 }}>{state === 'done' ? 'check' : st.icon}</span>
                  </div>
                  <span className="mono text-[9px] font-bold">{st.id}</span>
                </div>
                {i < STAGES.length - 1 && <span className="text-emerald-300 mx-0.5">→</span>}
              </div>
            );
          })}
        </div>
        {stage === 4 && <div className="rounded-xl bg-emerald-600 text-white text-center py-2 mono text-xs font-bold mb-3">✓ Deploy thành công — production xanh!</div>}
        <div className="glass rounded-xl p-3 mono text-[11px] leading-relaxed text-emerald-900/60">
          <b>Cho bạn bè:</b> CI/CD là dây chuyền tự động. Mỗi lần <span className="text-amber-700 font-bold">git push</span>, hệ thống tự <b>build → test → scan → deploy</b> mà không cần ai bấm nút. Một stage đỏ là cả dây chuyền dừng — nên test sớm, fix sớm.
        </div>
      </div>
      <div className="rounded-2xl overflow-hidden border border-emerald-900/10 bg-[#0a1628]">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400" /><span className="w-2.5 h-2.5 rounded-full bg-amber-400" /><span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="mono text-[10px] tracking-widest text-emerald-200/50 ml-1">terminal — git / pipeline</span>
        </div>
        <div ref={logRef} className="p-3 mono text-[11px] leading-5 text-emerald-100/80 h-[220px] overflow-auto">
          {log.map((l, i) => <div key={i} className={l.startsWith('$') ? 'text-amber-300 font-bold' : l.startsWith('✓') ? 'text-emerald-400' : l.startsWith('[') ? 'text-sky-300' : l.startsWith('  ') ? 'text-emerald-100/60' : ''}>{l}</div>)}
        </div>
        <div className="px-3 py-2 border-t border-white/5 flex gap-2">
          <span className="mono text-amber-400 font-bold pt-1.5">$</span>
          <input value={cmd} onChange={e => setCmd(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') run(); }} placeholder="git push origin main" className="flex-1 mono text-xs bg-transparent outline-none placeholder:text-emerald-200/25 text-emerald-50 py-1.5" />
          <button onClick={run} className="px-3 py-1 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-400">Run</button>
        </div>
      </div>
    </div>
  );
}

export default function Arcade({ onEvent }) {
  const [tab, setTab] = useState('k8s');
  const tabs = [
    { id: 'k8s', label: 'K8s Sandbox', icon: 'hub' },
    { id: 'docker', label: 'Docker Sandbox', icon: 'layers' },
    { id: 'cicd', label: 'CI/CD Pipeline', icon: 'lan' },
  ];
  const handleWin = (k) => { setToastSafe(k); onEvent?.(k); };
  const setToastSafe = () => {};
  return (
    <section id="arcade" className="max-w-[1160px] mx-auto px-6 pb-8 reveal">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 className="text-2xl font-extrabold tracking-tight text-emerald-950 flex items-center gap-2">
          <span className="w-9 h-9 rounded-full bg-amber-400 flex items-center justify-center text-white"><span className="material-symbols-rounded">stadia_controller</span></span>
          Sandbox — Gõ lệnh, thấy hạ tầng sống
        </h2>
        <span className="mono text-[11px] tracking-widest text-emerald-700/40">REAL COMMANDS</span>
      </div>
      <div className="glass-strong rounded-[28px] p-5 md:p-6">
        <div className="flex gap-2 mb-5 flex-wrap">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold border transition-colors ${tab === t.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white border-emerald-900/10 hover:bg-emerald-50'}`}>
              <span className="material-symbols-rounded" style={{ fontSize: 16 }}>{t.icon}</span> {t.label}
            </button>
          ))}
        </div>
        {tab === 'k8s' && <K8sSandbox onWin={() => handleWin('k8s')} />}
        {tab === 'docker' && <DockerSandbox onWin={() => handleWin('docker')} />}
        {tab === 'cicd' && <CicdSandbox onWin={() => handleWin('cicd')} />}
      </div>
    </section>
  );
}
