import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';

type Props = {
  visible: boolean;
  initialName: string;
  saving: boolean;
  error: string | null;
  onCancel: () => void;
  onSave: (name: string) => void;
};

export const SaveTemplateDialog = ({
  visible,
  initialName,
  saving,
  error,
  onCancel,
  onSave,
}: Props) => {
  const [name, setName] = useState(initialName.slice(0, 50));
  const trimmed = name.trim();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}>
        <Pressable className="flex-1 justify-center bg-black/50 p-6" onPress={onCancel}>
          <Pressable className="gap-4 rounded-3xl bg-card p-5" onPress={() => {}}>
            <View className="gap-1">
              <Text className="font-grotesk-bold text-xl">Save as template</Text>
              <Text className="text-sm text-muted-foreground">
                Reuse this transaction in two taps. Receipt photos are not copied.
              </Text>
            </View>
            <Input
              value={name}
              onChangeText={setName}
              placeholder="Office lunch"
              maxLength={50}
              autoFocus
              className="font-grotesk"
              accessibilityLabel="Template name"
            />
            {error ? <Text className="text-sm text-destructive">{error}</Text> : null}
            <View className="flex-row gap-2">
              <Button variant="outline" className="flex-1" onPress={onCancel} disabled={saving}>
                <Text>Cancel</Text>
              </Button>
              <Button
                className="flex-1"
                onPress={() => onSave(trimmed)}
                disabled={saving || trimmed.length === 0}>
                <Text>{saving ? 'Saving...' : 'Save'}</Text>
              </Button>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
};
