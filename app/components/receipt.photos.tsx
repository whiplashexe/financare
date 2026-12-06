import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import type { PhotoUploads } from '@/lib/hooks/use.photo.uploads';
import { MAX_PHOTOS } from '@/lib/photo';
import { Camera01Icon, Cancel01Icon, Image01Icon } from '@hugeicons/core-free-icons';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';

export const ReceiptPhotos = ({ photos }: { photos: PhotoUploads }) => {
  const full = photos.items.length >= MAX_PHOTOS;

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <Label className="font-grotesk-bold">Receipt photos (optional)</Label>
        <Text className="text-sm text-muted-foreground">
          {photos.items.length}/{MAX_PHOTOS}
        </Text>
      </View>
      {photos.items.length ? (
        <View className="flex-row flex-wrap gap-3">
          {photos.items.map((item) => (
            <View key={item.key} className="h-24 w-24">
              <Pressable
                disabled={item.status !== 'failed'}
                onPress={() => photos.retry({ key: item.key })}
                className="h-24 w-24 overflow-hidden rounded-2xl bg-muted">
                <Image source={{ uri: item.uri }} className="h-24 w-24" />
                {item.status === 'uploading' ? (
                  <View className="absolute inset-0 items-center justify-center bg-black/40">
                    <ActivityIndicator color="white" />
                  </View>
                ) : null}
                {item.status === 'failed' ? (
                  <View className="absolute inset-0 items-center justify-center gap-1 bg-black/60">
                    <Text className="font-grotesk-semibold text-xs text-white">Failed</Text>
                    <Text className="text-xs text-white">Tap to retry</Text>
                  </View>
                ) : null}
              </Pressable>
              <Pressable
                hitSlop={8}
                onPress={() => photos.remove({ key: item.key })}
                accessibilityLabel="Remove photo"
                className="absolute -right-2 -top-2 h-6 w-6 items-center justify-center rounded-full bg-foreground">
                <HugeIcon icon={Cancel01Icon} size={12} className="text-background" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <View className="flex-row gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={full}
          onPress={() => photos.pick({ source: 'camera' })}>
          <HugeIcon icon={Camera01Icon} size={16} />
          <Text>Camera</Text>
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={full}
          onPress={() => photos.pick({ source: 'library' })}>
          <HugeIcon icon={Image01Icon} size={16} />
          <Text>Gallery</Text>
        </Button>
      </View>
      {photos.failed > 0 ? (
        <Text className="text-sm text-destructive">
          {photos.failed} {photos.failed === 1 ? 'photo' : 'photos'} failed to upload and will be
          skipped{photos.lastError ? `: ${photos.lastError}` : ''}
        </Text>
      ) : null}
    </View>
  );
};
