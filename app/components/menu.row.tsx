import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react-native';
import { Children, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

type RowProps = {
  icon: IconSvgElement;
  label: string;
  value?: string;
  onPress?: () => void;
  right?: ReactNode;
  destructive?: boolean;
};

export const MenuRow = ({ icon, label, value, onPress, right, destructive }: RowProps) => (
  <Pressable
    onPress={onPress}
    disabled={!onPress}
    accessibilityRole={onPress ? 'button' : undefined}
    className="min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-muted">
    <HugeIcon
      icon={icon}
      size={20}
      className={destructive ? 'text-destructive' : 'text-muted-foreground'}
    />
    <Text className={cn('flex-1', destructive && 'text-destructive')} numberOfLines={1}>
      {label}
    </Text>
    {value ? (
      <Text className="max-w-[45%] text-sm text-muted-foreground" numberOfLines={1}>
        {value}
      </Text>
    ) : null}
    {right ??
      (onPress && !destructive ? (
        <HugeIcon icon={ArrowRight01Icon} size={16} className="text-muted-foreground" />
      ) : null)}
  </Pressable>
);

export const MenuGroup = ({ title, children }: { title: string; children: ReactNode }) => {
  const rows = Children.toArray(children);
  return (
    <View className="gap-2">
      <Text className="px-1 text-sm text-muted-foreground">{title}</Text>
      <View className="overflow-hidden rounded-3xl border border-border bg-card">
        {rows.map((row, index) => (
          <View key={index}>
            {index > 0 ? <View className="ml-12 h-px bg-border" /> : null}
            {row}
          </View>
        ))}
      </View>
    </View>
  );
};
