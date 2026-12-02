import { collision, Container } from "melonjs";
import { BaseCharacterState } from "./base-character-state";
import { CHARACTER_STATES } from "./character-states";
import type { CharacterGameObject } from "../../../../game-objects/common/character-game-object";
import { isPhysicsBody } from "../../../../common/utils";
import type { GameObject } from "../../../../common/types";
import { HeldGameObjectComponent } from "../../../game-object/held-game-object-component";

export class LiftState extends BaseCharacterState {
  constructor(gameObject: CharacterGameObject) {
    super(CHARACTER_STATES.LIFT_STATE, gameObject);
  }

  public onEnter(args: unknown[]): void {
    const gameObjectBeingPickedUp = args[0] as GameObject;

    // reset game object velocity
    this._gameObject.setVelocity(0, 0);

    const heldComponent = HeldGameObjectComponent.getComponent<HeldGameObjectComponent>(
      this._gameObject,
    );
    if (heldComponent === undefined) {
      this._stateMachine.setState(CHARACTER_STATES.IDLE_STATE);
      return;
    }

    // store a reference to the lifted up game object
    heldComponent.object = gameObjectBeingPickedUp;

    // disable body on the lifted up game object: it no longer collides with anything
    if (isPhysicsBody(gameObjectBeingPickedUp.body)) {
      gameObjectBeingPickedUp.body.setCollisionMask(collision.types.NO_OBJECT);
    }

    // have character carry the object: drawn above everything else, positioned by its center
    if (gameObjectBeingPickedUp.ancestor instanceof Container) {
      gameObjectBeingPickedUp.ancestor.moveToTop(gameObjectBeingPickedUp);
    }
    gameObjectBeingPickedUp.anchorPoint.set(0.5, 0.5);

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
