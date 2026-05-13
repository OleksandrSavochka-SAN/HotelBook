// Typy panelu admina: AdminStats (statystyki dashboardu) i AdminReservation.
export interface AdminStats {
  totalReservations: number;
  totalRevenue: number;
  totalHotels: number;
  totalRooms: number;
  totalUsers: number;
  reservationsByStatus: { status: string; count: number }[];
  citiesData: { name: string; count: number }[];
  monthlyData: { month: string; count: number; revenue: number }[];
  topHotels: { name: string; count: number }[];
}

export interface AdminReservation {
  id: number;
  reservationCode: string;
  checkIn: string;
  checkOut: string;
  totalPrice: number;
  status: string;
  createdAt: string;
  user: {
    id: number;
    email: string;
    firstName: string;
    lastName: string;
  };
  room: {
    id: number;
    type: string;
    roomNumber: string;
    pricePerNight: number;
    hotel: {
      id: number;
      name: string;
      city: { name: string };
    };
  };
}