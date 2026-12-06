import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { membershipPaddle, membershipRequest, lavaMembershipRequest, onMembershipEvent, type MembershipConfig, type MembershipStatus } from '@/lib/membership';

export default function MembershipPage() {
  const { user, loading, isDemo } = useAuth();
  const { t, language } = useLanguage();
  const [plan, setPlan] = useState<'month' | 'year'>('month');
  const [paymentProvider, setPaymentProvider] = useState<'paddle' | 'lavatop'>('paddle');
  const [busy, setBusy] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const config = useQuery({ queryKey: ['membership-config'], enabled: true,
    queryFn: () => membershipRequest<MembershipConfig>('config'), retry: false });
  const status = useQuery({ queryKey: ['membership-status', user?.id], enabled: Boolean(user && !isDemo),
    queryFn: () => membershipRequest<MembershipStatus>('status'), refetchInterval: 5000, retry: false });
  const lavaStatus = useQuery({ queryKey: ['lavatop-membership-status', user?.id], enabled: Boolean(user && !isDemo),
    queryFn: () => lavaMembershipRequest<{ paid: boolean; subscription: { parent_contract_id: string; status: string; periodicity: string; access_until: string | null; cancelled_at: string | null } | null }>('status'),
    refetchInterval: 5000, retry: false });
  const preview = useQuery({ queryKey: ['membership-prices', config.data?.prices, status.data?.customerId, user?.id],
    enabled: paymentProvider === 'paddle' && Boolean(config.data && (!user || isDemo || status.isSuccess)),
    queryFn: async () => {
      if (!config.data) throw new Error('Paddle configuration unavailable');
      const paddle = await membershipPaddle(config.data, status.data?.customerId);
      const { data } = await paddle.PricePreview({ items: Object.values(config.data.prices).map(priceId => ({ priceId, quantity: 1 })) });
      return Object.fromEntries(data.details.lineItems.map(item => [item.price.id, item.formattedTotals.total]));
    }, retry: false });
  const paddleActive = status.data?.subscriptions.find(sub => ['active', 'trialing', 'past_due', 'paused'].includes(sub.status));
  const lavaActive = lavaStatus.data?.subscription && lavaStatus.data.paid ? lavaStatus.data.subscription : null;
  const active = paddleActive ?? (lavaActive ? { status: 'active', access_until: lavaActive.access_until,
    scheduled_change_action: lavaActive.status === 'CANCELLED' ? 'cancel' : null,
    scheduled_change_at: lavaActive.cancelled_at } : undefined);
  const activeProvider = paddleActive ? 'paddle' : lavaActive ? 'lavatop' : null;
  const priceId = config.data?.prices[plan];
  const total = priceId ? preview.data?.[priceId] : undefined;
  const priceReady = paymentProvider === 'lavatop' || Boolean(total);
  useEffect(() => onMembershipEvent(event => {
    if (['checkout.closed', 'checkout.error', 'checkout.failed', 'checkout.completed'].includes(event.name ?? '')) setBusy(false);
  }), []);

  async function manage() {
    setBusy(true); setError('');
    try {
      if (activeProvider === 'lavatop') {
        if (!lavaActive || !window.confirm(t('Отключить автопродление? Оплаченный доступ сохранится до окончания срока.', 'Turn off automatic renewal? Paid access remains until its expiry date.'))) return;
        await lavaMembershipRequest('cancel', { contractId: lavaActive.parent_contract_id });
        await lavaStatus.refetch();
        return;
      }
      const { url } = await membershipRequest<{ url: string }>('portal');
      const target = new URL(url);
      if (target.protocol !== 'https:' || !target.hostname.endsWith('.paddle.com')) throw new Error('Invalid portal');
      window.location.assign(url);
    } catch { setError(t('Не удалось открыть управление подпиской. Попробуйте ещё раз.', 'Could not open subscription management. Please try again.')); }
    finally { setBusy(false); }
  }

  async function subscribe() {
    if (!consent || busy || !user || isDemo || status.data?.paid !== false || lavaStatus.data?.paid || active) return;
    setBusy(true); setError('');
    try {
      if (paymentProvider === 'lavatop') {
        const result = await lavaMembershipRequest<{ url: string; invoiceId: string }>('checkout', { plan, language: language === 'en' ? 'EN' : 'RU' });
        const target = new URL(result.url);
        if (target.protocol !== 'https:') throw new Error('Invalid Lava checkout URL');
        window.location.assign(target.href);
        return;
      }
      if (!config.data || !priceId || !total) throw new Error('Paddle price unavailable');
      const result = await membershipRequest<{ transactionId: string; priceId: string; customerId: string }>('checkout', { priceId });
      if (result.priceId !== priceId || !/^txn_[a-z0-9]{26}$/.test(result.transactionId)) throw new Error('Invalid checkout');
      const paddle = await membershipPaddle(config.data, result.customerId);
      paddle.Checkout.open({ transactionId: result.transactionId,
        settings: { displayMode: 'overlay', variant: 'one-page', locale: language, allowLogout: false,
          successUrl: new URL('/membership?checkout=complete', window.location.origin).href } });
    } catch (e) {
      setBusy(false);
      setError(e instanceof Error && e.message === 'checkout_pending_other_plan'
        ? t('Оформление другого тарифа уже начато. Выберите первоначальный тариф, чтобы продолжить, или обратитесь в поддержку.', 'Checkout for a different plan has already started. Select your original plan to continue, or contact support.')
        : e instanceof Error && e.message === 'checkout_preparing'
        ? t('Оформление уже готовится. Подождите и попробуйте ещё раз. Если сообщение остаётся, напишите в поддержку.', 'Checkout is already being prepared. Wait and retry. If this persists, contact support.')
        : e instanceof Error && e.message === 'trial_already_used'
        ? t('Пробный период уже использован. Для возобновления месячной подписки напишите masterklick1@gmail.com.', 'Your trial has already been used. Email masterklick1@gmail.com to restart a monthly subscription.')
        : t('Не удалось открыть оплату. Обновите страницу или обратитесь в поддержку.', 'Could not open checkout. Refresh the page or contact support.'));
    }
  }

  return <main className="min-h-screen bg-background px-4 py-10 text-foreground"><section className="mx-auto max-w-2xl space-y-6 rounded-3xl border bg-card p-6 sm:p-9">
    <a href="/auth" className="text-sm text-primary underline">{t('Вернуться в приложение', 'Back to the app')}</a>
    <header className="space-y-3"><h1 className="text-3xl font-bold">{t('Полный доступ к «Умному лисёнку»', 'Clever Little Fox full access')}</h1>
      <p>{t('Один тариф — все разделы приложения для вашей семьи на срок подписки.', 'One plan — all app sections for your family for the subscription period.')}</p></header>
    <ul className="list-disc space-y-2 pl-5">
      <li>{t('Русский и английский: буквы, слова и интерактивные задания.', 'Russian and English: letters, words and interactive activities.')}</li>
      <li>{t('Математика, задания на логику и развивающие игры.', 'Math, logic activities and educational games.')}</li>
      <li>{t('Рисование, раскраски и творческие занятия.', 'Drawing, coloring and creative activities.')}</li>
      <li>{t('Сказки с озвучкой и чтение сфотографированных страниц.', 'Narrated stories and read-aloud for photographed pages.')}</li>
      <li>{t('Кабинет родителя, прогресс занятий и настройки безопасности ребёнка.', 'Parent dashboard, learning progress and child safety settings.')}</li>
    </ul>
    <p className="text-sm text-muted-foreground">{t('Камера, микрофон и местоположение работают только при необходимых разрешениях. Для AI и озвучки требуется интернет.', 'Camera, microphone and location require the relevant permissions. AI and narration require an internet connection.')}</p>
    {status.data?.lifetime ? <p role="status" className="rounded-xl bg-secondary p-4">{t('У вас уже есть полный доступ по прежней разовой покупке. Подписка не нужна.', 'You already have full access from your previous one-time purchase. No subscription is needed.')}</p>
      : active ? <div className="space-y-3 rounded-xl border p-4"><p role="status">{active.status === 'trialing' && status.data?.paid ? t('Пробный полный доступ активен.', 'Your full-access trial is active.') : status.data?.paid ? t('Полный доступ активен.', 'Full access is active.') : t('Для доступа обновите оплату или возобновите подписку.', 'Update your payment or resume your subscription to restore access.')}</p>
        {active.access_until && <p>{t('Доступ до: ', 'Access until: ')}{new Date(active.access_until).toLocaleString(language)}</p>}
        {active.scheduled_change_action === 'cancel' && active.access_until && <p>{t('Автопродление отменено. Доступ сохранится до: ', 'Renewal canceled. Access remains until: ')}{new Date(active.access_until).toLocaleString(language)}</p>}
        <Button onClick={manage} disabled={busy || (activeProvider === 'lavatop' && lavaActive?.status === 'CANCELLED')}>{activeProvider === 'lavatop' ? t('Отключить автопродление Lava.top', 'Cancel Lava.top renewal') : t('Управлять подпиской / отменить', 'Manage / cancel subscription')}</Button></div>
      : <>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" aria-pressed={paymentProvider === 'paddle'}
            className={`rounded-xl border-2 p-4 text-left ${paymentProvider === 'paddle' ? 'border-primary' : 'border-border'}`}
            onClick={() => { setPaymentProvider('paddle'); setConsent(false); }}>
            <strong>Paddle</strong><br /><span className="text-sm text-muted-foreground">{t('Оплата в USD', 'USD checkout')}</span>
          </button>
          <button type="button" aria-pressed={paymentProvider === 'lavatop'}
            className={`rounded-xl border-2 p-4 text-left ${paymentProvider === 'lavatop' ? 'border-primary' : 'border-border'}`}
            onClick={() => { setPaymentProvider('lavatop'); setConsent(false); }}>
            <strong>Lava.top</strong><br /><span className="text-sm text-muted-foreground">{t('Оплата в рублях', 'RUB checkout')}</span>
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">{(['month', 'year'] as const).map(value => <button key={value} type="button" aria-pressed={plan === value}
          className={`rounded-xl border-2 p-4 text-left ${plan === value ? 'border-primary' : 'border-border'}`} onClick={() => { setPlan(value); setConsent(false); }}>
          <strong>{paymentProvider === 'lavatop'
            ? (value === 'month' ? 'Месяц — 299 ₽' : 'Год — 2 490 ₽')
            : t(value === 'month' ? 'Месяц — $3' : 'Год — $25', value === 'month' ? 'Monthly — $3' : 'Annual — $25')}</strong><br />
          <span className="text-sm">{paymentProvider === 'lavatop'
            ? t(value === 'month' ? 'Автопродление каждый месяц' : 'Автопродление каждый год', value === 'month' ? 'Renews monthly' : 'Renews yearly')
            : value === 'month' ? t('Первые 3 дня бесплатно', 'First 3 days free') : t('Экономия $11 за год', 'Save $11 per year')}</span></button>)}</div>
        <p className="font-semibold">{paymentProvider === 'lavatop'
          ? (plan === 'month' ? '299 ₽ в месяц, автоматическое продление.' : '2 490 ₽ в год, автоматическое продление.')
          : plan === 'month' ? t('3 дня бесплатно, затем $3 в месяц.', '3 days free, then $3 per month.') : t('$25 за год одним платежом. Без пробного периода.', '$25 per year, paid in one payment.')}</p>
        {paymentProvider === 'paddle' ? <>
          <p>{plan === 'month' ? t('Для начала нужна карта. После 3 дней Paddle автоматически спишет месячную оплату, затем будет списывать её каждый месяц. Отмените до окончания пробного периода, чтобы избежать первого списания.', 'A card is required to start. After 3 days Paddle charges the monthly payment, then renews monthly. Cancel before your trial ends to avoid the first charge.')
            : t('Оплата списывается сразу, подписка автоматически продлевается каждый год. Отключить продление можно в управлении подпиской.', 'Payment is collected immediately and renews annually. Turn off renewal in subscription management.')}</p>
          <p className="text-sm text-muted-foreground">{t('Базовые цены указаны в USD. Валюта, применимые налоги, итог и точная дата первого списания будут показаны в Paddle перед подтверждением.', 'Base prices are in USD. Currency, applicable tax, total and the exact first payment date are shown in Paddle before confirmation.')}</p>
          {total && <p>{t('Расчёт Paddle за выбранный период: ', 'Paddle estimate for the selected period: ')}<strong>{total}</strong></p>}
        </> : <p className="text-sm text-muted-foreground">{t('Оплата и автопродление выполняются через Lava.top. Подтверждение оплаты поступает в приложение автоматически.', 'Payment and renewals are handled by Lava.top. Payment confirmation is delivered to the app automatically.')}</p>}
        <label className="flex items-start gap-3 text-sm"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} className="mt-1" />
          <span>{t('Я согласен с выбранной ценой и автопродлением. Я прочитал ', 'I agree to the selected price and automatic renewal. I have read the ')}<a href="/terms.html" className="underline">{t('условия', 'terms')}</a>{t(' и ', ' and ')}<a href="/refunds.html" className="underline">{t('правила возврата и отмены', 'refund and cancellation policy')}</a>.</span></label>
        {!user || isDemo ? <Button asChild><a href="/auth?mode=login&next=checkout">{t('Войти как родитель', 'Sign in as a parent')}</a></Button>
          : <Button onClick={subscribe} disabled={loading || busy || !consent || !priceReady || status.data?.paid !== false || Boolean(lavaStatus.data?.paid)}>{busy ? t('Открываем…', 'Opening…') : paymentProvider === 'lavatop'
              ? t('Оплатить через Lava.top', 'Pay with Lava.top')
              : plan === 'month' ? t('Начать 3 дня бесплатно', 'Start 3 days free') : t('Оформить годовой доступ', 'Get annual access')}</Button>}
        {(status.isError || lavaStatus.isError || (paymentProvider === 'paddle' && (config.isError || preview.isError))) && <p role="alert">{t('Подписка пока недоступна. Попробуйте позже или напишите в поддержку.', 'Subscriptions are currently unavailable. Try later or contact support.')}</p>}
        {!!status.data?.customerId && <Button variant="outline" onClick={manage} disabled={busy}>{t('История и управление подпиской', 'Billing history and subscription management')}</Button>}
      </>}
    <aside className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 text-sm text-muted-foreground" role="note">
      <strong className="text-foreground">{t('Важно: доступность оплаты', 'Important: payment availability')}</strong>
      <p className="mt-1">{t('Если страница оплаты или управления подпиской не открывается, временно включите VPN и повторите попытку. В некоторых регионах доступ к платёжным сервисам может ограничиваться интернет-провайдерами или операторами связи.', 'If the payment or subscription management page does not open, temporarily enable a VPN and try again. In some regions, access to payment services may be restricted by internet or mobile providers.')}</p>
      <p className="mt-1">{t('Приносим извинения за временные неудобства.', 'We apologize for the temporary inconvenience.')}</p>
    </aside>
    {error && <p role="alert">{error}</p>}
    <footer className="flex flex-wrap gap-4 text-sm"><a href="/privacy.html" className="underline">{t('Конфиденциальность', 'Privacy')}</a><a href="mailto:masterklick1@gmail.com" className="underline">{t('Поддержка', 'Support')}</a></footer>
  </section></main>;
}
