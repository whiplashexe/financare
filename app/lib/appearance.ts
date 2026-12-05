import * as SecureStore from 'expo-secure-store';

export type Appearance = 'light' | 'dark' | 'system';

const KEY = 'appearance';

export const loadAppearance = async (): Promise<Appearance> => {
  const value = await SecureStore.getItemAsync(KEY).catch(() => null);
  return value === 'light' || value === 'dark' ? value : 'system';
};

export const saveAppearance = ({ value }: { value: Appearance }) =>
  SecureStore.setItemAsync(KEY, value);
