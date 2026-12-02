import { AuthScreen } from '@/components/auth.screen';
import { TemplateForm } from '@/components/template.form';
import { Text } from '@/components/ui/text';
import { useAccounts } from '@/lib/hooks/use.accounts';
import { useCategories } from '@/lib/hooks/use.categories';
import { useCreateTemplate, useTemplate, useUpdateTemplate } from '@/lib/hooks/use.templates';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

const TemplateFormScreen = () => {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const accounts = useAccounts();
  const categories = useCategories();
  const template = useTemplate({ id });
  const create = useCreateTemplate();
  const update = useUpdateTemplate();

  if (accounts.isPending || (id && template.isPending)) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (id && !template.data) {
    return (
      <View className="flex-1 items-center justify-center bg-background p-6">
        <Text className="text-muted-foreground">Template not found</Text>
      </View>
    );
  }

  return (
    <AuthScreen
      title={id ? 'Edit template' : 'New template'}
      subtitle="Save the fields you repeat so recording takes two taps">
      <TemplateForm
        template={template.data}
        accounts={accounts.data?.accounts ?? []}
        categories={categories.data ?? []}
        submitLabel={id ? 'Save changes' : 'Save template'}
        onSubmit={async (input) => {
          if (id) await update.mutateAsync({ id, input });
          else await create.mutateAsync(input);
          router.back();
        }}
      />
    </AuthScreen>
  );
};

export default TemplateFormScreen;
