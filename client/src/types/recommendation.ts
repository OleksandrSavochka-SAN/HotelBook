import type { HotelListItem } from './hotel';

export interface RecommendedHotel extends HotelListItem {
  score: number;
}

export interface RecommendationsResponse {
  recommendations: RecommendedHotel[];
}