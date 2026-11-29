import { ComponentProps } from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { Platform } from 'react-native';
import { useAuthService } from '../../src/services/AuthService';

export default function TabsLayout() {
  const { user, isLoading } = useAuthService();

  // Sessão encerrada (logout ou renovação do token falhou): volta para o login.
  if (!user && !isLoading) return <Redirect href="/(auth)/login" />;
  const isClient = user?.type !== 'prestador';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textLight,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          height: Platform.OS === 'ios' ? 88 : 64,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
          paddingTop: 10,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      {/* `href: null` esconde a aba; cada tipo de usuário vê só as suas. */}
      <Tabs.Screen name="index" options={tab('Início', 'home', isClient)} />
      <Tabs.Screen name="buscar" options={tab('Buscar', 'search', isClient)} />
      <Tabs.Screen name="agendamentos" options={tab('Agendamentos', 'calendar', isClient)} />
      <Tabs.Screen name="pedidos" options={tab('Pedidos', 'file-tray-full', !isClient)} />
      <Tabs.Screen name="servicos" options={tab('Serviços', 'construct', !isClient)} />
      <Tabs.Screen name="perfil" options={tab('Perfil', 'person', true)} />
    </Tabs>
  );
}

function tab(title: string, icon: ComponentProps<typeof Ionicons>['name'], visible: boolean) {
  return {
    title,
    href: visible ? undefined : null,
    tabBarIcon: ({ color, size }: { color: unknown; size: number }) => (
      <Ionicons name={icon} size={size} color={color as string} />
    ),
  };
}
