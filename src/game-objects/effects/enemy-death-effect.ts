import type { Position } from "../../common/types";
import { ASSET_KEYS } from "../../common/assets";
import { ENEMY_DEATH_ANIMATION_FRAME_RATE } from "../../common/config";
import { OneShotEffect } from "./one-shot-effect";

/** The shared enemy death animation, spawned where an enemy dies. */
export class EnemyDeathEffect extends OneShotEffect {
  constructor(position: Position) {
    super(position, ASSET_KEYS.ENEMY_DEATH, ENEMY_DEATH_ANIMATION_FRAME_RATE);
  }
}
