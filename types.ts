
export interface GroundingSource {
  title?: string;
  uri?: string;
}

export interface Meal {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  category: string;
  imageUrl: string;
  location: string;
  rating: number;
  sources?: GroundingSource[];
}

export interface SearchRecord {
  id?: string;
  timestamp: number;
  budget: number;
  location: UserPreferences['location'];
  resultsCount: number;
}

export interface UserPreferences {
  budget: number;
  location: {
    city: string;
    country: string;
    neighborhood: string;
    currency: string;
    lat?: number;
    lng?: number;
  };
}

export enum AppState {
  ONBOARDING = 'ONBOARDING',
  DISCOVER = 'DISCOVER', // شاشة نتائج البحث
  EXPLORE = 'EXPLORE',   // شاشة اكتشف (المقترحات العامة)
  DETAIL = 'DETAIL',
  LOADING = 'LOADING',
  HISTORY = 'HISTORY',
  PROFILE = 'PROFILE'    // شاشة حسابي
}
