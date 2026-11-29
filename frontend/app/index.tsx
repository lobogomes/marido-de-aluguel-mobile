import { Redirect } from 'expo-router';
import { useAuthService } from '../src/services/AuthService';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Colors } from '../src/constants/colors';
import { homeHref } from '../src/utils/navigation';

export default function Index() {
  const { user, isLoading } = useAuthService();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.white} />
      </View>
    );
  }

  if (user) {
    return <Redirect href={homeHref(user.type)} />;
  }

  return <Redirect href="/(auth)/login" />;
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.primary },
});
