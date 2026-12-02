import { Sprite } from "melonjs";
import { ASSET_KEYS } from "../../common/assets";
import type { Position } from "../../common/types";
import { createBlockingBodyDef } from "../common/blocking-body";
import { InteractiveObjectComponent } from "../../components/game-object/interactive-object-component";
import { INTERACTIVE_OBJECT_TYPE } from "../../common/common";

type PotConfig = {
  position: Position;
};

export class Pot extends Sprite {
  constructor(config: PotConfig) {
    const { position } = config;
    // the position is the bottom-left corner of the pot
    super(position.x, position.y, { image: ASSET_KEYS.POT, anchorPoint: "bottom-left" });

    // immovable physics body covering the whole pot, built when the pot is added to the world
    this.bodyDef = createBlockingBodyDef(this.width, this.height);

    // add components
    new InteractiveObjectComponent(this, INTERACTIVE_OBJECT_TYPE.PICKUP);
  }
}
