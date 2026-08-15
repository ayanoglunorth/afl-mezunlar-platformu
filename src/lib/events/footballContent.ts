import 'server-only';

import { readFile } from 'node:fs/promises';
import path from 'node:path';

export type FootballContentItem = {
  title: string;
  description: string;
};

export type FootballTournamentContent = {
  hero: {
    title: string;
    description: string;
  };
  flowTitle: string;
  flowSteps: FootballContentItem[];
  rulesTitle: string;
  rules: FootballContentItem[];
  cta: {
    title: string;
    description: string;
    button: string;
    listedButton: string;
    successText: string;
  };
};

const DEFAULT_CONTENT: FootballTournamentContent = {
  hero: {
    title: 'AFL Mezunlar Futbol Turnuvası',
    description: 'Buraya turnuvanın ruhunu anlatan kısa bir metin gelecek.',
  },
  flowTitle: 'İşleyiş nasıl olacak?',
  flowSteps: [
    {
      title: 'Katılmak isteyenleri görelim',
      description: 'Kimler sahada olmak istiyor, ilk listeyi çıkaralım.',
    },
    {
      title: 'Takımlar konuşulsun',
      description: '5 kişilik ekipler netleşince tabloyu daha rahat kurarız.',
    },
    {
      title: 'İlk maçlar başlasın',
      description: 'Planımız 24 Ağustos haftasında ilk maçları yapmak.',
    },
    {
      title: 'Turlar ilerlesin',
      description: 'Takım sayısına göre devam maçlarını beraber ayarlarız.',
    },
    {
      title: 'Ödül köfte gününde',
      description: 'Kazanan ekip mezunlar buluşmasında alkışı alır.',
    },
  ],
  rulesTitle: 'Temel kurallar',
  rules: [
    {
      title: '5 kişi yeter',
      description: 'Takımını 5 mezundan kur, kaptanı da kendi aranızda seçin.',
    },
    {
      title: 'AFL içinden olsun',
      description: 'Kadrolar mezunlardan oluşsun, dışarıdan oyuncu eklemeyelim.',
    },
    {
      title: 'Uygunluk önemli',
      description: 'Gün ve saatleri takım sayısı belli olunca beraber netleştiririz.',
    },
    {
      title: 'Tatlı sert oynayalım',
      description: 'Rekabet güzel, ama amaç birlikte eğlenmek ve okul ruhunu yaşatmak.',
    },
  ],
  cta: {
    title: 'Sahada mısın?',
    description: 'Tek tıkla adını listeye ekle. Sonra takımlar ve saatler netleşince haberleşiriz.',
    button: 'Katılmak istiyorum',
    listedButton: 'Başvurunuz Alındı',
    successText: 'Başvurunuz iletildi.',
  },
};

const CONTENT_PATH = path.join(process.cwd(), 'src', 'content', 'events', 'football-tournament.md');

function clean(value: string) {
  return value.trim().replace(/\r\n/g, '\n');
}

function splitBlocks(markdown: string) {
  return clean(markdown)
    .split(/\n(?=## )/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function parseTitleAndBody(block: string, headingLevel: 1 | 2 | 3) {
  const marker = '#'.repeat(headingLevel);
  const lines = block.split('\n');
  const title = lines[0]?.replace(new RegExp(`^${marker}\\s+`), '').trim() || '';
  const body = lines.slice(1).join('\n').trim();
  return { title, body };
}

function parseItems(sectionBody: string) {
  return sectionBody
    .split(/\n(?=### )/)
    .map((block) => {
      const { title, body } = parseTitleAndBody(block, 3);
      return { title, description: clean(body) };
    })
    .filter((item) => item.title && item.description);
}

function readField(body: string, name: string, fallback: string) {
  const match = body.match(new RegExp(`^${name}:\\s*(.+)$`, 'm'));
  return match?.[1]?.trim() || fallback;
}

function parseCta(body: string, fallback: FootballTournamentContent['cta']) {
  const [mainBlock = '', ...fieldBlocks] = body.split(/\n(?=Button:|ListedButton:|SuccessText:)/);
  const { title, body: description } = parseTitleAndBody(mainBlock.trim(), 3);
  const fields = fieldBlocks.join('\n');

  return {
    title: title || fallback.title,
    description: clean(description) || fallback.description,
    button: readField(fields, 'Button', fallback.button),
    listedButton: readField(fields, 'ListedButton', fallback.listedButton),
    successText: readField(fields, 'SuccessText', fallback.successText),
  };
}

export async function getFootballTournamentContent(): Promise<FootballTournamentContent> {
  try {
    const markdown = await readFile(CONTENT_PATH, 'utf8');
    const [heroBlock = '', ...sectionBlocks] = splitBlocks(markdown);
    const hero = parseTitleAndBody(heroBlock, 1);

    const sections = sectionBlocks.map((block) => parseTitleAndBody(block, 2));
    const flow = sections[0];
    const rules = sections[1];
    const cta = sections[2];

    const flowSteps = flow ? parseItems(flow.body) : [];
    const rulesItems = rules ? parseItems(rules.body) : [];

    return {
      hero: {
        title: hero.title || DEFAULT_CONTENT.hero.title,
        description: clean(hero.body) || DEFAULT_CONTENT.hero.description,
      },
      flowTitle: flow?.title || DEFAULT_CONTENT.flowTitle,
      flowSteps: flowSteps.length > 0 ? flowSteps : DEFAULT_CONTENT.flowSteps,
      rulesTitle: rules?.title || DEFAULT_CONTENT.rulesTitle,
      rules: rulesItems.length > 0 ? rulesItems : DEFAULT_CONTENT.rules,
      cta: cta ? parseCta(cta.body, DEFAULT_CONTENT.cta) : DEFAULT_CONTENT.cta,
    };
  } catch {
    return DEFAULT_CONTENT;
  }
}
