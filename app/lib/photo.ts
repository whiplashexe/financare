import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

export const MAX_PHOTOS = 5;
const MAX_EDGE = 1600;
const QUALITY = 0.7;

export type PhotoSource = 'camera' | 'library';

const compress = async ({ uri, width, height }: { uri: string; width: number; height: number }) => {
  const context = ImageManipulator.manipulate(uri);
  if (width >= height && width > MAX_EDGE) context.resize({ width: MAX_EDGE });
  else if (height > width && height > MAX_EDGE) context.resize({ height: MAX_EDGE });
  const image = await context.renderAsync();
  const result = await image.saveAsync({ compress: QUALITY, format: SaveFormat.JPEG });
  return result.uri;
};

export const pickPhotos = async ({
  source,
  limit,
}: {
  source: PhotoSource;
  limit: number;
}): Promise<string[]> => {
  if (limit <= 0) return [];

  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Allow camera access in Settings to take photos');
    result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
  } else {
    result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: limit > 1,
      selectionLimit: limit,
      quality: 1,
    });
  }
  if (result.canceled) return [];

  return Promise.all(
    result.assets
      .slice(0, limit)
      .map((asset) => compress({ uri: asset.uri, width: asset.width, height: asset.height }))
  );
};
