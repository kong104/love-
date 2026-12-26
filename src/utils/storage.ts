import { GiftData } from '../types/gift';
import { DEFAULT_GIFT_DATA } from '../data/defaultGiftData';
import { sanitizeGiftData } from './giftLogic';

const STORAGE_KEY = 'romantic_gift_data_v1';
const ACTIVE_LINK_ID_KEY = 'romantic_gift_active_link_id_v1';

export function loadLocalGiftData(): GiftData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_GIFT_DATA;
    const parsed = JSON.parse(raw) as Partial<GiftData>;
    return sanitizeGiftData({
      ...DEFAULT_GIFT_DATA,
      ...parsed,
    });
  } catch {
    return DEFAULT_GIFT_DATA;
  }
}

export function saveLocalGiftData(data: GiftData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitizeGiftData(data)));
  } catch {
    // Ignore quota or storage restriction errors silently
  }
}

export function resetLocalGiftData(): GiftData {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(ACTIVE_LINK_ID_KEY);
  } catch {
    // Ignore
  }
  return DEFAULT_GIFT_DATA;
}

export function loadActiveGiftId(): string {
  try {
    return window.localStorage.getItem(ACTIVE_LINK_ID_KEY) || '';
  } catch {
    return '';
  }
}

export function saveActiveGiftId(id: string): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_LINK_ID_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_LINK_ID_KEY);
    }
  } catch {
    // Ignore
  }
}
