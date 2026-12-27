import { HotelGalleryImage, Room } from '../types';

/**
 * Curated luxury hotel photography URLs verified from Unsplash.
 * Distinct visuals cycle across rooms so every hotel showcases a rich, varied 20-room gallery.
 */
const ROOM_IMAGE_POOL: string[] = [
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1431540015161-0bf868a2d407?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=1200&q=80'
];

interface GalleryTemplateSpec {
  key: string;
  title: string;
  category: string;
  caption: string;
  imageIdx: number;
}

const TEN_HOTEL_GALLERY_TEMPLATES: GalleryTemplateSpec[] = [
  {
    key: 'pool-view',
    title: 'Infinity Pool & Resort Deck',
    category: 'Exterior & Pool',
    caption: 'Sunlit poolside sanctuary with private cabanas and evening architectural lighting.',
    imageIdx: 20
  },
  {
    key: 'grand-suite',
    title: 'Signature Royal Suite',
    category: 'Executive Suite',
    caption: 'Spacious king suite crafted with warm timber accents, plush bedding, and skyline views.',
    imageIdx: 0
  },
  {
    key: 'resort-terrace',
    title: 'Sunset Courtyard & Lounge',
    category: 'Exterior & Pool',
    caption: 'Open-air relaxation terrace framed by landscaped gardens and tranquil water reflections.',
    imageIdx: 8
  },
  {
    key: 'presidential-bedroom',
    title: 'Presidential Master Bedroom',
    category: 'Presidential Suite',
    caption: 'Floor-to-ceiling panoramic windows with bespoke hospitality furniture and soft ambient lighting.',
    imageIdx: 5
  },
  {
    key: 'fine-dining',
    title: 'Grand Dining Restaurant',
    category: 'Dining Room',
    caption: 'Fine dining ambiance serving curated continental and Nigerian signature dishes.',
    imageIdx: 18
  },
  {
    key: 'spa-sanctuary',
    title: 'Wellness Spa & Relaxation Room',
    category: 'Spa & Wellness',
    caption: 'Holistic aromatherapy suites and peaceful thermal lounges designed for deep recovery.',
    imageIdx: 23
  },
  {
    key: 'banquet-gala',
    title: 'Crystal Banquet & Gala Hall',
    category: 'Banquet Hall',
    caption: 'Grand chandelier ballroom arranged for royal weddings, gala nights, and celebrations.',
    imageIdx: 16
  },
  {
    key: 'executive-boardroom',
    title: 'Executive Summit Boardroom',
    category: 'Conference Hall',
    caption: 'Acoustically treated conference room tailored for diplomatic meetings and corporate retreats.',
    imageIdx: 22
  },
  {
    key: 'deluxe-interior',
    title: 'Boutique Deluxe Room Interior',
    category: 'Deluxe Room',
    caption: 'Calm neutral palette, ergonomic workspace, and crisp high-thread-count luxury linens.',
    imageIdx: 14
  },
  {
    key: 'gourmet-culinary',
    title: 'Private Culinary Showcase',
    category: 'Dining Room',
    caption: 'Freshly plated chef tasting menu prepared daily for in-house and event guests.',
    imageIdx: 24
  }
];

interface RoomTemplateSpec {
  suffix: string;
  type: string;
  category: string;
  basePrice: number;
  capacity: number;
  floor: number;
  rating: number;
  amenities: string[];
  description: string;
  imageIdx: number;
}

