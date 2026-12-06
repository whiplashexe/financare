import { OnBoardingProvider } from '@/lib/onboarding';
import { Stack } from 'expo-router';

const AppLayout = () => {
  return (
    <OnBoardingProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="accounts" />
        <Stack.Screen name="new-account" options={{ presentation: 'modal' }} />
        <Stack.Screen name="new-transaction" options={{ presentation: 'modal' }} />
        <Stack.Screen name="transaction-detail" />
        <Stack.Screen name="edit-transaction" options={{ presentation: 'modal' }} />
        <Stack.Screen name="templates" options={{ presentation: 'modal' }} />
        <Stack.Screen name="template-form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="plan-form" options={{ presentation: 'modal' }} />
        <Stack.Screen name="plan-detail" />
        <Stack.Screen name="plan-record" options={{ presentation: 'modal' }} />
        <Stack.Screen name="edit-profile" options={{ presentation: 'modal' }} />
        <Stack.Screen name="notification-settings" options={{ presentation: 'modal' }} />
        <Stack.Screen name="change-password" options={{ presentation: 'modal' }} />
        <Stack.Screen name="trash" />
        <Stack.Screen name="categories" />
        <Stack.Screen name="category-form" options={{ presentation: 'modal' }} />
      </Stack>
    </OnBoardingProvider>
  );
};

export default AppLayout;
