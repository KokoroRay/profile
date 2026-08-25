import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

function rnd(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── stylized tree — organic, multi-blob crown, gradient foliage ──
function Tree({ pos, scale = 1, seed, onClick, highlight }) {
  const g = useRef();
  const r = useMemo(() => rnd(seed), [seed]);
  const m = useMemo(() => {
    const layers = 2 + Math.floor(r() * 2);
    const pal = ['#16a34a', '#22c55e', '#4ade80', '#15803d', '#86efac', '#34d399', '#65a30d', '#84cc16'];
    const base = new THREE.Color(pal[Math.floor(r() * pal.length)]);
    base.offsetHSL((r() - 0.5) * 0.05, (r() - 0.5) * 0.08, (r() - 0.5) * 0.05);
    const trunk = new THREE.Color('#78350f');
    trunk.offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.07);
    // crown blobs: 3-5 overlapping blobs with offsets for a full, natural crown
    const blobs = [];
    const blobCount = 3 + Math.floor(r() * 3);
    for (let i = 0; i < blobCount; i += 1) {
      const ang = r() * Math.PI * 2;
      const rad = 0.15 + r() * 0.35;
      blobs.push({
        x: Math.cos(ang) * rad,
        z: Math.sin(ang) * rad,
        y: 0.1 + r() * 0.5,
        s: 0.55 + r() * 0.5,
        seed: Math.floor(r() * 1e6),
      });
    }
    return {
      layers,
      color: base.getStyle(),
      trunk: trunk.getStyle(),
      rot: r() * Math.PI * 2,
      sway: 0.5 + r() * 0.7,
      amp: 0.012 + r() * 0.015,
      lean: (r() - 0.5) * 0.1,
      blobs,
      hasBranch: r() > 0.5,
    };
  }, [r]);
  const [hover, setHover] = useState(false);
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.rotation.z = Math.sin(clock.getElapsedTime() * m.sway + seed) * m.amp;
    const s = highlight ? 1.12 : hover ? 1.08 : 1;
    g.current.scale.lerp(new THREE.Vector3(s * scale, s * scale, s * scale), 0.12);
  });
  const h = 1.05;
  return (
    <group ref={g} position={pos} scale={scale} rotation={[0, m.rot, m.lean]}
      onClick={(e) => { e.stopPropagation(); onClick?.(seed); }}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = 'auto'; }}>
      {/* trunk — tapered, slightly irregular */}
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.2, h, 7]} />
        <meshStandardMaterial color={m.trunk} roughness={1} />
      </mesh>
      {/* a small branch for character */}
      {m.hasBranch && (
        <mesh position={[0.18, h * 0.55, 0]} rotation={[0, 0, -0.7]} castShadow>
          <cylinderGeometry args={[0.03, 0.06, 0.4, 5]} />
          <meshStandardMaterial color={m.trunk} roughness={1} />
        </mesh>
      )}
      {/* crown — cluster of overlapping lumpy blobs */}
      {m.blobs.map((b, i) => (
        <LumpyBlob key={i} x={b.x} y={h + 0.2 + b.y} z={b.z} radius={0.62 * b.s} seed={b.seed} color={m.color} glow={hover || highlight} />
      ))}
      {/* top blob */}
      <LumpyBlob x={0} y={h + 0.75} z={0} radius={0.5} seed={m.blobs[0].seed + 7} color={m.color} glow={hover || highlight} />
      {(hover || highlight) && <pointLight color={m.color} intensity={1.4} distance={2.8} position={[0, h + 0.6, 0]} />}
    </group>
  );
}

// A lumpy, organic canopy blob: icosahedron with vertices pushed by noise.
function LumpyBlob({ x = 0, y, z = 0, radius, seed, color, glow }) {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(radius, 2);
    const r = rnd(seed);
    const posAttr = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i += 1) {
      v.fromBufferAttribute(posAttr, i);
      const n = 1 + (r() - 0.5) * 0.4;
      v.multiplyScalar(n);
      posAttr.setXYZ(i, v.x, v.y * 0.9, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, [radius, seed]);
  return (
    <mesh geometry={geo} position={[x, y, z]} castShadow>
      <meshStandardMaterial color={color} roughness={0.92} flatShading emissive={color} emissiveIntensity={glow ? 0.22 : 0.04} />
    </mesh>
  );
}