const TWENTY_ROOM_TEMPLATES: RoomTemplateSpec[] = [
  {
    suffix: '101',
    type: 'Classic Standard Single',
    category: 'Standard Room',
    basePrice: 65000,
    capacity: 1,
    floor: 1,
    rating: 4.5,
    amenities: ['Free Wi-Fi', 'Air Conditioning', 'Smart TV', 'Work Desk', 'Rain Shower'],
    description: 'Clean, quiet standard room ideal for solo business travelers and overnight guests.',
    imageIdx: 4
  },
  {
    suffix: '102',
    type: 'Standard Twin Comfort',
    category: 'Standard Room',
    basePrice: 78000,
    capacity: 2,
    floor: 1,
    rating: 4.6,
    amenities: ['Two Twin Beds', 'High-Speed Wi-Fi', 'Mini Fridge', 'Blackout Curtains', 'Coffee Maker'],
    description: 'Well-appointed twin room with ergonomic seating and crisp luxury linens.',
    imageIdx: 12
  },
  {
    suffix: '103',
    type: 'Standard Queen City View',
    category: 'Standard Room',
    basePrice: 88000,
    capacity: 2,
    floor: 1,
    rating: 4.6,
    amenities: ['Queen Bed', 'City Skyline View', 'Fast Wi-Fi', 'Ensuite Bathroom', 'Room Service'],
    description: 'Comfortable queen suite overlooking the lively hotel boulevard.',
    imageIdx: 11
  },
  {
    suffix: '104',
    type: 'Superior Deluxe King',
    category: 'Deluxe Room',
    basePrice: 115000,
    capacity: 2,
    floor: 1,
    rating: 4.7,
    amenities: ['King Size Bed', 'Walk-in Shower', 'Espresso Machine', 'Smart OLED TV', 'Ironing Kit'],
    description: 'Elevated interior finish with warm timber accents and relaxing ambient lighting.',
    imageIdx: 1
  },
  {
    suffix: '201',
    type: 'Deluxe Garden Balcony',
    category: 'Deluxe Room',
    basePrice: 132000,
    capacity: 2,
    floor: 2,
    rating: 4.8,
    amenities: ['Private Balcony', 'Garden View', 'Plush King Bed', 'Minibar', '24/7 Concierge'],
    description: 'Spacious deluxe room opening onto a serene landscaped terrace.',
    imageIdx: 14
  },
  {
    suffix: '202',
    type: 'Deluxe Corner Studio',
    category: 'Deluxe Room',
    basePrice: 145000,
    capacity: 2,
    floor: 2,
    rating: 4.7,
    amenities: ['Panoramic Windows', 'Seating Lounge', 'Soaking Tub', 'High-Speed Wi-Fi', 'Safe Box'],
    description: 'Bright corner layout flooded with natural daylight and generous floor space.',
    imageIdx: 2
  },
  {
    suffix: '203',
    type: 'Executive Business King',
    category: 'Executive Room',
    basePrice: 175000,
    capacity: 2,
    floor: 2,
    rating: 4.8,
    amenities: ['Executive Desk', 'Lounge Access', 'Fast Fiber Wi-Fi', 'Nespresso Bar', 'Late Checkout'],
    description: 'Built for productive corporate stays with soundproof glazing and lounge perks.',
    imageIdx: 3
  },
  {
    suffix: '204',
    type: 'Executive Terrace Suite',
    category: 'Executive Room',
    basePrice: 198000,
    capacity: 2,
    floor: 2,
    rating: 4.8,
    amenities: ['Furnished Terrace', 'King Pillowtop', 'Smart Climate', 'Bathrobes', 'Complimentary Breakfast'],
    description: 'Refined executive accommodation featuring an outdoor lounge nook.',
    imageIdx: 15
  },
  {
    suffix: '301',
    type: 'Signature Executive Suite',
    category: 'Executive Suite',
    basePrice: 245000,
    capacity: 3,
    floor: 3,
    rating: 4.9,
    amenities: ['Separate Living Room', 'Marble Bathroom', 'Private Bar', 'Airport Transfer Option', 'Butler Call'],
    description: 'Expansive living and bedroom zones designed for extended luxury visits.',
    imageIdx: 0
  },
  {
    suffix: '302',
    type: 'Oceanview Executive Suite',
    category: 'Executive Suite',
    basePrice: 285000,
    capacity: 3,
    floor: 3,
    rating: 4.9,
    amenities: ['Jacuzzi Tub', 'Sunset Balcony', 'Dining Nook', 'Bluetooth Soundbar', '24/7 Butler'],
    description: 'Panoramic coastal views paired with bespoke upholstery and curated art.',
    imageIdx: 8
  },
  {
    suffix: '303',
    type: 'Family Double Suite',
    category: 'Family Suite',
    basePrice: 220000,
    capacity: 4,
    floor: 3,
    rating: 4.8,
    amenities: ['2 Queen Beds', 'Kids Lounge Corner', 'Kitchenette', 'Smart Streaming TV', 'Extra Pillows'],
    description: 'Generous family-friendly suite engineered for comfort and shared moments.',
    imageIdx: 13
  },
  {
    suffix: '304',
    type: 'Family Grand Residence',
    category: 'Family Suite',
    basePrice: 295000,
    capacity: 5,
    floor: 3,
    rating: 4.9,
    amenities: ['Connecting Rooms', 'Dining Table', 'Full Pantry', 'Laundry Pickup', 'Family Breakfast'],
    description: 'Two-zone residential suite offering privacy for parents and room for children.',
    imageIdx: 10
  },
  {
    suffix: '401',
    type: 'Royal Heritage Suite',
    category: 'Royal Room',
    basePrice: 390000,
    capacity: 3,
    floor: 4,
    rating: 4.9,
    amenities: ['Four-Poster King Bed', 'Private Study', 'Free Spa Voucher', 'Chauffeur Standby', 'VIP Check-In'],
    description: 'Opulent suite styled with handcrafted finishes, silk drapes, and private reception.',
    imageIdx: 6
  },
  {
    suffix: '402',
    type: 'Royal Ambassador Suite',
    category: 'Royal Room',
    basePrice: 460000,
    capacity: 3,
    floor: 4,
    rating: 4.9,
    amenities: ['Private Dining Area', 'Steam Shower', 'Walk-In Closet', 'Security Detail Ready', 'Fine Wine Rack'],
    description: 'Tailored for visiting dignitaries and high-profile executive delegations.',
    imageIdx: 7
  },
  {
    suffix: '501',
    type: 'Presidential Skyline Suite',
    category: 'Presidential Suite',
    basePrice: 680000,
    capacity: 4,
    floor: 5,
    rating: 5.0,
    amenities: ['Panoramic Glass Walls', 'Private Lounge', 'Chef Kitchen', 'Whirlpool Spa', 'Dedicated Butler'],
    description: 'Top-floor showcase residence with commanding skyline views and white-glove service.',
    imageIdx: 5
  },
  {
    suffix: '502',
    type: 'Presidential Diamond Suite',
    category: 'Presidential Suite',
    basePrice: 790000,
    capacity: 4,
    floor: 5,
    rating: 5.0,
    amenities: ['Private Lift Access', 'Sauna Room', 'Conference Nook', 'Helipad Transfer', 'Executive Chef'],
    description: 'Ultra-exclusive flagship suite engineered for absolute privacy and grandeur.',
    imageIdx: 9
  },
  {
    suffix: 'VIP-601',
    type: 'VIP Penthouse Loft',
    category: 'VIP Penthouse',
    basePrice: 950000,
    capacity: 6,
    floor: 6,
    rating: 5.0,
    amenities: ['Rooftop Pool Deck', 'Cinema Room', '2 Master Bedrooms', 'Armored Chauffeur', '24/7 Butler'],
    description: 'Multi-room penthouse crowning the hotel with dramatic city and sunset vistas.',
    imageIdx: 0
  },
  {
    suffix: 'Hall-A',
    type: 'Grand Crystal Banquet Hall',
    category: 'Banquet Hall',
    basePrice: 1200000,
    capacity: 300,
    floor: 1,
    rating: 4.9,
    amenities: ['Chandelier Lighting', 'Line Array Audio', 'Stage Platform', 'Bridal Suite', 'Event Staff'],
    description: 'Prestigious banquet venue suited for weddings, gala dinners, and royal celebrations.',
    imageIdx: 16
  },
  {
    suffix: 'Conf-B',
    type: 'Executive Conference Hall',
    category: 'Conference Hall',
    basePrice: 520000,
    capacity: 80,
    floor: 2,
    rating: 4.8,
    amenities: ['4K Video Conferencing', 'Dual Projectors', 'Fiber Internet', 'Coffee Break Deck', 'Microphones'],
    description: 'Sound-treated boardroom and conference hall built for corporate summits and trainings.',
    imageIdx: 17
  },
  {
    suffix: 'Din-C',
    type: 'Private Gourmet Dining Room',
    category: 'Dining Room',
    basePrice: 310000,
    capacity: 24,
    floor: 1,
    rating: 4.9,
    amenities: ['Private Chef', 'Curated Menu', 'Acoustic Privacy', 'Wine Pairing', 'Dedicated Server'],
    description: 'Intimate private dining sanctuary crafted for milestone dinners and board meetings.',
    imageIdx: 18
  }
];

