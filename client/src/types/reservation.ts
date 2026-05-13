// Typ Reservation — dane rezerwacji użytkownika z informacjami o pokoju i hotelu.
export interface Reservation {
  id: number;
  checkIn: string;
  checkOut: string;
  totalPrice: number;
  status: 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  reservationCode: string;
  createdAt: string;
  room: {
    id: number;
    type: string;
    description: string;
    pricePerNight: number;
    capacity: number;
    roomNumber: string;
    hotel: {
      id: number;
      name: string;
      address: string;
      stars: number;
      city: {
        id: number;
        name: string;
      };
      photos?: { url: string; altText: string }[];
    };
  };
}