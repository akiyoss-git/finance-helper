import React, { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { useTheme } from '@/theme/ThemeProvider';

export interface AreaChartProps {
  values: number[];
  labels?: string[];
  height?: number;
  color?: string;
}

/** Blue area line chart from the statistics design ("Расходы по дням"). */
export function AreaChart({ values, labels, height = 130, color }: AreaChartProps) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const stroke = color ?? colors.blue;

  const n = values.length;
  const max = Math.max(1, ...values);
  const top = 12;
  const bottom = height - 4;
  const usable = bottom - top;

  const points = n > 0 && width > 0
    ? values.map((v, i) => ({
        x: n === 1 ? width / 2 : (i / (n - 1)) * width,
        y: bottom - (v / max) * usable,
      }))
    : [];

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = points.length > 0
    ? `${linePath} L${width} ${height} L0 ${height} Z`
    : '';
  const peakIndex = values.indexOf(Math.max(...values));
  const peak = points[peakIndex];

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Defs>
            <SvgGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={stroke} stopOpacity={0.35} />
              <Stop offset="1" stopColor={stroke} stopOpacity={0} />
            </SvgGradient>
          </Defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <Line key={f} x1={0} y1={top + usable * f} x2={width} y2={top + usable * f} stroke={colors.surfaceAlt} strokeWidth={1} />
          ))}
          {points.length > 1 ? (
            <>
              <Path d={areaPath} fill="url(#areaFill)" />
              <Path d={linePath} fill="none" stroke={stroke} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : null}
          {peak && values[peakIndex] !== undefined && values[peakIndex] > 0 ? (
            <Circle cx={peak.x} cy={peak.y} r={4} fill={stroke} stroke={colors.background} strokeWidth={2.5} />
          ) : null}
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
      {labels && labels.length > 0 ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
          {labels.map((label, i) => (
            <AppText key={i} size={10} weight="600" color={colors.textMuted}>{label}</AppText>
          ))}
        </View>
      ) : null}
    </View>
  );
}
