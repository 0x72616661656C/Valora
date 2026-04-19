import * as Location from 'expo-location';
import { OpenLocationCode } from 'open-location-code';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { NativeButton, NativeChoiceChip, NativeInput } from '@/components/platform-native-controls';
import { useUserSession } from '@/contexts/user-session';
import { useAppFeedback } from '@/hooks/use-app-feedback';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getAppTheme } from '@/lib/app-theme';
import { API_BASE_URL, WS_URL } from '@/lib/config';
import { REPORT_CATEGORIES, type ReportCategory, type RegisteredUser } from '@/lib/types';

const plusCodeService = new OpenLocationCode();
const ACTIVATE_HOLD_MS = 3000;
const STOP_HOLD_MS = 5000;
const HOLD_TICK_MS = 16;
const SOS_RING_SIZE = 194;
const SOS_BUTTON_SIZE = 176;
const SOS_RING_STROKE = 8;
const SOS_RING_RADIUS = (SOS_RING_SIZE - SOS_RING_STROKE) / 2;

type AckMessage = {
  event: 'ack';
  requestId?: string;
  payload: {
    ok: boolean;
    error?: string;
    report?: {
      id: string;
      categoryLabel: string;
    };
  };
};

export default function HomeScreen() {
  const { user, setUserSession, isLoadingSession, isFirstLaunch, completeOnboarding } = useUserSession();
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);
  const insets = useSafeAreaInsets();
  const feedback = useAppFeedback();
  const sosBackground = Platform.OS === 'android' ? 'rgb(252, 43, 45)' : theme.error;
  const sosBorder = Platform.OS === 'android' ? 'rgba(23, 23, 23, 0.3)' : theme.errorContainer;
  const sosShadow = Platform.OS === 'android' ? '#DC2626' : theme.error;
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isWsConnected, setIsWsConnected] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<ReportCategory>('assedio');
  const [lastReportId, setLastReportId] = useState<string | null>(null);
  const [trackingReportId, setTrackingReportId] = useState<string | null>(null);
  const [sosCountdown, setSosCountdown] = useState<number | null>(null);
  const [sosHoldProgress, setSosHoldProgress] = useState(0);
  const [stopCountdown, setStopCountdown] = useState<number | null>(null);
  const [stopHoldProgress, setStopHoldProgress] = useState(0);
  const [isHoldingSos, setIsHoldingSos] = useState(false);
  const [isHoldingStop, setIsHoldingStop] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingAcksRef = useRef<Record<string, (ack: AckMessage) => void>>({});
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const sosHoldTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sosHoldIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopHoldTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopHoldIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const sosScale = useRef(new Animated.Value(1)).current;

  const isKidnapTrackingActive = Boolean(trackingReportId);
  const isOptionsLocked = isKidnapTrackingActive;
  const isStopMode = isKidnapTrackingActive;
  const activeHoldProgress = isStopMode ? stopHoldProgress : sosHoldProgress;
  const activeCountdown = isStopMode ? stopCountdown : sosCountdown;
  const activeHoldText = isStopMode ? 'Segure 5s para desligar' : 'Segure 3s para acionar';
  const activeHoldingText = isStopMode ? 'Mantenha pressionado' : 'Mantenha pressionado';

  const ringCenter = SOS_RING_SIZE / 2;
  const ringCircumference = 2 * Math.PI * SOS_RING_RADIUS;
  const ringOffset = ringCircumference * (1 - activeHoldProgress);

  const selectedCategoryLabel = useMemo(() => {
    return REPORT_CATEGORIES.find((item) => item.value === selectedCategory)?.label ?? selectedCategory;
  }, [selectedCategory]);

  useEffect(() => {
    let isUnmounted = false;

    const connectSocket = () => {
      if (isUnmounted) return;

      const socket = new WebSocket(WS_URL);
      wsRef.current = socket;

      socket.onopen = () => setIsWsConnected(true);
      socket.onerror = () => setIsWsConnected(false);

      socket.onclose = () => {
        setIsWsConnected(false);
        if (!isUnmounted) {
          reconnectTimeoutRef.current = setTimeout(connectSocket, 1500);
        }
      };

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as AckMessage;
          if (message.event !== 'ack' || !message.requestId) return;

          const resolver = pendingAcksRef.current[message.requestId];
          if (!resolver) return;

          resolver(message);
          delete pendingAcksRef.current[message.requestId];
        } catch {
          // Ignore malformed websocket payloads.
        }
      };
    };

    connectSocket();

    return () => {
      isUnmounted = true;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      wsRef.current?.close();
      wsRef.current = null;
      if (locationSubscriptionRef.current) {
        locationSubscriptionRef.current.remove();
        locationSubscriptionRef.current = null;
      }
    };
  }, []);

  const clearSosHold = () => {
    if (sosHoldTimeoutRef.current) {
      clearTimeout(sosHoldTimeoutRef.current);
      sosHoldTimeoutRef.current = null;
    }
    if (sosHoldIntervalRef.current) {
      clearInterval(sosHoldIntervalRef.current);
      sosHoldIntervalRef.current = null;
    }
    setIsHoldingSos(false);
    setSosCountdown(null);
    setSosHoldProgress(0);
    Animated.timing(sosScale, {
      toValue: 1,
      duration: 180,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  };

  const clearStopHold = () => {
    if (stopHoldTimeoutRef.current) {
      clearTimeout(stopHoldTimeoutRef.current);
      stopHoldTimeoutRef.current = null;
    }
    if (stopHoldIntervalRef.current) {
      clearInterval(stopHoldIntervalRef.current);
      stopHoldIntervalRef.current = null;
    }
    setIsHoldingStop(false);
    setStopCountdown(null);
    setStopHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      clearSosHold();
      clearStopHold();
    };
  }, []);

  const sendWsMessage = <T,>(message: Record<string, unknown>): Promise<T> => {
    return new Promise((resolve, reject) => {
      const socket = wsRef.current;
      if (!socket || socket.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket indisponível. Verifique se o painel admin está rodando.'));
        return;
      }

      const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      pendingAcksRef.current[requestId] = (ack) => {
        if (!ack.payload.ok) {
          reject(new Error(ack.payload.error ?? 'Falha na comunicação websocket.'));
          return;
        }

        resolve(ack.payload as T);
      };

      socket.send(JSON.stringify({ ...message, requestId }));
    });
  };

  const register = async () => {
    if (!fullName || !email || !phone || !password) {
      feedback.warning('Campos obrigatórios', 'Preencha nome, e-mail, telefone e senha.');
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, phone, password }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? 'Falha ao cadastrar.');
      }

      const nextUser: RegisteredUser = {
        id: payload.id,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
      };

      await setUserSession(nextUser);
      feedback.success('Cadastro realizado', 'Agora você já pode usar o botão de emergência.');
    } catch (error) {
      feedback.error('Erro no cadastro', error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const login = async () => {
    if (!email || !password) {
      feedback.warning('Campos obrigatórios', 'Informe e-mail e senha para entrar.');
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? 'Falha ao entrar.');
      }

      const nextUser: RegisteredUser = {
        id: payload.id,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
      };

      await setUserSession(nextUser);
      setPassword('');
      feedback.success('Bem-vinda', `Olá, ${nextUser.fullName}!`);
    } catch (error) {
      feedback.error('Erro no login', error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerEmergency = async () => {
    if (!user) {
      feedback.warning('Cadastro necessário', 'Crie sua conta antes de enviar uma denúncia.');
      return;
    }

    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      feedback.warning('Permissão negada', 'Precisamos da localização para enviar a denúncia.');
      return;
    }

    try {
      setIsSubmitting(true);

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const plusCode = plusCodeService.encode(latitude, longitude);

      const ack = await sendWsMessage<{ report?: { id: string; categoryLabel: string } }>({
        event: 'create_report',
        payload: {
          userId: user.id,
          category: selectedCategory,
          latitude,
          longitude,
          plusCode,
        },
      });

      if (!ack.report?.id) {
        throw new Error('Denúncia criada sem identificação retornada.');
      }

      setLastReportId(ack.report.id);
  feedback.success('Denúncia enviada', `ID: ${ack.report.id}\nCategoria: ${selectedCategoryLabel}`);

      if (selectedCategory === 'sequestro') {
        setTrackingReportId(ack.report.id);

        if (locationSubscriptionRef.current) {
          locationSubscriptionRef.current.remove();
          locationSubscriptionRef.current = null;
        }

        const watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1000,
            distanceInterval: 0,
          },
          (watchPosition) => {
            const liveLatitude = watchPosition.coords.latitude;
            const liveLongitude = watchPosition.coords.longitude;
            const livePlusCode = plusCodeService.encode(liveLatitude, liveLongitude);

            sendWsMessage({
              event: 'update_location',
              payload: {
                reportId: ack.report?.id,
                latitude: liveLatitude,
                longitude: liveLongitude,
                plusCode: livePlusCode,
                trackingEnabled: true,
              },
            }).catch(() => {
              // Ignore transient websocket update errors and continue tracking.
            });
          }
        );

        locationSubscriptionRef.current = watcher;
      }
    } catch (error) {
      feedback.error('Erro ao denunciar', error instanceof Error ? error.message : 'Erro inesperado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const stopTracking = async () => {
    if (!trackingReportId) return;

    if (locationSubscriptionRef.current) {
      locationSubscriptionRef.current.remove();
      locationSubscriptionRef.current = null;
    }

    try {
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      await sendWsMessage({
        event: 'update_location',
        payload: {
          reportId: trackingReportId,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          plusCode: plusCodeService.encode(position.coords.latitude, position.coords.longitude),
          trackingEnabled: false,
        },
      });
    } catch {
      // Ignore to avoid blocking the UI.
    }

    setTrackingReportId(null);
    feedback.info('Rastreamento encerrado', 'A atualização automática foi finalizada.');
  };

  const startSosHold = () => {
    if (isSubmitting || isHoldingSos) return;

    const startedAt = Date.now();
    setIsHoldingSos(true);
    setSosCountdown(Math.ceil(ACTIVATE_HOLD_MS / 1000));
    setSosHoldProgress(0);
    Animated.timing(sosScale, {
      toValue: 1.08,
      duration: 220,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();

    sosHoldIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, ACTIVATE_HOLD_MS - elapsed);
      setSosHoldProgress(Math.min(1, elapsed / ACTIVATE_HOLD_MS));
      setSosCountdown(Math.max(1, Math.ceil(remaining / 1000)));
    }, HOLD_TICK_MS);

    sosHoldTimeoutRef.current = setTimeout(() => {
      setSosHoldProgress(1);
      clearSosHold();
      triggerEmergency();
    }, ACTIVATE_HOLD_MS);
  };

  const cancelSosHold = () => {
    if (!isHoldingSos) return;
    clearSosHold();
  };

  const startStopHold = () => {
    if (isSubmitting || !isKidnapTrackingActive || isHoldingStop) return;

    const startedAt = Date.now();
    setIsHoldingStop(true);
    setStopCountdown(Math.ceil(STOP_HOLD_MS / 1000));
    setStopHoldProgress(0);

    stopHoldIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(0, STOP_HOLD_MS - elapsed);
      setStopHoldProgress(Math.min(1, elapsed / STOP_HOLD_MS));
      setStopCountdown(Math.max(1, Math.ceil(remaining / 1000)));
    }, HOLD_TICK_MS);

    stopHoldTimeoutRef.current = setTimeout(() => {
      setStopHoldProgress(1);
      clearStopHold();
      stopTracking();
    }, STOP_HOLD_MS);
  };

  const cancelStopHold = () => {
    if (!isHoldingStop) return;
    clearStopHold();
  };

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-5 gap-5"
      contentContainerStyle={{
        paddingBottom: insets.bottom + (Platform.OS === 'android' ? 80 : 56),
      }}
      style={{ backgroundColor: theme.background }}
    >
        {isFirstLaunch ? (
          <View
            className="gap-4 p-5"
            style={{
              borderRadius: theme.androidCardRadius,
              backgroundColor: theme.card,
              borderColor: theme.border,
              borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
            }}
          >
            <Text className="text-xl font-bold" style={{ color: theme.text }}>
              Bem-vinda ao Valora
            </Text>
            <Text style={{ color: theme.textMuted }}>
              Aqui você pode enviar denúncias de emergência rapidamente e compartilhar localização em
              tempo real em casos críticos.
            </Text>

            <View className="gap-3">
              <View
                className="rounded-2xl p-4"
                style={{ backgroundColor: theme.cardMuted, borderColor: theme.border, borderWidth: 1 }}
              >
                <Text className="font-semibold" style={{ color: theme.text }}>
                  1. Cadastro e login
                </Text>
                <Text className="mt-1" style={{ color: theme.textMuted }}>
                  Crie sua conta ou entre com e-mail e senha.
                </Text>
              </View>
              <View
                className="rounded-2xl p-4"
                style={{ backgroundColor: theme.cardMuted, borderColor: theme.border, borderWidth: 1 }}
              >
                <Text className="font-semibold" style={{ color: theme.text }}>
                  2. Botão SOS
                </Text>
                <Text className="mt-1" style={{ color: theme.textMuted }}>
                  Segure por 3 segundos para acionar uma denúncia de emergência.
                </Text>
              </View>
              <View
                className="rounded-2xl p-4"
                style={{ backgroundColor: theme.cardMuted, borderColor: theme.border, borderWidth: 1 }}
              >
                <Text className="font-semibold" style={{ color: theme.text }}>
                  3. Sequestro e rastreamento
                </Text>
                <Text className="mt-1" style={{ color: theme.textMuted }}>
                  Em sequestro, a localização fica ativa e você pode desligar segurando por 5 segundos.
                </Text>
              </View>
            </View>

            <NativeButton label="Começar agora" onPress={completeOnboarding} tone="danger" />
          </View>
        ) : null}

        {isLoadingSession ? (
          <View
            className="p-4"
            style={{
              borderRadius: theme.androidCardRadius,
              backgroundColor: theme.card,
              borderColor: theme.border,
              borderWidth: 1,
            }}
          >
            <Text style={{ color: theme.textMuted }}>Carregando sessão...</Text>
          </View>
        ) : !user ? (
          <View
            className="gap-3 p-4"
            style={{
              borderRadius: theme.androidCardRadius,
              backgroundColor: theme.card,
              borderColor: theme.border,
              borderWidth: 1,
            }}
          >
            <View className="rounded-xl p-1" style={{ backgroundColor: theme.segmentedBackground }}>
              <View className="flex-row gap-1">
                <Pressable
                  onPress={() => setAuthMode('login')}
                  className={`flex-1 rounded-lg px-3 py-2 ${authMode === 'login' ? 'bg-white' : ''}`}
                  style={{ backgroundColor: authMode === 'login' ? theme.segmentedActive : 'transparent' }}
                >
                  <Text className="text-center font-semibold" style={{ color: theme.text }}>
                    Login
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setAuthMode('register')}
                  className={`flex-1 rounded-lg px-3 py-2 ${authMode === 'register' ? 'bg-white' : ''}`}
                  style={{ backgroundColor: authMode === 'register' ? theme.segmentedActive : 'transparent' }}
                >
                  <Text className="text-center font-semibold" style={{ color: theme.text }}>
                    Cadastro
                  </Text>
                </Pressable>
              </View>
            </View>

            <Text className="text-lg font-semibold" style={{ color: theme.text }}>
              {authMode === 'login' ? 'Entrar na conta' : 'Criar conta'}
            </Text>

            {authMode === 'register' ? (
              <NativeInput placeholder="Nome completo" defaultValue={fullName} onChangeText={setFullName} />
            ) : null}
            <NativeInput
              placeholder="E-mail"
              keyboardType="email-address"
              defaultValue={email}
              onChangeText={setEmail}
            />
            {authMode === 'register' ? (
              <NativeInput
                placeholder="Telefone"
                keyboardType="phone-pad"
                defaultValue={phone}
                onChangeText={setPhone}
              />
            ) : null}
            <NativeInput
              placeholder="Senha"
              secureTextEntry
              defaultValue={password}
              onChangeText={setPassword}
            />

            <NativeButton
              disabled={isSubmitting}
              onPress={authMode === 'login' ? login : register}
              label={isSubmitting ? 'Processando...' : authMode === 'login' ? 'Entrar' : 'Criar conta'}
            />
          </View>
        ) : (
          <View
            className="gap-4 p-4"
            style={{
              borderRadius: theme.androidCardRadius,
              backgroundColor: theme.card,
              borderColor: theme.border,
              borderWidth: 1,
            }}
          >
            <Text className="text-base" style={{ color: theme.textMuted }}>
              Protegendo: {user.fullName}
            </Text>

            <View className="items-center py-3">
              <Animated.View style={{ transform: [{ scale: sosScale }] }}>
                <View
                  style={{
                    width: SOS_RING_SIZE,
                    height: SOS_RING_SIZE,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Pressable
                    onPressIn={isStopMode ? startStopHold : startSosHold}
                    onPressOut={isStopMode ? cancelStopHold : cancelSosHold}
                    disabled={isSubmitting}
                    className="items-center justify-center rounded-full border-[8px] border-red-200 bg-red-600 shadow"
                    style={{
                      width: SOS_BUTTON_SIZE,
                      height: SOS_BUTTON_SIZE,
                      backgroundColor: sosBackground,
                      borderColor: sosBorder,
                      shadowColor: sosShadow,
                      opacity: isSubmitting ? 0.55 : 1,
                    }}
                  >
                    <Svg width={SOS_RING_SIZE} height={SOS_RING_SIZE} style={{ position: 'absolute' }}>
                      <Circle
                        cx={ringCenter}
                        cy={ringCenter}
                        r={SOS_RING_RADIUS}
                        stroke="rgba(255,255,255,0.22)"
                        strokeWidth={SOS_RING_STROKE}
                        fill="none"
                      />
                      <Circle
                        cx={ringCenter}
                        cy={ringCenter}
                        r={SOS_RING_RADIUS}
                        stroke="#FFFFFF"
                        strokeWidth={SOS_RING_STROKE}
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={`${ringCircumference} ${ringCircumference}`}
                        strokeDashoffset={ringOffset}
                        transform={`rotate(-90 ${ringCenter} ${ringCenter})`}
                      />
                    </Svg>

                    <Text className="text-center text-2xl font-extrabold tracking-wide text-white">
                      {isSubmitting
                        ? 'ENVIANDO'
                        : isStopMode
                          ? isHoldingStop
                            ? `${activeCountdown ?? 1}s`
                            : 'PARAR'
                          : isHoldingSos
                            ? `${activeCountdown ?? 1}s`
                            : 'SOS'}
                    </Text>
                    <Text className="mt-1 text-center text-xs font-semibold text-white">
                      {isStopMode
                        ? isHoldingStop
                          ? activeHoldingText
                          : activeHoldText
                        : isHoldingSos
                          ? activeHoldingText
                          : activeHoldText}
                    </Text>
                  </Pressable>
                </View>
              </Animated.View>
            </View>

            <Text className="text-center text-lg font-semibold" style={{ color: theme.text }}>
              Classifique a denúncia
            </Text>
            <View className="gap-2" style={{ opacity: isOptionsLocked ? 0.45 : 1 }}>
              {REPORT_CATEGORIES.map((item) => {
                const active = item.value === selectedCategory;
                return (
                  <NativeChoiceChip
                    key={item.value}
                    onPress={() => {
                      if (isOptionsLocked) return;
                      setSelectedCategory(item.value);
                    }}
                    label={item.label}
                    selected={active}
                  />
                );
              })}
            </View>

            {isOptionsLocked ? (
              <Text className="text-xs" style={{ color: theme.textMuted }}>
                Opções bloqueadas enquanto o rastreamento de sequestro estiver ativo.
              </Text>
            ) : null}

            {trackingReportId ? (
              <View
                className="rounded-xl p-3"
                style={{ backgroundColor: theme.warningContainer, borderColor: theme.warning, borderWidth: 1 }}
              >
                <Text className="text-sm font-medium" style={{ color: theme.warning }}>
                  Sequestro em andamento: localização em tempo real ativa.
                </Text>
                <Text className="mt-2 text-xs" style={{ color: theme.warning }}>
                  Use o botão SOS acima e segure por 5 segundos para desligar o rastreamento.
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
  );
}
