// Simple line icons drawn with react-native-svg, so they look the same on iOS, Android and web.
import Svg, { Circle, Line, Path } from 'react-native-svg';

type P = { color: string; size?: number };
const stroke = (color: string) => ({ stroke: color, strokeWidth: 1.8, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

export function BikeIcon({ color, size = 24 }: P) {
  const s = stroke(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={5.5} cy={16} r={3.8} {...s} />
      <Circle cx={18.5} cy={16} r={3.8} {...s} />
      <Path d="M5.5 16 L9.5 8.5 H15.5 L18.5 16 M9.5 8.5 L12 16 L15.5 8.5 M8.5 6.5 H11 M14.5 6 L16 6" {...s} />
    </Svg>
  );
}

export function WrenchIcon({ color, size = 24 }: P) {
  const s = stroke(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M14.7 6.3a4 4 0 0 0 5 5L21 12.6 13 20.6a2.1 2.1 0 0 1-3-3l8-8" {...s} />
      <Path d="M14.7 6.3 17.5 3.5a4 4 0 0 1 3 5" {...s} />
      <Line x1={4} y1={20} x2={9} y2={15} {...s} />
      <Path d="M3 4l4 4M5 3 3 5" {...s} />
    </Svg>
  );
}

export function CogIcon({ color, size = 24 }: P) {
  const s = stroke(color);
  const teeth = Array.from({ length: 8 }).map((_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return (
      <Line key={i} x1={12 + Math.cos(a) * 6.5} y1={12 + Math.sin(a) * 6.5} x2={12 + Math.cos(a) * 9} y2={12 + Math.sin(a) * 9} {...s} />
    );
  });
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={6.5} {...s} />
      <Circle cx={12} cy={12} r={2.5} {...s} />
      {teeth}
    </Svg>
  );
}

export function BagIcon({ color, size = 24 }: P) {
  const s = stroke(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8L5 8Z" {...s} />
      <Path d="M9 10V6.5a3 3 0 0 1 6 0V10" {...s} />
    </Svg>
  );
}

export function UserIcon({ color, size = 24 }: P) {
  const s = stroke(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={8} r={4} {...s} />
      <Path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" {...s} />
    </Svg>
  );
}
