import 'react-native-get-random-values';
import type { CaseDraft } from './api';
import type { PickedCasePhoto } from './photo';

export function newMutationId() {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function newDraft(): CaseDraft {
  return { id: newMutationId(), category: 'people', need: '', quantity: '', city: 'Bhopal', locality: '', landmark: '', preciseAddress: '', observedAt: new Date().toISOString(), consentToShare: false };
}

let current = newDraft();
let currentPhoto: PickedCasePhoto | null = null;
export const getDraft = () => current;
export const saveDraft = (draft: CaseDraft) => { current = draft; };
export const getDraftPhoto = () => currentPhoto;
export const saveDraftPhoto = (photo: PickedCasePhoto | null) => { currentPhoto = photo; };
export const clearDraft = () => { current = newDraft(); currentPhoto = null; };
