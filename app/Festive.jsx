'use client';
import { useEffect, useState } from 'react';

export function Snow() {
  const [flakes, setFlakes] = useState([]);
  useEffect(() => {
    setFlakes(Array.from({ length: 28 }, () => ({
      left: Math.random() * 100, size: 8 + Math.random() * 14,
      dur: 7 + Math.random() * 9, delay: -Math.random() * 14,
    })));
  }, []);
  return (
    <div id="snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <span key={i} className="f" style={{ left: f.left + '%', fontSize: f.size, animationDuration: f.dur + 's', animationDelay: f.delay + 's' }}>❄</span>
      ))}
    </div>
  );
}

export function Lights() {
  return <div className="lights" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>;
}