// ── ground props: mushrooms, rocks, bushes, grass ──
function Mushroom({ pos, scale, seed }) {
  const r = useMemo(() => rnd(seed), [seed]);
  const cap = useMemo(() => {
    const pal = ['#f87171', '#fb923c', '#facc15', '#fca5a5'];
    return pal[Math.floor(r() * pal.length)];
  }, [r]);
  return (
    <group position={pos} scale={scale}>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 0.2, 6]} />
        <meshStandardMaterial color="#fef3c7" roughness={1} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <sphereGeometry args={[0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={cap} roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}
function Rock({ pos, scale, seed }) {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(0.3, 1);
    const r = rnd(seed);
    const pa = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pa.count; i += 1) { v.fromBufferAttribute(pa, i); v.multiplyScalar(1 + (r() - 0.5) * 0.4); pa.setXYZ(i, v.x, v.y * 0.7, v.z); }
    g.computeVertexNormals();
    return g;
  }, [seed]);
  return (
    <mesh geometry={geo} position={[pos[0], 0.12, pos[2]]} scale={scale} castShadow>
      <meshStandardMaterial color="#9ca3af" roughness={1} flatShading />
    </mesh>
  );
}
function Bush({ pos, scale, seed }) {
  const r = useMemo(() => rnd(seed), [seed]);
  const col = useMemo(() => new THREE.Color('#16a34a').offsetHSL((r() - 0.5) * 0.04, 0, (r() - 0.5) * 0.06).getStyle(), [r]);
  return (
    <group position={pos} scale={scale}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <sphereGeometry args={[0.3, 9, 8]} />
        <meshStandardMaterial color={col} roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0.2, 0.14, 0.1]} castShadow>
        <sphereGeometry args={[0.2, 8, 7]} />
        <meshStandardMaterial color={col} roughness={0.95} flatShading />
      </mesh>
    </group>
  );
}
function GrassTuft({ pos, seed }) {
  const r = useMemo(() => rnd(seed), [seed]);
  const blades = useMemo(() => Array.from({ length: 5 }).map(() => ({ x: (r() - 0.5) * 0.3, z: (r() - 0.5) * 0.3, h: 0.25 + r() * 0.2, lean: (r() - 0.5) * 0.6 })), [r]);
  return (
    <group position={pos}>
      {blades.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]} rotation={[0, 0, b.lean]}>
          <coneGeometry args={[0.02, b.h, 4]} />
          <meshStandardMaterial color="#22c55e" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Grove({ count = 55, onTree, activeSeed, density = 1 }) {
  const n = Math.round(count * density);
  const items = useMemo(() => {
    const r = rnd(2025);
    return Array.from({ length: n }).map(() => {
      const a = r() * Math.PI * 2;
      const rad = 4.5 + r() * 18;
      return { pos: [Math.cos(a) * rad, 0, Math.sin(a) * rad], scale: 0.5 + r() * 1.0, seed: Math.floor(r() * 1e6) };
    });
  }, [n]);
  const props = useMemo(() => {
    const r = rnd(888);
    const list = [];
    for (let i = 0; i < 26; i += 1) {
      const a = r() * Math.PI * 2;
      const rad = 4 + r() * 20;
      const type = r();
      const pos = [Math.cos(a) * rad, 0, Math.sin(a) * rad];
      if (type < 0.3) list.push({ kind: 'mush', pos, scale: 0.7 + r() * 0.8, seed: Math.floor(r() * 1e6) });
      else if (type < 0.55) list.push({ kind: 'rock', pos, scale: 0.6 + r() * 1.2, seed: Math.floor(r() * 1e6) });
      else if (type < 0.8) list.push({ kind: 'bush', pos, scale: 0.7 + r() * 1.0, seed: Math.floor(r() * 1e6) });
      else list.push({ kind: 'grass', pos, seed: Math.floor(r() * 1e6) });
    }
    return list;
  }, []);
  return (
    <group>
      {items.map((t, i) => <Tree key={i} pos={t.pos} scale={t.scale} seed={t.seed} onClick={onTree} highlight={t.seed === activeSeed} />)}
      {props.map((p, i) => {
        if (p.kind === 'mush') return <Mushroom key={`p${i}`} pos={p.pos} scale={p.scale} seed={p.seed} />;
        if (p.kind === 'rock') return <Rock key={`p${i}`} pos={p.pos} scale={p.scale} seed={p.seed} />;
        if (p.kind === 'bush') return <Bush key={`p${i}`} pos={p.pos} scale={p.scale} seed={p.seed} />;
        return <GrassTuft key={`p${i}`} pos={p.pos} seed={p.seed} />;
      })}
    </group>
  );
}

// Hero tree — organic, central
function HeroTree({ foliage = 3, hue = 0, scale = 1 }) {
  const g = useRef();
  useFrame(({ clock }) => {
    if (!g.current) return;
    g.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.15) * 0.08;
    g.current.rotation.z = Math.sin(clock.getElapsedTime() * 0.4) * 0.012;
  });
  const layers = Math.max(2, Math.min(5, foliage));
  const color = useMemo(() => {
    const c = new THREE.Color('#22c55e');
    c.offsetHSL(hue / 360, 0, 0);
    return c.getStyle();
  }, [hue]);
  return (
    <group ref={g} position={[0, 0, 0]} scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.36, 2.2, 8]} />
        <meshStandardMaterial color="#7c3a09" roughness={1} />
      </mesh>
      {Array.from({ length: layers }).map((_, i) => (
        <LumpyBlob key={i} y={2.0 + i * 0.58} radius={1.25 - i * 0.18} seed={9999 + i} color={color} glow={false} />
      ))}
      {layers >= 3 && (
        <>
          <mesh position={[0.55, 2.3, 0.2]}>
            <sphereGeometry args={[0.11, 12, 12]} />
            <meshStandardMaterial color="#fef9c3" emissive="#facc15" emissiveIntensity={0.7} />
          </mesh>
          <mesh position={[-0.5, 2.55, 0.35]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshStandardMaterial color="#fca5a5" emissive="#f87171" emissiveIntensity={0.6} />
          </mesh>
        </>
      )}
      <pointLight color={color} intensity={2} distance={5} position={[0, 2.8, 0]} />
    </group>
  );
}

