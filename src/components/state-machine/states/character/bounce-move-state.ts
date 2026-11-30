import { math } from "melonjs";
import { BaseCharacterState } from "./base-character-state";
import { CHARACTER_STATES } from "./character-states";
import type { CharacterGameObject } from "../../../../game-objects/common/character-game-object";

export class BounceMoveState extends BaseCharacterState {
  constructor(gameObject: CharacterGameObject) {
    super(CHARACTER_STATES.BOUNCE_MOVE_STATE, gameObject);
  }

  public onEnter(): void {
    // play idle animation based on game object direction
    this._gameObject.animationComponent.playAnimation(`IDLE_${this._gameObject.direction}`);

    // pick a random diagonal direction to start moving towards
    // (math.random excludes its max)
    const speed = this._gameObject.speed;
    const randomDirection = math.random(0, 4);
    if (randomDirection === 0) {
      this._gameObject.setVelocity(speed, speed * -1);
    } else if (randomDirection === 1) {
      this._gameObject.setVelocity(speed, speed);
    } else if (randomDirection === 2) {
      this._gameObject.setVelocity(speed * -1, speed);
    } else {
      this._gameObject.setVelocity(speed * -1, speed * -1);
    }
    this._gameObject.setBounce(1);
  }
}
