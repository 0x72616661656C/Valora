import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { HeroUINativeProvider } from 'heroui-native';
import { Flower } from 'lucide-react-native';
import { StyleSheet, Platform, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import '../global.css';
import { UserSessionProvider } from '@/contexts/user-session';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { ToastProvider } from '@/components/ui/toast';
import { getAppTheme } from '@/lib/app-theme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);
  const iosRed = '#DC2626';
  const headerAccent = Platform.OS === 'ios' ? iosRed : theme.error;

  return (
    <GestureHandlerRootView style={styles.root}>
      <HeroUINativeProvider>
        <UserSessionProvider>
          <ToastProvider>
            <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
              <Stack>
                <Stack.Screen
                  name="(tabs)"
                  options={{
                    headerShown: true,
                    headerStyle: {
                      backgroundColor: theme.card,
                    },
                    headerShadowVisible: Platform.OS === 'ios',
                    headerTintColor: headerAccent,
                    headerBackVisible: false,
                    headerTitleAlign: 'left',
                    headerTitle: () => (
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          marginLeft: Platform.OS === 'ios' ? -8 : 0,
                        }}
                      >
                        <Flower size={22} color={headerAccent} strokeWidth={2.5} />
                        <Text
                          style={{
                            color: theme.text,
                            marginLeft: 8,
                            fontSize: 20,
                            fontWeight: '700',
                          }}
                        >
                          Valora
                        </Text>
                      </View>
                    ),
                  }}
                />
                <Stack.Screen
                  name="modal"
                  options={{
                    presentation: 'modal',
                    headerShown: false,
                  }}
                />
              </Stack>
              <StatusBar style="auto" />
            </ThemeProvider>
          </ToastProvider>
        </UserSessionProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
  
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
