import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Rozpoczynam seedowanie bazy danych...');

  // ============================================
  // 1. UŻYTKOWNICY
  // ============================================
  console.log('👤 Tworzenie użytkowników...');

  const adminPassword = await bcrypt.hash('Admin123!', 10);
  const guestPassword = await bcrypt.hash('Guest123!', 10);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@hotelbook.pl',
      password: adminPassword,
      firstName: 'Jan',
      lastName: 'Kowalski',
      role: 'ADMIN',
      walletBalance: 5000.00,
      isVerified: true,
    },
  });

  const guest = await prisma.user.create({
    data: {
      email: 'guest@hotelbook.pl',
      password: guestPassword,
      firstName: 'Anna',
      lastName: 'Nowak',
      role: 'GUEST',
      walletBalance: 2000.00,
      isVerified: true,
    },
  });

  const guest2 = await prisma.user.create({
    data: {
      email: 'marek@hotelbook.pl',
      password: guestPassword,
      firstName: 'Marek',
      lastName: 'Wiśniewski',
      role: 'GUEST',
      walletBalance: 1500.00,
      isVerified: false,
    },
  });

  console.log(`   ✅ Utworzono ${3} użytkowników`);

  // ============================================
  // 2. MIASTA
  // ============================================
  console.log('🏙️ Tworzenie miast...');

  const cities = await Promise.all([
    prisma.city.create({ data: { name: 'Warszawa' } }),
    prisma.city.create({ data: { name: 'Kraków' } }),
    prisma.city.create({ data: { name: 'Gdańsk' } }),
    prisma.city.create({ data: { name: 'Wrocław' } }),
    prisma.city.create({ data: { name: 'Poznań' } }),
  ]);

  const [warszawa, krakow, gdansk, wroclaw, poznan] = cities;
  console.log(`   ✅ Utworzono ${cities.length} miast`);

  // ============================================
  // 3. UDOGODNIENIA
  // ============================================
  console.log('🛎️ Tworzenie udogodnień...');

  const amenities = await Promise.all([
    prisma.amenity.create({ data: { name: 'WiFi', icon: 'wifi' } }),
    prisma.amenity.create({ data: { name: 'Parking', icon: 'car' } }),
    prisma.amenity.create({ data: { name: 'Basen', icon: 'waves' } }),
    prisma.amenity.create({ data: { name: 'Restauracja', icon: 'utensils' } }),
    prisma.amenity.create({ data: { name: 'Siłownia', icon: 'dumbbell' } }),
    prisma.amenity.create({ data: { name: 'Klimatyzacja', icon: 'snowflake' } }),
    prisma.amenity.create({ data: { name: 'Spa', icon: 'sparkles' } }),
    prisma.amenity.create({ data: { name: 'Room Service', icon: 'bell' } }),
  ]);

  const [wifi, parking, basen, restauracja, silownia, klimatyzacja, spa, roomService] = amenities;
  console.log(`   ✅ Utworzono ${amenities.length} udogodnień`);

  // ============================================
  // 4. HOTELE
  // ============================================
  console.log('🏨 Tworzenie hoteli...');

  const hotelsData = [
    // --- WARSZAWA (4 hotele) ---
    {
      name: 'Hotel Warszawski',
      description: 'Elegancki hotel w samym centrum Warszawy, w pobliżu Pałacu Kultury i Nauki. Idealny dla podróżujących służbowo i turystów.',
      address: 'ul. Marszałkowska 25, 00-639 Warszawa',
      stars: 4,
      cityId: warszawa.id,
      amenityIds: [wifi.id, parking.id, restauracja.id, klimatyzacja.id, silownia.id],
      photos: [
        { url: '/images/hotels/warszawski-1.jpg', altText: 'Hotel Warszawski - fasada', orderNum: 1 },
        { url: '/images/hotels/warszawski-2.jpg', altText: 'Hotel Warszawski - lobby', orderNum: 2 },
        { url: '/images/hotels/warszawski-3.jpg', altText: 'Hotel Warszawski - pokój', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Przytulny pokój jednoosobowy z widokiem na miasto', pricePerNight: 250, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'SINGLE', description: 'Pokój jednoosobowy standard', pricePerNight: 220, capacity: 1, maxStay: 14, roomNumber: '102' },
        { type: 'DOUBLE', description: 'Przestronny pokój dwuosobowy z balkonem', pricePerNight: 400, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'APARTMENT', description: 'Luksusowy apartament z salonem i jacuzzi', pricePerNight: 750, capacity: 4, maxStay: 7, roomNumber: '301' },
      ],
    },
    {
      name: 'Boutique Stare Miasto',
      description: 'Kameralny hotel butikowy na Starym Mieście. Nowoczesny design w zabytkowym budynku.',
      address: 'ul. Piwna 12, 00-265 Warszawa',
      stars: 5,
      cityId: warszawa.id,
      amenityIds: [wifi.id, restauracja.id, klimatyzacja.id, spa.id, roomService.id],
      photos: [
        { url: '/images/hotels/boutique-waw-1.jpg', altText: 'Boutique Stare Miasto - wejście', orderNum: 1 },
        { url: '/images/hotels/boutique-waw-2.jpg', altText: 'Boutique Stare Miasto - pokój deluxe', orderNum: 2 },
        { url: '/images/hotels/boutique-waw-3.jpg', altText: 'Boutique Stare Miasto - restauracja', orderNum: 3 },
      ],
      rooms: [
        { type: 'DOUBLE', description: 'Pokój Deluxe z widokiem na Rynek', pricePerNight: 550, capacity: 2, maxStay: 10, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój Superior z antycznymi meblami', pricePerNight: 480, capacity: 2, maxStay: 10, roomNumber: '102' },
        { type: 'APARTMENT', description: 'Apartament Królewski — 60m², osobny salon', pricePerNight: 950, capacity: 3, maxStay: 7, roomNumber: '201' },
      ],
    },
    {
      name: 'Hotel Praga',
      description: 'Nowoczesny hotel na prawym brzegu Wisły. Doskonała baza wypadowa na Pragę i Skaryszewski.',
      address: 'ul. Targowa 44, 03-733 Warszawa',
      stars: 3,
      cityId: warszawa.id,
      amenityIds: [wifi.id, parking.id, klimatyzacja.id],
      photos: [
        { url: '/images/hotels/praga-1.jpg', altText: 'Hotel Praga - budynek', orderNum: 1 },
        { url: '/images/hotels/praga-2.jpg', altText: 'Hotel Praga - pokój', orderNum: 2 },
        { url: '/images/hotels/praga-3.jpg', altText: 'Hotel Praga - recepcja', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój ekonomiczny jednoosobowy', pricePerNight: 150, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy standard', pricePerNight: 250, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy z widokiem na Wisłę', pricePerNight: 280, capacity: 2, maxStay: 14, roomNumber: '202' },
      ],
    },

    // --- KRAKÓW (4 hotele) ---
    {
      name: 'Grand Hotel Kraków',
      description: 'Luksusowy hotel przy Rynku Głównym z widokiem na Kościół Mariacki. Tradycja i elegancja od 1887 roku.',
      address: 'ul. Sławkowska 5, 31-014 Kraków',
      stars: 5,
      cityId: krakow.id,
      amenityIds: [wifi.id, restauracja.id, klimatyzacja.id, spa.id, roomService.id, silownia.id],
      photos: [
        { url: '/images/hotels/grand-krk-1.jpg', altText: 'Grand Hotel Kraków - fasada', orderNum: 1 },
        { url: '/images/hotels/grand-krk-2.jpg', altText: 'Grand Hotel Kraków - apartament', orderNum: 2 },
        { url: '/images/hotels/grand-krk-3.jpg', altText: 'Grand Hotel Kraków - restauracja', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój Classic z widokiem na dziedziniec', pricePerNight: 350, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój Deluxe z widokiem na Rynek', pricePerNight: 600, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'APARTMENT', description: 'Apartament Prezydencki — 80m², widok na Mariacki', pricePerNight: 1200, capacity: 4, maxStay: 7, roomNumber: '301' },
      ],
    },
    {
      name: 'Hotel Kazimierz',
      description: 'Klimatyczny hotel w sercu dzielnicy Kazimierz, otoczony kawiarniami i galeriami sztuki.',
      address: 'ul. Szeroka 18, 31-053 Kraków',
      stars: 3,
      cityId: krakow.id,
      amenityIds: [wifi.id, klimatyzacja.id, restauracja.id],
      photos: [
        { url: '/images/hotels/kazimierz-1.jpg', altText: 'Hotel Kazimierz - wejście', orderNum: 1 },
        { url: '/images/hotels/kazimierz-2.jpg', altText: 'Hotel Kazimierz - pokój', orderNum: 2 },
        { url: '/images/hotels/kazimierz-3.jpg', altText: 'Hotel Kazimierz - patio', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój jednoosobowy Kazimierz', pricePerNight: 180, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy z balkonem', pricePerNight: 300, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy premium', pricePerNight: 350, capacity: 2, maxStay: 14, roomNumber: '202' },
      ],
    },
    {
      name: 'Hotel Wawel View',
      description: 'Hotel z niezapomnianym widokiem na Wawel i Wisłę. Pokoje urządzone w stylu Art Déco.',
      address: 'ul. Podzamcze 2, 31-003 Kraków',
      stars: 4,
      cityId: krakow.id,
      amenityIds: [wifi.id, parking.id, restauracja.id, klimatyzacja.id, silownia.id],
      photos: [
        { url: '/images/hotels/wawel-view-1.jpg', altText: 'Hotel Wawel View - widok', orderNum: 1 },
        { url: '/images/hotels/wawel-view-2.jpg', altText: 'Hotel Wawel View - pokój', orderNum: 2 },
        { url: '/images/hotels/wawel-view-3.jpg', altText: 'Hotel Wawel View - taras', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój z widokiem na Wisłę', pricePerNight: 280, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy Art Déco', pricePerNight: 450, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'APARTMENT', description: 'Apartament z widokiem na Wawel', pricePerNight: 800, capacity: 3, maxStay: 10, roomNumber: '301' },
      ],
    },

    // --- GDAŃSK (3 hotele) ---
    {
      name: 'Hotel Neptun',
      description: 'Nadmorski hotel z widokiem na Zatokę Gdańską. Idealne miejsce na wypoczynek nad Bałtykiem.',
      address: 'ul. Jelitkowska 15, 80-342 Gdańsk',
      stars: 4,
      cityId: gdansk.id,
      amenityIds: [wifi.id, parking.id, basen.id, restauracja.id, klimatyzacja.id, spa.id],
      photos: [
        { url: '/images/hotels/neptun-1.jpg', altText: 'Hotel Neptun - widok na morze', orderNum: 1 },
        { url: '/images/hotels/neptun-2.jpg', altText: 'Hotel Neptun - basen', orderNum: 2 },
        { url: '/images/hotels/neptun-3.jpg', altText: 'Hotel Neptun - pokój morski', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój z widokiem na park', pricePerNight: 220, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój z widokiem na morze', pricePerNight: 420, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'APARTMENT', description: 'Apartament nadmorski z tarasem', pricePerNight: 700, capacity: 4, maxStay: 10, roomNumber: '301' },
      ],
    },
    {
      name: 'Pensjonat Długi Targ',
      description: 'Przytulny pensjonat w samym centrum Gdańska, przy słynnym Długim Targu.',
      address: 'ul. Długi Targ 8, 80-831 Gdańsk',
      stars: 2,
      cityId: gdansk.id,
      amenityIds: [wifi.id, klimatyzacja.id],
      photos: [
        { url: '/images/hotels/dlugi-targ-1.jpg', altText: 'Pensjonat Długi Targ - kamienica', orderNum: 1 },
        { url: '/images/hotels/dlugi-targ-2.jpg', altText: 'Pensjonat Długi Targ - pokój', orderNum: 2 },
        { url: '/images/hotels/dlugi-targ-3.jpg', altText: 'Pensjonat Długi Targ - widok z okna', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój jednoosobowy ekonomiczny', pricePerNight: 120, capacity: 1, maxStay: 14, roomNumber: '1' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy z widokiem na Długi Targ', pricePerNight: 220, capacity: 2, maxStay: 14, roomNumber: '2' },
      ],
    },
    {
      name: 'Hotel Stocznia',
      description: 'Industrialny hotel w dawnej stoczni gdańskiej. Lofty i nowoczesny design w historycznych murach.',
      address: 'ul. Narzędziowców 3, 80-280 Gdańsk',
      stars: 4,
      cityId: gdansk.id,
      amenityIds: [wifi.id, parking.id, restauracja.id, klimatyzacja.id, silownia.id],
      photos: [
        { url: '/images/hotels/stocznia-1.jpg', altText: 'Hotel Stocznia - budynek', orderNum: 1 },
        { url: '/images/hotels/stocznia-2.jpg', altText: 'Hotel Stocznia - loft', orderNum: 2 },
        { url: '/images/hotels/stocznia-3.jpg', altText: 'Hotel Stocznia - restauracja', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Loft jednoosobowy industrialny', pricePerNight: 200, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Loft dwuosobowy z antresolą', pricePerNight: 380, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'APARTMENT', description: 'Penthouse loft — 70m², widok na stocznię', pricePerNight: 650, capacity: 3, maxStay: 7, roomNumber: '301' },
      ],
    },

    // --- WROCŁAW (3 hotele) ---
    {
      name: 'Hotel Ostrów Tumski',
      description: 'Romantyczny hotel na Ostrowie Tumskim z widokiem na katedrę. Idealne miejsce na weekendowy wypad.',
      address: 'ul. Katedralna 10, 50-328 Wrocław',
      stars: 4,
      cityId: wroclaw.id,
      amenityIds: [wifi.id, restauracja.id, klimatyzacja.id, roomService.id],
      photos: [
        { url: '/images/hotels/ostrow-1.jpg', altText: 'Hotel Ostrów Tumski - widok', orderNum: 1 },
        { url: '/images/hotels/ostrow-2.jpg', altText: 'Hotel Ostrów Tumski - pokój', orderNum: 2 },
        { url: '/images/hotels/ostrow-3.jpg', altText: 'Hotel Ostrów Tumski - ogród', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój z widokiem na katedrę', pricePerNight: 260, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój romantyczny z baldachimem', pricePerNight: 420, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'APARTMENT', description: 'Apartament Katedralny', pricePerNight: 680, capacity: 3, maxStay: 10, roomNumber: '301' },
      ],
    },
    {
      name: 'Hotel Rynek',
      description: 'Centralnie położony hotel przy wrocławskim Rynku. Blisko atrakcji, knajpek i krasnali.',
      address: 'Rynek 22, 50-101 Wrocław',
      stars: 3,
      cityId: wroclaw.id,
      amenityIds: [wifi.id, klimatyzacja.id, restauracja.id],
      photos: [
        { url: '/images/hotels/rynek-wro-1.jpg', altText: 'Hotel Rynek - kamienica', orderNum: 1 },
        { url: '/images/hotels/rynek-wro-2.jpg', altText: 'Hotel Rynek - pokój', orderNum: 2 },
        { url: '/images/hotels/rynek-wro-3.jpg', altText: 'Hotel Rynek - restauracja', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój jednoosobowy standard', pricePerNight: 170, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy z widokiem na Rynek', pricePerNight: 310, capacity: 2, maxStay: 14, roomNumber: '201' },
      ],
    },
    {
      name: 'Hotel Hala Stulecia',
      description: 'Nowoczesny hotel przy Hali Stulecia i Fontannie Multimedialnej. Doskonały dla rodzin.',
      address: 'ul. Wystawowa 1, 51-618 Wrocław',
      stars: 4,
      cityId: wroclaw.id,
      amenityIds: [wifi.id, parking.id, basen.id, silownia.id, klimatyzacja.id, restauracja.id],
      photos: [
        { url: '/images/hotels/hala-1.jpg', altText: 'Hotel Hala Stulecia - budynek', orderNum: 1 },
        { url: '/images/hotels/hala-2.jpg', altText: 'Hotel Hala Stulecia - basen', orderNum: 2 },
        { url: '/images/hotels/hala-3.jpg', altText: 'Hotel Hala Stulecia - pokój rodzinny', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój jednoosobowy komfort', pricePerNight: 230, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy z widokiem na fontannę', pricePerNight: 380, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'DOUBLE', description: 'Pokój rodzinny z dostawką', pricePerNight: 430, capacity: 3, maxStay: 14, roomNumber: '202' },
        { type: 'APARTMENT', description: 'Apartament rodzinny — 55m²', pricePerNight: 600, capacity: 4, maxStay: 10, roomNumber: '301' },
      ],
    },

    // --- POZNAŃ (3 hotele) ---
    {
      name: 'Hotel Stary Browar',
      description: 'Elegancki hotel obok centrum handlowego Stary Browar. Biznes i rozrywka w jednym miejscu.',
      address: 'ul. Półwiejska 42, 61-888 Poznań',
      stars: 4,
      cityId: poznan.id,
      amenityIds: [wifi.id, parking.id, restauracja.id, klimatyzacja.id, silownia.id, roomService.id],
      photos: [
        { url: '/images/hotels/browar-1.jpg', altText: 'Hotel Stary Browar - wejście', orderNum: 1 },
        { url: '/images/hotels/browar-2.jpg', altText: 'Hotel Stary Browar - pokój', orderNum: 2 },
        { url: '/images/hotels/browar-3.jpg', altText: 'Hotel Stary Browar - bar', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój Business jednoosobowy', pricePerNight: 270, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój Executive dwuosobowy', pricePerNight: 430, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'APARTMENT', description: 'Apartament Business Suite', pricePerNight: 720, capacity: 3, maxStay: 7, roomNumber: '301' },
      ],
    },
    {
      name: 'Pensjonat Stary Rynek',
      description: 'Budżetowy pensjonat przy poznańskim Starym Rynku. Kolorowe kamienice i koziołki na wyciągnięcie ręki.',
      address: 'ul. Wodna 5, 61-781 Poznań',
      stars: 2,
      cityId: poznan.id,
      amenityIds: [wifi.id],
      photos: [
        { url: '/images/hotels/stary-rynek-1.jpg', altText: 'Pensjonat Stary Rynek - kamienica', orderNum: 1 },
        { url: '/images/hotels/stary-rynek-2.jpg', altText: 'Pensjonat Stary Rynek - pokój', orderNum: 2 },
        { url: '/images/hotels/stary-rynek-3.jpg', altText: 'Pensjonat Stary Rynek - śniadanie', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój jednoosobowy budżetowy', pricePerNight: 100, capacity: 1, maxStay: 14, roomNumber: '1' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy standard', pricePerNight: 180, capacity: 2, maxStay: 14, roomNumber: '2' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy z widokiem na Rynek', pricePerNight: 210, capacity: 2, maxStay: 14, roomNumber: '3' },
      ],
    },
    {
      name: 'Hotel Malta',
      description: 'Sportowy hotel nad Jeziorem Maltańskim. Blisko toru regatowego, zoo i parku.',
      address: 'ul. Maltańska 20, 61-131 Poznań',
      stars: 3,
      cityId: poznan.id,
      amenityIds: [wifi.id, parking.id, basen.id, silownia.id, klimatyzacja.id],
      photos: [
        { url: '/images/hotels/malta-1.jpg', altText: 'Hotel Malta - widok na jezioro', orderNum: 1 },
        { url: '/images/hotels/malta-2.jpg', altText: 'Hotel Malta - basen', orderNum: 2 },
        { url: '/images/hotels/malta-3.jpg', altText: 'Hotel Malta - pokój sportowy', orderNum: 3 },
      ],
      rooms: [
        { type: 'SINGLE', description: 'Pokój sportowca — jednoosobowy', pricePerNight: 160, capacity: 1, maxStay: 14, roomNumber: '101' },
        { type: 'DOUBLE', description: 'Pokój dwuosobowy z widokiem na jezioro', pricePerNight: 290, capacity: 2, maxStay: 14, roomNumber: '201' },
        { type: 'APARTMENT', description: 'Apartament nad jeziorem — 50m²', pricePerNight: 500, capacity: 4, maxStay: 10, roomNumber: '301' },
      ],
    },
  ];

  let hotelCount = 0;
  let roomCount = 0;

  for (const hotelData of hotelsData) {
    const hotel = await prisma.hotel.create({
      data: {
        name: hotelData.name,
        description: hotelData.description,
        address: hotelData.address,
        stars: hotelData.stars,
        cityId: hotelData.cityId,
      },
    });

    // Dodaj udogodnienia
    for (const amenityId of hotelData.amenityIds) {
      await prisma.hotelAmenity.create({
        data: {
          hotelId: hotel.id,
          amenityId: amenityId,
        },
      });
    }

    // Dodaj zdjęcia
    for (const photo of hotelData.photos) {
      await prisma.hotelPhoto.create({
        data: {
          ...photo,
          hotelId: hotel.id,
        },
      });
    }

    // Dodaj pokoje
    for (const room of hotelData.rooms) {
      await prisma.room.create({
        data: {
          ...room,
          hotelId: hotel.id,
        },
      });
      roomCount++;
    }

    hotelCount++;
  }

  console.log(`   ✅ Utworzono ${hotelCount} hoteli`);
  console.log(`   ✅ Utworzono ${roomCount} pokoi`);

  // ============================================
  // 5. PRZYKŁADOWE REZERWACJE
  // ============================================
  console.log('📅 Tworzenie przykładowych rezerwacji...');

  const rooms = await prisma.room.findMany({ take: 3 });

  await prisma.reservation.create({
    data: {
      checkIn: new Date('2026-05-01'),
      checkOut: new Date('2026-05-04'),
      totalPrice: rooms[0].pricePerNight * 3,
      status: 'CONFIRMED',
      reservationCode: 'HB-2026-0001',
      userId: guest.id,
      roomId: rooms[0].id,
    },
  });

  await prisma.reservation.create({
    data: {
      checkIn: new Date('2026-06-15'),
      checkOut: new Date('2026-06-18'),
      totalPrice: rooms[1].pricePerNight * 3,
      status: 'CONFIRMED',
      reservationCode: 'HB-2026-0002',
      userId: guest.id,
      roomId: rooms[1].id,
    },
  });

  await prisma.reservation.create({
    data: {
      checkIn: new Date('2026-04-01'),
      checkOut: new Date('2026-04-03'),
      totalPrice: rooms[2].pricePerNight * 2,
      status: 'COMPLETED',
      reservationCode: 'HB-2026-0003',
      userId: guest2.id,
      roomId: rooms[2].id,
    },
  });

  console.log('   ✅ Utworzono 3 przykładowe rezerwacje');

  // ============================================
  // PODSUMOWANIE
  // ============================================
  console.log('\n🎉 Seedowanie zakończone pomyślnie!');
  console.log('📊 Podsumowanie:');
  console.log(`   • Użytkownicy: 3 (1 admin, 2 goście)`);
  console.log(`   • Miasta: 5`);
  console.log(`   • Udogodnienia: 8`);
  console.log(`   • Hotele: ${hotelCount}`);
  console.log(`   • Pokoje: ${roomCount}`);
  console.log(`   • Rezerwacje: 3`);
  console.log('\n👤 Konta testowe:');
  console.log('   Admin: admin@hotelbook.pl / Admin123!');
  console.log('   Gość:  guest@hotelbook.pl / Guest123!');
  console.log('   Gość:  marek@hotelbook.pl / Guest123!');
}

main()
  .catch((e) => {
    console.error('❌ Błąd seedowania:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });