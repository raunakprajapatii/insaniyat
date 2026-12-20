import { fetchAuthSession } from 'aws-amplify/auth';
import { API_URL } from '../auth/aws';
import { getCurrentLanguage } from './language';
import { localizeError } from './localized-native';

export type Category = 'people' | 'animals';
export type CaseSummary = {
  id: string; category: Category; need: string; quantity: number; city: 'Bhopal';
  locality: string; landmark: string; observedAt: string; createdAt: string;
  publicLocation?: { latitude: number; longitude: number } | null;
  hasPhoto?: boolean;
  state: 'open' | 'review' | 'claimed' | 'awaiting_confirmation' | 'closed'; version: number;
  remaining: number; claimExpiresAt?: string | null; preciseAddress?: string; consentToShare?: boolean;
  claimedByYou?: boolean; isReporter?: boolean;
  commitmentStatus?: 'released' | 'awaiting_confirmation' | 'partial' | 'completed'; commitmentAt?: string;
  pendingOutcome?: { delivered: string; quantityDelivered: number; recordedAt: string; hasPhoto?: boolean } | null;
  canUploadOutcomePhoto?: boolean;
  flag?: { reason: string; flaggedAt: string };
  history?: { action: string; at: string; delivered?: string; quantityDelivered?: number; remaining?: number; reason?: string }[];
  clarificationStatus?: 'awaiting_reporter' | 'answered' | null;
  clarification?: { status: 'awaiting_reporter' | 'answered'; question: string; askedAt: string; response?: string; answeredAt?: string };
};
export type CaseDraft = {
  id: string; category: Category; need: string; quantity: string; city: 'Bhopal';
  locality: string; landmark: string; preciseAddress: string; observedAt: string;
  publicLocation?: { latitude: number; longitude: number };
  consentToShare: boolean;
};
export type ReviewQueueItem = Pick<CaseSummary, 'id' | 'category' | 'need' | 'locality' | 'landmark' | 'createdAt' | 'version' | 'clarificationStatus'> & { flagged?: boolean };
export type ReviewDecision = 'approve' | 'clarify' | 'withdraw' | 'duplicate';

async function request(path: string, method = 'GET', body?: unknown) {
  const session = await fetchAuthSession();
  const token = session.tokens?.accessToken?.toString();
  if (!token) throw new Error('Please log in to continue.');
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(localizeError(result.error?.message ?? result.message ?? 'Something went wrong. Please try again.', getCurrentLanguage()));
  return result;
}

export async function listCases(): Promise<CaseSummary[]> {
  return (await request('/cities/Bhopal/requests')).cases;
}

export async function getCase(id: string): Promise<CaseSummary> {
  return (await request(`/cases/${encodeURIComponent(id)}`)).case;
}

export async function getCasePhotoUrl(id: string): Promise<string> {
  return (await request(`/cases/${encodeURIComponent(id)}/photo`)).url;
}

export async function uploadCasePhoto(id: string, data: string, expectedVersion: number): Promise<void> {
  await request(`/cases/${encodeURIComponent(id)}/photo`, 'POST', { data, expectedVersion });
}

export async function getOutcomePhotoUrl(id: string): Promise<string> {
  return (await request(`/cases/${encodeURIComponent(id)}/outcome-photo`)).url;
}

export async function uploadOutcomePhoto(id: string, data: string, expectedVersion: number): Promise<void> {
  await request(`/cases/${encodeURIComponent(id)}/outcome-photo`, 'POST', { data, expectedVersion });
}

export async function flagAnimalCase(id: string, reason: string, expectedVersion: number): Promise<void> {
  await request(`/cases/${encodeURIComponent(id)}/flag`, 'POST', { reason: reason.trim(), expectedVersion });
}

export async function createCase(draft: CaseDraft): Promise<CaseSummary> {
  const body = {
    id: draft.id, category: draft.category, need: draft.need.trim(), quantity: Number(draft.quantity), city: 'Bhopal',
    locality: draft.locality.trim(), landmark: draft.landmark.trim(), preciseAddress: draft.preciseAddress.trim(),
    observedAt: draft.observedAt,
    ...(draft.publicLocation ? { publicLocation: draft.publicLocation } : {}),
    ...(draft.category === 'people' ? { consentToShare: draft.consentToShare } : {}),
  };
  return (await request('/cases', 'POST', body)).case;
}

export async function listCommitments(): Promise<{ cases: CaseSummary[]; pastCases: CaseSummary[] }> {
  const result = await request('/me/commitments');
  return { cases: result.cases, pastCases: result.pastCases ?? [] };
}

export async function listReports(): Promise<CaseSummary[]> {
  return (await request('/me/reports')).cases;
}

export async function getCapabilities(): Promise<{ coordinator: boolean }> {
  return request('/me/capabilities');
}

export async function listReviewCases(): Promise<ReviewQueueItem[]> {
  return (await request('/review/cases')).cases;
}

export async function reviewCase(id: string, decision: ReviewDecision, expectedVersion: number, reason?: string): Promise<void> {
  await request(`/cases/${encodeURIComponent(id)}/review`, 'POST', { decision, expectedVersion, ...(reason ? { reason: reason.trim() } : {}) });
}

export async function answerClarification(id: string, response: string, expectedVersion: number, consentToShare?: boolean): Promise<void> {
  await request(`/cases/${encodeURIComponent(id)}/clarification`, 'POST', { response: response.trim(), expectedVersion, ...(consentToShare === undefined ? {} : { consentToShare }) });
}

export async function getDirections(id: string): Promise<string> {
  const result = await request(`/cases/${encodeURIComponent(id)}/directions`);
  if (!result.preciseAddress) throw new Error('Directions are unavailable for this request.');
  return result.preciseAddress;
}

export async function caseAction(id: string, action: 'claim' | 'release' | 'outcome' | 'decision', body: Record<string, unknown>): Promise<CaseSummary> {
  return (await request(`/cases/${encodeURIComponent(id)}/${action}`, 'POST', body)).case;
}
