import React from 'react';
import Svg, { Rect, Circle } from 'react-native-svg';

interface LogoProps {
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ size = 64 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="i-Sign">
      <Rect width="64" height="64" rx="13" fill="#D97757" />
      <Rect
        x="14"
        y="14"
        width="36"
        height="36"
        rx="6"
        transform="rotate(45 32 32)"
        fill="#F5F4ED"
      />
      <Circle cx="32" cy="22.5" r="3.2" fill="#C15F3C" />
      <Rect x="29.2" y="28.5" width="5.6" height="13" rx="2.8" fill="#C15F3C" />
    </Svg>
  );
};
