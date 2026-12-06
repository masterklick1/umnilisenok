import { initializePaddle, type Paddle, type PaddleEventData } from '@paddle/paddle-js';
import { supabase } from '@/integrations/supabase/client';

export interface MembershipConfig { environment: 'live'; token: string; prices: { month: string; year: string } }
export interface MembershipStatus {
  paid: boolean; lifetime: boolean; customerId: string | null;
  subscriptions: { subscription_id: string; status: string; price_id: string; scheduled_change_action: string | null; scheduled_change_at: string | null; access_until: string | null }[];
}
export async function membershipRequest<T>(action: 'config' | 'status' | 'checkout' | 'portal' | 'access', body?: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(`paddle-membership?action=${action}`, { body });
  if (error) {
    const detail = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Error(detail?.error ?? 'membership_unavailable');
  }
  if (!data) throw new Error('membership_unavailable');
  return data;
}
let instance: Promise<Paddle> | undefined;
let identity: string | undefined;
const listeners = new Set<(event: PaddleEventData) => void>();
export function onMembershipEvent(listener: (event: PaddleEventData) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function membershipPaddle(config: MembershipConfig, customerId?: string | null) {
  if (config.environment !== 'live' || !config.token.startsWith('live_')) throw new Error('Live configuration required');
  if (customerId && !/^ctm_[a-z0-9]{26}$/.test(customerId)) throw new Error('Invalid billing customer');
  const nextIdentity = `${config.token}:${customerId ?? ''}`;
  if (identity !== nextIdentity) { instance = undefined; identity = nextIdentity; }
  instance ??= initializePaddle({ environment: 'production', token: config.token,
    pwCustomer: customerId ? { id: customerId } : {},
    eventCallback: event => listeners.forEach(listener => listener(event)),
  }).then(paddle => {
    if (!paddle) throw new Error('Paddle initialization failed');
    return paddle;
  }).catch(error => { instance = undefined; throw error; });
  return instance;
}

export async function lavaMembershipRequest<T>(action: 'status' | 'checkout' | 'cancel', body?: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(`lavatop-membership?action=${action}`, { body });
  if (error) {
    const detail = await (error as { context?: Response }).context?.json?.().catch(() => null);
    throw new Error(detail?.error ?? 'lavatop_membership_unavailable');
  }
  if (!data) throw new Error('lavatop_membership_unavailable');
  return data;
}
