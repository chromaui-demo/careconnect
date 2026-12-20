import type { Preview } from '@storybook/react-native';
import { FontScaleProvider, MotionProvider, colors } from '@careconnect/design-system-native';
import { NavigationBar } from 'expo-navigation-bar';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useCareConnectFonts } from '../src/lib/fonts';

// Chromatic builds the Storybook app with its on-device UI turned off; that is
// the signal that a run is a capture rather than a person browsing stories.
// Motion is switched off for captures so animated components render one fixed
// frame — the same pixels on every run — instead of being excluded.
const capturing = process.env.EXPO_PUBLIC_STORYBOOK_DISABLE_UI === 'true';

// Stories render only once Figtree and Geist Mono have loaded, so no snapshot
// catches the system-font fallback mid-swap.
function FontGate({ children }: { children: ReactNode }) {
  return useCareConnectFonts() ? <>{children}</> : null;
}

// `parameters.fontScale` renders design-system text as if the OS text size
// were that multiple (e.g. 2 for the largest accessibility sizes), so large
// text layouts can be reviewed without changing simulator settings.
function Scale({ scale, children }: { scale?: number; children: ReactNode }) {
  return scale ? <FontScaleProvider scale={scale}>{children}</FontScaleProvider> : <>{children}</>;
}

// `parameters.animate: false` renders a story with motion off, as under the
// OS Reduce Motion setting: entrances, pulses and shimmers rest in place.
// Captures always render with motion off.
function Motion({ animate, children }: { animate?: boolean; children: ReactNode }) {
  return animate === undefined ? <>{children}</> : <MotionProvider animate={animate}>{children}</MotionProvider>;
}

// Android's gesture-navigation handle is drawn by the system, not the app, and
// its anti-aliased edge can differ by a shade between emulator runs. That made
// Chromatic report a rerun of the same commit as rendering differently, so
// captures hide the navigation bar. No effect on iOS.
const preview: Preview = {
  decorators: [
    (Story, { parameters }) => (
      <SafeAreaProvider>
        {capturing ? <NavigationBar hidden /> : null}
        <FontGate>
          <Motion animate={capturing ? false : parameters.animate}>
            <Scale scale={parameters.fontScale}>
              {parameters.layout === 'fullscreen' ? (
                // Screens shown under a navigation header in the app skip the top
                // inset; supply it here so no story renders under the status bar.
                // The native safe-area view measures real overlap, so screens that
                // pad themselves aren't inset twice. `statusBarBackground` can tint
                // the inset when a screen's top edge isn't the page ground.
                <SafeAreaView
                  edges={['top']}
                  style={{ flex: 1, backgroundColor: parameters.statusBarBackground ?? colors.bg }}
                >
                  <Story />
                </SafeAreaView>
              ) : (
                // Padded canvas keeps component stories clear of the status bar.
                <View style={{ flex: 1, padding: 16, paddingTop: 64, backgroundColor: colors.bg }}>
                  <Story />
                </View>
              )}
            </Scale>
          </Motion>
        </FontGate>
      </SafeAreaProvider>
    ),
  ],
};

export default preview;
