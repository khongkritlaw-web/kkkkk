import {initializeApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {ORDERS, PROVINCES} from './data/surveyData';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export interface SurveyOverviewData {
  usedOrders: number[];
  primaryCounts: Record<string, number>;
  backupCounts: Record<string, number>;
  totalSubmitted: number;
  lastOrder?: number;
}

export interface LocalPickRecord {
  order: number;
  province: string;
  primary: string;
  backup1: string;
  backup2: string;
}

export class OrderAlreadyTakenError extends Error {
  constructor() {
    super('ลำดับนี้มีผู้ส่งแล้ว กรุณาเลือกลำดับอื่น');
    this.name = 'OrderAlreadyTakenError';
  }
}

export async function submitSurveyPick(input: LocalPickRecord): Promise<void> {
  const orderNum = Number(input.order);
  if (!Number.isInteger(orderNum) || !ORDERS.includes(orderNum)) {
    throw new Error('ลำดับที่เลือกไม่ถูกต้อง (กรอกได้เฉพาะลำดับ 28-33 และ 35-59)');
  }
  const provGroup = PROVINCES.find((p) => p.name === input.province);
  if (!provGroup) {
    throw new Error('จังหวัดที่เลือกไม่ถูกต้อง');
  }
  const sanitizeOrg = (val: string) => val.trim().slice(0, 100);
  const primary = sanitizeOrg(input.primary);
  const backup1 = sanitizeOrg(input.backup1);
  const backup2 = sanitizeOrg(input.backup2);
  if (
    !provGroup.orgs.includes(primary) ||
    !provGroup.orgs.includes(backup1) ||
    !provGroup.orgs.includes(backup2)
  ) {
    throw new Error('หน่วยงานที่เลือกไม่อยู่ในจังหวัดที่กำหนด');
  }

  const pickDocId = `order_${orderNum}`;
  const pickRef = doc(db, 'picks', pickDocId);
  const summaryRef = doc(db, 'summary', 'overview');

  try {
    await runTransaction(db, async (tx) => {
      const summarySnap = await tx.get(summaryRef);
      const prev = summarySnap.exists()
        ? (summarySnap.data() as SurveyOverviewData)
        : null;

      const prevUsed = Array.isArray(prev?.usedOrders) ? prev.usedOrders : [];
      if (prevUsed.includes(orderNum)) {
        throw new OrderAlreadyTakenError();
      }

      const nextUsed = [...prevUsed, orderNum];
      const nextPrimaryCounts: Record<string, number> = {
        ...(prev?.primaryCounts || {}),
      };
      nextPrimaryCounts[primary] = (nextPrimaryCounts[primary] || 0) + 1;

      const nextBackupCounts: Record<string, number> = {
        ...(prev?.backupCounts || {}),
      };
      nextBackupCounts[backup1] = (nextBackupCounts[backup1] || 0) + 1;
      nextBackupCounts[backup2] = (nextBackupCounts[backup2] || 0) + 1;

      tx.set(pickRef, {
        order: orderNum,
        province: provGroup.name,
        primary,
        backup1,
        backup2,
        createdAt: serverTimestamp(),
      });

      const summaryPayload = {
        usedOrders: nextUsed,
        primaryCounts: nextPrimaryCounts,
        backupCounts: nextBackupCounts,
        totalSubmitted: nextUsed.length,
        lastOrder: orderNum,
        updatedAt: serverTimestamp(),
      };

      if (summarySnap.exists()) {
        tx.update(summaryRef, summaryPayload);
      } else {
        tx.set(summaryRef, summaryPayload);
      }
    });
  } catch (err) {
    if (err instanceof OrderAlreadyTakenError) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    // If another user raced and created picks/order_{n}, Firestore rejects overwrite with permission-denied
    if (
      msg.includes('Missing or insufficient permissions') ||
      msg.includes('permission-denied')
    ) {
      try {
        const latestSummary = await getDocFromServer(summaryRef);
        const used = latestSummary.exists()
          ? (latestSummary.data() as SurveyOverviewData).usedOrders || []
          : [];
        if (used.includes(orderNum)) {
          throw new OrderAlreadyTakenError();
        }
      } catch (checkErr) {
        if (checkErr instanceof OrderAlreadyTakenError) throw checkErr;
      }
      handleFirestoreError(err, OperationType.WRITE, `picks/${pickDocId}`);
    }
    throw err;
  }
}
