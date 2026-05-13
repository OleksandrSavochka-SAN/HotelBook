// Serwis e-mail (nodemailer + Ethereal) — wysyłanie potwierdzeń i przypomnień o rezerwacjach.
import nodemailer from 'nodemailer';

let transporter: nodemailer.Transporter | null = null;

// Inicjalizuje transporter nodemailer z testowym kontem Ethereal.
export async function initEmailService(): Promise<void> {
  try {
    const testAccount = await nodemailer.createTestAccount();

    transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    console.log('[Email] Serwis e-mail uruchomiony (Ethereal)');
    console.log(`[Email] Użytkownik: ${testAccount.user}`);
  } catch (error) {
    console.error('[Email] Nie udało się uruchomić serwisu e-mail:', error);
  }
}

// Wysyła e-mail z potwierdzeniem nowej rezerwacji.
export async function sendReservationConfirmation(data: {
  to: string;
  reservationCode: string;
  hotelName: string;
  roomType: string;
  checkIn: Date;
  checkOut: Date;
  totalPrice: number;
}): Promise<void> {
  if (!transporter) {
    console.warn('[Email] Transporter nie zainicjalizowany, pomijam wysyłkę');
    return;
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #2563eb;">HotelBook — Potwierdzenie rezerwacji</h1>
      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px;">
        <p><strong>Numer rezerwacji:</strong> ${data.reservationCode}</p>
        <p><strong>Hotel:</strong> ${data.hotelName}</p>
        <p><strong>Typ pokoju:</strong> ${data.roomType}</p>
        <p><strong>Check-in:</strong> ${data.checkIn.toLocaleDateString('pl-PL')}</p>
        <p><strong>Check-out:</strong> ${data.checkOut.toLocaleDateString('pl-PL')}</p>
        <p><strong>Kwota:</strong> ${data.totalPrice.toFixed(2)} PLN</p>
      </div>
      <p style="color: #6b7280; margin-top: 16px;">Dziękujemy za rezerwację!</p>
    </div>
  `;

  const info = await transporter.sendMail({
    from: '"HotelBook" <noreply@hotelbook.pl>',
    to: data.to,
    subject: `Potwierdzenie rezerwacji ${data.reservationCode}`,
    html,
  });

  console.log(`[Email] Potwierdzenie wysłane: ${nodemailer.getTestMessageUrl(info)}`);
}

// Wysyła e-mail o anulowaniu rezerwacji (przez gościa lub przez administratora).
export async function sendReservationCancellation(data: {
  to: string;
  reservationCode: string;
  hotelName: string;
  totalPrice: number;
  cancelledByAdmin?: boolean;
}): Promise<void> {
  if (!transporter) {
    console.warn('[Email] Transporter nie zainicjalizowany, pomijam wysyłkę');
    return;
  }

  const bodyText = data.cancelledByAdmin
    ? `Twoja rezerwacja nr <strong>${data.reservationCode}</strong> w hotelu <strong>${data.hotelName}</strong> została anulowana przez administratora serwisu. Środki w wysokości <strong>${data.totalPrice.toFixed(2)} PLN</strong> zostały zwrócone na Twój portfel.`
    : `Rezerwacja nr <strong>${data.reservationCode}</strong> w hotelu <strong>${data.hotelName}</strong> została anulowana. Środki w wysokości <strong>${data.totalPrice.toFixed(2)} PLN</strong> zostały zwrócone na Twój portfel.`;

  const subject = data.cancelledByAdmin
    ? `Anulowanie rezerwacji ${data.reservationCode} — powiadomienie administratora`
    : `Anulowanie rezerwacji ${data.reservationCode}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #dc2626;">HotelBook — Rezerwacja anulowana</h1>
      <div style="background: #f3f4f6; padding: 20px; border-radius: 8px;">
        <p><strong>Numer rezerwacji:</strong> ${data.reservationCode}</p>
        <p><strong>Hotel:</strong> ${data.hotelName}</p>
        <p><strong>Zwrot środków:</strong> ${data.totalPrice.toFixed(2)} PLN</p>
      </div>
      <p style="color: #6b7280; margin-top: 16px;">${bodyText}</p>
    </div>
  `;

  const info = await transporter.sendMail({
    from: '"HotelBook" <noreply@hotelbook.pl>',
    to: data.to,
    subject,
    html,
  });

  console.log(`[Email] Anulowanie wysłane: ${nodemailer.getTestMessageUrl(info)}`);
}

// Wysyła przypomnienie o zbliżającym się check-inie (24h przed datą).
export async function sendCheckInReminder(data: {
  to: string;
  reservationCode: string;
  hotelName: string;
  hotelAddress: string;
  roomType: string;
  checkIn: Date;
  checkOut: Date;
}): Promise<void> {
  if (!transporter) {
    console.warn('[Email] Transporter nie zainicjalizowany, pomijam wysyłkę');
    return;
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1 style="color: #f59e0b;">HotelBook — Przypomnienie o check-in</h1>
      <p>Twój pobyt zbliża się! Oto szczegóły rezerwacji:</p>
      <div style="background: #fffbeb; padding: 20px; border-radius: 8px; border-left: 4px solid #f59e0b;">
        <p><strong>Numer rezerwacji:</strong> ${data.reservationCode}</p>
        <p><strong>Hotel:</strong> ${data.hotelName}</p>
        <p><strong>Adres:</strong> ${data.hotelAddress}</p>
        <p><strong>Typ pokoju:</strong> ${data.roomType}</p>
        <p><strong>Check-in:</strong> ${data.checkIn.toLocaleDateString('pl-PL')}</p>
        <p><strong>Check-out:</strong> ${data.checkOut.toLocaleDateString('pl-PL')}</p>
      </div>
      <p style="color: #6b7280; margin-top: 16px;">Do zobaczenia jutro! Życzymy miłego pobytu.</p>
    </div>
  `;

  const info = await transporter.sendMail({
    from: '"HotelBook" <noreply@hotelbook.pl>',
    to: data.to,
    subject: `Przypomnienie: jutro check-in — ${data.reservationCode}`,
    html,
  });

  console.log(`[Email] Przypomnienie wysłane: ${nodemailer.getTestMessageUrl(info)}`);
}