import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Every entry carries `placeholder: true` until the owner's real content replaces it.
const base = {
  placeholder: z.boolean().default(true),
  updated: z.coerce.date(),
  title: z.string(),
  description: z.string().max(160),
};

const qa = z.object({ q: z.string(), a: z.string() });
const answerSection = z.object({ question: z.string(), answer: z.string() });

// Round 2 (10 Dec 2026): chalets are folded into villas, towers added, interiors are residential
// (commercial interiors sit under commercial), supervision is for Revēl's own projects only.
export const SERVICE_IDS = ['villas', 'towers', 'commercial', 'interiors', 'supervision'] as const;

const services = defineCollection({
  loader: glob({ pattern: '{en,ar}/*.md', base: './src/content/services' }),
  schema: ({ image }) =>
    z.object({
      ...base,
      order: z.number(),
      summary: z.string(),
      forWho: z.string(),
      deliverables: z.array(z.string()).min(1),
      faq: z.array(qa).min(2).max(4),
      image: image(),
      /** Describes the image; defaults to the service title (fine for stand-in images only). */
      imageAlt: z.string().optional(),
      /** The image is stock while the text is confirmed. Defaults to `placeholder`. */
      imagePlaceholder: z.boolean().optional(),
    }),
});

const projects = defineCollection({
  loader: glob({ pattern: '{en,ar}/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      ...base,
      type: z.enum(['villa', 'chalet', 'commercial']),
      location: z.string(),
      plotArea: z.number().optional(),
      builtArea: z.number().optional(),
      floors: z.string().optional(),
      year: z.number().optional(),
      /** `designed`: the design is finished, construction has not started. */
      status: z.enum(['completed', 'under-construction', 'designed', 'concept']),
      services: z.array(z.enum(SERVICE_IDS)),
      cover: image(),
      coverAlt: z.string(),
      gallery: z.array(z.object({ src: image(), alt: z.string() })).default([]),
      /**
       * The owner's story, paragraph by paragraph, each with the one or two images it describes
       * (the "IMAGE 3 & 4" notes in the questionnaire). The Markdown body is the opening paragraph.
       */
      story: z
        .array(
          z
            .object({
              text: z.string().optional(),
              images: z.array(z.object({ src: image(), alt: z.string() })).max(2).default([]),
            })
            .refine((c) => c.text || c.images.length > 0, 'a story chapter needs text or images'),
        )
        .default([]),
      /**
       * Views of the BIM model cut at each level, bottom to top, ending with the complete model;
       * shown with a floor-by-floor slider. All images must share one size and framing
       * (align them with "crop" in scripts/image-sources.json).
       */
      model: z.array(z.object({ src: image(), alt: z.string(), label: z.string() })).min(2).optional(),
      /** A short film of the project: an H.264 MP4 in public/videos/ (see README → Video). */
      video: z
        .object({
          src: z.string().regex(/^\/videos\/[a-z0-9-]+\.mp4$/),
          poster: image(),
          width: z.number(),
          height: z.number(),
          /** Seconds. */
          duration: z.number(),
          /** What the film shows, for visitors who cannot watch it and for search engines. */
          description: z.string(),
        })
        .optional(),
      featured: z.boolean().default(false),
      order: z.number().default(0),
      quote: z.object({ text: z.string(), by: z.string() }).optional(),
    }),
});

const pages = defineCollection({
  loader: glob({ pattern: '{en,ar}/*.md', base: './src/content/pages' }),
  schema: ({ image }) =>
    z.object({
      ...base,
      heading: z.string(),
      intro: z.string().optional(),
      sections: z.array(answerSection).default([]),
      positioning: z.string().optional(),
      principles: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
      process: z.array(z.object({ title: z.string(), text: z.string() })).default([]),
      knowsAbout: z.array(z.string()).default([]),
      pullQuote: z.string().optional(),
      jobTitle: z.string().optional(),
      personName: z.string().optional(),
      image: image().optional(),
      imageAlt: z.string().optional(),
      /** The image is stock while the text is confirmed. Defaults to `placeholder`. */
      imagePlaceholder: z.boolean().optional(),
    }),
});

export const collections = { services, projects, pages };
