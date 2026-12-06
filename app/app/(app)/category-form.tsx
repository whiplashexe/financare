import { AuthScreen } from '@/components/auth.screen';
import { FormField } from '@/components/form.field';
import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';
import { CATEGORY_ICON } from '@/constants/category.constant';
import { ApiError } from '@/lib/api/error';
import { applyApiError } from '@/lib/api/form.errors';
import type { CategoryType } from '@/lib/api/categories';
import {
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '@/lib/hooks/use.categories';
import { cn } from '@/lib/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ActivityIndicator, Alert, Pressable, View } from 'react-native';
import z from 'zod';

const schema = z.object({
  name: z.string().trim().min(1, 'name required').max(50, 'max 50 characters'),
});

type Values = z.infer<typeof schema>;

const TYPES: { value: CategoryType; label: string }[] = [
  { value: 'OUTCOME', label: 'Outcome' },
  { value: 'INCOME', label: 'Income' },
];

const affectedOf = ({ error }: { error: unknown }) => {
  if (!(error instanceof ApiError) || error.code !== 'CONFIRMATION_REQUIRED') return null;
  const data = error.data as { affected_transactions?: number } | undefined;
  return data?.affected_transactions ?? 0;
};

const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong');

const CategoryFormScreen = () => {
  const router = useRouter();
  const { id, type: typeParam } = useLocalSearchParams<{ id?: string; type?: string }>();
  const categories = useCategories();
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const remove = useDeleteCategory();
  const existing = id ? categories.data?.find((category) => category.id === id) : undefined;
  const [type, setType] = useState<CategoryType>(typeParam === 'INCOME' ? 'INCOME' : 'OUTCOME');
  const [icon, setIcon] = useState<string | null>(existing?.icon ?? null);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { name: existing?.name ?? '' },
  });

  if (id && categories.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (id && !existing) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text className="text-muted-foreground">Category not found</Text>
      </View>
    );
  }

  const fallback = existing?.is_fallback ?? false;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      if (existing) {
        const input: { name?: string; icon?: string | null } = {};
        if (!fallback && values.name !== existing.name) input.name = values.name;
        if (icon !== existing.icon) input.icon = icon;
        if (Object.keys(input).length) await update.mutateAsync({ id: existing.id, input });
      } else {
        await create.mutateAsync({
          name: values.name,
          type,
          ...(icon ? { icon } : {}),
        });
      }
      router.back();
    } catch (e) {
      setFormError(applyApiError(e, setError, ['name']));
    }
  });

  const runDelete = async ({ confirm }: { confirm: boolean }) => {
    if (!existing) return;
    try {
      await remove.mutateAsync({ id: existing.id, confirm });
      router.back();
    } catch (e) {
      const affected = affectedOf({ error: e });
      if (affected === null) {
        Alert.alert('Could not delete', errorMessage(e));
        return;
      }
      Alert.alert(
        'Move transactions?',
        `${affected} ${affected === 1 ? 'transaction' : 'transactions'} in "${existing.name}" will move to Other, along with its templates and recurring plans.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => runDelete({ confirm: true }) },
        ]
      );
    }
  };

  const confirmDelete = () =>
    Alert.alert('Delete category?', `"${existing?.name}" will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => runDelete({ confirm: false }) },
    ]);

  return (
    <AuthScreen title={existing ? 'Edit category' : 'New category'}>
      {existing ? null : (
        <View className="gap-3">
          <Label className="font-grotesk-bold">Type</Label>
          <View className="flex-row gap-2">
            {TYPES.map((option) => (
              <Button
                key={option.value}
                size="sm"
                variant={option.value === type ? 'default' : 'outline'}
                onPress={() => setType(option.value)}>
                <Text>{option.label}</Text>
              </Button>
            ))}
          </View>
        </View>
      )}
      <FormField
        control={control}
        name="name"
        label="Name"
        autoCapitalize="words"
        editable={!fallback}
      />
      {fallback ? (
        <Text className="-mt-3 text-sm text-muted-foreground">
          This category receives transactions of deleted ones, so it cannot be renamed
        </Text>
      ) : null}
      <View className="gap-3">
        <Label className="font-grotesk-bold">Icon</Label>
        <View className="flex-row flex-wrap gap-3">
          {Object.entries(CATEGORY_ICON).map(([key, data]) => (
            <Pressable
              key={key}
              onPress={() => setIcon(icon === key ? null : key)}
              accessibilityLabel={key}
              className={cn(
                'h-12 w-12 items-center justify-center rounded-full border',
                icon === key ? 'border-primary bg-primary' : 'border-border bg-card'
              )}>
              <HugeIcon
                icon={data}
                size={20}
                className={icon === key ? 'text-primary-foreground' : undefined}
              />
            </Pressable>
          ))}
        </View>
      </View>
      {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
      <Button onPress={() => submit()} disabled={isSubmitting}>
        <Text>{isSubmitting ? 'Saving...' : 'Save'}</Text>
      </Button>
      {existing && !fallback ? (
        <Button variant="outline" onPress={confirmDelete} disabled={remove.isPending}>
          <Text className="text-destructive">Delete category</Text>
        </Button>
      ) : null}
    </AuthScreen>
  );
};

export default CategoryFormScreen;
