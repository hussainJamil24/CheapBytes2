interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
}

/**
 * Generates a deterministic, crisp visual QR-style matrix SVG for digital pickup passes.
 */
export function QrCodeSvg({ value, size = 168, className = '' }: QrCodeSvgProps) {
  const grid = 21;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) => {
    const inBox = (br: number, bc: number) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
    const drawBox = (br: number, bc: number) => {
      const lr = r - br;
      const lc = c - bc;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };
    if (inBox(0, 0)) return drawBox(0, 0);
    if (inBox(0, grid - 7)) return drawBox(0, grid - 7);
    if (inBox(grid - 7, 0)) return drawBox(grid - 7, 0);
    return null;
  };

  const cells: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const finder = isFinder(r, c);
      if (finder !== null) {
        if (finder) cells.push({ r, c });
        continue;
      }
      if ((r === 7 && (c < 8 || c >= grid - 8)) || (c === 7 && (r < 8 || r >= grid - 8))) {
        continue;
      }
      if (r === 6 || c === 6) {
        if ((r + c) % 2 === 0) cells.push({ r, c });
        continue;
      }
      const mix = Math.imul(hash ^ (r * 31 + c * 97), 2246822519) >>> 0;
      if ((mix & 3) === 0 || (mix & 7) === 5) {
        cells.push({ r, c });
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${grid + 2} ${grid + 2}`}
      role="img"
      aria-label={`Pickup pass QR code for ${value}`}
      className={`rounded-2xl bg-white p-2 border border-outline-variant/40 ${className}`}
    >
      <rect x="0" y="0" width={grid + 2} height={grid + 2} fill="#ffffff" />
      {cells.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c + 1}
          y={cell.r + 1}
          width="0.92"
          height="0.92"
          rx="0.18"
          fill="#1c1c18"
        />
      ))}
    </svg>
  );
}
