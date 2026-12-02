import { BaseCharacterState } from "./base-character-state";
import { CHARACTER_STATES } from "./character-states";
import type { CharacterGameObject } from "../../../../game-objects/common/character-game-object";

export class LiftState extends BaseCharacterState {
  constructor(gameObject: CharacterGameObject) {
    super(CHARACTER_STATES.LIFT_STATE, gameObject);
  }

  public onEnter(): void {
    // reset game object velocity
    this._gameObject.setVelocity(0, 0);

    // play lift animation and then transition to hold item state
    this._gameObject.animationComponent.playAnimation(`LIFT_${this._gameObject.direction}`);
  }

  public onUpdate(): void {
    if (this._gameObject.animationComponent.isAnimationPlaying()) {
      return;
    }

    this._stateMachine.setState(CHARACTER_STATES.IDLE_HOLDING_STATE);
  }
}
