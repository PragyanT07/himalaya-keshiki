export interface JaLocalizedFields {
  titleJa: string;
  subtitleJa: string;
  summaryJa: string;
  bestSeasonJa: string;
  kigoJa: string;
}

const SLUG_TITLES_JA: Record<string, string> = {
  'mount-everest-mountain-flight': 'エベレスト遊覧マウンテンフライト',
  'annapurna-circuit-trek': 'アンナプルナ・サーキット・トレッキング',
  'annapurna-circuit-trek-with-tilicho-lake': 'アンナプルナ・サーキット＆ティリチョ湖トレッキング',
  'annapurna-helicopter-tour': 'アンナプルナ・ヘリコプター遊覧ツアー',
  'ghorepani-ghandruk-circuit-trek': 'ゴレパニ・ガンドルク周遊トレッキング',
  'ghorepani-poon-hill-trek': 'ゴレパニ・プーンヒル・トレッキング',
  'khopra-danda-trek': 'コプラ・ダンダ稜線トレッキング',
  'mardi-himal-trek': 'マルディ・ヒマール・トレッキング',
  'annapurna-base-camp-heli-trek': 'アンナプルナ・ベースキャンプ＆ヘリ帰還トレッキング',
  'annapurna-base-camp-trek': 'アンナプルナ・ベースキャンプ・トレッキング',
  'annapurna-base-camp-with-ghorepani-poon-hill-trek': 'アンナプルナBC＆ゴレパニ・プーンヒル周遊',
  'everest-base-camp-trek-with-helicopter-return': 'エベレストBC＆ヘリコプター帰還トレッキング',
  'everest-base-camp-with-gokyo-lakes-trek': 'エベレストBC＆ゴーキョ湖群トレッキング',
  'everest-three-high-passes-trek': 'エベレスト三大高峠越え縦走トレッキング',
  'gokyo-lake-trek': 'ゴーキョ湖群＆ゴーキョ・リ・トレッキング',
  'island-peak-climbing-imja-tse': 'アイランド・ピーク（イムジャ・ツェ）登頂遠征',
  'ama-dablam-base-camp-trek': 'アマ・ダブラム・ベースキャンプ・トレッキング',
  'everest-base-camp-helicopter-tour': 'エベレストBC ヘリコプター遊覧ツアー',
  'everest-base-camp-trek': 'エベレスト・ベースキャンプ・トレッキング',
  'manaslu-circuit-trek': 'マナスル・サーキット・トレッキング',
  'tamang-heritage-trail': 'タマン族伝統文化トレイル',
  'tsum-valley-and-manaslu-circuit-trek': 'ツム渓谷＆マナスル・サーキット縦走',
  'tsum-valley-trek': '秘境ツム渓谷トレッキング',
  'gosaikunda-short-trek': '聖地ゴサイクンダ湖ショートトレッキング',
  'langtang-valley-trek': 'ランタン谷トレッキング',
  'kanchenjunga-circuit-trek': 'カンチェンジュンガ・サーキット・トレッキング',
  'upper-dolpo-trek': 'アッパー・ドルポ秘境トレッキング',
  'dhaulagiri-circuit-trek': 'ダウラギリ・サーキット・トレッキング',
  'lumbini-tour': '仏教聖地ルンビニ巡礼ツアー',
  'nepal-buddhist-pilgrimage-tour': 'ネパール仏教聖地巡礼ツアー',
  'nepal-heritage-and-cultural-tour': 'ネパール世界遺産・文化周遊ツアー',
  'pokhara-tour': '湖都ポカラ＆アンナプルナ展望ツアー',
  'upper-mustang-jeep-tour': 'アッパー・ムスタン 4WDジープ探検ツアー',
  'chitwan-jungle-safari-tour': 'チトワン国立公園ジャングルサファリ',
  'kathmandu-city-tour': 'カトマンズ世界遺産市内観光',
  'kathmandu-pokhara-chitwan-lumbini-tour': 'カトマンズ・ポカラ・チトワン・ルンビニ周遊',
  'kathmandu-pokhara-chitwan-tour': 'カトマンズ・ポカラ・チトワン周遊ツアー',
  'upper-mustang-damodar-lake-trek': 'アッパー・ムスタン＆聖湖ダモダール・クンダ',
  'upper-mustang-trekking': 'アッパー・ムスタン王国トレッキング',
  'ghorepani-jomsom-muktinath-trek': 'ゴレパニ・ジョムソン・ムクティナート縦走',
  'jomsom-muktinath-trek': 'ジョムソン＆聖地ムクティナート・トレッキング',
  'muktinath-temple-tour-by-jeep': '聖地ムクティナート寺院 4WDジープ参拝ツアー',
};

const REGION_NAMES_JA: Record<string, string> = {
  everest: 'エベレスト・クンブ山群',
  annapurna: 'アンナプルナ山群',
  langtang: 'ランタン山群',
  manaslu: 'マナスル山群',
  'kathmandu-pokhara': 'カトマンズ・ポカラ・文化圏',
};

