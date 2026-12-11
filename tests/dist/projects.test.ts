import { describe, it, expect } from 'vitest';
import { load, ldOf } from './helpers';

const SLUGS = ['the-veil', 'villa-horizon', 'seavana-chalet', 'villa-alto', 'villa-mada', 'light-yard'];

describe.each(['en', 'ar'] as const)('projects index /%s/projects/', (lang) => {
  const root = load(`/${lang}/projects/`);
  it('lists every project, all visible without JavaScript', () => {
    const cards = root.querySelectorAll('[data-project-card]');
    expect(cards).toHaveLength(SLUGS.length);
    for (const c of cards) expect(c.getAttribute('hidden')).toBeUndefined();
  });
  it('offers type filters only for the types present, and only when there is more than one', () => {
    const types = ['villa', 'chalet', 'commercial'].filter((ty) =>
      root.querySelectorAll('[data-project-card]').some((c) => c.getAttribute('data-type') === ty),
    );
    const filters = root.querySelectorAll('[data-filter]').map((b) => b.getAttribute('data-filter'));
    expect(filters).toEqual(types.length > 1 ? ['all', ...types] : []);
  });
});

describe.each(['en', 'ar'] as const)('project pages in %s', (lang) => {
  it.each(SLUGS)('%s has heading, facts, images, data and breadcrumbs', (slug) => {
    const root = load(`/${lang}/projects/${slug}/`);
    const h1 = root.querySelectorAll('h1');
    expect(h1).toHaveLength(1);
    const facts = root.querySelector('dl.facts');
    expect(facts).not.toBeNull();
    const location = facts!.querySelector('[data-fact=location]')!.text.trim();
    expect(h1[0].text).toContain(location);
    expect(facts!.querySelector('[data-fact=type]')).not.toBeNull();
    expect(facts!.querySelector('[data-fact=status]')).not.toBeNull();
    expect(root.querySelectorAll('.gallery picture, .chapter picture').length).toBeGreaterThan(0);
    expect(root.querySelector('main time[datetime]')).not.toBeNull();

    const canonical = root.querySelector('link[rel=canonical]')!.getAttribute('href');
    const work = ldOf(root).find((x) => x['@type'] === 'CreativeWork');
    expect(work.url).toBe(canonical);
    expect(work.image.length).toBeGreaterThan(0);

    const bc = ldOf(root).find((x) => x['@type'] === 'BreadcrumbList');
    expect(bc.itemListElement.map((i: any) => i.item)).toEqual([
      `https://rvl.design/${lang}/`,
      `https://rvl.design/${lang}/projects/`,
      canonical,
    ]);
  });
});

describe('project language switch', () => {
  it('points to the same project in the other language', () => {
    expect(load('/en/projects/villa-horizon/').querySelector('a[data-lang-switch]')?.getAttribute('href')).toBe('/ar/projects/villa-horizon/');
  });
});

describe.each(['en', 'ar'] as const)('render labelling in %s', (lang) => {
  it('labels renders on the card and on the project page', () => {
    const cards = load(`/${lang}/projects/`).querySelectorAll('[data-project-card]');
    for (const card of cards) {
      const href = card.querySelector('a')!.getAttribute('href')!;
      const tagged = card.querySelector('.tag') !== null;
      expect(load(href).querySelector('[data-render-note]') !== null).toBe(tagged);
    }
    // Every project so far is shown with renders.
    for (const slug of SLUGS) expect(load(`/${lang}/projects/${slug}/`).querySelector('[data-render-note]')).not.toBeNull();
  });
  it('does not call a built project unbuilt', () => {
    const note = (slug: string) => load(`/${lang}/projects/${slug}/`).querySelector('[data-render-note]')!.text;
    const notYetBuilt = lang === 'en' ? /not yet built/ : /لم يُنفَّذ بعد/;
    expect(note('villa-alto')).not.toMatch(notYetBuilt); // construction completed in 2023
    expect(note('villa-mada')).toMatch(notYetBuilt);
  });
});

