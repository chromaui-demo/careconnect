import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily, fontSize, radius, space } from '../../tokens/tokens';
import { Icon, type IconName } from '../Icon/Icon';

export type AlertTone = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
}

// A soft tint with a round leading icon in the tone's colour; no side stripe.
const palette: Record<
  AlertTone,
  { bg: string; border: string; fg: string; plate: string; ink: string; icon: IconName }
> = {
  info: {
    bg: colors.infoSubtle,
    border: colors.info,
    fg: colors.text,
    plate: colors.info,
    ink: colors.textInverse,
    icon: 'info',
  },
  success: {
    bg: colors.successSubtle,
    border: colors.success,
    fg: colors.text,
    plate: colors.success,
    ink: colors.textInverse,
    icon: 'check',
  },
  warning: {
    bg: colors.warningSubtle,
    border: colors.warning,
    fg: colors.text,
    plate: colors.warning,
    ink: colors.sign,
    icon: 'warning',
  },
  error: {
    bg: colors.errorSubtle,
    border: colors.error,
    fg: colors.text,
    plate: colors.error,
    ink: colors.textInverse,
    icon: 'error',
  },
};

export function Alert({ tone = 'info', title, children }: AlertProps) {
  const p = palette[tone];
  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      style={[styles.alert, { backgroundColor: p.bg }]}
    >
      <View style={[styles.plate, { backgroundColor: p.plate }]}>
        <Icon name={p.icon} size={14} color={p.ink} strokeWidth={2.5} />
      </View>
      <View style={styles.body}>
        {title ? <Text style={[styles.title, { color: p.fg }]}>{title}</Text> : null}
        {typeof children === 'string' ? <Text style={[styles.text, { color: p.fg }]}>{children}</Text> : children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.lg,
  },
  plate: { width: 24, height: 24, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 2, paddingTop: 2 },
  title: { fontFamily: fontFamily.bodySemibold, fontSize: fontSize.sm + 1, lineHeight: 20 },
  text: { fontFamily: fontFamily.body, fontSize: fontSize.sm, lineHeight: 20 },
});
