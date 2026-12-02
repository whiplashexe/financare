import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { ICONS } from '@/constants/icon.constant';
import type { Template } from '@/lib/api/templates';
import { Link } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';

type Props = {
  templates: Template[];
  selectedId: string;
  onSelect: (template: Template) => void;
};

export const TemplateChips = ({ templates, selectedId, onSelect }: Props) => (
  <View className="gap-3">
    <View className="flex-row items-center justify-between">
      <Label className="font-grotesk-bold">Templates</Label>
      {templates.length ? (
        <Link asChild href="/templates">
          <Pressable hitSlop={8}>
            <Text className="text-sm text-muted-foreground">Manage</Text>
          </Pressable>
        </Link>
      ) : null}
    </View>
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="gap-2">
      {templates.map((template) => (
        <Button
          key={template.id}
          size="sm"
          variant={template.id === selectedId ? 'default' : 'outline'}
          onPress={() => onSelect(template)}>
          <Text>{template.name}</Text>
        </Button>
      ))}
      <Link asChild href="/template-form">
        <Button size="sm" variant="secondary">
          <HugeIcon icon={ICONS.Add} size={16} />
          <Text>Template</Text>
        </Button>
      </Link>
    </ScrollView>
  </View>
);
