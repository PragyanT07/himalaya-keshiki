import { PDFParse } from 'pdf-parse';
import { buildJaFieldsForExpedition } from './jaLocalization';

export type OfferingCategory =
  | 'trekking'
  | 'overland-jeep'
  | 'mountain-flight'
  | 'cultural-heritage';

export type NavGroup =
  | 'Trekking in Nepal'
  | 'Overland & Jeep Tours'
  | 'Mountain Flights'
  | 'Cultural Tours';

export interface AtAGlanceItem {
  label: string;
  value: string;
}

export interface EditorialSection {
  heading: string;
  body: string;
}

export interface PackingChecklistGroup {
  category: string;
  items: string;
  detail?: string;
}

export interface ItinerarySubItem {
  title: string;
  detail: string;
}

export interface ParsedItineraryItem {
  day: number;
  timeSlot?: string;
  title: { ja: string; en: string };
  fromTo: { ja: string; en: string };
  walkingHours: string;
  distanceKm: number;
  distanceLabel?: string;
  altitudeLabel?: string;
  ascentM: number;
  descentM: number;
  sleepAltitudeM: number;
  meals?: string;
  overnight?: string;
  summary: { ja: string; en: string };
  subItems?: ItinerarySubItem[];
}

export interface ParsedExpeditionDto {
  slug: string;
  regionId: string;
  category: OfferingCategory;
  navGroup: NavGroup;
  categoryLabelEn: string;
  categoryLabelJa: string;
  status: 'DRAFT' | 'PUBLISHED';
  grade: string;
  maxAltitudeM: number;
  durationDays: number;
  basePriceUsd: number;
  basePriceJpy: number;
  coordinates: string;
  lat: number;
  lng: number;
  heroImage: string;
  gallery: string[];
  titleEn: string;
  titleJa: string;
  subtitleEn: string;
  subtitleJa: string;
  tategakiJa: string;
  summaryEn: string;
  summaryJa: string;
  bestSeasonEn: string;
  bestSeasonJa: string;
  kigoEn: string;
  kigoJa: string;
  atAGlance: AtAGlanceItem[];
  highlights: Array<{ ja: string; en: string }>;
  editorialSections: EditorialSection[];
  elevationProfile: Array<{
    day: number;
    label: { ja: string; en: string };
    altitudeM: number;
    walkingHours?: string;
    isAcclimatization?: boolean;
  }>;
  itinerary: ParsedItineraryItem[];
  inclusions: Array<{ ja: string; en: string; title?: string; detail?: string }>;
  exclusions: Array<{ ja: string; en: string; title?: string; detail?: string }>;
  packingIntro?: string;
  packingList: Array<{ category: { ja: string; en: string }; items: Array<{ ja: string; en: string }> }>;
  packingChecklist: PackingChecklistGroup[];
  faqs: Array<{ id: string; question: { ja: string; en: string }; answer: { ja: string; en: string } }>;
  guide: {
    id: string;
    name: string;
    kanjiOrTitle: string;
    nmaLicense: string;
    languages: { ja: string; en: string };
    summitRecord: { ja: string; en: string };
    experienceYears: number;
    bio: { ja: string; en: string };
    portraitUrl: string;
  };
  departures2027: Array<{
    id: string;
    startDate: string;
    endDate: string;
    seasonKigo: { ja: string; en: string };
    spotsLeft: number;
    status: 'open' | 'filling' | 'guaranteed';
  }>;
  groupTiers: Array<{
    groupSize: '1' | '2' | '4' | '8+';
    label: { ja: string; en: string };
    priceUsd: number;
    priceJpy: number;
    discountPct?: number;
  }>;
  addOns: Array<{ id: string; priceUsd: number; priceJpy: number }>;
  sourceFilename?: string;
}

const REGION_DEFAULTS: Record<
  string,
  { coords: string; lat: number; lng: number; hero: string; gallery: string[] }
> = {
  everest: {
    coords: '27°59\'46"N 86°49\'43"E',
    lat: 27.9961,
    lng: 86.8286,
    hero: 'https://images.unsplash.com/photo-1516302752625-fcc3c50ae61f?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1516302752625-fcc3c50ae61f?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=85',
    ],
  },
  annapurna: {
    coords: '28°35\'46"N 83°49\'13"E',
    lat: 28.5961,
    lng: 83.8203,
    hero: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85',
    ],
  },
  manaslu: {
    coords: '28°33\'00"N 84°33\'35"E',
    lat: 28.55,
    lng: 84.5597,
    hero: 'https://images.unsplash.com/photo-1526772662000-3f88f10405ff?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1526772662000-3f88f10405ff?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=85',
    ],
  },
  langtang: {
    coords: '28°12\'51"N 85°33\'20"E',
    lat: 28.2142,
    lng: 85.5556,
    hero: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=85',
    ],
  },
  'kathmandu-pokhara': {
    coords: '27°42\'54"N 85°18\'44"E',
    lat: 27.715,
    lng: 85.3122,
    hero: 'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=85',
    gallery: [
      'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=85',
      'https://images.unsplash.com/photo-1585409677983-0f6c41ca9c3b?auto=format&fit=crop&w=1200&q=85',
    ],
  },
};

