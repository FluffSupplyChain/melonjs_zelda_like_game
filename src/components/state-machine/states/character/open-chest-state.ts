import { BaseCharacterState } from "./base-character-state";
import { CHARACTER_STATES } from "./character-states";
import type { CharacterGameObject } from "../../../../game-objects/common/character-game-object";

export class OpenChestState extends BaseCharacterState {
  constructor(gameObject: CharacterGameObject) {
    super(CHARACTER_STATES.OPEN_CHEST_STATE, gameObject);
  }

  public onEnter(): void {
    // reset game object velocity
    this._gameObject.setVelocity(0, 0);

    this._gameObject.animationComponent.playAnimation(`LIFT_${this._gameObject.direction}`, () => {
      this._stateMachine.setState(CHARACTER_STATES.IDLE_STATE);
    });
  }
}
