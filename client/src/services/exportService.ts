import jsPDF from 'jspdf';
import Papa from 'papaparse';

// === Helper: zamiana polskich znaków na ASCII (jsPDF nie obsługuje Unicode) ===
function removeDiacritics(text: string): string {
  const map: Record<string, string> = {
    'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n',
    'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z',
    'Ą': 'A', 'Ć': 'C', 'Ę': 'E', 'Ł': 'L', 'Ń': 'N',
    'Ó': 'O', 'Ś': 'S', 'Ź': 'Z', 'Ż': 'Z',
  };
  return text.replace(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, (char) => map[char] || char);
}

// ============================================================
// PDF — Voucher rezerwacji
// ============================================================

interface VoucherData {
  reservationCode: string;
  hotelName: string;
  hotelAddress: string;
  cityName: string;
  roomType: string;
  roomNumber: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalPrice: number;
  guestName: string;
  guestEmail: string;
  status: string;
}

export function generateVoucherPDF(data: VoucherData): void {
  const doc = new jsPDF();

  // Funkcja pomocnicza — tekst bez polskich znaków
  const t = (text: string) => removeDiacritics(text);

  // Nagłówek
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235);
  doc.text('HotelBook', 20, 25);

  doc.setFontSize(14);
  doc.setTextColor(107, 114, 128);
  doc.text(t('Voucher rezerwacji'), 20, 35);

  // Linia
  doc.setDrawColor(229, 231, 235);
  doc.line(20, 40, 190, 40);

  // Dane
  doc.setFontSize(11);
  doc.setTextColor(31, 41, 55);

  let y = 55;
  const lineHeight = 10;

  const addLine = (label: string, value: string) => {
    doc.setFont('helvetica', 'bold');
    doc.text(t(label) + ':', 20, y);
    doc.setFont('helvetica', 'normal');
    doc.text(t(value), 80, y);
    y += lineHeight;
  };

  addLine('Nr rezerwacji', data.reservationCode);
  addLine('Status', data.status);

  y += 5;
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(t('Dane hotelu'), 20, y);
  y += lineHeight;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');

  addLine('Hotel', data.hotelName);
  addLine('Adres', data.hotelAddress);
  addLine('Miasto', data.cityName);

  const roomTypeLabel =
    data.roomType === 'SINGLE' ? 'Jednoosobowy' :
    data.roomType === 'DOUBLE' ? 'Dwuosobowy' :
    data.roomType === 'TRIPLE' ? 'Trzyosobowy' : 'Apartament';
  addLine('Pokoj', `${roomTypeLabel} #${data.roomNumber}`);

  y += 5;
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(t('Szczegoly pobytu'), 20, y);
  y += lineHeight;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');

  addLine('Check-in', new Date(data.checkIn).toLocaleDateString('pl-PL'));
  addLine('Check-out', new Date(data.checkOut).toLocaleDateString('pl-PL'));
  addLine('Liczba nocy', String(data.nights));
  addLine('Kwota', `${data.totalPrice.toFixed(2)} PLN`);

  y += 5;
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(t('Dane goscia'), 20, y);
  y += lineHeight;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');

  addLine('Imie i nazwisko', data.guestName);
  addLine('E-mail', data.guestEmail);

  // Stopka
  y += 15;
  doc.setDrawColor(229, 231, 235);
  doc.line(20, y, 190, y);
  y += 10;
  doc.setFontSize(9);
  doc.setTextColor(156, 163, 175);
  doc.text(t('Wygenerowano automatycznie przez HotelBook'), 20, y);
  doc.text(`Data: ${new Date().toLocaleDateString('pl-PL')}`, 20, y + 5);

  doc.save(`voucher-${data.reservationCode}.pdf`);
}

// ============================================================
// CSV — Eksport historii rezerwacji
// ============================================================

interface ReservationCSVRow {
  reservationCode: string;
  hotelName: string;
  cityName: string;
  roomType: string;
  checkIn: string;
  checkOut: string;
  totalPrice: number;
  status: string;
}

export function exportReservationsCSV(reservations: ReservationCSVRow[], filename = 'rezerwacje'): void {
  const statusLabels: Record<string, string> = {
    PENDING: 'Oczekujaca',
    CONFIRMED: 'Potwierdzona',
    COMPLETED: 'Zakonczona',
    CANCELLED: 'Anulowana',
  };

  const roomTypeLabels: Record<string, string> = {
    SINGLE: 'Jednoosobowy',
    DOUBLE: 'Dwuosobowy',
    TRIPLE: 'Trzyosobowy',
    APARTMENT: 'Apartament',
  };

  const data = reservations.map((r) => ({
    'Kod rezerwacji': r.reservationCode,
    'Hotel': r.hotelName,
    'Miasto': r.cityName,
    'Typ pokoju': roomTypeLabels[r.roomType] || r.roomType,
    'Check-in': new Date(r.checkIn).toLocaleDateString('pl-PL'),
    'Check-out': new Date(r.checkOut).toLocaleDateString('pl-PL'),
    'Kwota (PLN)': r.totalPrice.toFixed(2),
    'Status': statusLabels[r.status] || r.status,
  }));

  const csv = Papa.unparse(data, {
    delimiter: ';',
  });

  // BOM + średnik jako separator = Excel poprawnie otwiera plik
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}