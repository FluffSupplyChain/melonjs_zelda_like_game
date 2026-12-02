import { loader, Sprite } from "melonjs";
import type { Position } from "../../common/types";
import { SPRITESHEET_FRAMES } from "../../common/assets";

const ANIMATION_KEY = "effect";

/**
 * A spritesheet animation as an object of its own: spawned centered on the given position, it
 * plays every frame of the sheet once and then removes itself from the world. Being a separate
 * sprite, it draws from its own spritesheet and isn't rotated or mirrored with what spawned it.
 */
export class OneShotEffect extends Sprite {
  constructor(position: Position, assetKey: keyof typeof SPRITESHEET_FRAMES, frameRate: number) {
    const { framewidth, frameheight } = SPRITESHEET_FRAMES[assetKey];
    super(position.x, position.y, { image: assetKey, framewidth, frameheight });

    // every cell of the spritesheet, in order
    const image = loader.getImage(assetKey);
    const frameCount =
      image === null
        ? 0
        : Math.floor(image.width / framewidth) * Math.floor(image.height / frameheight);
    this.addAnimation(
      ANIMATION_KEY,
      Array.from({ length: frameCount }, (_, index) => index),
      1000 / frameRate,
    );
    this.play(ANIMATION_KEY, {
      loop: false,
      onComplete: () => this.parentApp.world.removeChild(this),
    });
  }
}
