import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/error';
import type { TransactionImage } from '@/lib/api/transactions';
import { useAddPhoto, useDeletePhoto } from '@/lib/hooks/use.transactions';
import { MAX_PHOTOS, pickPhotos, type PhotoSource } from '@/lib/photo';
import { Add01Icon, Cancel01Icon } from '@hugeicons/core-free-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const errorMessage = (e: unknown) =>
  e instanceof ApiError || e instanceof Error ? e.message : 'Something went wrong';

type Props = {
  transactionId: string;
  images: TransactionImage[];
};

export const TransactionPhotos = ({ transactionId, images }: Props) => {
  const { width, height } = useWindowDimensions();
  const add = useAddPhoto();
  const remove = useDeletePhoto();
  const [viewing, setViewing] = useState<TransactionImage | null>(null);
  const room = MAX_PHOTOS - images.length;

  const addFrom = async ({ source }: { source: PhotoSource }) => {
    try {
      const uris = await pickPhotos({ source, limit: room });
      for (const uri of uris) await add.mutateAsync({ id: transactionId, uri });
    } catch (e) {
      Alert.alert('Could not add photo', errorMessage(e));
    }
  };

  const chooseSource = () =>
    Alert.alert('Add photo', undefined, [
      { text: 'Camera', onPress: () => addFrom({ source: 'camera' }) },
      { text: 'Gallery', onPress: () => addFrom({ source: 'library' }) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const confirmRemove = ({ image }: { image: TransactionImage }) =>
    Alert.alert('Delete photo?', 'This photo will be removed from the transaction.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setViewing(null);
          try {
            await remove.mutateAsync({ id: transactionId, imageId: image.id });
          } catch (e) {
            Alert.alert('Could not delete', errorMessage(e));
          }
        },
      },
    ]);

  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between">
        <Text className="font-grotesk-semibold">Photos</Text>
        <Text className="text-sm text-muted-foreground">
          {images.length}/{MAX_PHOTOS}
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2">
        {images.map((image) => (
          <Pressable key={image.id} onPress={() => setViewing(image)}>
            <Image source={{ uri: image.url }} className="h-28 w-28 rounded-2xl bg-muted" />
          </Pressable>
        ))}
        {room > 0 ? (
          <Pressable
            onPress={chooseSource}
            disabled={add.isPending}
            accessibilityLabel="Add photo"
            className="h-28 w-28 items-center justify-center gap-1 rounded-2xl border border-dashed border-border">
            {add.isPending ? (
              <ActivityIndicator />
            ) : (
              <>
                <HugeIcon icon={Add01Icon} size={22} className="text-muted-foreground" />
                <Text className="text-xs text-muted-foreground">Add photo</Text>
              </>
            )}
          </Pressable>
        ) : null}
      </ScrollView>
      <Modal visible={!!viewing} animationType="fade" onRequestClose={() => setViewing(null)}>
        <View className="flex-1 bg-black">
          <SafeAreaView style={{ flex: 1 }}>
            <View className="flex-row items-center justify-between px-4 py-2">
              <Pressable hitSlop={12} onPress={() => setViewing(null)} accessibilityLabel="Close">
                <HugeIcon icon={Cancel01Icon} size={26} className="text-white" />
              </Pressable>
              {viewing ? (
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => confirmRemove({ image: viewing })}>
                  <Text className="text-destructive">Delete</Text>
                </Button>
              ) : null}
            </View>
            {viewing ? (
              <Image
                source={{ uri: viewing.url }}
                resizeMode="contain"
                style={{ width, height: height * 0.8 }}
              />
            ) : null}
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
};
