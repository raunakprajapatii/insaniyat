import { fetchAuthSession } from 'aws-amplify/auth';
import { API_URL } from '../auth/aws';

export type Category = 'people' | 'animals';
export type CaseSummary = {
  id: string; category: Category; need: string; quantity: number; city: 'Bhopal';
  locality: string; landmark: string; observedAt: string; createdAt: string;
  state: 'open' | 'review' | 'claimed'; version: number; preciseAddress?: string; consentToShare?: boolean;
  claimedByYou?: boolean;
};
export type CaseDraft = {
  id: string; category: Category; need: string; quantity: string; city: 'Bhopal';
  locality: string; landmark: string; preciseAddress: string; observedAt: string;
  consentToShare: boolean;
};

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
  if (!response.ok) throw new Error(result.error?.message ?? result.message ?? 'Something went wrong. Please try again.');
  return result;
}

export async function listCases(): Promise<CaseSummary[]> {
  return (await request('/cities/Bhopal/requests')).cases;
}

export async function getCase(id: string): Promise<CaseSummary> {
  return (await request(`/cases/${encodeURIComponent(id)}`)).case;
}

export async function createCase(draft: CaseDraft): Promise<CaseSummary> {
  const body = {
    id: draft.id, category: draft.category, need: draft.need.trim(), quantity: Number(draft.quantity), city: 'Bhopal',
    locality: draft.locality.trim(), landmark: draft.landmark.trim(), preciseAddress: draft.preciseAddress.trim(),
    observedAt: draft.observedAt,
    ...(draft.category === 'people' ? { consentToShare: draft.consentToShare } : {}),
  };
  return (await request('/cases', 'POST', body)).case;
}
