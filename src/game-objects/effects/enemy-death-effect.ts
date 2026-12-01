import { loader, Sprite } from "melonjs";
import type { Position } from "../../common/types";
import { ASSET_KEYS, SPRITESHEET_FRAMES } from "../../common/assets";
import { ENEMY_DEATH_ANIMATION_FRAME_RATE } from "../../common/config";

const ANIMATION_KEY = "enemy_death";

/**
 * The shared enemy death animation, as an object of its own: spawned where an enemy dies,
 * it plays once and then removes itself from the world. Being a separate sprite, it draws
 * from its own spritesheet and isn't rotated or mirrored with the enemy.
 */
export class EnemyDeathEffect extends Sprite {
  constructor(position: Position) {
    const { framewidth, frameheight } = SPRITESHEET_FRAMES[ASSET_KEYS.ENEMY_DEATH];
    super(position.x, position.y, { image: ASSET_KEYS.ENEMY_DEATH, framewidth, frameheight });

    // every cell of the spritesheet, in order
    const image = loader.getImage(ASSET_KEYS.ENEMY_DEATH);
    const frameCount =
      image === null
        ? 0
        : Math.floor(image.width / framewidth) * Math.floor(image.height / frameheight);
    this.addAnimation(
      ANIMATION_KEY,
      Array.from({ length: frameCount }, (_, index) => index),
      1000 / ENEMY_DEATH_ANIMATION_FRAME_RATE,
    );
    this.play(ANIMATION_KEY, {
      loop: false,
      onComplete: () => this.parentApp.world.removeChild(this),
    });
  }
}
