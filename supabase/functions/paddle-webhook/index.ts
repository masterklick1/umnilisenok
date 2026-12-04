import { EventName, type Webhooks } from "npm:@paddle/paddle-node-sdk@3.12.0";
import { billingDatabase, paddleClient, paddleConfig, requiredEnv } from "../_shared/paddle.ts";
import { membershipConfig } from "../_shared/membership.ts";

async function handleWebhook(request: Request): Promise<Response> {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const signature = request.headers.get("Paddle-Signature");
  if (!signature) return new Response(null, { status: 400 });

  let secret: string;
  let paddle: ReturnType<typeof paddleClient>;
  let config: ReturnType<typeof paddleConfig>;
  try {
    secret = requiredEnv("PADDLE_WEBHOOK_SECRET");
    config = paddleConfig();
    paddle = paddleClient(config.environment);
  } catch {
    return new Response(null, { status: 503 });
  }

  let event: Awaited<ReturnType<Webhooks["unmarshal"]>>;
  try {
    event = await paddle.webhooks.unmarshal(await request.text(), secret, signature);
  } catch {
    return new Response(null, { status: 400 });
  }

  try {
    switch (event.eventType) {
      case EventName.SubscriptionCreated:
      case EventName.SubscriptionUpdated:
      case EventName.SubscriptionCanceled:
      case EventName.SubscriptionActivated:
      case EventName.SubscriptionTrialing:
      case EventName.SubscriptionPaused:
      case EventName.SubscriptionResumed:
      case EventName.SubscriptionPastDue: {
        if (config.environment !== 'live' || Deno.env.get('PADDLE_MEMBERSHIP_ENABLED') !== 'true') break;
        const membership = membershipConfig();
        const sub = event.data;
        const database = billingDatabase();
        // Other products in this Paddle account must never grant app access.
        if (!sub.items.some(item => item.price?.productId === membership.productId)) {
          const { data: tracked, error } = await database.from('paddle_subscriptions').select('subscription_id')
            .eq('environment', 'live').eq('subscription_id', sub.id).maybeSingle();
          if (error) throw error;
          if (!tracked) break;
        }
        const { data: customer, error: lookupError } = await database.from('paddle_customers').select('customer_id')
          .eq('environment', 'live').eq('customer_id', sub.customerId).maybeSingle();
        if (lookupError) throw lookupError;
        if (!customer) {
          const remote = await paddle.customers.get(sub.customerId);
          const { error } = await database.rpc('record_paddle_customer', {
            p_environment: 'live', p_customer_id: remote.id, p_email: remote.email, p_updated_at: remote.updatedAt,
          });
          if (error) throw error;
        }
        const item = sub.items.length === 1 && sub.items[0].quantity === 1 ? sub.items[0] : undefined;
        const { error } = await database.rpc('record_paddle_subscription', {
          p_environment: 'live', p_event_at: event.occurredAt,
          p_data: { id: sub.id, customerId: sub.customerId, status: sub.status,
            priceId: item?.price?.id ?? '', productId: item?.price?.productId ?? '', items: sub.items,
            scheduledChangeAction: sub.scheduledChange?.action ?? null,
            scheduledChangeAt: sub.scheduledChange?.effectiveAt ?? null, createdAt: sub.createdAt,
            accessUntil: sub.currentBillingPeriod?.endsAt ?? sub.nextBilledAt ?? sub.scheduledChange?.effectiveAt ?? null },
        });
        if (error) throw error;
        if (sub.status === 'canceled') {
          const { data: transactions, error: transactionError } = await database.from('paddle_subscription_transactions')
            .select('transaction_id').eq('environment', 'live').eq('subscription_id', sub.id);
          if (transactionError) throw transactionError;
          if (transactions.length) {
            const { error: settledError } = await database.from('paddle_membership_checkouts')
              .update({ state: 'settled', updated_at: new Date().toISOString() })
              .in('transaction_id', transactions.map(transaction => transaction.transaction_id));
            if (settledError) throw settledError;
          }
        }
        break;
      }
      case EventName.CustomerCreated:
      case EventName.CustomerUpdated: {
        const { environment } = config;
        const { id, email, updatedAt } = event.data;
        const { error } = await billingDatabase().rpc("record_paddle_customer", {
          p_environment: environment,
          p_customer_id: id,
          p_email: email,
          p_updated_at: updatedAt,
        });
        if (error) throw error;
        break;
      }
      case EventName.TransactionCompleted: {
        const { environment, priceId } = config;
        const transaction = event.data;
        if (environment === 'live' && Deno.env.get('PADDLE_MEMBERSHIP_ENABLED') === 'true' && transaction.customerId && transaction.subscriptionId) {
          const membership = membershipConfig();
          if (transaction.items.some(item => item.price && Object.values(membership.prices).includes(item.price.id))) {
            const { error } = await billingDatabase().rpc('record_paddle_subscription_transaction', {
              p_environment: 'live', p_event_at: event.occurredAt,
              p_data: { id: transaction.id, customerId: transaction.customerId, subscriptionId: transaction.subscriptionId,
                status: transaction.status, items: transaction.items },
            });
            if (error) throw error;
          }
        }
        if (
          transaction.status !== "completed" || !transaction.customerId || transaction.subscriptionId ||
          transaction.items.length !== 1 || transaction.items[0].price?.id !== priceId ||
          transaction.items[0].quantity !== 1 || transaction.items[0].price.billingCycle
        ) break;

        // Only the server can record an eligible transaction before handing it to checkout.
        // Never create ownership from a webhook email or custom_data.
        const { error } = await billingDatabase().from("paddle_purchases")
          .update({ completed_at: event.occurredAt })
          .eq("environment", environment).eq("transaction_id", transaction.id)
          .eq("customer_id", transaction.customerId).eq("price_id", priceId)
          .is("completed_at", null);
        if (error) throw error;
        break;
      }
    }
    return new Response(null, { status: 200 });
  } catch {
    console.error("Paddle webhook processing failed", event.eventType, event.eventId);
    return new Response(null, { status: 500 });
  }
}

Deno.serve(handleWebhook);
