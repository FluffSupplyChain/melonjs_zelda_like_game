import { loader, TextureAtlas } from "melonjs";
import { ASSET_KEYS, SPRITESHEET_FRAMES } from "./assets";

type SpritesheetKey = keyof typeof SPRITESHEET_FRAMES;

/**
 * Fixed-size spritesheets that play as a single animation, at this many frames per second.
 */
const SPRITESHEET_ANIMATIONS: { [key in SpritesheetKey]?: { frameRate: number } } = {
  [ASSET_KEYS.ENEMY_DEATH]: { frameRate: 6 },
};

/**
 * A melonJS sprite draws from a single texture atlas. When a character also plays an
 * animation from another image (the spider's death uses the shared enemy death
 * spritesheet), that spritesheet is packed into the character's atlas as an extra page.
 */
const ATLAS_EXTRA_SPRITESHEETS: { [key: string]: SpritesheetKey[] } = {
  [ASSET_KEYS.SPIDER]: [ASSET_KEYS.ENEMY_DEATH],
};

const atlases = new Map<string, TextureAtlas>();

function getLoadedImage(key: string): NonNullable<ReturnType<typeof loader.getImage>> {
  const image = loader.getImage(key);
  if (image === null) {
    throw new Error(`Image "${key}" not loaded; add it to the resources list`);
  }
  return image;
}

function spritesheetFrameName(key: SpritesheetKey, index: number): string {
  return `${key}_${index}`;
}

// describes a fixed-size spritesheet as an atlas page (TexturePacker JSON layout),
// one frame per cell, named `<key>_<index>`
function createSpritesheetPage(key: SpritesheetKey): object {
  const image = getLoadedImage(key);
  const { framewidth, frameheight } = SPRITESHEET_FRAMES[key];
  const columns = Math.floor(image.width / framewidth);
  const rows = Math.floor(image.height / frameheight);
  const frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }> = {};
  for (let i = 0; i < columns * rows; i++) {
    frames[spritesheetFrameName(key, i)] = {
      frame: {
        x: (i % columns) * framewidth,
        y: Math.floor(i / columns) * frameheight,
        w: framewidth,
        h: frameheight,
      },
    };
  }
  // `meta.image` is the loader key the atlas reads the page's image from
  return { frames, meta: { image: key, size: { w: image.width, h: image.height } } };
}

/**
 * Build the texture atlases once, right after preloading, and share them between
 * scenes. Aseprite JSON exports carry their animation tags (`meta.frameTags`):
 * each tag becomes a named animation, with each frame's own duration.
 */
export function createTextureAtlases(): void {
  for (const key of [ASSET_KEYS.PLAYER, ASSET_KEYS.SPIDER, ASSET_KEYS.WISP]) {
    // check the image is there before the atlas looks it up by its `meta.image` key
    getLoadedImage(key);
    // an Aseprite JSON export
    const json = loader.getJSON(key) as unknown as { meta: object };
    const pages = [
      { ...json, meta: { ...json.meta, image: key } },
      ...(ATLAS_EXTRA_SPRITESHEETS[key] ?? []).map(createSpritesheetPage),
    ];
    atlases.set(key, new TextureAtlas(pages));
  }
}

export function getTextureAtlas(key: string): TextureAtlas {
  const atlas = atlases.get(key);
  if (atlas === undefined) {
    throw new Error(`Texture atlas "${key}" not created; add it to createTextureAtlases()`);
  }
  return atlas;
}

// names of the frames of one atlas page (the page also holds its animations under "anims")
function getPageFrameNames(atlas: TextureAtlas, page: string): string[] {
  const regions = atlas.getAtlas(page) as Record<string, { name?: unknown }>;
  return Object.keys(regions).filter((name) => regions[name]?.name === name);
}

/**
 * Sprite settings for every frame of the atlas, plus one animation per Aseprite tag and
 * one per extra spritesheet page (named after the spritesheet's asset key).
 */
export function getSpriteSettings(key: string): ReturnType<TextureAtlas["getAnimationSettings"]> {
  const atlas = getTextureAtlas(key);
  const extraSpritesheets = ATLAS_EXTRA_SPRITESHEETS[key] ?? [];
  // the atlas's own frames come first: its Aseprite tags refer to frames by index
  const settings = atlas.getAnimationSettings([
    ...getPageFrameNames(atlas, key),
    ...extraSpritesheets.flatMap((page) => getPageFrameNames(atlas, page)),
  ]);

  const anims: Record<string, object> = { ...settings.anims };
  for (const page of extraSpritesheets) {
    const animation = SPRITESHEET_ANIMATIONS[page];
    if (animation === undefined) {
      continue;
    }
    const delay = 1000 / animation.frameRate;
    anims[page] = {
      name: page,
      index: getPageFrameNames(atlas, page).map((name) => ({ name, delay })),
    };
  }
  return { ...settings, anims };
}
