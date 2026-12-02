import { Sprite } from "melonjs";
import { ASSET_KEYS, CHEST_FRAME_KEYS } from "../../common/assets";
import { CHEST_STATE, INTERACTIVE_OBJECT_TYPE } from "../../common/common";
import type { ChestState, Position } from "../../common/types";
import { getTextureAtlas } from "../../common/textures";
import { createBlockingBodyDef } from "../common/blocking-body";
import { InteractiveObjectComponent } from "../../components/game-object/interactive-object-component";

type ChestConfig = {
  position: Position;
  requiresBossKey: boolean;
  chestState?: ChestState;
};

export class Chest extends Sprite {
  #state: ChestState;
  readonly #isBossKeyChest: boolean;

  constructor(config: ChestConfig) {
    const { position } = config;
    const frameKey = config.requiresBossKey
      ? CHEST_FRAME_KEYS.BIG_CHEST_CLOSED
      : CHEST_FRAME_KEYS.SMALL_CHEST_CLOSED;
    // the position is the bottom-left corner of the chest
    super(position.x, position.y, {
      image: getTextureAtlas(ASSET_KEYS.DUNGEON_OBJECTS),
      region: frameKey,
      anchorPoint: "bottom-left",
    });

    this.#state = config.chestState || CHEST_STATE.HIDDEN;
    this.#isBossKeyChest = config.requiresBossKey;

    // immovable physics body, built when the chest is added to the world: the whole frame,
    // except the top of the big chest, so characters can walk up to it
    this.bodyDef = this.#isBossKeyChest
      ? createBlockingBodyDef(32, 24, 0, 8)
      : createBlockingBodyDef(this.width, this.height);

    // add components
    new InteractiveObjectComponent(
      this,
      INTERACTIVE_OBJECT_TYPE.OPEN,
      () => {
        // if this is a small chest, then the player can open
        if (!this.#isBossKeyChest) {
          return true;
        }
        // TODO: if boss chest, make sure player has the key to open the chest
        return false;
      },
      () => {
        this.open();
      },
    );
  }

  public open(): void {
    if (this.#state !== CHEST_STATE.REVEALED) {
      return;
    }

    this.#state = CHEST_STATE.OPEN;
    const frameKey = this.#isBossKeyChest
      ? CHEST_FRAME_KEYS.BIG_CHEST_OPEN
      : CHEST_FRAME_KEYS.SMALL_CHEST_OPEN;
    this.setRegion(getTextureAtlas(ASSET_KEYS.DUNGEON_OBJECTS).getRegion(frameKey));

    // after we open the chest, we can no longer interact with it
    InteractiveObjectComponent.removeComponent(this);
  }
}
