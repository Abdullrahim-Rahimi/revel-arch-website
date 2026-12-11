import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { load, ldOf, readRaw } from './helpers';

// Facts confirmed by the owner in the questionnaire (round 1, 19 Nov 2026).
const org = (lang: 'en' | 'ar') => ldOf(load(`/${lang}/`)).find((x) => ([] as string[]).concat(x['@type']).includes('Organization'));

describe('confirmed firm facts', () => {
  it('uses the owner-approved Arabic brand name with ڤ', () => {
    expect(org('ar').name).toBe('مكتب رڤيل للتصميم المعماري');
    expect(org('en').alternateName).toBe('مكتب رڤيل للتصميم المعماري');
    expect(readRaw('/ar/')).not.toContain('ريفيل');
  });
  it('records the founding year and does not claim a legal name we have not confirmed', () => {
    expect(org('en').foundingDate).toBe('2020');
    expect(org('en').legalName).toBeUndefined();
  });
  it('publishes the confirmed contact facts', () => {
    const o = org('en');
    expect(o.telephone).toBe('+965 9970 5773');
    expect(o.email).toBe('hello@rvl.design');
    expect(o.address.streetAddress).toMatch(/Omar Ibn Al-Khattab/);
    expect(o.address.postalCode).toBe('15000');
    expect(o.openingHoursSpecification[0]).toMatchObject({ opens: '08:00', closes: '16:00' });
    expect(o.sameAs).toEqual(expect.arrayContaining([
      'https://www.instagram.com/rvl.arch/',
      'https://www.linkedin.com/company/rev%C4%93l',
      'https://www.tiktok.com/@rvl.arch',
    ]));
  });
  it('never mentions licensing or society membership', () => {
    for (const p of ['/en/about/', '/en/lead-architect/', '/ar/about/', '/ar/lead-architect/']) {
      expect(readRaw(p)).not.toMatch(/licen[cs]e|Society of Engineers|ترخيص|جمعية المهندسين/i);
    }
  });
});

describe.each(['en', 'ar'] as const)('confirmed content in %s', (lang) => {
  it('contact details are no longer marked as placeholders', () => {
    const main = load(`/${lang}/contact/`).querySelector('main')!;
    for (const f of ['whatsapp', 'phone', 'email', 'address', 'hours']) {
      expect(main.querySelector(`[data-placeholder=${f}]`)).toBeNull();
    }
    expect(main.querySelector('a[href="tel:+96599705773"]')).not.toBeNull();
    expect(main.querySelector('a[href="mailto:hello@rvl.design"]')).not.toBeNull();
    expect(main.querySelector('a[href="https://www.tiktok.com/@rvl.arch"]')).not.toBeNull();
    expect(main.querySelector('a[href="https://www.linkedin.com/company/rev%C4%93l"]')).not.toBeNull();
  });
  it('about and lead architect text is confirmed, with no bracketed gaps', () => {
    for (const p of ['/about/', '/lead-architect/']) {
      const main = load(`/${lang}${p}`).querySelector('main')!;
      const own = main.querySelectorAll('[data-placeholder]').filter((e) => e.getAttribute('data-placeholder') !== 'arabic-unreviewed');
      expect(own.map((e) => e.getAttribute('data-placeholder'))).toEqual(p === '/about/' ? ['content'] : []); // about: stock photo only
      expect(main.text).not.toMatch(/\[[^\]]*\]/);
    }
  });
  it('uses the real portrait on the lead architect page', () => {
    const img = load(`/${lang}/lead-architect/`).querySelector('.portrait img');
    expect(img?.getAttribute('alt')).toMatch(/Husain Almousawi|حسين الموسوي/);
    expect(img?.closest('.portrait')?.getAttribute('data-placeholder')).toBeUndefined();
  });
  it('the WhatsApp button sends the owner\'s own message', () => {
    const href = load(`/${lang}/`).querySelector('a[data-whatsapp]')!.getAttribute('href')!;
    expect(href).toContain('wa.me/96599705773');
    expect(decodeURIComponent(href.split('text=')[1])).toBe(
      lang === 'en'
        ? "Hello Revēl Architecture team, I'd like to discuss my project with you."
        : 'مرحباً فريق رڤيل للتصميم المعماري، أودّ مناقشة مشروعي معكم.',
    );
  });
});

describe('lead architect', () => {
  it('goes by Husain, with his own title, LinkedIn and degrees', () => {
    const root = load('/en/lead-architect/');
    expect(root.querySelector('h1')!.text).toBe('Husain Almousawi');
    const person = ldOf(root).find((x) => x['@type'] === 'Person');
    expect(person.jobTitle).toBe('Founder & Principal Architect');
    expect(person.alternateName).toBe('Sayed Husain Almousawi');
    expect(person.sameAs).toContain('https://kw.linkedin.com/in/husain-almousawi-172762289');
    expect(person.alumniOf.name).toBe('Virginia Tech');
    expect(root.querySelector('main')!.text).toContain('Virginia Tech');
  });
});

