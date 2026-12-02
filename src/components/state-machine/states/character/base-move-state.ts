import { Vector2d } from "melonjs";
import { DIRECTION } from "../../../../common/common";
import type { Direction } from "../../../../common/types";
import type { CharacterGameObject } from "../../../../game-objects/common/character-game-object";
import type { InputComponent } from "../../../input/input-component";
import { BaseCharacterState } from "./base-character-state";

export abstract class BaseMoveState extends BaseCharacterState {
  protected _moveAnimationPrefix: "WALK" | "WALK_HOLD";
  // direction requested by the controls this frame, scaled to the speed before reaching the body
  #velocity = new Vector2d(0, 0);

  constructor(
    stateName: string,
    gameObject: CharacterGameObject,
    moveAnimationPrefix: "WALK" | "WALK_HOLD",
  ) {
    super(stateName, gameObject);
    this._moveAnimationPrefix = moveAnimationPrefix;
  }

  protected isNoInputMovement(controls: InputComponent): boolean {
    return (
      !controls.isDownDown && !controls.isUpDown && !controls.isLeftDown && !controls.isRightDown
    );
  }

  protected handleCharacterMovement(): void {
    const controls = this._gameObject.controls;

    // vertical movement
    if (controls.isUpDown) {
      this.updateVelocity(false, -1);
      this.updateDirection(DIRECTION.UP);
    } else if (controls.isDownDown) {
      this.updateVelocity(false, 1);
      this.updateDirection(DIRECTION.DOWN);
    } else {
      this.updateVelocity(false, 0);
    }

    const isMovingVertically = controls.isDownDown || controls.isUpDown;
    // horizontal movement
    if (controls.isLeftDown) {
      this.flip(true);
      this.updateVelocity(true, -1);
      if (!isMovingVertically) {
        this.updateDirection(DIRECTION.LEFT);
      }
    } else if (controls.isRightDown) {
      this.flip(false);
      this.updateVelocity(true, 1);
      if (!isMovingVertically) {
        this.updateDirection(DIRECTION.RIGHT);
      }
    } else {
      this.updateVelocity(true, 0);
    }

    this.normalizeVelocity();
  }

  protected normalizeVelocity(): void {
    // if the player is moving diagonally, the resultant vector will have a magnitude greater than the defined speed.
    // if we normalize the vector, this will make sure the magnitude matches defined speed
    this.#velocity.normalize().scale(this._gameObject.speed);
    this._gameObject.setVelocity(this.#velocity.x, this.#velocity.y);
  }

  protected flip(value: boolean): void {
    this._gameObject.flipX(value);
  }

  protected updateVelocity(isX: boolean, value: number): void {
    if (isX) {
      this.#velocity.x = value;
      return;
    }
    this.#velocity.y = value;
  }

  protected updateDirection(direction: Direction): void {
    this._gameObject.direction = direction;
    this._gameObject.animationComponent.playAnimation(
      `${this._moveAnimationPrefix}_${this._gameObject.direction}`,
    );
  }
}
