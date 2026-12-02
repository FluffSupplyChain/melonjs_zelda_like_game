import { collision, Container, Sprite } from "melonjs";
import { ASSET_KEYS } from "../../common/assets";
import type { Position } from "../../common/types";
import { isPhysicsBody } from "../../common/utils";
import { createBlockingBodyDef } from "../common/blocking-body";
import { InteractiveObjectComponent } from "../../components/game-object/interactive-object-component";
import { INTERACTIVE_OBJECT_TYPE } from "../../common/common";
import { ThrowableObjectComponent } from "../../components/game-object/throwable-object-component";
import { PotBreakEffect } from "../effects/pot-break-effect";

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
    new ThrowableObjectComponent(this, () => {
      this.break();
    });
  }

  // takes the pot out of play: it leaves the world (kept alive, so a room can add it back),
  // which stops its drawing and its physics body
  public disableObject(): void {
    // disable body on game object so we stop triggering the collision
    if (isPhysicsBody(this.body)) {
      this.body.setCollisionMask(collision.types.NO_OBJECT);
    }
    if (this.ancestor instanceof Container) {
      // deferred by the world until the end of the frame
      this.ancestor.removeChild(this, true);
    }
  }

  public break(): void {
    // the break animation is an object of its own, played centered on the pot,
    // which leaves the world straight away
    const bounds = this.getBounds();
    this.parentApp.world.addChild(
      new PotBreakEffect({ x: bounds.centerX, y: bounds.centerY }),
      this.depth,
    );
    this.disableObject();
  }
}
