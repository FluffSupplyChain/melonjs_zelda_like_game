import { Tween } from "melonjs";
import type { Position } from "../../common/types";
import { InputComponent } from "../../components/input/input-component";
import { CHARACTER_STATES } from "../../components/state-machine/states/character/character-states";
import {
  ENEMY_WISP_MAX_HEALTH,
  ENEMY_WISP_PULSE_ANIMATION_DURATION,
  ENEMY_WISP_PULSE_ANIMATION_SCALE_X,
  ENEMY_WISP_PULSE_ANIMATION_SCALE_Y,
  ENEMY_WISP_SPEED,
} from "../../common/config";
import type { AnimationConfig } from "../../components/game-object/animation-component";
import { ASSET_KEYS, WISP_ANIMATION_KEYS } from "../../common/assets";
import { CharacterGameObject } from "../common/character-game-object";
import { BounceMoveState } from "../../components/state-machine/states/character/bounce-move-state";

export type WispConfig = {
  position: Position;
};

// gives each wisp its own state machine id (shown in the logs)
let wispCount = 0;

export class Wisp extends CharacterGameObject {
  // current scale, tweened by the pulse animation and applied to the sprite's transform
  readonly #scale = { x: 1, y: 1 };
  #pulseTween: Tween;

  constructor(config: WispConfig) {
    // create animation config for component
    // (the wisp has a single idle animation for every direction)
    const animConfig = {
      key: WISP_ANIMATION_KEYS.IDLE,
      repeat: -1,
      ignoreIfPlaying: true,
    } as const;
    const animationConfig: AnimationConfig = {
      IDLE_DOWN: animConfig,
      IDLE_UP: animConfig,
      IDLE_LEFT: animConfig,
      IDLE_RIGHT: animConfig,
    };

    wispCount += 1;
    super({
      position: config.position,
      assetKey: ASSET_KEYS.WISP,
      id: `wisp-${wispCount}`,
      isPlayer: false,
      animationConfig,
      speed: ENEMY_WISP_SPEED,
      // the wisp never reads its input: it just bounces around
      inputComponent: new InputComponent(),
      isInvulnerable: true,
      maxLife: ENEMY_WISP_MAX_HEALTH,
    });

    // add state machine
    this._stateMachine.addState(new BounceMoveState(this));
    this._stateMachine.setState(CHARACTER_STATES.BOUNCE_MOVE_STATE);

    // custom animation for movement: grow and shrink back, forever
    // (the scale is applied around the anchor point, the sprite's centre)
    this.#pulseTween = new Tween(this.#scale)
      .to(
        { x: ENEMY_WISP_PULSE_ANIMATION_SCALE_X, y: ENEMY_WISP_PULSE_ANIMATION_SCALE_Y },
        {
          duration: ENEMY_WISP_PULSE_ANIMATION_DURATION,
          yoyo: true,
          repeat: Infinity,
        },
      )
      .onUpdate(() => this.#applyScale());
  }

  // called when the wisp is added to the world: start pulsing
  override onActivateEvent(...args: unknown[]): void {
    super.onActivateEvent(...args);
    this.#pulseTween.start();
  }

  // called when the wisp leaves the world (including when the scene is left): stop pulsing
  override onDeactivateEvent(...args: unknown[]): void {
    this.#pulseTween.stop();
    super.onDeactivateEvent(...args);
  }

  // rebuilds the transform from the tweened scale (the wisp is never rotated nor flipped)
  #applyScale(): void {
    this.currentTransform.identity().scale(this.#scale.x, this.#scale.y);
    this.updateBounds();
    this.isDirty = true;
  }
}
