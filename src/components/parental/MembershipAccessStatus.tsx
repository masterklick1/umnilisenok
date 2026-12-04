import { useQuery } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { membershipRequest, type MembershipStatus } from '@/lib/membership';

export function MembershipAccessStatus() {
  const { user, isDemo } = useAuth();
  const { t, language } = useLanguage();
  const enabled = import.meta.env.VITE_PADDLE_MEMBERSHIP_ENABLED === 'true';
  const status = useQuery({ queryKey: ['membership-status', user?.id], enabled: enabled && Boolean(user && !isDemo),
    queryFn: () => membershipRequest<MembershipStatus>('status'), refetchInterval: 10000, retry: 1 });
  if (!enabled || isDemo) return null;
  const sub = status.data?.subscriptions.find(row => ['trialing', 'active', 'past_due', 'paused'].includes(row.status));
  return <section className="mb-6 space-y-2 rounded-xl border p-4" aria-label={t('Подписка', 'Subscription')}>
    <p role="status" className="font-semibold">{status.isPending ? t('Проверяем подписку…', 'Checking your subscription…')
      : status.isError ? t('Не удалось проверить подписку.', 'Could not check your subscription.')
      : status.data?.lifetime ? t('Полный доступ по прежней покупке активен.', 'Full access from your previous purchase is active.')
      : status.data?.paid ? sub?.status === 'trialing' ? t('Пробный полный доступ активен.', 'Full-access trial is active.') : t('Полный доступ активен.', 'Full access is active.')
      : t('Активной подписки нет.', 'No active subscription.')}</p>
    {sub?.access_until && <p className="text-sm">{t('Доступ до: ', 'Access until: ')}{new Date(sub.access_until).toLocaleString(language)}</p>}
    {sub?.scheduled_change_action === 'cancel' && <p className="text-sm">{t('Автопродление отменено.', 'Automatic renewal is canceled.')}</p>}
    {!Capacitor.isNativePlatform() && <Button asChild variant="outline"><Link to="/membership">{t('Полный доступ / управление подпиской', 'Full access / subscription management')}</Link></Button>}
  </section>;
}
