import { loadAppearance, saveAppearance, type Appearance } from '@/lib/appearance';
import { useColorScheme } from 'nativewind';
import { useCallback, useEffect, useState } from 'react';

export const useAppearance = () => {
  const { setColorScheme } = useColorScheme();
  const [value, setValue] = useState<Appearance>('system');

  useEffect(() => {
    loadAppearance().then(setValue);
  }, []);

  const change = useCallback(
    (next: Appearance) => {
      setValue(next);
      setColorScheme(next);
      saveAppearance({ value: next }).catch(() => {});
    },
    [setColorScheme]
  );

  return { value, change };
};
