// Kalendarz dostępności pokoi — widok miesięczny z kolorowym oznaczeniem wolnych/zajętych dni.
import { useState, useMemo } from 'react';
import type { RoomGroup } from '../types/hotel';

interface Props {
  roomGroups: RoomGroup[];
}

export default function AvailabilityCalendar({ roomGroups }: Props) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthName = currentDate.toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' });

  // Wygeneruj dni miesiąca
  const days = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startWeekday = (firstDay.getDay() + 6) % 7; // 0=pn, 6=nd

    const result: (Date | null)[] = [];

    // Puste komórki na początku
    for (let i = 0; i < startWeekday; i++) {
      result.push(null);
    }

    // Dni miesiąca
    for (let d = 1; d <= lastDay.getDate(); d++) {
      result.push(new Date(year, month, d));
    }

    return result;
  }, [year, month]);

  // Sprawdź czy data jest zajęta na podstawie grup pokoi
  const getDateStatus = (date: Date): 'free' | 'partial' | 'full' | 'past' => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date < today) return 'past';

    const totalRooms = roomGroups.reduce((sum, g) => sum + g.totalCount, 0);
    if (totalRooms === 0) return 'free';

    // Policz zajęte pokoje: dla każdej grupy, ile jej rezerwacji pokrywa ten dzień
    let occupiedCount = 0;
    for (const group of roomGroups) {
      // Każda rezerwacja odpowiada 1 pokojowi z grupy
      for (const res of group.reservations) {
        const resCheckIn = new Date(res.checkIn);
        const resCheckOut = new Date(res.checkOut);
        if (date >= resCheckIn && date < resCheckOut) {
          occupiedCount++;
        }
      }
    }

    if (occupiedCount === 0) return 'free';
    if (occupiedCount < totalRooms) return 'partial';
    return 'full';
  };

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  return (
    <div className="bg-white rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded text-gray-600">&larr;</button>
        <h3 className="font-semibold text-gray-800 capitalize">{monthName}</h3>
        <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded text-gray-600">&rarr;</button>
      </div>

      {/* Nagłówki dni tygodnia */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'].map((day) => (
          <div key={day} className="text-center text-xs font-medium text-gray-500 py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Dni */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((date, i) => {
          if (!date) {
            return <div key={`empty-${i}`} />;
          }

          const status = getDateStatus(date);
          const statusClasses: Record<string, string> = {
            free: 'bg-green-50 text-green-800',
            partial: 'bg-yellow-50 text-yellow-800',
            full: 'bg-red-50 text-red-800',
            past: 'bg-gray-50 text-gray-400',
          };

          return (
            <div
              key={date.toISOString()}
              className={`text-center py-1.5 rounded text-sm ${statusClasses[status]}`}
              title={
                status === 'free' ? 'Dostępny' :
                status === 'partial' ? 'Częściowo zajęty' :
                status === 'full' ? 'Zajęty' : ''
              }
            >
              {date.getDate()}
            </div>
          );
        })}
      </div>

      {/* Legenda */}
      <div className="flex gap-4 mt-3 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 bg-green-50 border border-green-200 rounded inline-block" /> Wolny
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 bg-yellow-50 border border-yellow-200 rounded inline-block" /> Częściowo
        </span>
        <span className="flex items-center gap-1">
          <span className="w-3 h-3 bg-red-50 border border-red-200 rounded inline-block" /> Zajęty
        </span>
      </div>
    </div>
  );
}