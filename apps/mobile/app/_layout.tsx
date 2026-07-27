import { Stack } from 'expo-router';
import { UpdateModal } from '../src/components/UpdateModal';
import { LocaleProvider } from '../src/i18n/LocaleContext';

export default function RootLayout() {
  return (
    <LocaleProvider>
      <Stack screenOptions={{ headerShown: false }} />
      <UpdateModal />
    </LocaleProvider>
  );
}
