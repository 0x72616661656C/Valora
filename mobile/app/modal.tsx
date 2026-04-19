import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeButton, NativeInput } from '@/components/platform-native-controls';
import { useUserSession } from '@/contexts/user-session';
import { useAppFeedback } from '@/hooks/use-app-feedback';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getAppTheme } from '@/lib/app-theme';
import { API_BASE_URL } from '@/lib/config';

export default function ModalScreen() {
  const { user, setUserSession } = useUserSession();
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);
  const insets = useSafeAreaInsets();
  const feedback = useAppFeedback();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [formVersion, setFormVersion] = useState(0);

  useEffect(() => {
    if (!user) {
      router.back();
      return;
    }

    setFullName(user.fullName);
    setEmail(user.email);
    setPhone(user.phone);
    setFormVersion((value) => value + 1);
  }, [user]);

  const saveProfile = async () => {
    if (!user) {
      feedback.warning('Sem sessão', 'Entre novamente para editar o perfil.');
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`${API_BASE_URL}/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password: password.trim().length > 0 ? password : undefined,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? 'Falha ao salvar perfil.');
      }

      await setUserSession({
        id: payload.id,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
      });

      setPassword('');
      feedback.success('Perfil atualizado', 'Seus dados foram salvos com sucesso.');
      router.back();
    } catch (error) {
      feedback.error('Erro ao salvar', error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: theme.card }}>
      <StatusBar style={Platform.OS === 'ios' ? 'light' : 'auto'} />

      {Platform.OS === 'ios' && (
        <View
          style={{
            height: 24,
            justifyContent: 'center',
            alignItems: 'center',
            paddingTop: 8,
          }}
        >
          <View
            style={{
              width: 50,
              height: 5,
              backgroundColor: theme.textMuted,
              borderRadius: 2.5,
              opacity: 0.5,
            }}
          />
        </View>
      )}

      <ScrollView
        className="flex-1"
        style={{ backgroundColor: theme.card }}
        contentContainerClassName="gap-4"
        contentContainerStyle={{ padding: 20, paddingTop: Platform.OS === 'android' ? insets.top + 20 : 8, paddingBottom: insets.bottom + 160 }}
      >
        <View>
          <Text className="text-2xl font-bold" style={{ color: theme.text }}>
            Editar informações
          </Text>
          <Text className="text-sm mt-1" style={{ color: theme.textMuted }}>
            Atualize os dados da sua conta.
          </Text>
        </View>

        <View className="gap-3 mt-2">
          <NativeInput
            inputKey={`profile-name-${formVersion}`}
            placeholder="Nome"
            defaultValue={fullName}
            onChangeText={setFullName}
          />
          <NativeInput
            inputKey={`profile-phone-${formVersion}`}
            placeholder="Telefone"
            keyboardType="phone-pad"
            defaultValue={phone}
            onChangeText={setPhone}
          />
          <NativeInput
            inputKey={`profile-email-${formVersion}`}
            placeholder="E-mail"
            keyboardType="email-address"
            defaultValue={email}
            onChangeText={setEmail}
          />
          <NativeInput
            inputKey={`profile-password-${formVersion}`}
            placeholder="Senha (deixe vazio para manter)"
            secureTextEntry
            defaultValue={password}
            onChangeText={setPassword}
          />
        </View>
      </ScrollView>

      <View
        className="gap-3 p-5"
        style={{
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          borderTopWidth: Platform.OS === 'ios' ? 0.6 : 1,
          paddingBottom: insets.bottom + 16,
        }}
      >
        <NativeButton
          disabled={isSaving}
          onPress={saveProfile}
          label={isSaving ? 'Salvando...' : 'Salvar alterações'}
        />
        <NativeButton onPress={() => router.back()} label="Cancelar" tone="secondary" />
      </View>
    </View>
  );
}
