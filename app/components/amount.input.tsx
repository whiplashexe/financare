import { Text } from '@/components/ui/text';
import { THEME } from '@/lib/theme';
import { useColorScheme } from 'nativewind';
import { useRef, useState, type ComponentRef } from 'react';
import { Control, FieldValues, Path, useController } from 'react-hook-form';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

const MAX_DIGITS = 12;
const FONT_FAMILY = 'SpaceGrotesk_700Bold';

const toDigits = ({ text }: { text: string }) =>
  text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITS);

const withDots = ({ digits }: { digits: string }) => digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const fontSizeFor = ({ length }: { length: number }) => {
  if (length > 9) return 32;
  if (length > 6) return 40;
  return 48;
};

type Props<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
  autoFocus?: boolean;
};

export const AmountInput = <T extends FieldValues>({
  control,
  name,
  label,
  autoFocus = true,
}: Props<T>) => {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [textWidth, setTextWidth] = useState(0);
  const { colorScheme } = useColorScheme();
  const palette = THEME[colorScheme ?? 'light'];
  const { field, fieldState } = useController({ control, name });

  const digits = String(field.value ?? '');
  const display = withDots({ digits });
  const fontSize = fontSizeFor({ length: digits.length });
  const lineHeight = Math.round(fontSize * 1.3);
  const textStyle = { fontFamily: FONT_FAMILY, fontSize, lineHeight };

  return (
    <Pressable onPress={() => inputRef.current?.focus()} className="items-center gap-2 py-4">
      <Text className="text-sm text-muted-foreground">{label}</Text>
      <View className="max-w-full flex-row items-center justify-center gap-2">
        <Text style={[textStyle, { color: digits ? palette.foreground : palette.mutedForeground }]}>
          Rp
        </Text>
        <TextInput
          ref={inputRef}
          value={display}
          onChangeText={(text) => field.onChange(toDigits({ text }))}
          onBlur={field.onBlur}
          autoFocus={autoFocus}
          keyboardType="number-pad"
          placeholder="0"
          placeholderTextColor={palette.mutedForeground}
          selectionColor={palette.primary}
          accessibilityLabel={label}
          aria-invalid={!!fieldState.error}
          style={[
            textStyle,
            styles.input,
            { color: palette.foreground, height: lineHeight, width: textWidth + 8 },
          ]}
        />
        <Text
          style={[textStyle, styles.measure]}
          onLayout={(event) => setTextWidth(Math.ceil(event.nativeEvent.layout.width))}>
          {display || '0'}
        </Text>
      </View>
      {fieldState.error ? (
        <Text className="text-center text-sm text-destructive">{fieldState.error.message}</Text>
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  input: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  measure: {
    position: 'absolute',
    opacity: 0,
  },
});
