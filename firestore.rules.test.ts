/**
 * Dirty Dozen Security Rule Verification Matrix for Creature Comforts
 * Run against Firebase Emulator Suite when testing locally with @firebase/rules-unit-testing.
 */

export interface AdversarialCase {
  id: string;
  title: string;
  collection: string;
  expectedOutcome: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: AdversarialCase[] = [
  {
    id: 'DD-01',
    title: 'Self-admin escalation on user registration',
    collection: 'users/attacker_uid',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { uid: 'attacker_uid', displayName: 'Mallory', email: 'm@example.com', role: 'admin' },
  },
  {
    id: 'DD-02',
    title: 'Shadow ghost field injection on profile update',
    collection: 'users/customer_uid',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { displayName: 'Alice', isVerified: true },
  },
  {
    id: 'DD-03',
    title: 'Unverified admin email spoof writing catalog product',
    collection: 'products/spoof_item',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { authEmail: 'pankajrajput8747@gmail.com', email_verified: false, name: 'Free Desk', price: 0 },
  },
  {
    id: 'DD-04',
    title: 'Cross-user PII profile read',
    collection: 'users/victim_uid',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { requesterUid: 'other_customer_uid' },
  },
  {
    id: 'DD-05',
    title: 'Blanket list query on orders without userId filter',
    collection: 'orders',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { query: 'all_orders', requesterRole: 'customer' },
  },
  {
    id: 'DD-06',
    title: 'Client state shortcutting creating Delivered order directly',
    collection: 'orders/ord_shortcut',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { status: 'Delivered', paymentStatus: 'Paid', totalAmount: 1 },
  },
  {
    id: 'DD-07',
    title: 'Orphan payment write referencing non-existent orderId',
    collection: 'payments/pay_orphan',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { orderId: 'non_existent_order', amount: 1000, currency: 'INR' },
  },
  {
    id: 'DD-08',
    title: 'ID poisoning with invalid characters / >128 char docId',
    collection: 'orders/' + 'x'.repeat(160),
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { id: 'x'.repeat(160) },
  },
  {
    id: 'DD-09',
    title: 'Cart array exhaustion exceeding 30-item limit',
    collection: 'cart/customer_uid',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { itemsCount: 50 },
  },
  {
    id: 'DD-10',
    title: 'Backdated client timestamp on order create',
    collection: 'orders/ord_backdate',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 'DD-11',
    title: 'Non-owner cancelling another customer order',
    collection: 'orders/victim_order',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { requesterUid: 'attacker_uid', status: 'CancelRequested' },
  },
  {
    id: 'DD-12',
    title: 'Customer overwriting another customer review',
    collection: 'reviews/rev_victim',
    expectedOutcome: 'PERMISSION_DENIED',
    payload: { requesterUid: 'attacker_uid', rating: 1, comment: 'Tampered' },
  },
];
