import { useEffect, useRef, useState } from 'react';

const LINES = [
  'Ray ơi, em ở đây rồi ♡',
  'Pod nào cũng Running ✨',
  'Nhớ commit trước khi ngủ nha~',
  'Uptime ổn lắm, yên tâm!',
  'Bạn đã thử Arcade chưa?',
  'Vườn xanh ghê, chill ha?',
];

const SPELL_LINES = [
  'Một chút phép thuật cho khu vườn ✦',
  'Deploy bình an nhé~ ✨',
  'Bùa may mắn đã được niệm!',
];

export default function Elaina() {
  const [bubble, setBubble] = useState('');
  const [action, setAction] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState(0);
  const timerRef = useRef(null);

  const say = (line) => {
    setBubble(line);
    setAction(true);
    window.setTimeout(() => setAction(false), 900);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setBubble(''), 4200);
  };

  useEffect(() => {
    let active = true;
    let next;
    const speak = () => {
      if (!active) return;
      say(LINES[Math.floor(Math.random() * LINES.length)]);
      next = window.setTimeout(speak, 10800 + Math.random() * 5000);
    };
    next = window.setTimeout(speak, 3000);
    return () => {
      active = false;
      window.clearTimeout(next);
      window.clearTimeout(timerRef.current);
    };
  }, []);

  const castSpell = () => say(SPELL_LINES[Math.floor(Math.random() * SPELL_LINES.length)]);

  const followPointer = (event) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setTilt(Math.max(-4, Math.min(4, ((event.clientX - left) / width - 0.5) * 8)));
  };

  return (
    <aside className="fixed bottom-3 left-3 z-[75] hidden select-none flex-col items-center sm:flex" aria-label="Elaina mascot">
      {bubble && <div className="elaina-dialogue mb-3 max-w-[205px] rounded-2xl rounded-bl-md px-3.5 py-2 text-[11px] font-semibold leading-snug text-violet-950"><span className="elaina-dialogue-tail" />{bubble}</div>}
      <button type="button" onClick={castSpell} onPointerEnter={() => setHovered(true)} onPointerMove={followPointer} onPointerLeave={() => { setHovered(false); setTilt(0); }} aria-label="Nói chuyện với Elaina" title="Bấm để Elaina niệm phép" className="elaina-button">
        <span className="elaina-stage" style={{ '--elaina-tilt': `${tilt}deg` }}>
          <span className={`elaina-motion${hovered ? ' is-hovered' : ''}${action ? ' is-casting' : ''}`}>
            <span className="elaina-aura" aria-hidden="true" />
            <img src={`${import.meta.env.BASE_URL}elaina-pixel.png`} alt="Elaina chibi pixel" draggable="false" className="elaina-sprite" />
            <span className="elaina-eyes" aria-hidden="true" />
            <span className="elaina-spark elaina-spark-one" aria-hidden="true">✦</span>
            <span className="elaina-spark elaina-spark-two" aria-hidden="true">✧</span>
            <span className="elaina-spark elaina-spark-three" aria-hidden="true">✦</span>
            <span className="elaina-mote elaina-mote-one" aria-hidden="true" />
            <span className="elaina-mote elaina-mote-two" aria-hidden="true" />
            <span className="elaina-mote elaina-mote-three" aria-hidden="true" />
          </span>
        </span>
      </button>
    </aside>
  );
}
