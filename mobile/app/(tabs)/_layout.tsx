import { Icon, Label, NativeTabs } from 'expo-router/unstable-native-tabs';
import React from 'react';
import { Platform } from 'react-native';
import { useUserSession } from '@/contexts/user-session';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getAppTheme } from '@/lib/app-theme';

export default function TabLayout() {
  const iosRed = '#DC2626';
  const { user, isLoadingSession } = useUserSession();
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);
  const androidActiveIndicator = theme.primaryContainer;
  const isProfileLocked = !isLoadingSession && !user;
  const profileDisabledColor = theme.outline;

  return (
    <NativeTabs
      minimizeBehavior="onScrollDown"
      backgroundColor={theme.card}
      tintColor={Platform.OS === 'ios' ? iosRed : theme.primary}
      iconColor={{
        selected: Platform.OS === 'ios' ? iosRed : theme.primary,
        default: theme.textMuted,
      }}
      labelStyle={{
        selected: {
          color: Platform.OS === 'ios' ? iosRed : theme.primary,
        },
        default: { color: theme.textMuted },
      }}
    >
      <NativeTabs.Trigger
        name="index"
        options={{
          indicatorColor: Platform.OS === 'android' ? androidActiveIndicator : undefined,
        }}
      >
        <Icon sf="shield.fill" drawable="ic_menu_compass" />
        <Label>Denuncia</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="explore"
        options={{
          indicatorColor:
            Platform.OS === 'android' ? (isProfileLocked ? 'transparent' : androidActiveIndicator) : undefined,
        }}
      >
        <NativeTabs.Trigger.TabBar
          iconColor={isProfileLocked ? profileDisabledColor : undefined}
          labelStyle={isProfileLocked ? { color: profileDisabledColor } : undefined}
        />
        <Icon sf="person.fill" drawable="ic_menu_myplaces" />
        <Label>Perfil</Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger
        name="about"
        options={{
          indicatorColor: Platform.OS === 'android' ? androidActiveIndicator : undefined,
        }}
      >
        <Icon sf="info.circle.fill" drawable="ic_menu_info_details" />
        <Label>Sobre</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
