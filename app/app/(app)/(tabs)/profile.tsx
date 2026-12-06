import { MenuGroup, MenuRow } from '@/components/menu.row';
import { useTabBarSpace } from '@/components/tabs';
import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import { ApiError } from '@/lib/api/error';
import type { Appearance } from '@/lib/appearance';
import { useAuth } from '@/lib/auth/auth.context';
import { formatMoney } from '@/lib/format';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useAppearance } from '@/lib/hooks/use.appearance';
import {
  Delete02Icon,
  InformationCircleIcon,
  Logout01Icon,
  LockPasswordIcon,
  Notification01Icon,
  Tag01Icon,
  PaintBoardIcon,
  UserIcon,
  ViewIcon,
} from '@hugeicons/core-free-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { Alert, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const APPEARANCE: { value: Appearance; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

const ACCOUNT_ICON = {
  BANK: ICONS.Bank,
  EWALLET: ICONS.Ewallet,
  CASH: ICONS.Cash,
};

const initials = ({ name }: { name?: string }) =>
  (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '?';

const notificationSummary = ({ push, sendTime }: { push?: boolean; sendTime?: string }) =>
  `${sendTime ?? '08:00'} · ${push ? 'Push' : 'Email'}`;

const ProfileScreen = () => {
  const router = useRouter();
  const space = useTabBarSpace();
  const { user, signOut, signOutAll, setHideBalance } = useAuth();
  const appearance = useAppearance();
  const accounts = useAccounts();
  const hidden = user?.preferences.hide_balance ?? false;
  const notifications = user?.notification_preferences;

  const toggleHidden = (hide: boolean) =>
    setHideBalance({ hide }).catch(() =>
      Alert.alert('Failed', 'Could not update balance visibility')
    );

  const confirmSignOutAll = () =>
    Alert.alert('Sign out everywhere?', 'Every device, including this one, will be signed out.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out all',
        style: 'destructive',
        onPress: () =>
          signOutAll().catch((e) =>
            Alert.alert('Failed', e instanceof ApiError ? e.message : 'Something went wrong')
          ),
      },
    ]);

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 24, paddingBottom: space }}>
          <Text className="font-grotesk-bold text-2xl">Profile</Text>

          <View className="flex-row items-center gap-4 rounded-3xl border border-border bg-card p-5">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-primary">
              <Text className="font-grotesk-bold text-lg text-primary-foreground">
                {initials({ name: user?.name })}
              </Text>
            </View>
            <View className="flex-1 gap-0.5">
              <Text className="font-grotesk-bold text-lg" numberOfLines={1}>
                {user?.name}
              </Text>
              <Text className="text-muted-foreground" numberOfLines={1}>
                {user?.email}
              </Text>
              <Text className="text-xs text-muted-foreground">{user?.timezone}</Text>
            </View>
          </View>

          <MenuGroup title="Account">
            <MenuRow
              icon={UserIcon}
              label="Edit profile"
              value={user?.name}
              onPress={() => router.push('/edit-profile')}
            />
          </MenuGroup>

          <MenuGroup title="Accounts">
            {(accounts.data?.accounts ?? []).map((account) => (
              <MenuRow
                key={account.id}
                icon={ACCOUNT_ICON[account.type]}
                label={account.name}
                value={formatMoney({ amount: account.current_balance, hidden })}
                onPress={() => router.push('/accounts')}
              />
            ))}
            <MenuRow
              icon={ICONS.Add}
              label="Add new account"
              onPress={() => router.push('/new-account')}
            />
            {(accounts.data?.accounts.length ?? 0) > 0 ? (
              <MenuRow
                icon={ICONS.Account}
                label="Manage accounts"
                onPress={() => router.push('/accounts')}
              />
            ) : null}
          </MenuGroup>

          <MenuGroup title="Preferences">
            <MenuRow
              icon={ViewIcon}
              label="Hide balance"
              right={<Switch value={hidden} onValueChange={toggleHidden} />}
            />
            <View className="gap-3 px-4 py-3">
              <View className="flex-row items-center gap-3">
                <HugeIcon icon={PaintBoardIcon} size={20} className="text-muted-foreground" />
                <Text>Appearance</Text>
              </View>
              <View className="flex-row gap-2">
                {APPEARANCE.map((option) => (
                  <Button
                    key={option.value}
                    size="sm"
                    className="flex-1"
                    variant={option.value === appearance.value ? 'default' : 'outline'}
                    onPress={() => appearance.change(option.value)}>
                    <Text>{option.label}</Text>
                  </Button>
                ))}
              </View>
            </View>
          </MenuGroup>

          <MenuGroup title="Notifications">
            <MenuRow
              icon={Notification01Icon}
              label="Reminders"
              value={notificationSummary({
                push: notifications?.push,
                sendTime: notifications?.send_time,
              })}
              onPress={() => router.push('/notification-settings')}
            />
          </MenuGroup>

          <MenuGroup title="Security">
            <MenuRow
              icon={LockPasswordIcon}
              label="Change password"
              onPress={() => router.push('/change-password')}
            />
            <MenuRow
              icon={Logout01Icon}
              label="Sign out of all devices"
              onPress={confirmSignOutAll}
              destructive
            />
          </MenuGroup>

          <MenuGroup title="Data">
            <MenuRow
              icon={Tag01Icon}
              label="Categories"
              onPress={() => router.push('/categories')}
            />
            <MenuRow icon={Delete02Icon} label="Trash" onPress={() => router.push('/trash')} />
          </MenuGroup>

          <MenuGroup title="About">
            <MenuRow
              icon={InformationCircleIcon}
              label="Version"
              value={Constants.expoConfig?.version ?? '1.0.0'}
            />
          </MenuGroup>

          <Button variant="outline" onPress={() => signOut()}>
            <HugeIcon icon={ICONS.Logout} />
            <Text>Exit</Text>
          </Button>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default ProfileScreen;
