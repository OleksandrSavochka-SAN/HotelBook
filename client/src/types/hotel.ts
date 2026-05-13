// Typy hoteli: City, Amenity, Room, RoomGroup, HotelListItem, HotelDetail i parametry wyszukiwania.
export interface City {
  id: number;
  name: string;
  country: string;
}

export interface Amenity {
  id: number;
  name: string;
  icon: string | null;
}

export interface HotelPhoto {
  id: number;
  url: string;
  altText: string;
  orderNum: number;
}

export interface Room {
  id: number;
  type: 'SINGLE' | 'DOUBLE' | 'TRIPLE' | 'APARTMENT';
  description: string;
  pricePerNight: number;
  capacity: number;
  maxStay: number;
  roomNumber: string;
  isAvailable?: boolean;
  reservations?: {
    checkIn: string;
    checkOut: string;
    status: string;
  }[];
}

export interface RoomGroup {
  type: 'SINGLE' | 'DOUBLE' | 'TRIPLE' | 'APARTMENT';
  totalCount: number;
  availableCount: number;
  hasAvailable: boolean;
  pricePerNight: number;
  capacity: number;
  maxStay: number;
  description: string;
  reservations: {
    checkIn: string;
    checkOut: string;
    status: string;
  }[];
}

export interface HotelListItem {
  id: number;
  name: string;
  description: string;
  address: string;
  stars: number;
  status: string;
  city: City;
  amenities: Amenity[];
  photo: HotelPhoto | null;
  minPricePerNight: number | null;
}

export interface HotelDetail {
  id: number;
  name: string;
  description: string;
  address: string;
  stars: number;
  status: string;
  city: City;
  amenities: Amenity[];
  photos: HotelPhoto[];
  rooms: Room[];
}

export interface HotelSearchParams {
  cityId?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: string;
  stars?: string;
  amenities?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: string;
  page?: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}