export const TARGET_SAMPLE_ROOMS_PER_HOTEL = 20;
export const TARGET_SAMPLE_IMAGES_PER_ROOM = 10;
export const SAMPLE_GALLERY_IMAGES_PER_HOTEL = 10;

const slugifyBranch = (branchName: string): string =>
  branchName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28) || 'hotel';

const hashOffset = (value: string): number => {
  let h = 0;
  for (let i = 0; i < value.length; i++) {
    h = (h * 31 + value.charCodeAt(i)) % 997;
  }
  return h;
};

/**
 * Generates up to 20 sample rooms for a single hotel branch while strictly preserving
 * any existing rooms (so Manager price/photo/detail edits are never overwritten).
 */
export function ensureTwentyRoomsForBranch(
  branchName: string,
  existingRooms: Room[],
  branchIndex = 0
): Room[] {
  const existingForBranch = existingRooms.filter(r => r.branch === branchName);
  if (existingForBranch.length >= TARGET_SAMPLE_ROOMS_PER_HOTEL) {
    return existingForBranch;
  }

  const usedNumbers = new Set(existingForBranch.map(r => r.number.trim().toLowerCase()));
  const usedIds = new Set(existingRooms.map(r => r.id));
  const slug = slugifyBranch(branchName);
  const priceVariance = 1 + ((hashOffset(branchName) % 5) - 2) * 0.04; // +/- 8% deterministic hotel variance
  const nowStamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

  const additions: Room[] = [];
  for (let i = 0; i < TWENTY_ROOM_TEMPLATES.length; i++) {
    if (existingForBranch.length + additions.length >= TARGET_SAMPLE_ROOMS_PER_HOTEL) {
      break;
    }
    const tpl = TWENTY_ROOM_TEMPLATES[i];
    let roomNumber = tpl.suffix;
    if (usedNumbers.has(roomNumber.toLowerCase())) {
      roomNumber = `${tpl.suffix}-${i + 1}`;
    }
    usedNumbers.add(roomNumber.toLowerCase());

    let candidateId = `room-${slug}-${tpl.suffix.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    if (usedIds.has(candidateId)) {
      candidateId = `${candidateId}-${branchIndex + 1}-${i + 1}`;
    }
    usedIds.add(candidateId);

    const roundedPrice = Math.round((tpl.basePrice * priceVariance) / 5000) * 5000;
    const roomImages = pickUniqueImagesForSeed(
      tpl.imageIdx + branchIndex * 3 + i,
      TARGET_SAMPLE_IMAGES_PER_ROOM
    );
    const primaryImg = roomImages[0];

    const isReservedSample = i === 9 || i === 13;

    additions.push({
      id: candidateId,
      number: roomNumber,
      type: tpl.type,
      category: tpl.category,
      pricePerNight: roundedPrice,
      weekendPrice: Math.round((roundedPrice * 1.15) / 5000) * 5000,
      holidayPrice: Math.round((roundedPrice * 1.3) / 5000) * 5000,
      capacity: tpl.capacity,
      status: isReservedSample ? 'reserved' : 'available',
      checkInStatus: 'none',
      floor: tpl.floor,
      branch: branchName,
      rating: tpl.rating,
      amenities: tpl.amenities,
      images: roomImages,
      coverImage: primaryImg,
      tour360Url: i % 3 === 0 ? primaryImg : undefined,
      tour360Type: 'panorama',
      description: `${tpl.description} Located at ${branchName}.`,
      lastUpdated: nowStamp,
      isApproved: true
    });
  }

  return [...existingForBranch, ...additions];
}

/**
 * Ensures EVERY registered hotel branch has at least 20 sample rooms.
 * Existing customized rooms are kept verbatim.
 */
export function seedTwentyRoomsPerHotel(
  branches: Array<{ name: string }>,
  existingRooms: Room[]
): Room[] {
  const result = [...existingRooms];
  let changed = false;

  branches.forEach((branch, idx) => {
    const existingCount = result.filter(r => r.branch === branch.name).length;
    if (existingCount < TARGET_SAMPLE_ROOMS_PER_HOTEL) {
      const completed = ensureTwentyRoomsForBranch(branch.name, result, idx);
      const added = completed.slice(existingCount);
      if (added.length > 0) {
        result.push(...added);
        changed = true;
      }
    }
  });

  return changed ? result : existingRooms;
}

/**
 * Deterministically selects `count` distinct luxury hotel image URLs from the verified pool.
 */
function pickUniqueImagesForSeed(startOffset: number, count: number, existing: string[] = []): string[] {
  const result = [...existing.filter(Boolean)];
  const seen = new Set(result);
  const total = ROOM_IMAGE_POOL.length;
  const safeStart = ((startOffset % total) + total) % total;

  // Step by a value coprime to 26 (e.g., 3) so consecutive rooms look visually diverse
  for (let step = 0; step < total && result.length < count; step++) {
    const candidate = ROOM_IMAGE_POOL[(safeStart + step * 3) % total];
    if (!seen.has(candidate)) {
      seen.add(candidate);
      result.push(candidate);
    }
  }
  return result;
}

/**
 * Non-destructively ensures every room across every registered hotel has at least
 * 10 distinct gallery photos while strictly preserving existing/uploaded photos and coverImage.
 */
export function ensureTenImagesPerRoom(
  existingRooms: Room[],
  branches: Array<{ name: string }> = []
): Room[] {
  const branchIndexMap = new Map<string, number>();
  branches.forEach((b, idx) => branchIndexMap.set(b.name.trim().toLowerCase(), idx));

  let changed = false;
  const updated = existingRooms.map((room, roomIdx) => {
    const currentImages = Array.isArray(room.images) ? room.images.filter(Boolean) : [];
    const baseImages =
      currentImages.length > 0
        ? currentImages
        : room.coverImage
        ? [room.coverImage]
        : [];

    if (baseImages.length >= TARGET_SAMPLE_IMAGES_PER_ROOM) {
      return room;
    }

    const branchKey = (room.branch || '').trim().toLowerCase();
    const branchIdx = branchIndexMap.get(branchKey) ?? hashOffset(branchKey);
    const nextImages = pickUniqueImagesForSeed(
      branchIdx * 5 + hashOffset(room.id) + roomIdx,
      TARGET_SAMPLE_IMAGES_PER_ROOM,
      baseImages
    );

    if (nextImages.length === currentImages.length) {
      return room;
    }

    changed = true;
    return {
      ...room,
      images: nextImages,
      coverImage: room.coverImage || nextImages[0]
    };
  });

  return changed ? updated : existingRooms;
}

/**
 * Generates 10 curated sample gallery showcase images for a single registered hotel database.
 * Rotated deterministically by hotel so each registered branch presents rich variety in Global Gallery.
 */
export function buildSampleGalleryImagesForHotel(
  branchName: string,
  branchIndex = 0
): HotelGalleryImage[] {
  const slug = slugifyBranch(branchName);
  const rotation = (branchIndex * 2 + (hashOffset(branchName) % 7)) % ROOM_IMAGE_POOL.length;
  const shortBranch = branchName.split('(')[0].trim() || branchName;
  const stamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

  const usedUrls = new Set<string>();
  return TEN_HOTEL_GALLERY_TEMPLATES.slice(0, SAMPLE_GALLERY_IMAGES_PER_HOTEL).map((tpl, idx) => {
    let urlIdx = (tpl.imageIdx + rotation) % ROOM_IMAGE_POOL.length;
    let guard = 0;
    while (usedUrls.has(ROOM_IMAGE_POOL[urlIdx]) && guard < ROOM_IMAGE_POOL.length) {
      urlIdx = (urlIdx + 1) % ROOM_IMAGE_POOL.length;
      guard++;
    }
    const imageUrl = ROOM_IMAGE_POOL[urlIdx];
    usedUrls.add(imageUrl);

    return {
      id: `gal-${slug}-${tpl.key}-${idx + 1}`,
      branch: branchName,
      title: `${tpl.title}`,
      category: tpl.category,
      imageUrl,
      caption: `${tpl.caption} Featured at ${shortBranch}.`,
      isSample: true,
      addedAt: stamp
    };
  });
}

/**
 * Builds the combined Global Gallery showcase collection across all active registered hotels
 * (10 curated sample images per hotel) plus any unique custom-uploaded room photos.
 */
export function buildGlobalSampleGallery(
  branches: Array<{ name: string }>,
  rooms: Room[] = []
): HotelGalleryImage[] {
  const items: HotelGalleryImage[] = [];
  const seenKey = new Set<string>();

  branches.forEach((branch, idx) => {
    const sampleSet = buildSampleGalleryImagesForHotel(branch.name, idx);
    sampleSet.forEach(item => {
      const key = `${branch.name.toLowerCase()}::${item.imageUrl}`;
      if (!seenKey.has(key)) {
        seenKey.add(key);
        items.push(item);
      }
    });
  });

  // Include any custom-uploaded / data-URL or non-pool room images uploaded by Managers/Reception
  const poolSet = new Set(ROOM_IMAGE_POOL);
  const allowedBranches = new Set(branches.map(b => b.name.trim().toLowerCase()));
  rooms.forEach(room => {
    const bKey = (room.branch || '').trim().toLowerCase();
    if (allowedBranches.size > 0 && !allowedBranches.has(bKey)) return;
    (room.images || []).forEach((imgUrl, imgIdx) => {
      if (!imgUrl || poolSet.has(imgUrl)) return;
      const key = `${bKey}::${imgUrl}`;
      if (seenKey.has(key)) return;
      seenKey.add(key);
      items.push({
        id: `gal-room-${room.id}-${imgIdx}`,
        branch: room.branch,
        title: `${room.type} (Room #${room.number})`,
        category: room.category,
        imageUrl: imgUrl,
        caption: room.description || `Uploaded photo for Room #${room.number} at ${room.branch}.`,
        isSample: false,
        addedAt: room.lastUpdated || new Date().toISOString().replace('T', ' ').substring(0, 16)
      });
    });
  });

  return items;
}

