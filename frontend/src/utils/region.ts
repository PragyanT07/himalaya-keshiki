import type { Expedition } from '../types/api';

export type ShowcaseRegionKey =
  | 'everest'
  | 'annapurna'
  | 'langtang'
  | 'manaslu'
  | 'kanchenjunga'
  | 'dhaulagiri'
  | 'tours';

export function isTourExpedition(exp: Expedition): boolean {
  if (resolveEffectiveRegion(exp) === 'tours') return true;
  if (
    exp.category === 'overland-jeep' ||
    exp.category === 'mountain-flight' ||
    exp.category === 'cultural-heritage'
  ) {
    return true;
  }
  if (exp.navGroup && exp.navGroup !== 'Trekking in Nepal') return true;
  const hay = `${exp.slug} ${exp.title.en}`.toLowerCase();
  return hay.includes('tour') || hay.includes('mountain flight') || hay.includes('safari');
}

export function resolveEffectiveRegion(exp: Expedition): ShowcaseRegionKey {
  const hay = `${exp.slug} ${exp.title.en} ${exp.category ?? ''} ${exp.navGroup ?? ''}`.toLowerCase();

  // Scenic flights, helicopter tours, overland & cultural heritage (check non-trekking first)
  if (
    exp.category === 'mountain-flight' ||
    exp.category === 'cultural-heritage' ||
    exp.category === 'overland-jeep' ||
    hay.includes('heritage') ||
    hay.includes('cultural') ||
    hay.includes('chitwan') ||
    hay.includes('mountain flight') ||
    hay.includes('helicopter')
  ) {
    if (hay.includes('annapurna') && !hay.includes('helicopter')) return 'annapurna';
    if (hay.includes('mustang') && hay.includes('jeep')) return 'manaslu';
    return 'tours';
  }

  if (hay.includes('kanchenjunga') || hay.includes('makalu')) return 'kanchenjunga';
  if (hay.includes('dhaulagiri') || hay.includes('dolpo') || hay.includes('rara')) return 'dhaulagiri';
  if (
    hay.includes('manaslu') ||
    hay.includes('mustang') ||
    hay.includes('tsum') ||
    hay.includes('larkya') ||
    hay.includes('damodar')
  ) {
    return 'manaslu';
  }
  if (
    hay.includes('langtang') ||
    hay.includes('tserko') ||
    hay.includes('gosainkunda') ||
    hay.includes('helambu') ||
    hay.includes('tamang')
  ) {
    return 'langtang';
  }
  if (
    hay.includes('annapurna') ||
    hay.includes('mardi') ||
    hay.includes('ghorepani') ||
    hay.includes('poon hill') ||
    hay.includes('ghandruk') ||
    hay.includes('khopra') ||
    hay.includes('thorong') ||
    hay.includes('tilicho') ||
    hay.includes('nar phu') ||
    hay.includes('pikey') === false && hay.includes('pokhara')
  ) {
    return 'annapurna';
  }
  if (
    hay.includes('everest') ||
    hay.includes('khumbu') ||
    hay.includes('gokyo') ||
    hay.includes('cho la') ||
    hay.includes('kala patthar') ||
    hay.includes('ama dablam') ||
    hay.includes('pikey') ||
    hay.includes('island peak') ||
    hay.includes('mera peak') ||
    hay.includes('renjo')
  ) {
    return 'everest';
  }

  // Fall back to stored region
  const r = String(exp.region || '').toLowerCase();
  if (r.includes('annapurna')) return 'annapurna';
  if (r.includes('langtang')) return 'langtang';
  if (r.includes('manaslu') || r.includes('mustang')) return 'manaslu';
  if (r.includes('kanchenjunga') || r.includes('makalu')) return 'kanchenjunga';
  if (r.includes('dhaulagiri') || r.includes('dolpo')) return 'dhaulagiri';
  return 'everest';
}
