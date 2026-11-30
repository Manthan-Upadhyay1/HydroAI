import React, { useEffect, useState } from 'react';

const COLORS = ['var(--sky)', 'var(--c0)', 'var(--sun)', 'var(--coral)', '#ffffff'];

// A burst of soap bubbles. Change `fire` (a counter) to trigger one. Silent, and hidden for reduced-motion users via CSS.
export default function Confetti({ fire }) {
  const [bits, setBits] = useState([]);
  useEffect(() => {
    if (!fire) return undefined;
    const n = 26;
    setBits(
      Array.from({ length: n }, (_, i) => {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
        const d = 70 + Math.random() * 100;
        return {
          id: `${fire}-${i}`,
          dx: Math.cos(a) * d,
          dy: Math.sin(a) * d * 0.8 - 30,
          s: 9 + Math.random() * 18,
          c: COLORS[i % COLORS.length],
          delay: Math.random() * 0.18,
        };
      })
    );
    const t = setTimeout(() => setBits([]), 2300);
    return () => clearTimeout(t);
  }, [fire]);
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b) => (
        <i key={b.id} style={{ '--dx': `${b.dx}px`, '--dy': `${b.dy}px`, width: b.s, height: b.s, borderColor: b.c, animationDelay: `${b.delay}s` }} />
      ))}
    </div>
  );
}
