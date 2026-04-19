import { Text } from '@/components/ui/text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getAppTheme } from '@/lib/app-theme';
import { AlertCircle, Check, Info, X } from 'lucide-react-native';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Dimensions,
  Platform,
  Pressable,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Gesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

export type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

export interface ToastData {
  id: string;
  title?: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
  action?: {
    label: string;
    onPress: () => void;
  };
}

interface ToastProps extends ToastData {
  onDismiss: (id: string) => void;
  index: number;
}

const { width: screenWidth } = Dimensions.get('window');
const TOAST_MARGIN = 10;
const TOAST_WIDTH = Math.min(screenWidth - 16, 500);
const TOAST_ENTER_OFFSET = -26;
const TOAST_EXIT_OFFSET = -16;
const TOAST_IN_DURATION = 220;
const TOAST_OUT_DURATION = 180;

export function Toast({
  id,
  title,
  description,
  variant = 'default',
  onDismiss,
  index,
  action,
}: ToastProps) {
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);
  const insets = useSafeAreaInsets();

  const translateY = useSharedValue(TOAST_ENTER_OFFSET);
  const translateX = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withTiming(0, { duration: TOAST_IN_DURATION });
    opacity.value = withTiming(1, { duration: TOAST_IN_DURATION });
  }, [opacity, translateY]);

  const getVariantColor = () => {
    switch (variant) {
      case 'success':
        return theme.primary;
      case 'error':
        return theme.error;
      case 'warning':
        return theme.warning;
      case 'info':
        return theme.primary;
      default:
        return theme.outline;
    }
  };

  const getIcon = () => {
    const iconProps = { size: 16, color: getVariantColor() };

    switch (variant) {
      case 'success':
        return <Check {...iconProps} />;
      case 'error':
        return <AlertCircle {...iconProps} />;
      case 'warning':
        return <AlertCircle {...iconProps} />;
      case 'info':
        return <Info {...iconProps} />;
      default:
        return <Info {...iconProps} />;
    }
  };

  const dismiss = useCallback(() => {
    const onDismissAction = () => {
      'worklet';
      runOnJS(onDismiss)(id);
    };

    translateY.value = withTiming(TOAST_EXIT_OFFSET, { duration: TOAST_OUT_DURATION });
    opacity.value = withTiming(0, { duration: TOAST_OUT_DURATION }, (finished) => {
      if (finished) {
        onDismissAction();
      }
    });
  }, [id, onDismiss, opacity, translateY]);

  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
    })
    .onEnd((event) => {
      const { translationX, velocityX } = event;

      if (
        Math.abs(translationX) > screenWidth * 0.25 ||
        Math.abs(velocityX) > 800
      ) {
        const onDismissAction = () => {
          'worklet';
          runOnJS(onDismiss)(id);
        };

        translateX.value = withTiming(
          translationX > 0 ? screenWidth : -screenWidth,
          { duration: TOAST_OUT_DURATION }
        );
        opacity.value = withTiming(0, { duration: TOAST_OUT_DURATION }, (finished) => {
          if (finished) {
            onDismissAction();
          }
        });
      } else {
        translateX.value = withTiming(0, { duration: 100 });
      }
    });

  const getTopPosition = () => {
    const baseTop = Platform.OS === 'android' ? insets.top + 16 : insets.top + 8;
    return baseTop + index * (84 + TOAST_MARGIN);
  };

  const animatedContainerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
    ],
  }));

  const toastStyle: ViewStyle = {
    position: 'absolute',
    top: getTopPosition(),
    width: TOAST_WIDTH,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 5,
    zIndex: 1000 + index,
  };

  const toastCardStyle: ViewStyle = {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.card,
    minHeight: 76,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
  };

  const iconColor = getVariantColor();

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[toastStyle, animatedContainerStyle]}>
        <Pressable onPress={dismiss}>
          <View style={toastCardStyle}>
            <View style={{ marginRight: 10 }}>{getIcon()}</View>

            <View style={{ flex: 1, minWidth: 0 }}>
              {title ? (
                <Text
                  variant='subtitle'
                  style={{
                    color: theme.text,
                    fontSize: 15,
                    fontWeight: '600',
                    marginBottom: description ? 2 : 0,
                  }}
                  numberOfLines={1}
                  ellipsizeMode='tail'
                >
                  {title}
                </Text>
              ) : null}
              {description ? (
                <Text
                  variant='caption'
                  style={{
                    color: theme.textMuted,
                    fontSize: 13,
                  }}
                  numberOfLines={2}
                  ellipsizeMode='tail'
                >
                  {description}
                </Text>
              ) : null}
            </View>

            {action ? (
              <TouchableOpacity
                onPress={action.onPress}
                style={{
                  marginLeft: 10,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  backgroundColor: iconColor,
                  borderRadius: 10,
                }}
              >
                <Text
                  variant='caption'
                  style={{
                    color: theme.textOnPrimary,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {action.label}
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              onPress={dismiss}
              style={{ marginLeft: 6, padding: 4, borderRadius: 8 }}
            >
              <X size={14} color={theme.textMuted} />
            </TouchableOpacity>
          </View>
        </Pressable>
      </Animated.View>
    </GestureDetector>
  );
}

interface ToastContextType {
  toast: (toast: Omit<ToastData, 'id'>) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

interface ToastProviderProps {
  children: React.ReactNode;
  maxToasts?: number;
}

export function ToastProvider({ children, maxToasts = 3 }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const generateId = () => Math.random().toString(36).slice(2, 11);

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current[id];
    if (timer) {
      clearTimeout(timer);
      delete timersRef.current[id];
    }

    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback(
    (toastData: Omit<ToastData, 'id'>) => {
      const id = generateId();
      const newToast: ToastData = {
        ...toastData,
        id,
        duration: toastData.duration ?? 3600,
      };

      setToasts((prev) => {
        const updated = [newToast, ...prev];
        return updated.slice(0, maxToasts);
      });

      if (newToast.duration && newToast.duration > 0) {
        timersRef.current[id] = setTimeout(() => {
          dismissToast(id);
        }, newToast.duration);
      }
    },
    [dismissToast, maxToasts]
  );

  const dismissAll = useCallback(() => {
    Object.values(timersRef.current).forEach((timer) => clearTimeout(timer));
    timersRef.current = {};
    setToasts([]);
  }, []);

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((timer) => clearTimeout(timer));
      timersRef.current = {};
    };
  }, []);

  const createVariantToast = useCallback(
    (variant: ToastVariant, title: string, description?: string) => {
      addToast({
        title,
        description,
        variant,
      });
    },
    [addToast]
  );

  const contextValue: ToastContextType = {
    toast: addToast,
    success: (title, description) =>
      createVariantToast('success', title, description),
    error: (title, description) =>
      createVariantToast('error', title, description),
    warning: (title, description) =>
      createVariantToast('warning', title, description),
    info: (title, description) =>
      createVariantToast('info', title, description),
    dismiss: dismissToast,
    dismissAll,
  };

  const containerStyle: ViewStyle = {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    pointerEvents: 'box-none',
  };

  return (
    <ToastContext.Provider value={contextValue}>
      <View style={{ flex: 1 }}>
        {children}
        <View style={containerStyle} pointerEvents='box-none'>
          {toasts.map((toast, index) => (
            <Toast
              key={toast.id}
              {...toast}
              index={index}
              onDismiss={dismissToast}
            />
          ))}
        </View>
      </View>
    </ToastContext.Provider>
  );
}
export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }

  return context;
}
