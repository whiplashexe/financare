import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { useDebounced } from '@/lib/hooks/use.debounced';
import { useLocationSuggestions } from '@/lib/hooks/use.transactions';
import { currentPlace } from '@/lib/location';
import { useState } from 'react';
import { Control, FieldValues, Path, PathValue, useController } from 'react-hook-form';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
};

type Notice = { message: string; openSettings: boolean } | null;

export const LocationField = <T extends FieldValues>({ control, name, label }: Props<T>) => {
  const { field, fieldState } = useController({ control, name });
  const [loading, setLoading] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [focused, setFocused] = useState(false);
  const [picked, setPicked] = useState(false);

  const value = String(field.value ?? '');
  const query = useDebounced({ value: value.trim() });
  const suggestions = useLocationSuggestions({ q: query, enabled: focused });
  const options = (suggestions.data ?? []).filter(
    (item) => item.location.toLowerCase() !== value.trim().toLowerCase()
  );
  const showSuggestions = focused && !picked && options.length > 0;

  const choose = (location: string) => {
    field.onChange(location as PathValue<T, Path<T>>);
    setPicked(true);
  };

  const autoFill = async () => {
    setLoading(true);
    setNotice(null);
    const result = await currentPlace();
    setLoading(false);

    if (result.status === 'ok') {
      choose(result.place);
      return;
    }
    if (result.status === 'denied') {
      setBlocked(!result.canAskAgain);
      setNotice({
        message: result.canAskAgain
          ? 'Location access is needed to fill this in. You can still type it.'
          : 'Location access is turned off for Financare. Turn it on in Settings, or type the place.',
        openSettings: !result.canAskAgain,
      });
      return;
    }
    setNotice({
      message: 'Could not find your location. Type the place instead.',
      openSettings: false,
    });
  };

  return (
    <View className="gap-1.5">
      <Label nativeID={name}>{label}</Label>
      <View className="flex-row gap-2">
        <Input
          value={value}
          onChangeText={(text) => {
            setPicked(false);
            field.onChange(text);
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            field.onBlur();
          }}
          aria-invalid={!!fieldState.error}
          placeholder="Indomaret Sanur"
          maxLength={255}
          className="flex-1 font-grotesk"
        />
        <Button variant="outline" onPress={autoFill} disabled={loading || blocked}>
          {loading ? <ActivityIndicator /> : <Text>Auto-fill</Text>}
        </Button>
      </View>
      {showSuggestions ? (
        <View className="overflow-hidden rounded-3xl border border-border bg-card">
          {options.map((item, index) => (
            <Pressable
              key={item.location}
              onPress={() => choose(item.location)}
              className={index > 0 ? 'border-t border-border px-4 py-3' : 'px-4 py-3'}>
              <Text numberOfLines={1}>{item.location}</Text>
              <Text className="text-xs text-muted-foreground">
                Used {item.count} {item.count === 1 ? 'time' : 'times'}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {fieldState.error ? (
        <Text className="text-sm text-destructive">{fieldState.error.message}</Text>
      ) : null}
      {notice ? (
        <View className="flex-row flex-wrap items-center gap-x-2">
          <Text className="text-sm text-muted-foreground">{notice.message}</Text>
          {notice.openSettings ? (
            <Text
              className="font-grotesk-semibold text-sm underline"
              onPress={() => Linking.openSettings()}>
              Open Settings
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};
