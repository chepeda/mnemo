import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold } from "@expo-google-fonts/figtree";
import { SourceSerif4_600SemiBold, SourceSerif4_600SemiBold_Italic } from "@expo-google-fonts/source-serif-4";
import { JetBrainsMono_400Regular, JetBrainsMono_600SemiBold } from "@expo-google-fonts/jetbrains-mono";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StyleSheet, View, useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import MnemoDrawer from "@/components/navigation/MnemoDrawer";
import FloatingHelpButton from "@/components/help/FloatingHelpButton";
import HelpPopover from "@/components/help/HelpPopover";
import { HelpProvider } from "@/context/HelpContext";
import { AppSettingsProvider } from "@/context/AppSettingsContext";
import { Mode1DrawerNavigationProvider } from "@/context/Mode1DrawerNavigationContext";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded, fontsError] = useFonts({
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    SourceSerif4_600SemiBold,
    SourceSerif4_600SemiBold_Italic,
    JetBrainsMono_400Regular,
    JetBrainsMono_600SemiBold,
  });

  // Der bestehende AnimatedSplashOverlay blendet den nativen Splash aus.
  // Bei Ladefehler trotzdem mit System-Fallback rendern statt haengenzubleiben.
  if (!fontsLoaded && !fontsError) return null;

  return (
    <AppSettingsProvider>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <Mode1DrawerNavigationProvider>
          <HelpProvider>
            <View style={styles.shell}>
              <MnemoDrawer>
                <Stack screenOptions={{ headerShown: false }}>
                  <Stack.Screen name="index" />
                  <Stack.Screen name="settings" />
                  <Stack.Screen name="training/index" />
                  <Stack.Screen name="training/list-trainer" />
                  <Stack.Screen name="training/survival" />
                  <Stack.Screen name="training/classic" />
                  <Stack.Screen name="training/account-number" />
                  <Stack.Screen name="training/password" />
                  <Stack.Screen name="major/assignment" />
                  <Stack.Screen name="major/list" />
                  <Stack.Screen name="about/method" />
                  <Stack.Screen name="about/research" />
                  <Stack.Screen name="about/project" />
                  <Stack.Screen name="explore" />
                </Stack>
              </MnemoDrawer>
              <HelpPopover />
              <FloatingHelpButton />
              <AnimatedSplashOverlay />
            </View>
          </HelpProvider>
        </Mode1DrawerNavigationProvider>
      </ThemeProvider>
    </AppSettingsProvider>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
});
