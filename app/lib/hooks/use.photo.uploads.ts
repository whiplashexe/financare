import { uploadPhoto, type UploadedImage } from '@/lib/api/uploads';
import { MAX_PHOTOS, pickPhotos, type PhotoSource } from '@/lib/photo';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

export type PhotoStatus = 'uploading' | 'done' | 'failed';

export type PhotoItem = {
  key: number;
  uri: string;
  status: PhotoStatus;
  image?: UploadedImage;
  error?: string;
};

export const usePhotoUploads = () => {
  const [items, setItems] = useState<PhotoItem[]>([]);
  const counter = useRef(0);

  const patch = useCallback((key: number, change: Partial<PhotoItem>) => {
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...change } : item))
    );
  }, []);

  const upload = useCallback(
    async ({ key, uri }: { key: number; uri: string }) => {
      patch(key, { status: 'uploading', error: undefined });
      try {
        const image = await uploadPhoto({ uri });
        patch(key, { status: 'done', image });
      } catch (e) {
        patch(key, {
          status: 'failed',
          error: e instanceof Error ? e.message : 'Upload failed',
        });
      }
    },
    [patch]
  );

  const pick = useCallback(
    async ({ source }: { source: PhotoSource }) => {
      try {
        const uris = await pickPhotos({ source, limit: MAX_PHOTOS - items.length });
        const added = uris.map((uri) => ({ key: ++counter.current, uri }));
        setItems((current) => [
          ...current,
          ...added.map((entry) => ({ ...entry, status: 'uploading' as const })),
        ]);
        added.forEach(upload);
      } catch (e) {
        Alert.alert('Photo', e instanceof Error ? e.message : 'Could not get the photo');
      }
    },
    [items.length, upload]
  );

  const retry = useCallback(
    ({ key }: { key: number }) => {
      const item = items.find((entry) => entry.key === key);
      if (item) upload({ key, uri: item.uri });
    },
    [items, upload]
  );

  const remove = useCallback(({ key }: { key: number }) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  return {
    items,
    pick,
    retry,
    remove,
    uploaded: items.flatMap((item) => (item.image ? [item.image] : [])),
    uploading: items.some((item) => item.status === 'uploading'),
    failed: items.filter((item) => item.status === 'failed').length,
    lastError: items.find((item) => item.status === 'failed')?.error,
  };
};

export type PhotoUploads = ReturnType<typeof usePhotoUploads>;
