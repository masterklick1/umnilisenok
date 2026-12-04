import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRole } from '@/hooks/useUserRole';
import { useLanguage } from '@/contexts/LanguageContext';
import { membershipRequest } from '@/lib/membership';

export function MembershipGate({ children }: { children: React.ReactNode }) {
  const { user, isDemo } = useAuth();
  const { role } = useUserRole();
  const { t } = useLanguage();
  const enabled = import.meta.env.VITE_PADDLE_MEMBERSHIP_ENABLED === 'true';
  const { pathname } = useLocation();
  const freeSection = ['/', '/settings', '/alphabet'].includes(pathname);
  const access = useQuery({ queryKey: ['membership-access', user?.id], enabled: enabled && Boolean(user && !isDemo),
    queryFn: () => membershipRequest<{ paid: boolean }>('access'), refetchInterval: 10000, retry: 1 });
  // The catalog, account settings and Russian alphabet remain free samples.
  if (!enabled || freeSection || access.data?.paid) return <>{children}</>;
  return <main className="mx-auto max-w-lg space-y-4 px-6 py-12 text-center">
    <h1 className="text-2xl font-bold">{t('Полный доступ', 'Full access')}</h1>
    <p>{!isDemo && access.isPending ? t('Проверяем доступ…', 'Checking access…') : access.isError ? t('Не удалось проверить доступ. Попробуйте ещё раз.', 'Could not check access. Please try again.')
      : t('Попросите родителя оформить подписку, чтобы открыть все занятия. Купленный доступ действует и на привязанном детском аккаунте.', 'Ask a parent to subscribe to unlock all activities. Purchased access also works for a linked child account.')}</p>
    {access.isError && <Button onClick={() => void access.refetch()}>{t('Повторить', 'Retry')}</Button>}
    {role === 'parent' && !Capacitor.isNativePlatform() && !access.isPending && !access.isError && <Button asChild><a href="/checkout">{t('Посмотреть полный доступ', 'See full access')}</a></Button>}
    <p><a className="underline" href="/auth">{t('Назад', 'Back')}</a></p>
  </main>;
}
