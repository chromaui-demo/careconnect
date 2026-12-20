import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ScaledText as Text } from '../../text/FontScale';
import { colors, fontFamily, fontSize, headline, radius, space } from '../../tokens/tokens';
import { ICON_NAMES, Icon, type IconName } from '../Icon/Icon';

export interface EmptyStateProps {
  /** An icon name from the CareConnect set, or any element (e.g. an AreaSign). */
  icon?: IconName | ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon = 'inbox', title, description, action }: EmptyStateProps) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.plate} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {typeof icon === 'string' ? (
          ICON_NAMES.includes(icon as IconName) ? (
            <Icon name={icon as IconName} size={26} color={colors.primary} />
          ) : null
        ) : (
          icon
        )}
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', paddingVertical: space[10], paddingHorizontal: space[6], gap: space[2] },
  plate: {
    width: 60,
    height: 60,
    borderRadius: radius.full,
    backgroundColor: colors.primarySubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[2],
  },
  title: { ...headline(fontSize.xl), color: colors.text, textAlign: 'center' },
  description: {
    fontFamily: fontFamily.body,
    fontSize: fontSize.sm + 1,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  action: { marginTop: space[3] },
});
