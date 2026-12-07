import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { metricSchema } from "./lib/metrics/schema";
import { settingsSchema } from "./lib/settings/schema";
import { pageMetaSchema } from "./lib/pageMeta/schema";
import { notFoundContentSchema } from "./lib/notFound/schema";
import { legalDocumentSchema } from "./lib/legal/schema";
import { contactPageSchema } from "./lib/contact/schema";
import { homePageSchema } from "./lib/home/schema";
import { capitalPageSchema } from "./lib/capital/schema";
import { marketsPageSchema } from "./lib/markets/schema";
import { opportunitiesPageSchema } from "./lib/opportunities/schema";
import { aboutPageSchema } from "./lib/about/schema";
import { mediaPageSchema } from "./lib/media/schema";
import { siteSchema } from "./lib/site/schema";
import { formsSchema } from "./lib/forms/schema";
import { choiceCardSchema } from "./lib/choices/schema";
import { faqItemSchema } from "./lib/faq/schema";
import { partnerSchema } from "./lib/partners/schema";
import { teamMemberSchema } from "./lib/team/schema";
import { projectSchema } from "./lib/projects/schema";

/** One JSON file per collection: src/content/<name>/<name>.json. */
const at = (name: string) => file(`src/content/${name}/${name}.json`);

export const collections = {
  // pages (specs/006-site-restructure/data-model.md §2)
  home: defineCollection({ loader: at("home"), schema: homePageSchema }),
  capital: defineCollection({ loader: at("capital"), schema: capitalPageSchema }),
  markets: defineCollection({ loader: at("markets"), schema: marketsPageSchema }),
  opportunities: defineCollection({ loader: at("opportunities"), schema: opportunitiesPageSchema }),
  about: defineCollection({ loader: at("about"), schema: aboutPageSchema }),
  contact: defineCollection({ loader: at("contact"), schema: contactPageSchema }),
  media: defineCollection({ loader: at("media"), schema: mediaPageSchema }),
  notFound: defineCollection({ loader: at("notFound"), schema: notFoundContentSchema }),
  // shared (data-model.md §3)
  site: defineCollection({ loader: at("site"), schema: siteSchema }),
  forms: defineCollection({ loader: at("forms"), schema: formsSchema }),
  choices: defineCollection({ loader: at("choices"), schema: choiceCardSchema }),
  faq: defineCollection({ loader: at("faq"), schema: faqItemSchema }),
  partners: defineCollection({ loader: at("partners"), schema: partnerSchema }),
  team: defineCollection({ loader: at("team"), schema: teamMemberSchema }),
  projects: defineCollection({ loader: at("projects"), schema: projectSchema }),
  pageMeta: defineCollection({ loader: at("pageMeta"), schema: pageMetaSchema }),
  settings: defineCollection({ loader: at("settings"), schema: settingsSchema }),
  legal: defineCollection({ loader: at("legal"), schema: legalDocumentSchema }),
  // kept unused for OQ-006-G3 (dated numbers may return)
  metrics: defineCollection({ loader: at("metrics"), schema: metricSchema }),
};
