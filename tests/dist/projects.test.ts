import { describe, it, expect } from 'vitest';
import { load, ldOf } from './helpers';

const SLUGS = ['the-veil', 'villa-horizon'];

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
  it.each(SLUGS)('%s has heading, facts, gallery, data and breadcrumbs', (slug) => {
    const root = load(`/${lang}/projects/${slug}/`);
    const h1 = root.querySelectorAll('h1');
    expect(h1).toHaveLength(1);
    const facts = root.querySelector('dl.facts');
    expect(facts).not.toBeNull();
    const location = facts!.querySelector('[data-fact=location]')!.text.trim();
    expect(h1[0].text).toContain(location);
    expect(facts!.querySelector('[data-fact=type]')).not.toBeNull();
    expect(facts!.querySelector('[data-fact=status]')).not.toBeNull();
    expect(root.querySelectorAll('.gallery picture').length).toBeGreaterThan(0);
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
    // Both round-2 projects are under construction and shown as renders.
    for (const slug of SLUGS) expect(load(`/${lang}/projects/${slug}/`).querySelector('[data-render-note]')).not.toBeNull();
  });
});
