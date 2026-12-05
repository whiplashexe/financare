import { AuthScreen } from '@/components/auth.screen';
import { FormField } from '@/components/form.field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { applyApiError } from '@/lib/api/form.errors';
import { useAuth } from '@/lib/auth/auth.context';
import { deviceTimezone, filterTimezones, listTimezones } from '@/lib/timezone';
import { cn } from '@/lib/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import z from 'zod';

const schema = z.object({
  name: z.string().trim().min(1, 'name required').max(100, 'max 100 characters'),
});

type Values = z.infer<typeof schema>;

const EditProfileScreen = () => {
  const router = useRouter();
  const { user, saveProfile } = useAuth();
  const [timezone, setTimezone] = useState(user?.timezone ?? deviceTimezone());
  const [query, setQuery] = useState('');
  const [picking, setPicking] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const zones = useMemo(() => listTimezones(), []);
  const matches = useMemo(() => filterTimezones({ zones, query }), [zones, query]);
  const device = deviceTimezone();

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: user?.name ?? '' },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const input: { name?: string; timezone?: string } = {};
    if (values.name !== user?.name) input.name = values.name;
    if (timezone !== user?.timezone) input.timezone = timezone;
    if (!input.name && !input.timezone) {
      router.back();
      return;
    }
    try {
      await saveProfile(input);
      router.back();
    } catch (e) {
      setFormError(applyApiError(e, setError, ['name']));
    }
  });

  return (
    <AuthScreen title="Edit profile">
      <FormField control={control} name="name" label="Name" autoCapitalize="words" />
      <View className="gap-3">
        <Label className="font-grotesk-bold">Timezone</Label>
        <Pressable
          onPress={() => setPicking((current) => !current)}
          className={cn(
            'h-10 justify-center rounded-full border border-input px-3',
            picking && 'border-primary'
          )}>
          <Text className="font-grotesk">{timezone}</Text>
        </Pressable>
        {picking ? (
          <View className="gap-3 rounded-3xl border border-border bg-card p-3">
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder="Search city or region"
              autoCapitalize="none"
              autoCorrect={false}
              className="font-grotesk"
            />
            {device !== timezone ? (
              <Button
                size="sm"
                variant="secondary"
                onPress={() => {
                  setTimezone(device);
                  setPicking(false);
                }}>
                <Text>Use device timezone ({device})</Text>
              </Button>
            ) : null}
            {matches.length === 0 ? (
              <Text className="px-1 text-sm text-muted-foreground">No timezone found</Text>
            ) : (
              matches.map((zone) => (
                <Pressable
                  key={zone}
                  onPress={() => {
                    setTimezone(zone);
                    setPicking(false);
                    setQuery('');
                  }}
                  className="rounded-xl px-2 py-2 active:bg-muted">
                  <Text className={cn(zone === timezone && 'font-grotesk-bold')}>{zone}</Text>
                </Pressable>
              ))
            )}
          </View>
        ) : null}
        <Text className="text-sm text-muted-foreground">
          Changing it reschedules reminders that have not been sent yet
        </Text>
      </View>
      {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
      <Button onPress={() => submit()} disabled={isSubmitting}>
        <Text>{isSubmitting ? 'Saving...' : 'Save'}</Text>
      </Button>
    </AuthScreen>
  );
};

export default EditProfileScreen;
