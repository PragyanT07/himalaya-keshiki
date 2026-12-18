import type { LocalizedText } from '../types/expedition';

export interface CompanySectionBlock {
  heading: LocalizedText;
  paragraphs: { ja: string[]; en: string[] };
  bullets?: { ja: string[]; en: string[] };
}

export interface CompanyPageContent {
  slug: string;
  navTitle: LocalizedText;
  eyebrow: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  sections: CompanySectionBlock[];
  ctaLabel?: LocalizedText;
  ctaTo?: string;
}

export const COMPANY_PAGES: CompanyPageContent[] = [
  {
    slug: 'about-us',
    navTitle: { ja: '会社概要 (About Us)', en: 'About Us' },
    eyebrow: { ja: 'HIMALAYA KESHIKI · EST. 2009', en: 'HIMALAYA KESHIKI · EST. 2009' },
    title: { ja: 'ヒマラヤ景色について', en: 'About Himalaya Keshiki' },
    subtitle: {
      ja: 'カトマンズ・タメルを拠点に、日本の山岳精神とNMA公認シェルパの技術を結ぶ専門ガイドハウス。',
      en: 'A Kathmandu-based Himalayan guide house uniting Japanese alpine discipline with NMA-certified Sherpa leadership.',
    },
    sections: [
      {
        heading: { ja: 'クンブの谷に生まれ、世界へ', en: 'Born in the Khumbu, Guided in Thamel' },
        paragraphs: {
          ja: [
            '2009年、ソルクンブ出身のシェルパ・リーダーたちと日本人登山家の協働によって設立された「ヒマラヤ景色」は、単なる旅行代理店ではなく、安全第一の山岳案内所として歩んできました。',
            'カトマンズ・タメル地区クワバハルの案内所から、エベレスト、アンナプルナ、マナスル、ランタン、カンチェンジュンガ、ムスタンまで、ネパール全土の遠征を自社直営チームで運営しています。',
          ],
          en: [
            'Founded in 2009 through a partnership between Solukhumbu Sherpa mountain leaders and Japanese alpinists, Himalaya Keshiki operates as a dedicated alpine guide house rather than a high-volume booking broker.',
            'From our dispatch office in Kwabahal, Thamel, our in-house guiding, logistics, and safety teams lead expeditions across Everest, Annapurna, Manaslu, Langtang, Kanchenjunga, and Upper Mustang.',
          ],
        },
        bullets: {
          ja: [
            '2009年創業 · 17年以上の無事故・高所遠征実績',
            'ネパール政府観光省・TAAN・NMA正規登録事業者',
            '日本語・英語対応の24時間タメル・オペレーションデスク',
          ],
          en: [
            'Established 2009 · 17+ years of Himalayan expedition leadership',
            'Registered with Nepal Tourism Board, TAAN & Nepal Mountaineering Association',
            '24/7 Thamel dispatch desk with Japanese & English support',
          ],
        },
      },
    ],
    ctaLabel: { ja: 'すべてのトレッキングを見る', en: 'Explore All Treks' },
    ctaTo: '/treks',
  },
  {
    slug: 'about-me',
    navTitle: { ja: 'ガイド紹介 (About Me)', en: 'About Me' },
    eyebrow: { ja: 'LEAD EXPEDITION GUIDE · KESHIKI', en: 'LEAD EXPEDITION GUIDE · KESHIKI' },
    title: { ja: '専任ガイド・リーダー「Keshiki」について', en: 'About Me — Your Expedition Leader, Keshiki' },
    subtitle: {
      ja: 'ネパール各地のヒマラヤ山域で皆様をご案内する専任ガイド・Keshikiの経歴、資格、山への想いをご紹介します。',
      en: 'Meet Keshiki—your dedicated NMA-certified Himalayan guide, safety leader, and cultural bridge across Nepal’s high trails.',
    },
    sections: [
      {
        heading: { ja: 'Keshikiからのご挨拶', en: 'A Personal Note From Keshiki' },
        paragraphs: {
          ja: [
            'はじめまして、ヒマラヤ景色のリードガイドを務めるKeshiki（ケシキ）です。カトマンズ・タメルを拠点に、エベレスト、アンナプルナ、マナスル、ランタン、ムスタンなどネパール各地の山域で、日本および海外からの登山者・トレッカーの皆様を長年ご案内してきました。',
            'ヒマラヤの旅で私が最も大切にしているのは、「無理のないペース配分」と「毎日を心から楽しめる安心感」です。日本語と英語の両方で細やかなコミュニケーションを取りながら、現地のシェルパ文化、山岳の自然、そして安全な高度順応を一人ひとりの体調に合わせて丁寧にサポートします。',
          ],
          en: [
            'Namaste and welcome—I am Keshiki, founder and lead expedition guide of Himalaya Keshiki. Based in Thamel, Kathmandu, I have spent over a decade guiding Japanese and international trekkers across Everest, Annapurna, Manaslu, Langtang, Upper Mustang, and Nepal’s cultural corridors.',
            'My guiding philosophy is built on unhurried pacing, transparent safety discipline, and genuine warmth. Whether it is your first Himalayan teahouse trek or a 5,500m high-pass crossing, I personally oversee acclimatization, daily health checks, and logistics so you can experience the mountains with complete peace of mind.',
          ],
        },
        bullets: {
          ja: [
            '名前：Keshiki（専任リードガイド / 遠征プランナー）',
            '保有資格：ネパール山岳協会（NMA）公認ガイド・野外救急法（WFR）修了',
            '対応言語：日本語・英語・ネパール語（現地シェルパチームとの密接な連携）',
            '主な案内山域：エベレスト（クンブ）、アンナプルナ、マナスル、ランタン、ムスタン',
            '安全基準：朝夕2回のSpO2測定、1:4少人数サポート、IPPG荷量20kg規定の徹底',
          ],
          en: [
            'Leader Name: Keshiki (Lead Expedition Guide & Route Curator)',
            'Certifications: Nepal Mountaineering Association (NMA) Licensed Guide & Wilderness First Responder (WFR)',
            'Languages Spoken: Japanese, English & Nepali (direct coordination with local Sherpa & lodge teams)',
            'Core Regions Guided: Everest (Khumbu), Annapurna, Manaslu, Langtang & Upper Mustang',
            'Safety Commitment: Twice-daily SpO2 monitoring, small-group pacing, and strict 20kg IPPG porter welfare',
          ],
        },
      },
      {
        heading: { ja: '私のガイドスタイルと約束', en: 'How I Guide Every Expedition' },
        paragraphs: {
          ja: [
            'ご出発前の装備相談・日程調整から、現地空港でのお迎え、トレイル上の体調管理、そしてカトマンズへの安全な帰着まで、私自身が責任を持って寄り添います。ご希望やご不安があれば、いつでもWhatsAppやLINEから直接ご相談ください。',
          ],
          en: [
            'From your very first message about gear or acclimatization to your airport welcome in Kathmandu and safe return from the high passes, I stay closely involved at every step. Feel free to reach out directly via WhatsApp or LINE whenever you are planning your journey.',
          ],
        },
      },
    ],
    ctaLabel: { ja: 'トレッキング一覧を見る', en: 'Explore All Treks' },
    ctaTo: '/treks',
  },
  {
    slug: 'our-vision',
    navTitle: { ja: '私たちの理念 (Our Vision)', en: 'Our Vision' },
    eyebrow: { ja: 'PHILOSOPHY & ALPINE SPIRIT', en: 'PHILOSOPHY & ALPINE SPIRIT' },
    title: { ja: '私たちの理念と山岳観', en: 'Our Vision: Unhurried Clarity in High Places' },
    subtitle: {
      ja: '「速さ」ではなく「無事の下山と深い景色」。日本の山岳美意識とヒマラヤの共生を目指します。',
      en: 'We measure expedition success not by speed, but by safe returns, cultural respect, and unhurried clarity.',
    },
    sections: [
      {
        heading: { ja: '一期一会のおもてなし × アルパイン規律', en: 'Omotenashi Meets Alpine Discipline' },
        paragraphs: {
          ja: [
            '私たちが掲げるビジョンは、登山者が数値や日程に追われることなく、朝夕の静寂や村人との語らいを深く味わえる「余白のある遠征」を届けることです。',
            '同時に、山に暮らすシェルパとポーターの生活・尊厳を守り、次世代へ美しい氷河とトレイルを引き継ぐことを使命としています。',
          ],
          en: [
            'Our vision is to preserve unhurried space in Himalayan travel—allowing trekkers to experience dawn silence on high passes and genuine warmth in mountain teahouses without rushed schedules.',
            'Equally, we are committed to raising welfare standards for mountain crews and protecting fragile alpine watersheds for future generations.',
          ],
        },
      },
    ],
    ctaLabel: { ja: '山岳手記・ブログを読む', en: 'Read Field Journal' },
    ctaTo: '/blog',
  },
  {
    slug: 'legal-documents',
    navTitle: { ja: '許認可・登録書類', en: 'Legal Documents' },
    eyebrow: { ja: 'GOVERNMENT ACCREDITATION', en: 'GOVERNMENT ACCREDITATION' },
    title: { ja: 'ネパール政府許認可・公認登録証', en: 'Legal Documents & Official Registrations' },
    subtitle: {
      ja: 'ネパール政府観光省・TAAN・NMA・税務署等の正規ライセンスおよび安全保険規定をご確認いただけます。',
      en: 'Verified Nepal government licenses, trekking association memberships, and statutory expedition insurance documentation.',
    },
    sections: [
      {
        heading: { ja: '公的登録およびライセンス一覧', en: 'Official Licenses & Accreditations' },
        paragraphs: {
          ja: [
            'ヒマラヤ景色はネパール国内のすべての観光・山岳法規に準拠して営業しており、入山許可証（ACAP・MCAP・TIMS・特別許可エリアRAP）の正規発給権限を有しています。',
          ],
          en: [
            'Himalaya Keshiki operates in full compliance with Nepalese tourism and mountaineering statutes and is authorized to issue ACAP, MCAP, TIMS, and Restricted Area Permits (RAP).',
          ],
        },
        bullets: {
          ja: [
            'Nepal Tourism Board (NTB) 正規登録トレッキング事業者',
            'Trekking Agencies’ Association of Nepal (TAAN) 正会員',
            'Nepal Mountaineering Association (NMA) 公認クライミング・ガイド所属',
            'International Porters Protection Group (IPPG) 荷物規定遵守事業者',
          ],
          en: [
            'Department of Tourism & Nepal Tourism Board (NTB) Licensed Operator',
            'Trekking Agencies’ Association of Nepal (TAAN) Active Member',
            'Nepal Mountaineering Association (NMA) Certified Climbing Roster',
            'International Porters Protection Group (IPPG) Compliant Outfitter',
          ],
        },
      },
    ],
  },
  {
    slug: 'why-himalaya-keshiki',
    navTitle: { ja: '選ばれる理由', en: 'Why Himalaya Keshiki' },
    eyebrow: { ja: 'THE KESHIKI DIFFERENCE', en: 'THE KESHIKI DIFFERENCE' },
    title: { ja: 'ヒマラヤ景色が選ばれる理由', en: 'Why Himalaya Keshiki' },
    subtitle: {
      ja: '朝夕2回のSpO2管理、1:4少人数制、そして追加請求ゼロの明朗会計。',
      en: 'Twice-daily SpO2 monitoring, 1:4 Sherpa ratios, transparent pricing, and zero hidden local surcharges.',
    },
    sections: [
      {
        heading: { ja: '6つの確かな約束', en: 'Six Operational Guarantees' },
        paragraphs: {
          ja: [
            '初めてヒマラヤを訪れる方から6,000m峰を目指す経験者まで、安心して一歩を踏み出せる標準プロトコルを全コースに適用しています。',
          ],
          en: [
            'Whether this is your first Himalayan valley trek or a 6,000m pass crossing, every departure follows our six non-negotiable field standards.',
          ],
        },
        bullets: {
          ja: [
            '標高3,000m以上で朝07:00・夕19:00のSpO2血中酸素計測',
            '携帯高圧室（Gamow PAC）および衛星通信機（Garmin inReach）標準携行',
            'ポーター荷量20kg厳守と四季対応防寒装備・傷害保険の完全支給',
            'ロッジ事前確保・プラスチック削減の煮沸/UV浄水サポート',
          ],
          en: [
            '07:00 & 19:00 SpO2 pulse oximetry logging above 3,000m',
            'Portable Gamow PAC hyperbaric chamber & Garmin inReach SOS carried on high routes',
            'Strict 20kg porter load cap with full four-season kit and rescue insurance',
            'Pre-reserved private twin teahouse rooms & plastic-free water purification',
          ],
        },
      },
    ],
  },
  {
    slug: 'responsible-travel',
    navTitle: { ja: '責任ある旅・環境保全', en: 'Responsible Travel' },
    eyebrow: { ja: 'SUSTAINABILITY & PORTER WELFARE', en: 'SUSTAINABILITY & PORTER WELFARE' },
    title: { ja: '責任ある旅とIPPGポーター福祉', en: 'Responsible Travel & Porter Welfare' },
    subtitle: {
      ja: '20kg荷量制限、使い捨てプラスチック削減、そして山岳コミュニティへの還元。',
      en: '20kg porter load limits, plastic-free trail hydration, and direct investment in mountain communities.',
    },
    sections: [
      {
        heading: { ja: '山と人への敬意を守る行動規範', en: 'Our Environmental & Crew Standards' },
        paragraphs: {
          ja: [
            'ヒマラヤの脆弱な生態系と現地スタッフの健康を守ることは、ガイドハウスの最も重要な責務です。すべての出発前に防水ダッフルバッグのデジタル計量を実施し、1人あたり20kgの上限を徹底しています。',
          ],
          en: [
            'Protecting fragile alpine ecosystems and the dignity of our mountain crew comes before everything else. Every porter duffel is digitally weighed prior to departure to enforce our strict 20kg limit.',
          ],
        },
        bullets: {
          ja: [
            'ペットボトル購入を控えるUV殺菌・煮沸水の無料リフィル体制',
            'ゴミの持ち帰り運動（Leave No Trace）の徹底',
            'ソルクンブ・マナン地域の学校および環境保護活動への収益一部寄付',
          ],
          en: [
            'Plastic-free hydration using boiled and UV-treated water refills at teahouses',
            'Zero-trace campsite & trail waste carry-out protocol',
            'Annual community reinvestment in Solukhumbu & Manang trail maintenance',
          ],
        },
      },
    ],
  },
  {
    slug: 'partner-with-us',
    navTitle: { ja: '提携・パートナー募集', en: 'Partner With Us' },
    eyebrow: { ja: 'B2B & EXPEDITION COLLABORATION', en: 'B2B & EXPEDITION COLLABORATION' },
    title: { ja: '旅行会社・団体・メディア提携のご案内', en: 'Partner With Us' },
    subtitle: {
      ja: '日本の旅行代理店、大学山岳部、写真家・取材チーム向けの現地地上手配（DMC）を承ります。',
      en: 'Dedicated Nepal ground-handling (DMC), custom group logistics, and film/photography expedition support.',
    },
    sections: [
      {
        heading: { ja: 'タメル直営DMCサポート', en: 'Ground Handling & Custom Logistics' },
        paragraphs: {
          ja: [
            '日本の旅行会社様・アウトドアショップ様・企業研修・取材班の現地受け入れパートナーとして、許認可手配から日本語ガイド派遣、ヘリコプターチャーターまでワンストップで対応します。',
          ],
          en: [
            'We partner with international adventure agencies, alpine clubs, corporate retreats, and documentary crews—providing permits, bilingual Sherpa teams, private vehicles, and helicopter charter coordination.',
          ],
        },
      },
    ],
    ctaLabel: { ja: 'WhatsAppで提携を相談する', en: 'Contact Partner Desk on WhatsApp' },
    ctaTo: 'https://wa.me/9779749491544',
  },
  {
    slug: 'terms-and-conditions',
    navTitle: { ja: '旅行条件・キャンセル規定', en: 'Terms and Conditions' },
    eyebrow: { ja: 'BOOKING TERMS & SAFETY POLICY', en: 'BOOKING TERMS & SAFETY POLICY' },
    title: { ja: 'ご旅行条件・キャンセル規定', en: 'Terms and Conditions' },
    subtitle: {
      ja: '予約確定、日程変更、天候によるフライト遅延時の対応、および旅行保険の必須要件について。',
      en: 'Clear policies covering booking confirmation, date changes, weather delays, and mandatory altitude rescue insurance.',
    },
    sections: [
      {
        heading: { ja: '予約・変更および安全判断規定', en: 'Reservations, Changes & Field Authority' },
        paragraphs: {
          ja: [
            'ご予約はお申込金（デポジット20%）のお支払いをもって確定となります。高所遠征の安全確保のため、3,000m以上の行程を含む全参加者に緊急ヘリコプター救助対応の海外旅行保険加入をお願いしております。',
            '悪天候によるルクラ便等の遅延・欠航に伴う日程調整には、予備日や代替ルートの提案を柔軟に行います。安全上の理由によりガイドが下山・ルート変更を判断した場合、その指示に従っていただきます。',
          ],
          en: [
            'Expedition reservations are confirmed upon receipt of a 20% deposit. All trekkers ascending above 3,000m must carry valid travel insurance covering emergency helicopter evacuation up to 6,000m.',
            'In the event of mountain weather delays (such as Lukla or Jomsom flights), our Thamel desk coordinates rebooking or optional helicopter transfers at cost. The lead guide retains final authority on altitude safety decisions.',
          ],
        },
      },
    ],
  },
  {
    slug: 'payment-procedure',
    navTitle: { ja: 'お支払い方法・詳細', en: 'Payment Procedure & Details' },
    eyebrow: { ja: 'TRANSPARENT ¥ JPY / $ USD BILLING', en: 'TRANSPARENT ¥ JPY / $ USD BILLING' },
    title: { ja: 'お支払い手順・通貨と領収書', en: 'Payment Procedure & Details' },
    subtitle: {
      ja: '日本円（¥ JPY）および米ドル（$ USD）でのデポジット決済、残金精算方法をご案内します。',
      en: 'Step-by-step deposit and balance payment options in JPY or USD with zero hidden local surcharges.',
    },
    sections: [
      {
        heading: { ja: '2段階のシンプルなお支払いステップ', en: 'Two-Step Deposit & Arrival Settlement' },
        paragraphs: {
          ja: [
            'お申し込み時に全体の20%をデポジットとしてお支払いいただき、入山許可証・国内線・ロッジ手配を開始します。残金80%はご出発30日前まで、またはカトマンズ到着時の対面ブリーフィング時にお支払いいただけます。',
          ],
          en: [
            'A 20% booking deposit initiates permit applications, domestic flight reservations, and teahouse allocation. The remaining 80% balance may be settled 30 days prior to arrival or in person during your Thamel briefing.',
          ],
        },
        bullets: {
          ja: [
            '銀行振込（日本の円建て口座 / ネパールUSD口座対応）',
            '主要クレジットカード決済（Visa / Mastercard / Amex）',
            'カトマンズ現地でのUSD/JPY現金精算・インボイス発行対応',
          ],
          en: [
            'International wire transfer (USD or Japanese Yen settlement)',
            'Major credit cards (Visa, Mastercard, American Express)',
            'In-person cash or card settlement at our Thamel dispatch office with official receipt',
          ],
        },
      },
    ],
  },
  {
    slug: 'privacy-policy',
    navTitle: { ja: 'プライバシーポリシー', en: 'Privacy Policy' },
    eyebrow: { ja: 'DATA PROTECTION & GUEST PRIVACY', en: 'DATA PROTECTION & GUEST PRIVACY' },
    title: { ja: '個人情報保護方針', en: 'Privacy Policy' },
    subtitle: {
      ja: 'パスポート情報・保険証書・緊急連絡先などの厳格な管理と利用目的について。',
      en: 'How Himalaya Keshiki safeguards your passport data, permit records, and emergency medical details.',
    },
    sections: [
      {
        heading: { ja: '個人情報の取り扱い', en: 'Data Collection & Security' },
        paragraphs: {
          ja: [
            'お預かりした氏名、パスポート写し、保険証券、健康状態に関する情報は、入山許可証（TIMS/ACAP/RAP）の申請、国内線発券、および緊急時の救助連絡のみに使用し、第三者への無断提供は一切行いません。',
            '遠征終了後、許可証申請に関わる機密書類は当社規定に基づき適切に削除・管理いたします。',
          ],
          en: [
            'Personal details—including passport copies, travel insurance certificates, and emergency contacts—are used strictly for government trekking permits, domestic flight ticketing, and emergency medical coordination.',
            'We never sell or share guest data with third-party marketers, and permit records are securely purged following expedition completion.',
          ],
        },
      },
    ],
  },
];
