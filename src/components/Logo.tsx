/**
 * Знак FlowPulse: линия пульса в коралловом круге — склад «живёт» и улучшается.
 * tone="tile" — коралловый круг, "dark" — чёрный круг, "mark" — только линия (на цветном фоне).
 */
export const PULSE_PATH = 'M12 34 H22 L27 22 L34 44 L40 28 L44 34 H52';

export function LogoMark({ color = '#ffffff', width = 6 }: { color?: string; width?: number }) {
  return <path d={PULSE_PATH} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />;
}

export function Logo({ size = 40, tone = 'tile' }: { size?: number; tone?: 'tile' | 'mark' | 'dark' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label="FlowPulse" role="img">
      {tone === 'tile' && <circle cx="32" cy="32" r="32" fill="#F2564D" />}
      {tone === 'dark' && <circle cx="32" cy="32" r="32" fill="#111214" />}
      <LogoMark />
    </svg>
  );
}