const TERM_REPLACEMENTS: Array<[RegExp, string]> = [
  [/Everest Base Camp/gi, 'エベレスト・ベースキャンプ'],
  [/Mount Everest/gi, 'エベレスト'],
  [/Annapurna Base Camp/gi, 'アンナプルナ・ベースキャンプ'],
  [/Annapurna Circuit/gi, 'アンナプルナ・サーキット'],
  [/Annapurna/gi, 'アンナプルナ'],
  [/Manaslu Circuit/gi, 'マナスル・サーキット'],
  [/Manaslu/gi, 'マナスル'],
  [/Langtang Valley/gi, 'ランタン谷'],
  [/Langtang/gi, 'ランタン'],
  [/Ghorepani Poon Hill/gi, 'ゴレパニ・プーンヒル'],
  [/Ghorepani/gi, 'ゴレパニ'],
  [/Ghandruk/gi, 'ガンドルク'],
  [/Mardi Himal/gi, 'マルディ・ヒマール'],
  [/Khopra Danda/gi, 'コプラ・ダンダ'],
  [/Gokyo Lakes?/gi, 'ゴーキョ湖群'],
  [/Ama Dablam/gi, 'アマ・ダブラム'],
  [/Island Peak/gi, 'アイランド・ピーク'],
  [/Upper Mustang/gi, 'アッパー・ムスタン'],
  [/Upper Dolpo/gi, 'アッパー・ドルポ'],
  [/Kanchenjunga/gi, 'カンチェンジュンガ'],
  [/Dhaulagiri/gi, 'ダウラギリ'],
  [/Muktinath/gi, 'ムクティナート'],
  [/Jomsom/gi, 'ジョムソン'],
  [/Kathmandu/gi, 'カトマンズ'],
  [/Pokhara/gi, 'ポカラ'],
  [/Chitwan/gi, 'チトワン'],
  [/Lumbini/gi, 'ルンビニ'],
  [/Helicopter Return/gi, 'ヘリコプター帰還'],
  [/Helicopter Tour/gi, 'ヘリコプター遊覧ツアー'],
  [/Mountain Flight/gi, 'マウンテンフライト'],
  [/Jeep Tour/gi, '4WDジープツアー'],
  [/Cultural Tour/gi, '文化遺産ツアー'],
  [/Pilgrimage Tour/gi, '聖地巡礼ツアー'],
  [/Jungle Safari/gi, 'ジャングルサファリ'],
  [/Circuit Trek/gi, 'サーキット・トレッキング'],
  [/Trekking/gi, 'トレッキング'],
  [/Trek/gi, 'トレッキング'],
  [/Tour/gi, 'ツアー'],
];

export function translateTitleToJa(slug: string, titleEn: string): string {
  if (SLUG_TITLES_JA[slug]) return SLUG_TITLES_JA[slug];
  let out = titleEn.trim();
  for (const [pattern, ja] of TERM_REPLACEMENTS) {
    out = out.replace(pattern, ja);
  }
  return out;
}

export function translateSeasonToJa(seasonEn: string): string {
  const s = seasonEn.toLowerCase();
  if (s.includes('year-round') || s.includes('year round')) {
    if (s.includes('sep') && s.includes('may')) return '通年（最適期：9月〜5月）';
    if (s.includes('mar') && s.includes('nov')) return '通年（最適期：3月〜11月）';
    return '通年催行（乾季が最適）';
  }
  if (s.includes('monsoon') && s.includes('autumn')) {
    return '夏モンスーン期・秋（5月〜10月・雨陰地帯）';
  }
  if (s.includes('spring') && s.includes('autumn')) {
    if (s.includes('summer')) return '春・夏・秋（3月〜11月）';
    if (s.includes('sep–dec') || s.includes('feb–may')) return '春（2月〜5月）・秋（9月〜12月）';
    return '春（3月〜5月）・秋（9月〜11月）';
  }
  if (s.includes('oct') && s.includes('may')) return '乾季（10月〜5月）';
  if (s.includes('oct') && s.includes('apr')) return '乾季（10月〜4月）';
  if (s.includes('spring')) return '春（3月〜5月）';
  if (s.includes('autumn')) return '秋（9月〜11月）';
  return '春（3月〜5月）・秋（10月〜11月）';
}

export function buildJaFieldsForExpedition(params: {
  slug: string;
  titleEn: string;
  regionId: string;
  category: string;
  durationDays: number;
  maxAltitudeM: number;
  bestSeasonEn: string;
}): JaLocalizedFields {
  const titleJa = translateTitleToJa(params.slug, params.titleEn);
  const bestSeasonJa = translateSeasonToJa(params.bestSeasonEn);
  const regionJa = REGION_NAMES_JA[params.regionId] ?? 'ネパール・ヒマラヤ';
  const altText = params.maxAltitudeM > 0 ? `最高到達標高 ${params.maxAltitudeM.toLocaleString()}m、` : '';

  let categoryPhrase = '専属NMA公認シェルパガイド同行のヒマラヤ遠征コース';
  if (params.category === 'overland-jeep') {
    categoryPhrase = '専用4WD車両と熟練現地ガイドで巡るヒマラヤ陸路探検プラン';
  } else if (params.category === 'mountain-flight') {
    categoryPhrase = '窓側席確約でヒマラヤ高峰群を望む遊覧フライトプラン';
  } else if (params.category === 'cultural-heritage') {
    categoryPhrase = '世界遺産と聖地を日本語・英語対応ガイドと巡る文化周遊プラン';
  }

  const subtitleJa = `${regionJa}を舞台にした${params.durationDays}日間の${titleJa}（${altText}${bestSeasonJa}）。`;
  const summaryJa = `${titleJa}は、${regionJa}の核心部を${params.durationDays}日間で巡る${categoryPhrase}です。${
    params.maxAltitudeM >= 3500
      ? '朝夕のSpO2測定と余裕ある高度順応スケジュールにより、初めての高所トレッキングでも安心して絶景を堪能いただけます。'
      : '快適な宿泊手配と丁寧な現地サポートにより、安全で思い出深いネパールの旅をお届けします。'
  }`;

  return {
    titleJa,
    subtitleJa,
    summaryJa,
    bestSeasonJa,
    kigoJa: bestSeasonJa,
  };
}
