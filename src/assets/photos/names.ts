/**
 * Names of the photos in the library (index.ts), kept apart from the image
 * imports so content schemas can validate a photo name without importing
 * any image file (specs/006-site-restructure/research.md R13).
 */
export const PHOTO_NAMES = [
  // replacements from specs/005-contact-form (wide and/or tall frames)
  "pasture-herd",
  "calves-sky",
  "corral-cow",
  "cows-bells",
  "cow-grazing",
  // byte-identical copies of photos in public/images/site (one frame each)
  "shade-tree",
  "nelore-herd",
  "pasture-top",
  "orbolo-walk",
  "orbolo-cattle-shade",
  "brahman-four",
  "florian",
  "gaucho-nelore",
  "orbolo-gauchos",
  "orbolo-herd",
  "grazing-bright",
  "orbolo-palms",
] as const;

export type PhotoName = (typeof PHOTO_NAMES)[number];
