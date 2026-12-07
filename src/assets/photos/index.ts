/**
 * The site's photo library. Content names a photo (src/assets/photos/names.ts)
 * and Photo.astro draws it; components never pick a file themselves
 * (Constitution VIII, specs/006-site-restructure/research.md R13).
 *
 * Every file here goes through Astro's image pipeline: AVIF, WebP and JPEG
 * at several widths, generated at build time (FR-IMG6-002). Two kinds of file:
 *
 * - the five replacements from specs/005-contact-form, each a crop and resize
 *   of a Pexels original (sources in .specify/references/new-design/_IMAGES.md),
 *   with a `wide` frame and/or a `tall` frame for portrait phones;
 * - byte-identical copies of photos that also stay, untouched, in
 *   public/images/site (FR-IMG6-005; tests/unit/kept-photos.test.ts compares
 *   the hashes). Those used as a hero also have a `-tall` portrait crop of
 *   the same photo, so phones don't download the wide frame (SC-009 budget).
 *   Crop rectangles: .specify/references/new-design/_IMAGES.md.
 *
 * Names describe the picture, not the page. Stock photos: never caption or
 * describe them as Orbolo's own animals or ranches (FR-IMG6-003).
 */
import type { ImageMetadata } from "astro";
import type { PhotoName } from "./names";
import brahmanFour from "./brahman-four.jpg";
import brahmanFourTall from "./brahman-four-tall.jpg";
import calvesSkyTall from "./calves-sky-tall.jpg";
import calvesSkyWide from "./calves-sky-wide.jpg";
import corralCowTall from "./corral-cow-tall.jpg";
import corralCowWide from "./corral-cow-wide.jpg";
import cowGrazingTall from "./cow-grazing-tall.jpg";
import cowGrazingWide from "./cow-grazing-wide.jpg";
import cowsBellsTall from "./cows-bells-tall.jpg";
import florian from "./florian.jpg";
import gauchoNelore from "./gaucho-nelore.jpg";
import gauchoNeloreTall from "./gaucho-nelore-tall.jpg";
import grazingBright from "./grazing-bright.jpg";
import neloreHerd from "./nelore-herd.jpg";
import orboloCattleShade from "./orbolo-cattle-shade.jpg";
import orboloGauchos from "./orbolo-gauchos.jpg";
import orboloHerd from "./orbolo-herd.jpg";
import orboloPalms from "./orbolo-palms.jpg";
import orboloPalmsTall from "./orbolo-palms-tall.jpg";
import orboloWalk from "./orbolo-walk.jpg";
import orboloWalkTall from "./orbolo-walk-tall.jpg";
import pastureHerdTall from "./pasture-herd-tall.jpg";
import pastureHerdWide from "./pasture-herd-wide.jpg";
import pastureTop from "./pasture-top.jpg";
import pastureTopTall from "./pasture-top-tall.jpg";
import shadeTree from "./shade-tree.jpg";
import shadeTreeTall from "./shade-tree-tall.jpg";

export interface Photo {
  /** Stable name, rendered as data-photo; tests select photos by it. */
  name: PhotoName;
  wide?: ImageMetadata;
  tall?: ImageMetadata;
}

const LIBRARY: Record<PhotoName, Omit<Photo, "name">> = {
  "pasture-herd": { wide: pastureHerdWide, tall: pastureHerdTall },
  "calves-sky": { wide: calvesSkyWide, tall: calvesSkyTall },
  "corral-cow": { wide: corralCowWide, tall: corralCowTall },
  "cows-bells": { tall: cowsBellsTall },
  "cow-grazing": { wide: cowGrazingWide, tall: cowGrazingTall },
  "shade-tree": { wide: shadeTree, tall: shadeTreeTall },
  "nelore-herd": { wide: neloreHerd },
  "pasture-top": { wide: pastureTop, tall: pastureTopTall },
  "orbolo-walk": { wide: orboloWalk, tall: orboloWalkTall },
  "orbolo-cattle-shade": { wide: orboloCattleShade },
  "brahman-four": { wide: brahmanFour, tall: brahmanFourTall },
  florian: { wide: florian },
  "gaucho-nelore": { wide: gauchoNelore, tall: gauchoNeloreTall },
  "orbolo-gauchos": { wide: orboloGauchos },
  "orbolo-herd": { wide: orboloHerd },
  "grazing-bright": { wide: grazingBright },
  "orbolo-palms": { wide: orboloPalms, tall: orboloPalmsTall },
};

export function getPhoto(name: PhotoName): Photo {
  return { name, ...LIBRARY[name] };
}
