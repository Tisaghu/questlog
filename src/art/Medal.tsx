// An achievement medal: a ribboned disc, gold when earned, dark iron with a keyhole when not
import { useId } from 'react';

export function Medal({ icon, on, size = 44 }: { icon: string; on: boolean; size?: number }) {
  const u = 'md' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const rim = on ? ['#fef3c7', '#f59e0b', '#78350f'] : ['#57534e', '#3f3f46', '#18181b'];
  const face = on ? ['#fde68a', '#d97706'] : ['#3f3f46', '#1c1917'];
  return (
    <svg className="medal" viewBox="0 0 40 46" width={size} height={size * 1.15} aria-hidden>
      <defs>
        <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={rim[0]} />
          <stop offset="0.5" stopColor={rim[1]} />
          <stop offset="1" stopColor={rim[2]} />
        </linearGradient>
        <radialGradient id={`${u}f`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={face[0]} />
          <stop offset="1" stopColor={face[1]} />
        </radialGradient>
      </defs>
      {/* ribbon */}
      <path d="M11 0 L19 0 L22 14 L15 18Z" fill={on ? '#7c3aed' : '#27272a'} stroke="#0b0a10" strokeWidth="0.8" />
      <path d="M29 0 L21 0 L18 14 L25 18Z" fill={on ? '#a855f7' : '#3f3f46'} stroke="#0b0a10" strokeWidth="0.8" />
      {/* disc */}
      <circle cx="20" cy="29" r="15" fill={`url(#${u}r)`} stroke="#0b0a10" strokeWidth="1" />
      <circle cx="20" cy="29" r="11.5" fill={`url(#${u}f)`} stroke={on ? '#92400e' : '#09090b'} strokeWidth="0.8" />
      {on ? (
        <text x="20" y="33.5" fontSize="12" textAnchor="middle">
          {icon}
        </text>
      ) : (
        <path d="M20 23 A3 3 0 0 1 21.6 28.6 L22.6 34 L17.4 34 L18.4 28.6 A3 3 0 0 1 20 23Z" fill="#09090b" opacity="0.8" />
      )}
      {on && <path d="M10 22 Q13 17 19 16" stroke="#fff" strokeWidth="1.2" fill="none" opacity="0.6" strokeLinecap="round" />}
    </svg>
  );
}
