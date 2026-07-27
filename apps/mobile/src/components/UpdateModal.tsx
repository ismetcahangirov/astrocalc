import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Constants from 'expo-constants';
import { fetchLatestRelease, isNewerVersion } from '../api/githubReleaseApi';
import { useTranslation } from '../i18n/LocaleContext';

/**
 * GitHub-Releases-backed update prompt (#113): checks the repo's latest
 * release against the running app's native version — not EAS/OTA — since a
 * sideloaded APK has no update channel of its own. "Download" hands off to
 * the browser; installing the new APK over the old one is the user's job.
 */
export function UpdateModal() {
  const { t } = useTranslation();
  const [apkUrl, setApkUrl] = useState<string | null>(null);
  const checking = useRef(false);

  const check = useCallback(async () => {
    if (__DEV__ || checking.current) return;
    checking.current = true;
    try {
      const currentVersion = Constants.nativeApplicationVersion ?? Constants.expoConfig?.version;
      if (!currentVersion) return;

      const release = await fetchLatestRelease();
      if (release && isNewerVersion(currentVersion, release.version)) {
        setApkUrl(release.apkUrl ?? release.htmlUrl);
      }
    } finally {
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    check();
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') check();
    });
    return () => sub.remove();
  }, [check]);

  const download = () => {
    if (apkUrl) Linking.openURL(apkUrl);
    setApkUrl(null);
  };

  if (!apkUrl) return null;

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => setApkUrl(null)}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{t('update.title')}</Text>
          <Text style={styles.message}>{t('update.message')}</Text>
          <View style={styles.actions}>
            <Pressable accessibilityRole="button" onPress={() => setApkUrl(null)} hitSlop={8}>
              <Text style={styles.later}>{t('update.later')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={download} hitSlop={8}>
              <Text style={styles.download}>{t('update.download')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const GOLD = '#E4B95B';
const TEXT = '#F4F1FA';
const MUTED = '#6E6A80';

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#181329',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2C273F',
    padding: 20,
  },
  title: { color: TEXT, fontSize: 17, fontWeight: '700', marginBottom: 8 },
  message: { color: MUTED, fontSize: 14, lineHeight: 20, marginBottom: 20 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 24 },
  later: { color: MUTED, fontSize: 15, fontWeight: '600' },
  download: { color: GOLD, fontSize: 15, fontWeight: '700' },
});
