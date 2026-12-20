// The faces the native design system names in `fontFamily`
// (packages/design-system-native/src/tokens/tokens.ts): Figtree for everything
// people read, Geist Mono only for identifiers. Import only the weights in use
// so the bundle doesn't carry every cut.
import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { GeistMono_500Medium } from '@expo-google-fonts/geist-mono/500Medium';
import { useFonts } from 'expo-font';

export const fontSources = {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
  GeistMono_400Regular,
  GeistMono_500Medium,
};

/** Loads the CareConnect faces. Returns true once they are ready (or failed, so the app falls back to system fonts). */
export function useCareConnectFonts(): boolean {
  const [loaded, error] = useFonts(fontSources);
  return loaded || !!error;
}
