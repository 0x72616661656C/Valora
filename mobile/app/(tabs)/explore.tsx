import { router } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeButton } from '@/components/platform-native-controls';
import { useUserSession } from '@/contexts/user-session';
import { useAppFeedback } from '@/hooks/use-app-feedback';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getAppTheme } from '@/lib/app-theme';

export default function ProfileScreen() {
  const { user, clearUserSession, isLoadingSession } = useUserSession();
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);
  const feedback = useAppFeedback();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const hasNotifiedLockedAccessRef = useRef(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setEmail(user.email);
    setPhone(user.phone);
  }, [user]);

  useEffect(() => {
    if (!isFocused) {
      hasNotifiedLockedAccessRef.current = false;
      return;
    }

    if (isLoadingSession || user) return;

    router.replace('/');;
  }, [feedback, isFocused, isLoadingSession, user]);

  const logout = async () => {
    await clearUserSession();
    setFullName('');
    setEmail('');
    setPhone('');
    feedback.info('Sessão encerrada', 'Você saiu da conta.');
    router.replace('/');
  };

  return (
    <>
      <ScrollView
        className="flex-1"
        contentContainerClassName="p-5 gap-5"
        contentContainerStyle={{
          paddingBottom: insets.bottom + (Platform.OS === 'android' ? 80 : 56),
        }}
        style={{ backgroundColor: theme.background }}
      >
        <View
          className="p-5"
          style={{
            borderRadius: theme.androidCardRadius,
            backgroundColor: theme.card,
            borderColor: theme.border,
            borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
          }}
        >
          <Text className="text-xl font-bold" style={{ color: theme.text }}>
            Perfil e Segurança
          </Text>
          <Text className="mt-2" style={{ color: theme.textMuted }}>
            Acesse seus dados rapidamente e abra o painel de edição quando precisar atualizar.
          </Text>
        </View>

        {isLoadingSession ? (
          <View
            className="p-4"
            style={{
              borderRadius: theme.androidCardRadius,
              backgroundColor: theme.card,
              borderColor: theme.border,
              borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
            }}
          >
            <Text style={{ color: theme.textMuted }}>Carregando sessão...</Text>
          </View>
        ) : !user ? (
          <View
            className="p-4"
            style={{
              borderRadius: theme.androidCardRadius,
              backgroundColor: theme.card,
              borderColor: theme.border,
              borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
            }}
          >
            <Text style={{ color: theme.textMuted }}>
              Nenhuma conta ativa. Faça cadastro na aba Denúncia.
            </Text>
          </View>
        ) : (
          <View
            className="gap-3 p-4"
            style={{
              borderRadius: theme.androidCardRadius,
              backgroundColor: theme.card,
              borderColor: theme.border,
              borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
            }}
          >
            <Text className="text-base font-semibold" style={{ color: theme.text }}>
              Informações da conta
            </Text>
            <Text style={{ color: theme.textMuted }}>Nome: {fullName || '-'}</Text>
            <Text style={{ color: theme.textMuted }}>Telefone: {phone || '-'}</Text>
            <Text style={{ color: theme.textMuted }}>E-mail: {email || '-'}</Text>

            <NativeButton label="Editar informações" onPress={() => router.push('/modal')} />
            <NativeButton onPress={logout} label="Sair da conta" tone="danger" />
          </View>
        )}
      </ScrollView>
    </>
  );
}