// The owner paired each paragraph of these stories with one or two images ("IMAGE 3 & 4").
const STORIES: Record<string, { cover: string; chapters: [number, string[]][] }> = {
  'seavana-chalet': { cover: '01-street-corner', chapters: [[0, ['02-front']], [1, ['03-pool', '04-living-room']], [1, ['05-kitchen-dining', '06-dining']], [1, ['07-family-room']], [1, ['08-balcony', '09-side-entrance']]] },
  'villa-alto': { cover: '01-street', chapters: [[0, ['02-carport', '03-facade']], [1, ['05-reception', '06-reception-entrance']], [1, ['10-barbecue-terrace']], [1, ['07-dining']], [1, ['08-detail-table', '09-detail-sofa']], [0, ['11-plan-living', '12-plan-bedrooms']]] },
  'villa-mada': { cover: '01-street', chapters: [[1, ['02-entrance-arch']], [1, ['03-passage']], [0, ['04-pool-courtyard', '05-living-room']], [1, []]] },
  'light-yard': { cover: '01-street', chapters: [[0, ['02-entrance']], [1, ['03-carport-door']], [1, ['04-hall']], [1, ['05-living-room']], [1, ['06-courtyard']], [1, []]] },
};
/** /_astro/01-street.O57wzUvz_Z1abc.jpg → 01-street */
const imgName = (src: string) => src.split('/').pop()!.split('.')[0];

describe.each(['en', 'ar'] as const)('story layout in %s', (lang) => {
  it.each(Object.keys(STORIES))('%s keeps the owner\'s text and image pairs, in order', (slug) => {
    const root = load(`/${lang}/projects/${slug}/`);
    const { cover, chapters } = STORIES[slug];
    expect(imgName(root.querySelector('.hero img')!.getAttribute('src')!)).toBe(cover);
    const found = root.querySelectorAll('.chapter').map((c) => [
      c.querySelectorAll(':scope > p').length,
      c.querySelectorAll('img').map((i) => imgName(i.getAttribute('src')!)),
    ]);
    expect(found).toEqual(chapters);
    for (const img of root.querySelectorAll('.chapter img')) expect(img.getAttribute('alt')!.length).toBeGreaterThan(10);
    // Each frame carries its image's own ratio, so pairs line up without cropping.
    for (const f of root.querySelectorAll('.frame')) expect(f.getAttribute('style')).toMatch(/^--r: \d+(\.\d+)?$/);
  });
  it('lists every story image in the structured data', () => {
    const work = ldOf(load(`/${lang}/projects/villa-alto/`)).find((x) => x['@type'] === 'CreativeWork');
    expect(work.image).toHaveLength(1 + 10); // cover + the ten images the owner placed in the story
  });
});

// The owner's idea for Villa Horizon: a slider through the BIM model, one level at a time.
const MODEL = ['model-1-ground-floor', 'model-2-first-floor', 'model-3-second-floor', 'model-4-roof', 'model-5-complete'];
describe.each(['en', 'ar'] as const)('floor-by-floor model slider in %s', (lang) => {
  const sec = load(`/${lang}/projects/villa-horizon/`).querySelector('[data-model-slider]')!;
  it('shows the five views of the model, bottom to top, all the same size', () => {
    expect(sec).not.toBeNull();
    const imgs = sec.querySelectorAll('[data-layer] img');
    expect(imgs.map((i) => imgName(i.getAttribute('src')!))).toEqual(MODEL);
    for (const i of imgs) expect(i.getAttribute('alt')!.length).toBeGreaterThan(10);
    // Same size and framing, or the building would jump as the slider moves.
    expect(new Set(imgs.map((i) => `${i.getAttribute('width')}x${i.getAttribute('height')}`)).size).toBe(1);
  });
  it('starts on the complete model, the only view shown or announced without JavaScript', () => {
    const layers = sec.querySelectorAll('[data-layer]');
    expect(layers.map((l) => l.hasAttribute('data-active'))).toEqual([false, false, false, false, true]);
    expect(layers.map((l) => l.getAttribute('aria-hidden') ?? null)).toEqual(['true', 'true', 'true', 'true', null]);
  });
  it('has a labelled range control naming each level', () => {
    const range = sec.querySelector('input[type=range]')!;
    expect([range.getAttribute('min'), range.getAttribute('max'), range.getAttribute('value')]).toEqual(['0', '4', '4']);
    expect(range.getAttribute('aria-label')).toBeTruthy();
    const labels = JSON.parse(range.getAttribute('data-labels')!);
    expect(labels).toHaveLength(5);
    expect(range.getAttribute('aria-valuetext')).toBe(labels[4]);
    expect(labels[0]).toBe(lang === 'en' ? 'Ground floor' : 'الدور الأرضي');
  });
  it('appears only on projects that supply a model', () => {
    for (const slug of SLUGS.filter((s) => s !== 'villa-horizon'))
      expect(load(`/${lang}/projects/${slug}/`).querySelector('[data-model-slider]')).toBeNull();
  });
});