const AT_A_GLANCE_LABELS = [
  'Destination',
  'Duration',
  'Maximum Altitude',
  'Cruising Altitude',
  'Base Camp Altitude',
  'Sunrise Viewpoint',
  'Highest Overnight',
  'Walled Capital Overnight',
  'Sacred Alpine Lake',
  'UNESCO Sites Visited',
  'Pokhara Valley Altitude',
  'Seating Guarantee',
  'Altitude Range',
  'Altitude',
  'Trip Grade',
  'Activity Grade',
  'Tour Grade',
  'Group Size',
  'Accommodation',
  'Aircraft Type',
  'Meals',
  'Souvenir',
  'Transportation',
  'Best Seasons',
  'Best Time',
  'Start / End',
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function classifyOffering(text: string, title: string): {
  category: OfferingCategory;
  navGroup: NavGroup;
  categoryLabelEn: string;
  categoryLabelJa: string;
  regionId: string;
} {
  const titleLower = title.toLowerCase();
  const combined = `${title}\n${text}`.toLowerCase();

  let category: OfferingCategory = 'trekking';
  let navGroup: NavGroup = 'Trekking in Nepal';
  let categoryLabelEn = 'Locally Guided Himalayan Expedition';
  let categoryLabelJa = '現地専属ガイド付きヒマラヤ遠征';

  if (
    titleLower.includes('flight') ||
    titleLower.includes('helicopter') ||
    titleLower.includes('heli ')
  ) {
    category = 'mountain-flight';
    navGroup = 'Mountain Flights';
    categoryLabelEn = 'Scenic Himalayan Mountain Flight';
    categoryLabelJa = 'ヒマラヤ遊覧フライト';
  } else if (
    titleLower.includes('jeep') ||
    titleLower.includes('4wd') ||
    titleLower.includes('overland')
  ) {
    category = 'overland-jeep';
    navGroup = 'Overland & Jeep Tours';
    categoryLabelEn = 'Private 4WD Overland Expedition';
    categoryLabelJa = '4WDランドクルーザー山岳周遊';
  } else if (
    !titleLower.includes('trek') &&
    !titleLower.includes('circuit') &&
    !titleLower.includes('peak') &&
    !titleLower.includes('pass') &&
    (titleLower.includes('cultural') ||
      titleLower.includes('heritage') ||
      titleLower.includes('pilgrimage') ||
      titleLower.includes('safari') ||
      titleLower.includes('city tour') ||
      titleLower.includes('lumbini') ||
      titleLower.includes('chitwan') ||
      titleLower.includes('pokhara') ||
      titleLower.includes('tour'))
  ) {
    category = 'cultural-heritage';
    navGroup = 'Cultural Tours';
    categoryLabelEn = 'Cultural & Heritage Discovery';
    categoryLabelJa = 'ネパール文化遺産・歴史紀行';
  }

  let regionId = 'annapurna';
  if (
    combined.includes('everest') ||
    combined.includes('khumbu') ||
    combined.includes('gokyo') ||
    combined.includes('kala patthar') ||
    combined.includes('namche') ||
    combined.includes('ama dablam') ||
    combined.includes('island peak')
  ) {
    regionId = 'everest';
  } else if (combined.includes('manaslu') || combined.includes('larkya')) {
    regionId = 'manaslu';
  } else if (
    combined.includes('langtang') ||
    combined.includes('tserko') ||
    combined.includes('gosainkunda') ||
    combined.includes('gosaikunda') ||
    combined.includes('tamang')
  ) {
    regionId = 'langtang';
  } else if (
    (combined.includes('kathmandu') || combined.includes('lumbini') || combined.includes('chitwan')) &&
    !combined.includes('annapurna') &&
    !combined.includes('jomsom') &&
    !combined.includes('muktinath') &&
    !combined.includes('mustang')
  ) {
    regionId = 'kathmandu-pokhara';
  }

  return { category, navGroup, categoryLabelEn, categoryLabelJa, regionId };
}

function parseAtAGlance(sectionText: string): AtAGlanceItem[] {
  // Split lines that contain a second embedded At-a-Glance label (2-column PDF layout)
  const labelAlt = AT_A_GLANCE_LABELS.map((l) =>
    l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
  ).join('|');
  const splitRegex = new RegExp(`\\s+(?=(?:${labelAlt})\\s*(?::|\\t))`, 'gi');

  const rawLines = sectionText
    .split('\n')
    .flatMap((line) => line.split(splitRegex))
    .map((l) => l.trim())
    .filter(Boolean);

  const items: AtAGlanceItem[] = [];
  const labelRegex = new RegExp(`^(${labelAlt})\\s*[:\\t\\-–]?\\s*(.*)$`, 'i');

  for (const line of rawLines) {
    if (/^(?:trip|tour|flight)\s+at\s+a\s+glance/i.test(line)) continue;
    const match = line.match(labelRegex);
    if (match) {
      items.push({ label: match[1].trim(), value: match[2].trim() });
    } else if (line.includes(':')) {
      const idx = line.indexOf(':');
      const label = line.slice(0, idx).trim();
      const value = line.slice(idx + 1).trim();
      if (label.length > 1 && label.length < 36) {
        items.push({ label, value });
      } else if (items.length > 0) {
        items[items.length - 1].value = `${items[items.length - 1].value} ${line}`.trim();
      }
    } else if (items.length > 0) {
      items[items.length - 1].value = `${items[items.length - 1].value} ${line}`.trim();
    }
  }

  return items.filter((i) => i.value.length > 0).slice(0, 14);
}

function parseBulletSection(sectionText: string): Array<{ title?: string; detail: string }> {
  const rawLines = sectionText
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const entries: string[] = [];

  for (const line of rawLines) {
    if (/^[•\-–*]/.test(line)) {
      entries.push(line.replace(/^[•\-–*]\s*/, '').trim());
    } else if (/^[A-Za-z0-9 &/()'-]{2,50}:\s+/.test(line)) {
      entries.push(line);
    } else if (entries.length > 0) {
      entries[entries.length - 1] = `${entries[entries.length - 1]} ${line}`.trim();
    } else {
      entries.push(line);
    }
  }

  return entries.map((entry) => {
    const colonIdx = entry.indexOf(':');
    if (colonIdx > 1 && colonIdx < 55) {
      return {
        title: entry.slice(0, colonIdx).trim(),
        detail: entry.slice(colonIdx + 1).trim(),
      };
    }
    return { detail: entry };
  });
}

function parseItinerary(sectionText: string, fallbackAltM: number): ParsedItineraryItem[] {
  const lines = sectionText.split('\n').map((l) => l.trim());
  const entries: Array<{
    day: number;
    timeSlot?: string;
    title: string;
    lines: string[];
  }> = [];

  const dayRegex = /^Day\s+(\d+)\s*[:\-–.]?\s*(.*)$/i;
  const timeRegex = /^(\d{1,2}:\d{2}\s*(?:AM|PM)?\s*[-–]\s*\d{1,2}:\d{2}\s*(?:AM|PM)?)\s*[:\-–]?\s*(.*)$/i;

  for (const line of lines) {
    if (!line) continue;
    const dayMatch = line.match(dayRegex);
    const timeMatch = !dayMatch ? line.match(timeRegex) : null;

    if (dayMatch) {
      entries.push({
        day: Number(dayMatch[1]),
        title: dayMatch[2].trim() || `Day ${dayMatch[1]}`,
        lines: [],
      });
    } else if (timeMatch) {
      entries.push({
        day: entries.length + 1,
        timeSlot: timeMatch[1].trim(),
        title: timeMatch[2].trim() || timeMatch[1].trim(),
        lines: [],
      });
    } else if (entries.length > 0) {
      entries[entries.length - 1].lines.push(line);
    }
  }

  return entries.map((entry) => {
    const joined = entry.lines.join(' ');
    const altFullMatch = joined.match(
      /(?:Altitude|Elevation|Cruising(?:\s+Altitude)?|Peak)\s*[:\-]?\s*([^|•·\n]+?)(?=(?:\s*[|•·]|Distance|Duration|Walking|Drive|Flight|Meals|Overnight|Cabin|$))/i,
    );
    const altNumMatch = joined.match(
      /(?:Altitude|Elevation|Cruising(?:\s+Altitude)?|Peak)\s*[:\-]?\s*([\d,]+)\s*m/i,
    );
    const distFullMatch = joined.match(
      /Distance\s*[:\-]?\s*([^|•·\n]+?)(?=(?:\s*[|•·]|Duration|Walking|Drive|Flight|Meals|Overnight|Cabin|Altitude|$))/i,
    );
    const distNumMatch = joined.match(/Distance\s*[:\-]?\s*([\d.]+)\s*km/i);
    const durMatch = joined.match(
      /(?:Duration|Walking|Drive|Flight)\s*[:\-]?\s*([^|•·\n]+?)(?=(?:\s*[|•·]|Distance|Meals|Transport|Overnight|Cabin|Altitude|$))/i,
    );
    const mealsMatch = joined.match(
      /(?:Meals|Transport)\s*[:\-]?\s*([^|•·\n]+?)(?=(?:\s*[|•·]|Overnight|Cabin|Altitude|Distance|$))/i,
    );
    const overnightMatch = joined.match(
      /(?:Overnight|Cabin)\s*[:\-]?\s*([^|\n]+)$/i,
    );

    const sleepAltitudeM = altNumMatch
      ? Number(altNumMatch[1].replace(/,/g, ''))
      : fallbackAltM;

    const narrativeLines: string[] = [];
    const subItems: ItinerarySubItem[] = [];

    for (const line of entry.lines) {
      if (
        /^(?:Altitude|Elevation|Cruising|Distance|Duration|Meals|Transport|Overnight|Cabin)\s*:/i.test(
          line,
        )
      ) {
        continue;
      }
      // Capture nested bullet or bold-lead sub-stops inside a day
      if (/^[•\-–*]/.test(line)) {
        const clean = line.replace(/^[•\-–*]\s*/, '').trim();
        const colonIdx = clean.indexOf(':');
        if (colonIdx > 1 && colonIdx < 55) {
          subItems.push({
            title: clean.slice(0, colonIdx).trim(),
            detail: clean.slice(colonIdx + 1).trim(),
          });
        } else {
          subItems.push({ title: 'Stop', detail: clean });
        }
      } else if (/^[A-Z][A-Za-z0-9 &'()/,-]{2,50}:\s+/.test(line)) {
        const colonIdx = line.indexOf(':');
        subItems.push({
          title: line.slice(0, colonIdx).trim(),
          detail: line.slice(colonIdx + 1).trim(),
        });
      } else if (subItems.length > 0 && narrativeLines.length > 0) {
        subItems[subItems.length - 1].detail =
          `${subItems[subItems.length - 1].detail} ${line}`.trim();
      } else {
        narrativeLines.push(line);
      }
    }

    const cleanSummary = narrativeLines.join(' ').trim();

    return {
      day: entry.day,
      ...(entry.timeSlot ? { timeSlot: entry.timeSlot } : {}),
      title: {
        ja: entry.timeSlot ? `${entry.timeSlot} ${entry.title}` : entry.title,
        en: entry.timeSlot ? `${entry.timeSlot} — ${entry.title}` : entry.title,
      },
      fromTo: {
        ja: overnightMatch ? overnightMatch[1].trim() : entry.timeSlot ?? `Day ${entry.day}`,
        en: overnightMatch ? overnightMatch[1].trim() : entry.timeSlot ?? `Day ${entry.day}`,
      },
      walkingHours: entry.timeSlot ?? (durMatch ? durMatch[1].trim() : '4–6 hrs'),
      distanceKm: distNumMatch ? Number(distNumMatch[1]) : 8,
      ...(distFullMatch ? { distanceLabel: distFullMatch[1].trim() } : {}),
      ...(altFullMatch ? { altitudeLabel: altFullMatch[1].trim() } : {}),
      ascentM: 350,
      descentM: 200,
      sleepAltitudeM,
      meals: mealsMatch ? mealsMatch[1].trim() : 'B·L·D',
      ...(overnightMatch ? { overnight: overnightMatch[1].trim() } : {}),
      summary: {
        ja: cleanSummary || entry.title,
        en: cleanSummary || entry.title,
      },
      ...(subItems.length > 0 ? { subItems } : {}),
    };
  });
}

function parseFaqs(sectionText: string) {
  const lines = sectionText.split('\n').map((l) => l.trim()).filter(Boolean);
  const faqs: Array<{ id: string; question: { ja: string; en: string }; answer: { ja: string; en: string } }> = [];
  let current: { q: string; a: string[] } | null = null;

  for (const line of lines) {
    const qMatch = line.match(/^(\d+)[.)]\s+(.+)$/);
    if (qMatch) {
      if (current) {
        faqs.push({
          id: `faq-${faqs.length + 1}`,
          question: { ja: current.q, en: current.q },
          answer: { ja: current.a.join(' ').trim(), en: current.a.join(' ').trim() },
        });
      }
      current = { q: qMatch[2].trim(), a: [] };
    } else if (current) {
      current.a.push(line);
    }
  }

  if (current) {
    faqs.push({
      id: `faq-${faqs.length + 1}`,
      question: { ja: current.q, en: current.q },
      answer: { ja: current.a.join(' ').trim(), en: current.a.join(' ').trim() },
    });
  }

  return faqs;
}

export function parseExpeditionText(rawText: string, filename?: string): ParsedExpeditionDto {
  const footerMatch = rawText.match(
    /Himalaya\s+Keshiki\s*[•·]\s*(.+?)\s*(?:\t|\s{2,})?Page\s+\d+\s+of\s+\d+/i,
  );
  const footerTitle = footerMatch ? footerMatch[1].trim() : undefined;

  const cleanedRaw = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => {
      if (!l) return false;
      if (/^himalaya\s+keshiki\s*[•·]/i.test(l)) return false;
      if (/^--\s*\d+\s+of\s+\d+\s*--$/i.test(l)) return false;
      if (/^page\s+\d+\s+of\s+\d+$/i.test(l)) return false;
      return true;
    })
    .join('\n');

  const lines = cleanedRaw.split('\n');

  const headingPatterns: Array<{ key: string; regex: RegExp }> = [
    { key: 'atAGlance', regex: /^(?:Trip|Tour|Flight)\s+At\s+a\s+Glance\b/i },
    { key: 'highlights', regex: /^(?:Trip|Tour|Flight)?\s*Highlights\b/i },
    { key: 'overview', regex: /^(?:Overview|The\s+Spirit\s+of\b)/i },
    { key: 'bestTime', regex: /^Best\s+Time\s+to\s+(?:Trek|Visit|Fly)\b/i },
    {
      key: 'permits',
      regex: /^Permits\s*(?:&|and)\s*(?:Local\s+Guide|Vehicle|Flight|Acclimatization)/i,
    },
    {
      key: 'itinerary',
      regex:
        /^(?:Day-by-Day\s+Detailed\s+Itinerary|Detailed\s+(?:Day-by-Day\s+)?Itinerary|Detailed\s+Morning\s+Schedule|Itinerary(?:\s*&\s*Schedule)?|Flight\s+Schedule|Tour\s+Itinerary)\b/i,
    },
    {
      key: 'included',
      regex: /^(?:What\s+Is\s+Included|What's\s+Included|Cost\s+Includes?|Inclusions)\b/i,
    },
    {
      key: 'excluded',
      regex: /^(?:What\s+Is\s+Excluded|What's\s+Excluded|Cost\s+Excludes?|Exclusions)\b/i,
    },
    {
      key: 'packing',
      regex: /^(?:Essential\s+)?(?:Packing|Flight|Travel)\s+(?:&\s+(?:Gear|Travel)\s+)?Checklist\b/i,
    },
    { key: 'faqs', regex: /^(?:Frequently\s+Asked\s+Questions|FAQs)\b/i },
  ];

  const sections: Record<string, string[]> = { header: [] };
  let activeKey = 'header';
  const extraEditorial: Array<{ heading: string; lines: string[] }> = [];
  let activeExtra: { heading: string; lines: string[] } | null = null;
  let bestTimeHeading = 'Best Time & Seasonal Windows';
  let permitsHeading = 'Permits & Local Guide Support';

  for (const line of lines) {
    const matched = headingPatterns.find((p) => p.regex.test(line));
    if (matched) {
      activeKey = matched.key;
      activeExtra = null;
      if (!sections[activeKey]) sections[activeKey] = [];
      if (matched.key === 'bestTime') bestTimeHeading = line.replace(/:$/, '').trim();
      if (matched.key === 'permits') permitsHeading = line.replace(/:$/, '').trim();
      if (matched.key === 'overview' && /^Overview\s*:/i.test(line)) {
        sections[activeKey].push(line.replace(/^Overview\s*:\s*/i, '').trim());
      } else if (matched.key === 'overview' && /^The\s+Spirit\s+of/i.test(line)) {
        sections[activeKey].push(line);
      }
      continue;
    }

    // Capture any mid-document editorial subsection heading cleanly (no terminal punctuation, Title-Case)
    if (
      (activeKey === 'overview' || activeKey === 'highlights') &&
      /^[A-Z][A-Za-z0-9 &,'()–-]{4,85}$/.test(line) &&
      !/[.!?]$/.test(line) &&
      !line.includes(':') &&
      !/^(?:Spring|Autumn|Winter|Summer|Monsoon)\b/.test(line)
    ) {
      activeExtra = { heading: line.replace(/:$/, ''), lines: [] };
      extraEditorial.push(activeExtra);
      continue;
    }

    if (activeExtra) {
      activeExtra.lines.push(line);
    } else {
      if (!sections[activeKey]) sections[activeKey] = [];
      sections[activeKey].push(line);
    }
  }

  const headerLines = sections.header.filter(
    (l) => !/^himalaya\s+keshiki$/i.test(l) && !/^locally\s+guided/i.test(l),
  );

  const mergedHeader: string[] = [];
  for (const hl of headerLines) {
    if (
      mergedHeader.length > 0 &&
      (/,\s*$/.test(mergedHeader[mergedHeader.length - 1]) || /^\d+\s*Days?$/i.test(hl))
    ) {
      mergedHeader[mergedHeader.length - 1] = `${mergedHeader[mergedHeader.length - 1]} ${hl}`.trim();
    } else {
      mergedHeader.push(hl);
    }
  }

  const titleLine =
    footerTitle ??
    mergedHeader.find((l) => /\d+\s*Days?$/i.test(l)) ??
    mergedHeader.find((l) => /trek|tour|flight|circuit|pass|valley|expedition|safari/i.test(l)) ??
    mergedHeader[0] ??
    (filename ? filename.replace(/\.pdf$/i, '') : 'Himalayan Expedition');

  const titleEn = titleLine.replace(/\s*[,|-–]\s*\d+\s*Days?$/i, '').trim();
  const eyebrowLine = sections.header.find((l) =>
    /^locally\s+guided|^scenic\s+himalayan|^private\s+4wd|^cultural/i.test(l),
  );
  const subtitleLine =
    mergedHeader.find((l) => l !== titleLine && l.length > 20) ??
    `Curated Himalayan journey: ${titleEn}`;

  const atAGlance = parseAtAGlance((sections.atAGlance ?? []).join('\n'));
  const classification = classifyOffering(cleanedRaw, titleLine);
  const regionDefaults = REGION_DEFAULTS[classification.regionId] ?? REGION_DEFAULTS.annapurna;

  const durationFromGlance = atAGlance.find((i) => /duration/i.test(i.label))?.value ?? '';
  const durationMatch =
    `${titleLine} ${durationFromGlance}`.match(/(\d+)\s*Days?/i) ??
    cleanedRaw.match(/(\d+)\s*Days?/i);
  const durationDays = durationMatch ? Math.max(1, Number(durationMatch[1])) : 1;

  const altFromGlance =
    atAGlance.find((i) => /altitude/i.test(i.label))?.value ?? cleanedRaw;
  const altMatch = altFromGlance.match(/([\d,]{3,5})\s*m/i);
  const maxAltitudeM = altMatch ? Number(altMatch[1].replace(/,/g, '')) : 3800;

  const gradeFromGlance = atAGlance.find((i) => /grade/i.test(i.label))?.value ?? '';
  const grade = /IV\+|strenuous|challenging/i.test(gradeFromGlance)
    ? 'IV'
    : /IV/i.test(gradeFromGlance)
      ? 'IV'
      : 'II';

  const bestSeasonEn =
    atAGlance.find((i) => /best\s+season|best\s+time/i.test(i.label))?.value ??
    'Mar–May, Oct–Nov';

  const highlightsRaw = parseBulletSection((sections.highlights ?? []).join('\n'));
  const highlights = (
    highlightsRaw.length > 0 ? highlightsRaw : [{ detail: subtitleLine }]
  ).map((h) => {
    const text = h.title ? `${h.title}: ${h.detail}` : h.detail;
    return { ja: text, en: text };
  });

  const summaryEn = (sections.overview ?? []).join(' ').trim() || subtitleLine;

  const editorialSections: EditorialSection[] = [
    { heading: 'Overview', body: summaryEn },
    ...extraEditorial.map((e) => ({ heading: e.heading, body: e.lines.join(' ').trim() })),
    ...(sections.bestTime?.length
      ? [{ heading: bestTimeHeading, body: sections.bestTime.join(' ').trim() }]
      : []),
    ...(sections.permits?.length
      ? [{ heading: permitsHeading, body: sections.permits.join(' ').trim() }]
      : []),
  ].filter((s) => s.body.length > 0);

  const itinerary = parseItinerary((sections.itinerary ?? []).join('\n'), maxAltitudeM);

  const elevationProfile =
    itinerary.length > 1
      ? itinerary.map((d) => ({
          day: d.day,
          label: d.title,
          altitudeM: d.sleepAltitudeM,
          walkingHours: d.walkingHours,
          isAcclimatization: /acclimatization|rest/i.test(d.title.en),
        }))
      : [
          { day: 1, label: { ja: '出発', en: 'Departure' }, altitudeM: 1400 },
          { day: 2, label: { ja: titleEn, en: titleEn }, altitudeM: maxAltitudeM },
        ];

  const includedParsed = parseBulletSection((sections.included ?? []).join('\n'));
  const excludedParsed = parseBulletSection((sections.excluded ?? []).join('\n'));

  const inclusions = includedParsed.map((item) => {
    const full = item.title ? `${item.title}: ${item.detail}` : item.detail;
    return { ja: full, en: full, title: item.title, detail: item.detail };
  });
  const exclusions = excludedParsed.map((item) => {
    const full = item.title ? `${item.title}: ${item.detail}` : item.detail;
    return { ja: full, en: full, title: item.title, detail: item.detail };
  });

  // Extract optional packingIntro before first bold-lead category
  const packingLines = sections.packing ?? [];
  const firstCatIdx = packingLines.findIndex((l) =>
    /^[A-Za-z0-9 &/()'-]{2,50}:\s+/.test(l),
  );
  const packingIntro =
    firstCatIdx > 0
      ? packingLines.slice(0, firstCatIdx).join(' ').trim()
      : undefined;
  const packingBodyText = (
    firstCatIdx >= 0 ? packingLines.slice(firstCatIdx) : packingLines
  ).join('\n');

  const packingParsed = parseBulletSection(packingBodyText);
  const packingChecklist: PackingChecklistGroup[] = packingParsed.map((p, idx) => ({
    category: p.title ?? `Checklist Group ${idx + 1}`,
    items: p.detail,
    detail: p.detail,
  }));
  const packingList = packingChecklist.map((grp) => ({
    category: { ja: grp.category, en: grp.category },
    items: grp.items
      .split(/,|;/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((item) => ({ ja: item, en: item })),
  }));

  const faqs = parseFaqs((sections.faqs ?? []).join('\n'));

  const basePriceUsd =
    classification.category === 'mountain-flight'
      ? 245
      : classification.category === 'cultural-heritage'
        ? Math.max(180, durationDays * 145)
        : Math.max(490, durationDays * 105);
  const basePriceJpy = Math.round((basePriceUsd * 152) / 1000) * 1000;

  const slug = slugify(titleEn);
  const jaFields = buildJaFieldsForExpedition({
    slug,
    titleEn,
    regionId: classification.regionId,
    category: classification.category,
    durationDays,
    maxAltitudeM,
    bestSeasonEn,
  });

  return {
    slug,
    regionId: classification.regionId,
    category: classification.category,
    navGroup: classification.navGroup,
    categoryLabelEn: eyebrowLine ?? classification.categoryLabelEn,
    categoryLabelJa: classification.categoryLabelJa,
    status: 'PUBLISHED',
    grade,
    maxAltitudeM,
    durationDays,
    basePriceUsd,
    basePriceJpy,
    coordinates: regionDefaults.coords,
    lat: regionDefaults.lat,
    lng: regionDefaults.lng,
    heroImage: regionDefaults.hero,
    gallery: regionDefaults.gallery,
    titleEn,
    titleJa: jaFields.titleJa,
    subtitleEn: subtitleLine,
    subtitleJa: jaFields.subtitleJa,
    tategakiJa: 'ヒマラヤ景色・神々の座へ',
    summaryEn,
    summaryJa: jaFields.summaryJa,
    bestSeasonEn,
    bestSeasonJa: jaFields.bestSeasonJa,
    kigoEn: bestSeasonEn,
    kigoJa: jaFields.kigoJa,
    atAGlance,
    highlights,
    editorialSections,
    elevationProfile,
    itinerary,
    inclusions,
    exclusions,
    ...(packingIntro ? { packingIntro } : {}),
    packingList,
    packingChecklist,
    faqs,
    guide: {
      id: 'guide-thamel-lead',
      name: 'Pasang Dorjee Sherpa (パサン・ドルジェ・シェルパ)',
      kanjiOrTitle: 'NMA公認上級山岳ガイド / 日本語堪能',
      nmaLicense: 'NMA #4812',
      languages: { ja: '日本語 · English · Sherpa', en: '日本語 · English · Sherpa' },
      summitRecord: {
        ja: '65回以上のヒマラヤ登頂・引率実績',
        en: '65+ Himalayan Expeditions Led',
      },
      experienceYears: 16,
      bio: {
        ja: '朝夕の健康チェックと丁寧なペース配分で、安全で思い出深いヒマラヤの旅をご案内します。',
        en: 'Dedicated to unhurried pacing, daily wellness checks, and authentic Himalayan hospitality.',
      },
      portraitUrl:
        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85',
    },
    departures2027: [
      {
        id: `${slugify(titleEn).slice(0, 10)}-27-01`,
        startDate: '2027-04-04',
        endDate: '2027-04-17',
        seasonKigo: { ja: '春・石楠花 (Spring Bloom)', en: 'Spring Rhododendron' },
        spotsLeft: 6,
        status: 'guaranteed',
      },
      {
        id: `${slugify(titleEn).slice(0, 10)}-27-02`,
        startDate: '2027-10-16',
        endDate: '2027-10-29',
        seasonKigo: { ja: '秋・秋晴れ (Autumn Crystal)', en: 'Autumn Crystal Skies' },
        spotsLeft: 8,
        status: 'open',
      },
    ],
    groupTiers: [
      {
        groupSize: '1',
        label: { ja: '1名様 (個人)', en: '1 Trekker (Solo)' },
        priceUsd: basePriceUsd,
        priceJpy: basePriceJpy,
      },
      {
        groupSize: '2',
        label: { ja: '2–3名様', en: '2–3 Trekkers' },
        priceUsd: Math.round(basePriceUsd * 0.92),
        priceJpy: Math.round((basePriceJpy * 0.92) / 1000) * 1000,
        discountPct: 8,
      },
      {
        groupSize: '4',
        label: { ja: '4–7名様', en: '4–7 Trekkers' },
        priceUsd: Math.round(basePriceUsd * 0.85),
        priceJpy: Math.round((basePriceJpy * 0.85) / 1000) * 1000,
        discountPct: 15,
      },
      {
        groupSize: '8+',
        label: { ja: '8名様以上', en: '8+ Group' },
        priceUsd: Math.round(basePriceUsd * 0.78),
        priceJpy: Math.round((basePriceJpy * 0.78) / 1000) * 1000,
        discountPct: 22,
      },
    ],
    addOns: [
      { id: 'japanese_guide', priceUsd: 140, priceJpy: 21000 },
      { id: 'heritage_hotel', priceUsd: 120, priceJpy: 18000 },
      { id: 'heli_return', priceUsd: 450, priceJpy: 68000 },
    ],
    sourceFilename: filename,
  };
}

export async function parseExpeditionPdf(
  buffer: Buffer,
  filename?: string,
): Promise<ParsedExpeditionDto> {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return parseExpeditionText(result.text, filename);
  } finally {
    await parser.destroy();
  }
}

export type DocumentClassification =
  | 'EXPEDITION_DOSSIER'
  | 'SITE_PAGE_CONTENT'
  | 'UNRELATED_DOCUMENT';

export interface SiteContentDraft {
  targetType: 'SiteSection' | 'JournalPost' | 'HomeFaq';
  keyOrSlug: string;
  title: string;
  summary: string;
  rawText: string;
}

export interface ValidatedPdfResult {
  filename: string;
  valid: boolean;
  classification: DocumentClassification;
  errorCode?:
    | 'INVALID_FILE_TYPE'
    | 'FILE_TOO_LARGE'
    | 'ENCRYPTED_PDF'
    | 'EMPTY_OR_SCANNED_PDF'
    | 'UNRELATED_DOCUMENT';
  errorMessage?: string;
  warnings: string[];
  expeditionDraft?: ParsedExpeditionDto;
  siteContentDraft?: SiteContentDraft;
}

const REGION_KEYWORDS = [
  'machhapuchhre',
  'everest',
  'mustang',
  'annapurna',
  'manaslu',
  'langtang',
  'pokhara',
  'kathmandu',
  'chitwan',
  'lumbini',
  'gokyo',
  'mardi',
  'kanchenjunga',
  'dolpo',
  'dhaulagiri',
  'muktinath',
  'jomsom',
  'ghorepani',
];

export function classifyDocumentText(
  rawText: string,
): { classification: DocumentClassification; reason?: string } {
  const lower = rawText.toLowerCase();

  // 1. Hard Reject: Academic report cards / transcripts, financial/tax docs, resumes
  const academicSignals = [
    'cgpa',
    'grade sheet',
    'academic transcript',
    'marks obtained',
    'roll no',
    'report card',
    'semester',
    'total marks',
  ].filter((kw) => lower.includes(kw));

  const hasGpa = /\bgpa\b/i.test(rawText);
  if (academicSignals.length >= 2 || (hasGpa && academicSignals.length >= 1)) {
    return {
      classification: 'UNRELATED_DOCUMENT',
      reason:
        'Detected academic transcript / report card keywords (GPA, Grade Sheet, Marks, Semester).',
    };
  }

  const financialSignals = [
    'bank statement',
    'tax return',
    'account balance',
    'routing number',
    'adjusted gross income',
  ].filter((kw) => lower.includes(kw));
  if (financialSignals.length >= 2) {
    return {
      classification: 'UNRELATED_DOCUMENT',
      reason: 'Detected financial or tax statement content.',
    };
  }

  const resumeSignals = [
    'curriculum vitae',
    'work experience',
    'professional summary',
    'references available',
  ].filter((kw) => lower.includes(kw));
  if (resumeSignals.length >= 2) {
    return {
      classification: 'UNRELATED_DOCUMENT',
      reason: 'Detected personal resume / CV document.',
    };
  }

  // 2. Check Expedition Dossier markers
  const hasItinerary =
    /\bday\s+1\b/i.test(rawText) ||
    /\d{1,2}:\d{2}\s*(?:AM|PM)\s*[-–]/i.test(rawText) ||
    /itinerary/i.test(rawText);

  const expeditionMarkers = [
    /(?:trip|tour|flight)\s+at\s+a\s+glance/i.test(rawText),
    /highlights/i.test(rawText),
    /overview/i.test(rawText),
    hasItinerary,
    /what\s+is\s+included|inclusions/i.test(rawText),
    /what\s+is\s+excluded|exclusions/i.test(rawText),
  ].filter(Boolean).length;

  // 3. Site Page Content markers (website copy / blogs / FAQs without trip itinerary)
  const hasSiteCopyMarkers =
    /(?:hero\s+section|born\s+in\s+the\s+khumbu|field\s+standards|about\s+us|footer\s+contact)/i.test(
      rawText,
    ) ||
    (/(?:frequently\s+asked\s+questions|journal|blog\s+post)/i.test(rawText) && !hasItinerary);

  if (hasSiteCopyMarkers && !hasItinerary) {
    return { classification: 'SITE_PAGE_CONTENT' };
  }

  if (expeditionMarkers >= 2) {
    return { classification: 'EXPEDITION_DOSSIER' };
  }

  return {
    classification: 'UNRELATED_DOCUMENT',
    reason:
      'Document lacks Himalaya Keshiki expedition markers (At a Glance, Highlights, Itinerary, Inclusions).',
  };
}

export async function validateAndParsePdf(
  buffer: Buffer,
  filename: string,
): Promise<ValidatedPdfResult> {
  const warnings: string[] = [];

  // 1. Magic-byte & size validation
  if (buffer.length > 20 * 1024 * 1024) {
    return {
      filename,
      valid: false,
      classification: 'UNRELATED_DOCUMENT',
      errorCode: 'FILE_TOO_LARGE',
      errorMessage: 'File exceeds the 20 MB maximum PDF size limit.',
      warnings,
    };
  }

  const header = buffer.subarray(0, 5).toString('ascii');
  if (header !== '%PDF-') {
    return {
      filename,
      valid: false,
      classification: 'UNRELATED_DOCUMENT',
      errorCode: 'INVALID_FILE_TYPE',
      errorMessage: 'Invalid file format: missing %PDF- binary signature.',
      warnings,
    };
  }

  let extractedText = '';
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    extractedText = (result.text ?? '').trim();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/password|encrypt/i.test(msg)) {
      return {
        filename,
        valid: false,
        classification: 'UNRELATED_DOCUMENT',
        errorCode: 'ENCRYPTED_PDF',
        errorMessage: 'PDF is password-encrypted and cannot be parsed.',
        warnings,
      };
    }
    return {
      filename,
      valid: false,
      classification: 'UNRELATED_DOCUMENT',
      errorCode: 'INVALID_FILE_TYPE',
      errorMessage: `Corrupted or unreadable PDF: ${msg}`,
      warnings,
    };
  } finally {
    await parser.destroy();
  }

  if (extractedText.length < 150) {
    return {
      filename,
      valid: false,
      classification: 'UNRELATED_DOCUMENT',
      errorCode: 'EMPTY_OR_SCANNED_PDF',
      errorMessage: `Extracted only ${extractedText.length} characters (< 150). PDF may be blank or an un-OCRed scan.`,
      warnings,
    };
  }

  // 2. Domain classification
  const domain = classifyDocumentText(extractedText);
  if (domain.classification === 'UNRELATED_DOCUMENT') {
    return {
      filename,
      valid: false,
      classification: 'UNRELATED_DOCUMENT',
      errorCode: 'UNRELATED_DOCUMENT',
      errorMessage: domain.reason ?? 'Unrelated document rejected.',
      warnings,
    };
  }

  // 3. Filename vs content mismatch check
  const fileLower = filename.toLowerCase();
  const filenameRegions = REGION_KEYWORDS.filter((kw) => fileLower.includes(kw));

  if (domain.classification === 'SITE_PAGE_CONTENT') {
    if (filenameRegions.length > 0 || /trek|tour|flight/i.test(fileLower)) {
      warnings.push(
        `FILENAME_MISMATCH_WARNING: Filename "${filename}" suggests an expedition, but its content is Site Page / Blog / FAQ copy.`,
      );
    }

    const lines = extractedText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const title = lines[0] ?? filename.replace(/\.pdf$/i, '');
    const lower = extractedText.toLowerCase();
    const targetType: SiteContentDraft['targetType'] = lower.includes('frequently asked')
      ? 'HomeFaq'
      : lower.includes('journal') || lower.includes('blog')
        ? 'JournalPost'
        : 'SiteSection';

    const keyOrSlug =
      targetType === 'SiteSection'
        ? lower.includes('about')
          ? 'about_us'
          : lower.includes('field standards')
            ? 'field_standards'
            : 'hero'
        : slugify(title);

    return {
      filename,
      valid: true,
      classification: 'SITE_PAGE_CONTENT',
      warnings,
      siteContentDraft: {
        targetType,
        keyOrSlug,
        title,
        summary: lines.slice(1, 4).join(' ').slice(0, 260),
        rawText: extractedText,
      },
    };
  }

  // 4. Parse Expedition Dossier + check filename region mismatch
  const draft = parseExpeditionText(extractedText, filename);
  const targetHaystack = `${draft.titleEn} ${draft.subtitleEn} ${draft.atAGlance.map((a) => a.value).join(' ')}`.toLowerCase();

  for (const kw of filenameRegions) {
    if (!targetHaystack.includes(kw)) {
      warnings.push(
        `FILENAME_MISMATCH_WARNING: Filename mentions "${kw}", which does not appear in extracted title ("${draft.titleEn}") or destination.`,
      );
      break;
    }
  }

  return {
    filename,
    valid: true,
    classification: 'EXPEDITION_DOSSIER',
    warnings,
    expeditionDraft: draft,
  };
}
