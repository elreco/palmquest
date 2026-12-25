import Stripe from "stripe";
import { ensure, insert, type DB } from "./store";

export type BillingEnv = {
  STRIPE_PRICE?: string;
  STRIPE_LINK?: string;
  STRIPE_LINK_ID?: string;
  STRIPE_SECRET?: string;
  STRIPE_PORTAL?: string;
};
type Access = { sub: string; paidThrough: number };
type Plan = {
  owner?: string;
  paidThrough: number;
  stopped?: number;
  blocked?: number;
  lastEvent: number;
};
type Ref = { uid: string; sub?: string };
export function ready(e: BillingEnv) {
  return !!(
    e.STRIPE_PRICE &&
    e.STRIPE_LINK &&
    e.STRIPE_LINK_ID &&
    e.STRIPE_SECRET &&
    e.STRIPE_PORTAL
  );
}
export async function active(db: DB, uid: string) {
  const rec = await db.read<Access>("plus:" + uid);
  if (!rec) return false;
  const plan = await db.read<Plan>("sub:" + rec.data.sub);
  return (
    !!plan &&
    plan.data.owner === uid &&
    !plan.data.stopped &&
    !plan.data.blocked &&
    plan.data.paidThrough > Date.now()
  );
}
export async function checkout(
  db: DB,
  e: BillingEnv,
  uid: string,
  lang: string,
) {
  ensure(ready(e), "unavailable", 503);
  const ref = crypto.randomUUID();
  await db.commit(
    insert<Ref>("buy:" + ref, { uid }, Date.now() + 7 * 86400000),
  );
  const link = new URL(e.STRIPE_LINK!);
  link.searchParams.set("client_reference_id", ref);
  link.searchParams.set("locale", lang);
  return link.href;
}
// The API does not require an account-wide Stripe API key. Only signed events for our link or price count.
export async function webhook(
  db: DB,
  e: BillingEnv,
  body: string,
  signature: string,
) {
  ensure(
    e.STRIPE_SECRET && e.STRIPE_PRICE && e.STRIPE_LINK_ID,
    "unavailable",
    503,
  );
  const stripe = new Stripe("unused", {
    httpClient: Stripe.createFetchHttpClient(),
  });
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      e.STRIPE_SECRET,
      300,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    throw new Error("signature");
  }
  await processEvent(db, e, event);
}
export async function processEvent(db: DB, e: BillingEnv, event: Stripe.Event) {
  const type = event.type,
    created = event.created,
    obj = event.data.object as any;
  const isCheckout =
    type === "checkout.session.completed" ||
    type === "checkout.session.async_payment_succeeded";
  const isInvoice = type === "invoice.paid";
  const isSubscription = type.startsWith("customer.subscription.");
  if (!isCheckout && !isSubscription && !isInvoice) return;
  const sub = isCheckout
    ? obj.subscription
    : isInvoice
      ? (obj.parent?.subscription_details?.subscription ?? obj.subscription)
      : obj.id;
  if (!sub || typeof sub !== "string") return;
  const id = "sub:" + sub;
  if (isCheckout) {
    if (
      obj.payment_link !== e.STRIPE_LINK_ID ||
      obj.mode !== "subscription" ||
      obj.payment_status !== "paid" ||
      !obj.client_reference_id
    )
      return;
    const ref = await db.read<Ref>("buy:" + obj.client_reference_id);
    if (!ref || ref.data.sub) return;
    const plan =
      (await db.read<Plan>(id)) ??
      insert<Plan>(id, { paidThrough: 0, lastEvent: 0 });
    if (plan.data.owner && plan.data.owner !== ref.data.uid) return;
    const access =
      (await db.read<Access>("plus:" + ref.data.uid)) ??
      insert("plus:" + ref.data.uid, { sub, paidThrough: 0 });
    // A paid session covers provisioning while the invoice event is in flight.
    plan.data.owner = ref.data.uid;
    plan.data.paidThrough = Math.max(
      plan.data.paidThrough,
      (created + 86400) * 1000,
    );
    ref.data.sub = sub;
    access.data = { sub, paidThrough: plan.data.paidThrough };
    await db.commit(ref, plan, access);
    return;
  }
  const line = (isInvoice ? obj.lines : obj.items)?.data?.find(
    (x: any) =>
      (x.price?.id ?? x.pricing?.price_details?.price) === e.STRIPE_PRICE,
  );
  if (!line) return;
  const plan =
    (await db.read<Plan>(id)) ??
    insert<Plan>(id, { paidThrough: 0, lastEvent: 0 });
  if (plan.data.stopped) return;
  if (isInvoice) {
    plan.data.paidThrough = Math.max(
      plan.data.paidThrough,
      (line.period?.end ?? 0) * 1000,
    );
  } else if (
    type === "customer.subscription.deleted" ||
    obj.status === "canceled"
  )
    plan.data.stopped = created;
  else if (created >= plan.data.lastEvent) {
    plan.data.lastEvent = created;
    if (["unpaid", "paused", "incomplete_expired"].includes(obj.status))
      plan.data.blocked = created;
    if (obj.status === "active") delete plan.data.blocked;
  }
  await db.commit(plan);
}
