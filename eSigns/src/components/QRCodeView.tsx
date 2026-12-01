import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import qrcode from 'qrcode-generator';

interface QRCodeViewProps {
  value: string;
  size?: number;
}

export const QRCodeView: React.FC<QRCodeViewProps> = ({ value, size = 200 }) => {
  const { moduleCount, isDarkMatrix } = useMemo(() => {
    let qr;
    try {
      // @ts-ignore
      if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs['UTF-8']) {
        // @ts-ignore
        qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
      }
      qr = qrcode(0, 'L');
      qr.addData(value);
      qr.make();
    } catch {
      qr = qrcode(0, 'L');
      qr.addData(value.slice(0, 100));
      qr.make();
    }

    const count = qr.getModuleCount();
    const matrix: boolean[][] = [];
    for (let r = 0; r < count; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < count; c++) {
        row.push(qr.isDark(r, c));
      }
      matrix.push(row);
    }
    return { moduleCount: count, isDarkMatrix: matrix };
  }, [value]);

  const margin = 2;
  const totalCount = moduleCount + margin * 2;
  const cellSize = size / totalCount;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Rect width={size} height={size} fill="#FFFFFF" />
        {isDarkMatrix.map((row, r) =>
          row.map((isDark, c) => {
            if (!isDark) return null;
            return (
              <Rect
                key={`${r}-${c}`}
                x={(c + margin) * cellSize}
                y={(r + margin) * cellSize}
                width={cellSize + 0.2}
                height={cellSize + 0.2}
                fill="#141413"
              />
            );
          })
        )}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    overflow: 'hidden',
  },
});

