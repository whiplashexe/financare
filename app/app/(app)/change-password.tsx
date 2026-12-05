import { AuthScreen } from '@/components/auth.screen';
import { FormField } from '@/components/form.field';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { ApiError } from '@/lib/api/error';
import { applyApiError } from '@/lib/api/form.errors';
import { changePassword } from '@/lib/api/profile';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from 'react-native';
import z from 'zod';

const schema = z
  .object({
    current: z.string().min(1, 'current password required'),
    next: z.string().min(8, 'password min 8 characters').max(128, 'password max 128 characters'),
    confirm: z.string(),
  })
  .refine((values) => values.next === values.confirm, {
    path: ['confirm'],
    message: 'mismatch confirm password',
  });

type Values = z.infer<typeof schema>;

const ChangePasswordScreen = () => {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { current: '', next: '', confirm: '' },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await changePassword({ currentPassword: values.current, newPassword: values.next });
      Alert.alert('Password changed', 'Your other devices have been signed out.');
      router.back();
    } catch (e) {
      if (e instanceof ApiError && e.code === 'PASSWORD_INCORRECT') {
        setError('current', { message: 'current password is incorrect' });
        return;
      }
      setFormError(applyApiError(e, setError, []));
    }
  });

  return (
    <AuthScreen title="Change password" subtitle="Other devices will be signed out">
      <FormField control={control} name="current" label="Current password" isPassword />
      <FormField control={control} name="next" label="New password" isPassword />
      <FormField control={control} name="confirm" label="Confirm new password" isPassword />
      {formError ? <Text className="text-sm text-destructive">{formError}</Text> : null}
      <Button onPress={() => submit()} disabled={isSubmitting}>
        <Text>{isSubmitting ? 'Saving...' : 'Change password'}</Text>
      </Button>
    </AuthScreen>
  );
};

export default ChangePasswordScreen;
