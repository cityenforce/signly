import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect, Circle, Line, Text as SvgText } from 'react-native-svg';
import { Condition } from '../types';

interface SignPlateProps {
  condition: Condition;
  scale?: number;
}

export const getRuleText = (c: Condition): string => {
  if (c.rule === 'Custom') return c.custom || 'Custom';
  if (c.rule === 'Speed Limit') return 'Speed Limit ' + (c.speed || '60');
  return c.rule || '';
};

export const getDayText = (c: Condition): string => {
  if (c.day === 'Select days') {
    return c.days && c.days.length > 0 ? c.days.join(', ') : 'Select days';
  }
  if (c.day === 'Custom') return c.dayText || 'Custom';
  return c.day || '';
};

export const getTimeText = (c: Condition): string => {
  if (c.time === 'Custom') {
    return c.start && c.end ? `${c.start}–${c.end}` : 'Custom';
  }
  if (c.time === 'Custom text') return c.timeText || '';
  return c.time || '';
};

export const SignPlate: React.FC<SignPlateProps> = ({ condition, scale = 1 }) => {
  const r = getRuleText(condition);
  const arrow = condition.arrow || '';

  // Determine Victorian AS 1742.11 standard color
  const isRed = /No Stopping|No Parking|Loading|Bus|Taxi|Speed|Give Way/.test(r);
  const isBlue = /Disabled/.test(r);
  const col = isRed ? '#C8102E' : isBlue ? '#0057B8' : '#00693E';

  const width = 100 * scale;
  const height = 150 * scale;

  if (!r) {
    return (
      <View style={[styles.wrapper, { width, height }]}>
        <Svg width={width} height={height} viewBox="0 0 120 180">
          <Rect
            x="3"
            y="3"
            width="114"
            height="174"
            rx="8"
            fill="#FFFFFF"
            stroke="#B0AEA5"
            strokeWidth="4"
            strokeDasharray="6 4"
          />
          <SvgText
            x="60"
            y="100"
            textAnchor="middle"
            fontFamily="Arial"
            fontWeight="bold"
            fontSize="36"
            fill="#B0AEA5"
          >
            ?
          </SvgText>
        </Svg>
      </View>
    );
  }

  const isMeter = /Meter/.test(r);
  const isP = /^[\d/]+P$/.test(r);
  const sub = isMeter ? 'METER' : isP ? 'TICKET' : '';
  const base = r.replace(/ (Meter)$/, '');
  const words = base.split(' ');

  const nsx = r === 'No Stopping';
  const isCircleSign = r === 'No Parking' || nsx;

  const d = getDayText(condition).toUpperCase();
  const t = getTimeText(condition).toUpperCase();

  // Helper for multi-line words
  const wrapWords = (text: string, maxLen: number) => {
    const list: string[] = [];
    let cur = '';
    text.split(' ').forEach(x => {
      if ((cur + ' ' + x).trim().length > maxLen && cur) {
        list.push(cur);
        cur = x;
      } else {
        cur = (cur + ' ' + x).trim();
      }
    });
    if (cur) list.push(cur);
    return list;
  };

  return (
    <View style={[styles.wrapper, { width, height }]}>
      <Svg width={width} height={height} viewBox="0 0 120 180">
        {/* White Sign Plate with standard border */}
        <Rect
          x="3"
          y="3"
          width="114"
          height="174"
          rx="8"
          fill="#FFFFFF"
          stroke={col}
          strokeWidth="5"
        />

        {/* Graphical Circle for No Parking / No Stopping */}
        {isCircleSign ? (
          <>
            <Circle
              cx="60"
              cy="49"
              r="30"
              fill="#FFFFFF"
              stroke="#C8102E"
              strokeWidth="6"
            />
            <SvgText
              x="60"
              y="63"
              textAnchor="middle"
              fontFamily="Arial"
              fontWeight="bold"
              fontSize="40"
              fill="#000000"
            >
              {nsx ? 'S' : 'P'}
            </SvgText>
            <Line
              x1="39"
              y1="28"
              x2="81"
              y2="70"
              stroke="#C8102E"
              strokeWidth="5"
            />
          </>
        ) : words.length === 1 ? (
          <SvgText
            x="60"
            y="58"
            textAnchor="middle"
            fontFamily="Arial"
            fontWeight="bold"
            fontSize={base.length > 8 ? 16 : base.length > 4 ? 24 : 38}
            fill={col}
          >
            {base.toUpperCase()}
          </SvgText>
        ) : (
          (() => {
            const lines = wrapWords(base.toUpperCase(), 9).slice(0, 4);
            const z = lines.length > 3 ? 13 : lines.length > 2 ? 15 : 20;
            return lines.map((line, i) => (
              <SvgText
                key={i}
                x="60"
                y={30 + i * (z + 4)}
                textAnchor="middle"
                fontFamily="Arial"
                fontWeight="bold"
                fontSize={z}
                fill={col}
              >
                {line}
              </SvgText>
            ));
          })()
        )}

        {/* Subtitle: METER or TICKET */}
        {sub ? (
          <SvgText
            x="60"
            y="82"
            textAnchor="middle"
            fontFamily="Arial"
            fontWeight="bold"
            fontSize="14"
            fill={col}
          >
            {sub}
          </SvgText>
        ) : null}

        {/* Horizontal Divider Line */}
        <Line x1="16" y1="92" x2="104" y2="92" stroke={col} strokeWidth="2" />

        {/* Time Text */}
        {t ? (
          <SvgText
            x="60"
            y="112"
            textAnchor="middle"
            fontFamily="Arial"
            fontWeight="bold"
            fontSize={t.length > 11 ? 11 : 13}
            fill={col}
          >
            {t}
          </SvgText>
        ) : null}

        {/* Day Text */}
        {d ? (
          <SvgText
            x="60"
            y="130"
            textAnchor="middle"
            fontFamily="Arial"
            fontWeight="bold"
            fontSize={d.length > 14 ? 9 : 12}
            fill={col}
          >
            {d}
          </SvgText>
        ) : null}

        {/* Directional Arrow */}
        {arrow ? (
          <SvgText
            x="60"
            y="168"
            textAnchor="middle"
            fontFamily="Arial"
            fontWeight="bold"
            fontSize="32"
            fill={col}
          >
            {arrow}
          </SvgText>
        ) : null}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginRight: 10,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
});
