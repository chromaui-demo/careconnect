import { colors, fontFamily } from '@careconnect/design-system-native';

/**
 * Shared native-stack header options: a light bar on the page ground with an
 * ink title in Figtree, an evergreen back chevron and no hairline, so a pushed
 * screen reads as part of the same calm surface as the tabs. Tab screens set
 * their own large title in the content (Screen `title`); pushed detail screens
 * keep an inline title, as iOS does for deep screens.
 */
export const stackHeader = {
  headerTintColor: colors.primaryText,
  headerStyle: { backgroundColor: colors.bg },
  headerTitleStyle: { color: colors.text, fontFamily: fontFamily.bodySemibold, fontSize: 17 },
  headerLargeTitleStyle: { color: colors.text, fontFamily: fontFamily.bodySemibold },
  headerShadowVisible: false,
  headerBackButtonDisplayMode: 'minimal' as const,
};
