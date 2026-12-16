// Vector e-bike illustration on a white studio background, tinted to the selected
// colour so the image always matches the variant. Swap for licensed studio photography in production.
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { COLOURS, type BikeStyle, type ColourId } from '@/data/products';

type Props = { style: BikeStyle; colour: ColourId; width?: number | `${number}%`; height?: number; rider?: boolean };

export default function BikeArt({ style, colour, width = '100%', height = 200, rider = false }: Props) {
  const frame = COLOURS[colour].hex;
  const outline = colour === 'stealth-black' ? '#5A5A5A' : 'rgba(0,0,0,0.35)';
  const accent = COLOURS[colour].accent;
  const tyre = style === 'mtb' ? 9 : style === 'gravel' ? 6 : style === 'urban' ? 6 : 4;
  const r = style === 'mtb' ? 47 : 44;
  const rear = { x: 72, y: 128 };
  const front = { x: 232, y: 128 };
  const bb = { x: 142, y: 132 };
  const seatTop = { x: 126, y: 62 };
  const headTop = { x: 206, y: 56 };
  const headBottom = { x: 213, y: 84 };

  const tube = (x1: number, y1: number, x2: number, y2: number, w: number) => (
    <G>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={outline} strokeWidth={w + 2} strokeLinecap="round" />
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={frame} strokeWidth={w} strokeLinecap="round" />
    </G>
  );

  const wheel = (cx: number, cy: number) => (
    <G>
      <Circle cx={cx} cy={cy} r={r} stroke="#2A2A2A" strokeWidth={tyre + 2} fill="none" />
      <Circle cx={cx} cy={cy} r={r} stroke="#0D0D0D" strokeWidth={tyre} fill="none" />
      <Circle cx={cx} cy={cy} r={r - tyre / 2 - 3} stroke="#8C8C8C" strokeWidth={1.5} fill="none" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <Line
            key={i}
            x1={cx}
            y1={cy}
            x2={cx + Math.cos(a) * (r - tyre / 2 - 3)}
            y2={cy + Math.sin(a) * (r - tyre / 2 - 3)}
            stroke="#5C5C5C"
            strokeWidth={0.8}
          />
        );
      })}
      <Circle cx={cx} cy={cy} r={4} fill="#C0C0C0" />
    </G>
  );

  const bars =
    style === 'road' || style === 'gravel' ? (
      <Path
        d={`M ${headTop.x} ${headTop.y} L ${headTop.x + 16} ${headTop.y - 2} q 12 0 12 12 q 0 ${style === 'gravel' ? 14 : 10} -12 ${style === 'gravel' ? 14 : 10}`}
        stroke="#1A1A1A"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
    ) : (
      <G>
        <Line x1={headTop.x} y1={headTop.y} x2={headTop.x + 6} y2={headTop.y - 14} stroke="#1A1A1A" strokeWidth={4} strokeLinecap="round" />
        <Line x1={headTop.x - 4} y1={headTop.y - 16} x2={headTop.x + 20} y2={headTop.y - 12} stroke="#1A1A1A" strokeWidth={4} strokeLinecap="round" />
      </G>
    );

  return (
    <Svg width={width} height={height} viewBox={rider ? '0 -44 304 234' : '0 0 304 190'}>
      <Defs>
        <LinearGradient id="floor" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#8A0303" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#8A0303" stopOpacity="0.9" />
          <Stop offset="1" stopColor="#8A0303" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={152} cy={176} rx={130} ry={6} fill="#000" opacity={0.12} />
      <Rect x={20} y={180} width={264} height={2} fill="url(#floor)" />

      {wheel(rear.x, rear.y)}
      {wheel(front.x, front.y)}

      {style === 'urban' && (
        <G>
          <Path d={`M ${rear.x - 50} ${rear.y + 4} A 52 52 0 0 1 ${rear.x + 30} ${rear.y - 40}`} stroke="#2A2A2A" strokeWidth={4} fill="none" />
          <Path d={`M ${front.x - 30} ${front.y - 40} A 52 52 0 0 1 ${front.x + 50} ${front.y + 4}`} stroke="#2A2A2A" strokeWidth={4} fill="none" />
          <Rect x={headBottom.x + 2} y={headBottom.y - 10} width={9} height={6} rx={2} fill="#F5F5F5" />
        </G>
      )}

      {/* stays */}
      {tube(bb.x, bb.y, rear.x, rear.y, 5)}
      {tube(seatTop.x + 2, seatTop.y + 6, rear.x, rear.y, 4)}
      {/* fork */}
      {style === 'mtb'
        ? tube(headBottom.x, headBottom.y, front.x, front.y, 7)
        : tube(headBottom.x, headBottom.y, front.x, front.y, 5)}
      {/* main triangle */}
      {tube(seatTop.x, seatTop.y, bb.x, bb.y, 7)}
      {tube(seatTop.x, seatTop.y + 2, headTop.x, headTop.y + 4, 7)}
      {tube(headTop.x, headTop.y, headBottom.x, headBottom.y, 9)}
      {/* down tube with integrated battery */}
      {tube(headBottom.x - 2, headBottom.y, bb.x, bb.y - 2, 14)}
      <Line
        x1={headBottom.x - 10}
        y1={headBottom.y + 8}
        x2={bb.x + 12}
        y2={bb.y - 12}
        stroke={accent}
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.9}
      />

      {/* motor */}
      {style === 'road' ? (
        <Circle cx={rear.x} cy={rear.y} r={11} fill="#1A1A1A" stroke="#8C8C8C" strokeWidth={1.5} />
      ) : (
        <Rect x={bb.x - 13} y={bb.y - 10} width={26} height={20} rx={6} fill="#1A1A1A" stroke="#8C8C8C" strokeWidth={1.5} />
      )}
      <Circle cx={bb.x} cy={bb.y} r={8} fill="none" stroke="#8C8C8C" strokeWidth={2} />

      {/* seatpost and saddle */}
      <Line x1={seatTop.x} y1={seatTop.y} x2={seatTop.x - 3} y2={seatTop.y - 12} stroke="#1A1A1A" strokeWidth={4} />
      <Path
        d={`M ${seatTop.x - 20} ${seatTop.y - 14} q 12 -5 30 -1 l -2 4 q -14 1 -28 -3 z`}
        fill="#0D0D0D"
        stroke="#3A3A3A"
        strokeWidth={1}
      />
      {bars}
      {rider && <Rider />}
    </Svg>
  );
}

