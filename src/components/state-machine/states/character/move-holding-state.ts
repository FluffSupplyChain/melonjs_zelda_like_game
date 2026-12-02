import { DIRECTION } from "../../../../common/common";
import type { CharacterGameObject } from "../../../../game-objects/common/character-game-object";
import { HeldGameObjectComponent } from "../../../game-object/held-game-object-component";
import { BaseMoveState } from "./base-move-state";
import { CHARACTER_STATES } from "./character-states";

export class MoveHoldingState extends BaseMoveState {
  constructor(gameObject: CharacterGameObject) {
    super(CHARACTER_STATES.MOVE_HOLDING_STATE, gameObject, "WALK_HOLD");
  }

  public onUpdate(): void {
    const controls = this._gameObject.controls;

    // if action key was pressed, throw item
    if (controls.isActionKeyJustDown) {
      this._stateMachine.setState(CHARACTER_STATES.THROW_STATE);
      return;
    }

    // if no input is provided transition back to idle state
    if (this.isNoInputMovement(controls)) {
      this._stateMachine.setState(CHARACTER_STATES.IDLE_HOLDING_STATE);
      return;
    }

    // handle character movement
    this.handleCharacterMovement();

    const heldComponent = HeldGameObjectComponent.getComponent<HeldGameObjectComponent>(
      this._gameObject,
    );
    if (heldComponent === undefined || heldComponent.object === undefined) {
      this._stateMachine.setState(CHARACTER_STATES.IDLE_STATE);
      return;
    }

    // keep the held object above the character's head
    // (both positions are centers: the character's anchor point and the lifted object's;
    // x and y are set on their own so the depth, kept in pos.z, stays as it is)
    const { x, y } = this._gameObject.pos;
    const heldPosition = heldComponent.object.pos;
    if (this._gameObject.direction === DIRECTION.DOWN) {
      heldPosition.x = x + 1;
      heldPosition.y = y - 2;
    } else if (this._gameObject.direction === DIRECTION.UP) {
      heldPosition.x = x + 1;
      heldPosition.y = y - 6;
    } else {
      heldPosition.x = x;
      heldPosition.y = y - 8;
    }
    if (this._gameObject.isFlippedX) {
      heldPosition.x = x;
    }
  }
}
