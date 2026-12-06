import { Button } from '@/components/ui/button';
import { HugeIcon } from '@/components/ui/hugeicon';
import { Text } from '@/components/ui/text';
import { CATEGORY_ICON, TYPE_FALLBACK_ICON } from '@/constants/category.constant';
import { ICONS } from '@/constants/icon.constant';
import type { Category, CategoryType } from '@/lib/api/categories';
import { useCategories } from '@/lib/hooks/use.categories';
import { cn } from '@/lib/utils';
import { ArrowRight01Icon } from '@hugeicons/core-free-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TABS: { value: CategoryType; label: string }[] = [
  { value: 'OUTCOME', label: 'Outcome' },
  { value: 'INCOME', label: 'Income' },
];

const CategoryRow = ({ category, onPress }: { category: Category; onPress: () => void }) => {
  const icon = (category.icon && CATEGORY_ICON[category.icon]) || TYPE_FALLBACK_ICON[category.type];
  return (
    <Pressable onPress={onPress} className="flex-row items-center gap-3 px-4 py-3 active:bg-muted">
      <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
        <HugeIcon icon={icon} size={18} />
      </View>
      <View className="flex-1">
        <Text className="font-grotesk-medium" numberOfLines={1}>
          {category.name}
        </Text>
        {category.is_fallback ? (
          <Text className="text-xs text-muted-foreground">Receives deleted categories</Text>
        ) : null}
      </View>
      <HugeIcon icon={ArrowRight01Icon} size={16} className="text-muted-foreground" />
    </Pressable>
  );
};

const CategoriesScreen = () => {
  const router = useRouter();
  const categories = useCategories();
  const [type, setType] = useState<CategoryType>('OUTCOME');
  const items = (categories.data ?? []).filter((category) => category.type === type);

  return (
    <View className="flex-1 bg-background">
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1 }}>
        <View className="flex-row items-center justify-between px-6 pb-2 pt-4">
          <View className="flex-row items-center gap-2">
            <Pressable hitSlop={8} onPress={() => router.back()} accessibilityLabel="Back">
              <HugeIcon icon={ICONS.Arrow.Left} size={24} />
            </Pressable>
            <Text className="font-grotesk-bold text-2xl">Categories</Text>
          </View>
          <Button
            size="sm"
            onPress={() => router.push({ pathname: '/category-form', params: { type } })}>
            <HugeIcon icon={ICONS.Add} />
            <Text>Add</Text>
          </Button>
        </View>
        <View className="flex-row gap-2 px-6 pb-3">
          {TABS.map((tab) => (
            <Button
              key={tab.value}
              size="sm"
              variant={tab.value === type ? 'default' : 'outline'}
              onPress={() => setType(tab.value)}>
              <Text>{tab.label}</Text>
            </Button>
          ))}
        </View>
        <ScrollView
          refreshControl={
            <RefreshControl
              refreshing={categories.isRefetching}
              onRefresh={() => {
                categories.refetch();
              }}
            />
          }
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}>
          {categories.isPending ? (
            <ActivityIndicator />
          ) : categories.error && !categories.data ? (
            <View className="items-center gap-3 rounded-3xl border border-border p-5">
              <Text className="text-muted-foreground">Failed to load categories</Text>
              <Button size="sm" variant="outline" onPress={() => categories.refetch()}>
                <Text>Try again</Text>
              </Button>
            </View>
          ) : (
            <View className="overflow-hidden rounded-3xl border border-border bg-card">
              {items.map((category, index) => (
                <View key={category.id} className={cn(index > 0 && 'border-t border-border')}>
                  <CategoryRow
                    category={category}
                    onPress={() =>
                      router.push({ pathname: '/category-form', params: { id: category.id } })
                    }
                  />
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

export default CategoriesScreen;
