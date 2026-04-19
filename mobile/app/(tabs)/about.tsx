import { Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { getAppTheme } from '@/lib/app-theme';

export default function AboutScreen() {
  const colorScheme = useColorScheme();
  const theme = getAppTheme(colorScheme, Platform.OS);
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: theme.background }}
      contentContainerClassName="p-5 gap-5"
      contentContainerStyle={{
        paddingBottom: insets.bottom + (Platform.OS === 'android' ? 80 : 56),
      }}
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
          Sobre o Projeto
        </Text>
        <Text className="mt-2" style={{ color: theme.textMuted }}>
          O Valora foi desenvolvido para facilitar pedidos de ajuda em situações de risco,
          oferecendo acionamento rápido, categorias de denúncia específicas e geolocalização em
          tempo real.
        </Text>
      </View>

      <View
        className="p-5"
        style={{
          borderRadius: theme.androidCardRadius,
          backgroundColor: theme.card,
          borderColor: theme.border,
          borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
        }}
      >
        <Text className="text-lg font-semibold" style={{ color: theme.text }}>
          Nosso Intuito
        </Text>
        <Text className="mt-2" style={{ color: theme.textMuted }}>
          Conectar mulheres que precisam de proteção com equipes de monitoramento, reduzindo o tempo
          de resposta e ampliando a visibilidade de casos críticos para garantir maior segurança.
        </Text>
      </View>

      <View
        className="p-5"
        style={{
          borderRadius: theme.androidCardRadius,
          backgroundColor: theme.card,
          borderColor: theme.border,
          borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
        }}
      >
        <Text className="text-lg font-semibold" style={{ color: theme.text }}>
          Como Funciona
        </Text>
        <Text className="mt-2" style={{ color: theme.textMuted }}>
          O aplicativo envia denúncias e atualizações de localização em tempo real para o painel de
          atendimento, priorizando ocorrências ativas e mantendo um histórico completo de casos.
        </Text>
      </View>

      <View
        className="p-5"
        style={{
          borderRadius: theme.androidCardRadius,
          backgroundColor: theme.card,
          borderColor: theme.border,
          borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
        }}
      >
        <Text className="text-lg font-semibold" style={{ color: theme.text }}>
          Quem Somos
        </Text>
        <Text className="mt-2" style={{ color: theme.textMuted }}>
          Somos quatro estudantes dedicadas, curiosas e apaixonadas por aprender. Como participantes
          do projeto ISMART, tivemos a oportunidade de ampliar nossos conhecimentos, desenvolver
          habilidades e acreditar no nosso potencial de criar algo significativo. Trabalhamos em
          equipe, compartilhando ideias e superando desafios, colocando em prática tudo o que
          aprendemos.
        </Text>
      </View>

      <View
        className="p-5"
        style={{
          borderRadius: theme.androidCardRadius,
          backgroundColor: theme.card,
          borderColor: theme.border,
          borderWidth: Platform.OS === 'ios' ? 0.6 : 1,
        }}
      >
        <Text className="text-lg font-semibold" style={{ color: theme.text }}>
          Sobre o Technovation
        </Text>
        <Text className="mt-2" style={{ color: theme.textMuted }}>
          O Technovation Girls é uma competição tecnológica que incentiva meninas ao redor do mundo
          a criarem soluções inovadoras para problemas reais por meio da tecnologia e do
          empreendedorismo. Mais do que uma competição, o Technovation representa uma oportunidade
          de crescimento, protagonismo feminino e impacto social, permitindo que jovens transformem
          suas ideias em ações concretas capazes de mudar o mundo.
        </Text>
      </View>
    </ScrollView>
  );
}
