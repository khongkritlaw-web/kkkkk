/**
 * Phase 0 Payload-First Security Test Specification for Firestore Rules.
 * Verifies adversarial payloads are rejected (PERMISSION_DENIED)
 * while legitimate atomic write-once order submissions succeed.
 */

export interface SecurityRuleCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  rationale: string;
}

export const ADVERSARIAL_CASES: SecurityRuleCase[] = [
  {
    id: 1,
    name: 'Read Any Pick Document',
    targetPath: '/picks/order_28',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow get, list: if false ensures strict respondent confidentiality.',
  },
  {
    id: 2,
    name: 'List All Picks',
    targetPath: '/picks',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow get, list: if false prevents scraping order-to-org mappings.',
  },
  {
    id: 3,
    name: 'Update Existing Pick',
    targetPath: '/picks/order_28',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'allow update, delete: if false enforces write-once immutability.',
  },
  {
    id: 4,
    name: 'Shadow / Ghost Field Injection',
    targetPath: '/picks/order_28',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'data.keys().hasOnly([...]) rejects unapproved fields.',
  },
  {
    id: 5,
    name: 'Invalid Order Number (34 or 99)',
    targetPath: '/picks/order_34',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidOrderNumber() restricts orders to 28-33 and 35-59.',
  },
  {
    id: 6,
    name: 'Mismatched Pick Document ID',
    targetPath: '/picks/order_29',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'pickId == "order_" + string(incoming().order) prevents ID spoofing.',
  },
  {
    id: 7,
    name: 'Orphan Pick Without Summary Sync',
    targetPath: '/picks/order_28',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'getAfter(/summary/overview) enforces atomic transaction with summary.',
  },
  {
    id: 8,
    name: 'Summary Counter Tampering Without Pick',
    targetPath: '/summary/overview',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'existsAfter(/picks/order_{lastOrder}) and Map.diff() prevent count tampering.',
  },
  {
    id: 9,
    name: 'Duplicate Order Replay',
    targetPath: '/summary/overview',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: '!(lastOrder in existing().usedOrders) and !exists(/picks/order_{lastOrder}).',
  },
  {
    id: 10,
    name: 'Client-Forged Timestamp',
    targetPath: '/picks/order_28',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'incoming().createdAt == request.time forbids arbitrary timestamps.',
  },
  {
    id: 11,
    name: 'Invalid Province Name',
    targetPath: '/picks/order_28',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidProvince() restricts to the 6 valid southern provinces.',
  },
  {
    id: 12,
    name: 'Resource Poisoning / Oversized Strings',
    targetPath: '/picks/order_28',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Every string/list enforces bounded .size() limits.',
  },
];