// Floating tool orbs
function ToolOrbs({ tools, onSelect, active }) {
  const g = useRef();
  useFrame(({ clock }) => {
    if (g.current) g.current.rotation.y = clock.getElapsedTime() * 0.1;
  });
  return (
    <group ref={g} position={[0, 2.6, 0]}>
      {tools.map((t, i) => {
        const a = (i / tools.length) * Math.PI * 2;
        const r = 2.35;
        const isActive = active === t.name;
        return (
          <group key={t.name} position={[Math.cos(a) * r, Math.sin(a * 1.3) * 0.25, Math.sin(a) * r]}>
            <Float speed={1.4 + i * 0.1} rotationIntensity={0.3} floatIntensity={0.7}>
              <group
                onClick={(e) => { e.stopPropagation(); onSelect(t); }}
                onPointerOver={() => (document.body.style.cursor = 'pointer')}
                onPointerOut={() => (document.body.style.cursor = 'auto')}
              >
                <mesh scale={isActive ? 1.25 : 1}>
                  <icosahedronGeometry args={[0.28, 0]} />
                  <meshStandardMaterial color={t.color} emissive={t.color} emissiveIntensity={isActive ? 1.1 : 0.45} roughness={0.3} />
                </mesh>
                {isActive && <pointLight color={t.color} intensity={3} distance={3} />}
              </group>
            </Float>
          </group>
        );
      })}
    </group>
  );
}

// Light butterflies / fireflies — bright day version
function Butterflies({ count = 90 }) {
  const ref = useRef();
  const { pos, spd } = useMemo(() => {
    const r = rnd(77);
    const p = new Float32Array(count * 3);
    const s = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = r() * Math.PI * 2;
      const rad = 3 + r() * 17;
      p[i * 3] = Math.cos(a) * rad;
      p[i * 3 + 1] = 0.6 + r() * 5;
      p[i * 3 + 2] = Math.sin(a) * rad;
      s[i] = 0.4 + r() * 0.8;
    }
    return { pos: p, spd: s };
  }, [count]);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    const attr = ref.current.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      attr.array[i * 3] += Math.cos(t * spd[i] * 0.6 + i) * 0.001;
      attr.array[i * 3 + 1] += Math.sin(t * spd[i] + i) * 0.001;
    }
    attr.needsUpdate = true;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={pos} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.11} color="#fef9c3" transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} sizeAttenuation />
    </points>
  );
}