describe('brand colour', () => {
  it('uses the green from the new logo', () => {
    const css = readFileSync('src/styles/global.css', 'utf8');
    expect(css).toMatch(/--accent:\s*#006859/i);
    expect(readFileSync('public/favicon.svg', 'utf8')).toMatch(/#006859/i);
  });
});

// Round 2 answers (10 Dec 2026): six real projects, the revised service list, the TV appearance.
const REAL = ['the-veil', 'villa-horizon', 'seavana-chalet', 'villa-alto', 'villa-mada', 'light-yard'];
describe('round 2: projects', () => {
  it('replaces the sample projects with the six real ones', () => {
    for (const lang of ['en', 'ar']) {
      const hrefs = load(`/${lang}/projects/`).querySelectorAll('[data-project-card] a').map((a) => a.getAttribute('href'));
      expect(hrefs.sort()).toEqual(REAL.map((s) => `/${lang}/projects/${s}/`).sort());
      for (const old of ['courtyard-villa', 'family-villa', 'sea-chalet', 'mixed-use-building'])
        expect(() => readRaw(`/${lang}/projects/${old}/`)).toThrow();
    }
  });
  it('publishes the owner\'s facts for each project', () => {
    const veil = load('/en/projects/the-veil/').querySelector('main')!.text;
    expect(veil).toContain('The Veil Villa');
    expect(veil).toContain('Al-Mutlaa');
    expect(veil).toMatch(/930\s*m²/);
    expect(veil).toContain('2023');
    const horizon = load('/en/projects/villa-horizon/').querySelector('main')!.text;
    expect(horizon).toContain('Al-Qusour');
    expect(horizon).toMatch(/960\s*m²/);
    expect(horizon).toContain('2024');
    const seavana = load('/en/projects/seavana-chalet/').querySelector('main')!.text;
    expect(seavana).toContain('Sabah Al-Ahmad Sea City');
    expect(seavana).toMatch(/610\s*m²/);
    expect(seavana).toMatch(/1,250\s*m²/);
    const alto = load('/en/projects/villa-alto/').querySelector('main')!.text;
    expect(alto).toContain('South Abdullah Al-Mubarak');
    expect(alto).toMatch(/720\s*m²/);
    expect(alto).toContain('Completed');
    const mada = load('/en/projects/villa-mada/').querySelector('main')!.text;
    expect(mada).toMatch(/712\s*m²/);
    expect(mada).toContain('Ground + 2 floors');
    const lightYard = load('/en/projects/light-yard/').querySelector('main')!.text;
    expect(lightYard).toMatch(/780\s*m²/);
    expect(lightYard).toContain('Basement + ground + 2 floors');
    expect(lightYard).toContain('Design completed');
    expect(load('/ar/projects/light-yard/').querySelector('main')!.text).toContain('اكتمل التصميم');
  });
  it.each(['en', 'ar'])('project pages in %s carry no placeholders of their own', (lang) => {
    for (const slug of REAL) {
      const main = load(`/${lang}/projects/${slug}/`).querySelector('main')!;
      for (const code of main.querySelectorAll('script, style')) code.remove(); // only visible text counts
      const own = main.querySelectorAll('[data-placeholder]').filter((e) => e.getAttribute('data-placeholder') !== 'arabic-unreviewed');
      expect(own).toHaveLength(0);
      expect(main.text).not.toMatch(/\[[^\]]*\]/);
    }
  });
});

describe.each(['en', 'ar'] as const)('round 2: services in %s', (lang) => {
  const root = load(`/${lang}/services/`);
  it('only the stock images and the unconfirmed process remain placeholders', () => {
    for (const s of root.querySelectorAll('section[data-service]')) {
      for (const p of s.querySelectorAll('[data-placeholder]').filter((e) => e.getAttribute('data-placeholder') !== 'arabic-unreviewed'))
        expect(p.classList.contains('media')).toBe(true);
    }
    expect(root.querySelector('main')!.text).not.toMatch(/\[[^\]]*\]/);
  });
  it('makes no permit or licensing claims the owner has not confirmed', () => {
    expect(readRaw(`/${lang}/services/`)).not.toMatch(/licen[cs]|Municipality|permit|ترخيص|رخصة|بلدية/i);
  });
  it('offers supervision for Revēl\'s own projects only', () => {
    expect(root.querySelector('#supervision')!.text).toMatch(lang === 'en' ? /only projects we have designed/ : /فقط على المشاريع التي صمّمناها/);
  });
});

describe('round 2: press', () => {
  it('mentions the Layali Al-Kuwait appearance on the about page', () => {
    expect(load('/en/about/').querySelector('main')!.text).toContain('Layali Al-Kuwait');
    expect(load('/ar/about/').querySelector('main')!.text).toContain('ليالي الكويت');
  });
});

// 11 Dec 2026: the owner's renders replace stand-in images wherever a matching project exists.
describe.each(['en', 'ar'] as const)('renders instead of stand-in images in %s', (lang) => {
  const name = (img: { getAttribute(n: string): string | undefined } | null) => img!.getAttribute('src')!.split('/').pop()!.split('.')[0];
  it('shows Villa Horizon on the home page', () => {
    const hero = load(`/${lang}/`).querySelector('.hero-media')!;
    expect(hero.getAttribute('data-placeholder')).toBeUndefined();
    expect(name(hero.querySelector('img'))).toBe('01-corner');
  });
  it('shows project renders for villas, interiors and supervision, with real descriptions', () => {
    const root = load(`/${lang}/services/`);
    for (const [id, file] of [['villas', '01-street'], ['interiors', '04-living-room'], ['supervision', '02-front']]) {
      const media = root.querySelector(`#${id} .media`)!;
      expect(media.getAttribute('data-placeholder')).toBeUndefined();
      const img = media.querySelector('img')!;
      expect(name(img)).toBe(file);
      expect(img.getAttribute('alt')!.length).toBeGreaterThan(40);
    }
  });
  it('keeps stand-ins for towers and commercial, which have no matching project yet', () => {
    const root = load(`/${lang}/services/`);
    for (const id of ['towers', 'commercial']) expect(root.querySelector(`#${id} .media`)!.getAttribute('data-placeholder')).toBe('content');
  });
});
