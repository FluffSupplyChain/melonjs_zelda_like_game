import type { Position } from "../../common/types";
import { ASSET_KEYS } from "../../common/assets";
import { POT_BREAK_ANIMATION_FRAME_RATE } from "../../common/config";
import { OneShotEffect } from "./one-shot-effect";

/** A pot shattering, spawned where a pot breaks. */
export class PotBreakEffect extends OneShotEffect {
  constructor(position: Position) {
    super(position, ASSET_KEYS.POT_BREAK, POT_BREAK_ANIMATION_FRAME_RATE);
  }
}
