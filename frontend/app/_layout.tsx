import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthServiceProvider } from '../src/services/AuthService';
import { BookingServiceProvider } from '../src/services/BookingService';
import { CategoryServiceProvider } from '../src/services/CategoryService';
import { LocationServiceProvider } from '../src/services/LocationService';
import { ProviderServiceProvider } from '../src/services/ProviderService';
import { ProviderProfileServiceProvider } from '../src/services/ProviderProfileService';
import { PaymentServiceProvider } from '../src/services/PaymentService';
import { ReviewServiceProvider } from '../src/services/ReviewService';
import { PushServiceProvider } from '../src/services/PushService';
import { AccountServiceProvider } from '../src/services/AccountService';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <AuthServiceProvider>
        <PushServiceProvider>
        <AccountServiceProvider>
        <LocationServiceProvider>
        <CategoryServiceProvider>
        <ProviderServiceProvider>
        <ProviderProfileServiceProvider>
        <BookingServiceProvider>
        <PaymentServiceProvider>
        <ReviewServiceProvider>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="prestador/[id]"
              options={{ headerShown: false, presentation: 'card' }}
            />
            <Stack.Screen
              name="prestador/editar"
              options={{ headerShown: false, presentation: 'modal' }}
            />
            <Stack.Screen
              name="prestador/servico"
              options={{ headerShown: false, presentation: 'modal' }}
            />
            <Stack.Screen
              name="agendamento/novo"
              options={{ headerShown: false, presentation: 'modal' }}
            />
            <Stack.Screen
              name="pagamento/[id]"
              options={{ headerShown: false, presentation: 'modal' }}
            />
            {['conta/editar', 'conta/notificacoes', 'conta/enderecos', 'conta/endereco', 'conta/seguranca', 'conta/ajuda'].map(name => (
              <Stack.Screen key={name} name={name} options={{ headerShown: false, presentation: 'modal' }} />
            ))}
          </Stack>
        </ReviewServiceProvider>
        </PaymentServiceProvider>
        </BookingServiceProvider>
        </ProviderProfileServiceProvider>
        </ProviderServiceProvider>
        </CategoryServiceProvider>
        </LocationServiceProvider>
        </AccountServiceProvider>
        </PushServiceProvider>
      </AuthServiceProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