/** A rider in club kit: far leg, body, near leg and arm, helmet. */
function Rider() {
  const limb = { strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <G>
      {/* far leg (pedal up) */}
      <Path d="M 122 40 L 158 92 L 136 116" stroke="#2A2A2A" strokeWidth={11} {...limb} />
      <Path d="M 130 118 l 14 -2" stroke="#0A0A0A" strokeWidth={6} {...limb} />
      {/* torso */}
      <Path d="M 120 42 Q 150 4 180 6" stroke="#0A0A0A" strokeWidth={20} {...limb} />
      <Path d="M 128 30 Q 152 6 176 8" stroke="#B3121B" strokeWidth={4} {...limb} />
      {/* near leg (pedal down) */}
      <Path d="M 122 42 L 166 84 L 150 150" stroke="#0A0A0A" strokeWidth={12} {...limb} />
      <Path d="M 146 152 l 16 -1" stroke="#0A0A0A" strokeWidth={6} {...limb} />
      <Path d="M 156 112 L 152 146" stroke="#D9A88B" strokeWidth={8} {...limb} />
      {/* arm to the hoods */}
      <Path d="M 178 10 L 204 34 L 226 54" stroke="#0A0A0A" strokeWidth={9} {...limb} />
      <Path d="M 204 34 L 226 54" stroke="#D9A88B" strokeWidth={7} {...limb} />
      {/* head and helmet */}
      <Circle cx={196} cy={-4} r={10} fill="#D9A88B" />
      <Path d="M 182 -6 Q 190 -24 210 -12 L 206 -6 Z" fill="#C0C0C0" stroke="#8C8C8C" strokeWidth={1} />
      <Path d="M 200 -6 l 10 2" stroke="#0A0A0A" strokeWidth={3} strokeLinecap="round" />
    </G>
  );
}
