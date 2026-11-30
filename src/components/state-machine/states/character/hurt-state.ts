import { timer } from "melonjs";
import type { CharacterGameObject } from "../../../../game-objects/common/character-game-object";
import { DIRECTION } from "../../../../common/common";
import { BaseCharacterState } from "./base-character-state";
import { CHARACTER_STATES } from "./character-states";
import { exhaustiveGuard } from "../../../../common/utils";
import type { Direction } from "../../../../common/types";
import { HURT_PUSH_BACK_DELAY } from "../../../../common/config";
import { CHARACTER_ANIMATIONS } from "../../../../common/assets";

export class HurtState extends BaseCharacterState {
  // in pixels per second
  #hurtPushBackSpeed: number;
  #onHurtCallback: () => void;
  #nextState: string;

  constructor(
    gameObject: CharacterGameObject,
    hurtPushBackSpeed: number,
    onHurtCallback: () => void = () => undefined,
    nextState: string = CHARACTER_STATES.IDLE_STATE,
  ) {
    super(CHARACTER_STATES.HURT_STATE, gameObject);
    this.#hurtPushBackSpeed = hurtPushBackSpeed;
    this.#onHurtCallback = onHurtCallback;
    this.#nextState = nextState;
  }

  public onEnter(args: unknown[]): void {
    const attackDirection = args[0] as Direction;

    // push the character back in the direction of the attack
    const speed = this.#hurtPushBackSpeed;
    switch (attackDirection) {
      case DIRECTION.DOWN:
        this._gameObject.setVelocity(0, speed);
        break;
      case DIRECTION.UP:
        this._gameObject.setVelocity(0, speed * -1);
        break;
      case DIRECTION.LEFT:
        this._gameObject.setVelocity(speed * -1, 0);
        break;
      case DIRECTION.RIGHT:
        this._gameObject.setVelocity(speed, 0);
        break;
      default:
        exhaustiveGuard(attackDirection);
    }

    // wait a certain amount of time before resetting velocity to stop the push back
    // (pauseable engine timer: it stops while the game is paused)
    timer.setTimeout(() => this._gameObject.setVelocity(0, 0), HURT_PUSH_BACK_DELAY, true);

    // make character invulnerable after taking a hit
    this._gameObject.invulnerableComponent.invulnerable = true;
    // call callback so we can do custom animations if provided
    this.#onHurtCallback();

    // play animation for character being hurt
    this._gameObject.animationComponent.playAnimation(CHARACTER_ANIMATIONS.HURT_DOWN, () => {
      this.#transition();
    });
  }

  #transition(): void {
    // wait set amount of time before making character vulnerable again
    timer.setTimeout(
      () => {
        this._gameObject.invulnerableComponent.invulnerable = false;
      },
      this._gameObject.invulnerableComponent.invulnerableAfterHitAnimationDuration,
      true,
    );
    this._stateMachine.setState(this.#nextState);
  }
}
