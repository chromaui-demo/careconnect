import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@careconnect/api-client';
import { colors, fontFamily, shadow } from '@careconnect/design-system-native';
import { TAB_ICON_HEIGHT, tabIcon } from '../../src/components/TabIcon';

// The bar's height is built from what it holds, so the label is never clipped:
// top padding, the item's own 5pt padding above and below, the icon slot, the
// label line (which grows with the user's text size) and the home-indicator inset.
const BAR_PADDING_TOP = 6;
const ITEM_PADDING = 5;
const LABEL_GAP = 2;
const LABEL_SIZE = 12;
const LABEL_LINE = 16;
/** Breathing room under the labels on phones without a home indicator (iPhone SE). */
const MIN_BOTTOM = 4;

export default function TabsLayout() {
  const [unread, setUnread] = useState(0);
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const bottom = Math.max(insets.bottom, MIN_BOTTOM);
  const labelLine = Math.ceil(LABEL_LINE * Math.max(fontScale, 1));
  const height = BAR_PADDING_TOP + ITEM_PADDING + TAB_ICON_HEIGHT + LABEL_GAP + labelLine + ITEM_PADDING + bottom;

  useEffect(() => {
    api.portal
      .getMessagesUnreadCount()
      .then((r) => setUnread(r.count))
      .catch(() => setUnread(0));
  }, []);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // A light bar: evergreen for the active tab, secondary ink for the rest.
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.bgElevated,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height,
          paddingTop: BAR_PADDING_TOP,
          paddingBottom: bottom,
          ...shadow.sm,
        },
        tabBarLabelStyle: {
          fontFamily: fontFamily.bodyMedium,
          fontSize: LABEL_SIZE,
          lineHeight: LABEL_LINE,
          marginTop: LABEL_GAP,
        },
        tabBarBadgeStyle: {
          backgroundColor: colors.accentLight,
          color: colors.text,
          fontFamily: fontFamily.bodySemibold,
          fontSize: 11,
        },
        tabBarAllowFontScaling: true,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="visits" options={{ title: 'Visits', tabBarIcon: tabIcon('visits') }} />
      <Tabs.Screen
        name="messages"
        options={{ title: 'Messages', tabBarIcon: tabIcon('message'), tabBarBadge: unread > 0 ? unread : undefined }}
      />
    </Tabs>
  );
}
