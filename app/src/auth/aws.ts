import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';
import { Amplify } from 'aws-amplify';
import { fetchAuthSession } from 'aws-amplify/auth';
import { getCurrentLanguage } from '../flow/language';
import { localizeError } from '../flow/localized-native';

export const API_URL = 'https://gf7lrl624m.execute-api.ap-southeast-2.amazonaws.com';

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: 'ap-southeast-2_mOR1vS61n',
      userPoolClientId: '3nc4udqitf3ssa8m0758bskn1r',
      signUpVerificationMethod: 'code',
      loginWith: { email: true },
    },
  },
});

export type Profile = { memberId: string; displayName: string; city: string; version: number; hasPhoto?: boolean };

export async function profilePhotoRequest(method: 'GET' | 'POST', body?: { data: string; expectedVersion: number }): Promise<string | Profile> {
  const session = await fetchAuthSession();
  const token = session.tokens?.accessToken?.toString();
  if (!token) throw new Error('Your session has expired. Please log in again.');
  const response = await fetch(`${API_URL}/me/photo`, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const result = await response.json();
  if (!response.ok) throw new Error(localizeError(result.error?.message ?? 'Could not load your profile photo.', getCurrentLanguage()));
  return method === 'GET' ? result.url : result.profile;
}

export async function profileRequest(method: 'GET' | 'PUT', body?: { displayName: string; city: string; expectedVersion: number }): Promise<Profile> {
  const session = await fetchAuthSession();
  const token = session.tokens?.accessToken?.toString();
  if (!token) throw new Error('Your session has expired. Please log in again.');
  const response = await fetch(`${API_URL}/me`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(localizeError(result.error?.message ?? result.message ?? 'Could not load your profile.', getCurrentLanguage()));
  return result.profile;
}

export function authError(error: unknown): string {
  if (error instanceof Error) {
    const known: Record<string, string> = {
      UserNotConfirmedException: 'Verify your email before logging in.',
      UsernameExistsException: 'An account with this email already exists.',
      CodeMismatchException: 'The code is incorrect. Check the email and try again.',
      ExpiredCodeException: 'That code has expired. Request a new one.',
      NotAuthorizedException: 'The email or password is incorrect.',
      UserNotFoundException: 'The email or password is incorrect.',
      LimitExceededException: 'Too many attempts. Please try again later.',
    };
    return localizeError(known[error.name] ?? error.message, getCurrentLanguage());
  }
  return localizeError('Something went wrong. Please try again.', getCurrentLanguage());
}