function Ground() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[34, 64]} />
        <meshStandardMaterial color="#dcfce7" roughness={1} />
      </mesh>
      {/* soft green vignette */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[10, 34, 64]} />
        <meshBasicMaterial color="#bbf7d0" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

function SunRig({ scroll }) {
  useFrame(({ camera }) => {
    // scroll 0..1 → orbit around garden, bright daylight
    const t = scroll * Math.PI * 0.55;
    const r = 10;
    const y = THREE.MathUtils.lerp(3.2, 6.5, scroll);
    const x = Math.sin(t) * 1.8;
    const z = r - scroll * 1.5;
    camera.position.x += (x - camera.position.x) * 0.05;
    camera.position.y += (y - camera.position.y) * 0.05;
    camera.position.z += (z - camera.position.z) * 0.05;
    camera.lookAt(0, THREE.MathUtils.lerp(1.2, 2.6, scroll), 0);
  });
  return null;
}

export const TOOL_DEFS = [
  { name: 'Linux', color: '#22c55e', desc: 'Nền đất — kernel, bash, systemd. Mọi thứ mọc từ đây.' },
  { name: 'Docker', color: '#38bdf8', desc: 'Chậu cây — đóng gói gọn, mang đi đâu cũng sống.' },
  { name: 'Kubernetes', color: '#818cf8', desc: 'Người làm vườn — tự tưới, tự tỉa, tự nhân giống.' },
  { name: 'Jenkins', color: '#f87171', desc: 'Cơn gió mùa — đẩy hạt giống qua các luống.' },
  { name: 'GitHub Actions', color: '#a78bfa', desc: 'Chim đưa thư — mỗi commit là một hạt bay.' },
  { name: 'Prometheus', color: '#facc15', desc: 'Ánh nắng — đo từng tia sáng rọi vào lá.' },
  { name: 'Grafana', color: '#fb923c', desc: 'Ống nhòm — nhìn cả khu vườn một lúc.' },
  { name: 'Nginx', color: '#4ade80', desc: 'Hàng rào — đón khách, chia luống.' },
];

export default function CanopyWorld({ scroll = 0, onTree, activeSeed, heroFoliage, heroHue, heroScale, activeTool, onTool }) {
  return (
    <Canvas shadows dpr={[1, 1.7]} gl={{ antialias: true }} style={{ position: 'fixed', inset: 0, zIndex: 0 }} onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15; }}>
      <PerspectiveCamera makeDefault position={[0, 3.2, 10]} fov={52} />
      <color attach="background" args={['#f0fdf4']} />
      <fog attach="fog" args={['#f0fdf4', 11, 32]} />

      {/* bright day lights */}
      <ambientLight intensity={0.85} color="#ffffff" />
      <directionalLight position={[8, 14, 6]} intensity={1.6} color="#fffbeb" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0002} />
      <hemisphereLight args={['#ecfdf5', '#fef9c3', 0.6]} />

      <Ground />
      <HeroTree foliage={heroFoliage} hue={heroHue} scale={heroScale} />
      <Grove onTree={onTree} activeSeed={activeSeed} />
      <ToolOrbs tools={TOOL_DEFS} onSelect={onTool} active={activeTool?.name} />
      <Butterflies />

      {/* soft clouds — simple planes */}
      <Float speed={0.6} floatIntensity={0.4}>
        <mesh position={[6, 8, -8]} scale={3}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.55} roughness={1} />
        </mesh>
      </Float>
      <Float speed={0.5} floatIntensity={0.5}>
        <mesh position={[-7, 9, -10]} scale={2.4}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.5} roughness={1} />
        </mesh>
      </Float>

      <SunRig scroll={scroll} />
    </Canvas>
  );
}
