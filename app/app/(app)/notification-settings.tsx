import { AuthScreen } from '@/components/auth.screen';
import { TimeField } from '@/components/time.field';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/error';
import { useAuth } from '@/lib/auth/auth.context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';

const DEFAULT_QUIET = { start: '22:00', end: '07:00' };

const SwitchRow = ({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) => (
  <View className="flex-row items-center justify-between gap-4">
    <View className="flex-1 gap-0.5">
      <Text>{label}</Text>
      {description ? <Text className="text-sm text-muted-foreground">{description}</Text> : null}
    </View>
    <Switch value={value} onValueChange={onChange} />
  </View>
);

const NotificationSettingsScreen = () => {
  const router = useRouter();
  const { user, saveNotifications } = useAuth();
  const current = user?.notification_preferences;
  const [sendTime, setSendTime] = useState(current?.send_time ?? '08:00');
  const [quiet, setQuiet] = useState(current?.quiet_hours ?? null);
  const [push, setPush] = useState(current?.push ?? true);
  const [emailFallback, setEmailFallback] = useState(current?.email_fallback ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invalidQuiet = quiet !== null && quiet.start === quiet.end;

  const save = async () => {
    if (invalidQuiet) return;
    setSaving(true);
    setError(null);
    try {
      await saveNotifications({
        send_time: sendTime,
        quiet_hours: quiet,
        push,
        email_fallback: emailFallback,
      });
      router.back();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthScreen title="Notifications" subtitle="Choose when and how reminders reach you">
      <View className="gap-5">
        <TimeField label="Reminder time" value={sendTime} onChange={setSendTime} />
        <SwitchRow
          label="Quiet hours"
          description="Hold reminders during these hours"
          value={quiet !== null}
          onChange={(on) => setQuiet(on ? DEFAULT_QUIET : null)}
        />
        {quiet ? (
          <View className="gap-4">
            <TimeField
              label="From"
              value={quiet.start}
              onChange={(start) => setQuiet({ ...quiet, start })}
            />
            <TimeField
              label="Until"
              value={quiet.end}
              onChange={(end) => setQuiet({ ...quiet, end })}
            />
            {invalidQuiet ? (
              <Text className="text-sm text-destructive">Start and end must be different</Text>
            ) : null}
          </View>
        ) : null}
        <SwitchRow
          label="Push notifications"
          description="Send reminders to this device"
          value={push}
          onChange={setPush}
        />
        <SwitchRow
          label="Email fallback"
          description="Email you when push can't be delivered"
          value={emailFallback}
          onChange={setEmailFallback}
        />
      </View>
      {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
      <Button onPress={save} disabled={saving || invalidQuiet}>
        <Text>{saving ? 'Saving...' : 'Save'}</Text>
      </Button>
    </AuthScreen>
  );
};

export default NotificationSettingsScreen;
