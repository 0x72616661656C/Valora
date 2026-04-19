import { useToast, type ToastVariant } from '@/components/ui/toast';
import { Alert, Platform } from 'react-native';

export function useAppFeedback() {
  const { toast } = useToast();

  const notify = (title: string, description?: string, variant: ToastVariant = 'default') => {
    if (Platform.OS === 'ios' || Platform.OS === 'android') {
      toast({
        title,
        description,
        variant,
      });
      return;
    }

    Alert.alert(title, description);
  };

  return {
    notify,
    success: (title: string, description?: string) => notify(title, description, 'success'),
    error: (title: string, description?: string) => notify(title, description, 'error'),
    warning: (title: string, description?: string) => notify(title, description, 'warning'),
    info: (title: string, description?: string) => notify(title, description, 'info'),
  };
}
