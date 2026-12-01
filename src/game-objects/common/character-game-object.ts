import { collision, Rect, type Renderable, type Renderer, Sprite } from "melonjs";
import type { Direction, Position } from "../../common/types";
import { isPhysicsBody } from "../../common/utils";
import { getSpriteSettings } from "../../common/textures";
import type { InputComponent } from "../../components/input/input-component";
import { ControlsComponent } from "../../components/game-object/controls-component";
import { StateMachine } from "../../components/state-machine/state-machine";
import { SpeedComponent } from "../../components/game-object/speed-component";
import { DirectionComponent } from "../../components/game-object/direction-component";
import {
  AnimationComponent,
  type AnimationConfig,
} from "../../components/game-object/animation-component";
import { InvulnerableComponent } from "../../components/game-object/invulnerable-component";
import { CHARACTER_STATES } from "../../components/state-machine/states/character/character-states";
import { LifeComponent } from "../../components/game-object/life-component";

export type CharacterConfig = {
  position: Position;
  assetKey: string;
  inputComponent: InputComponent;
  animationConfig: AnimationConfig;
  // in pixels per second
  speed: number;
  id?: string;
  isPlayer: boolean;
  isInvulnerable?: boolean;
  // in milliseconds
  invulnerableAfterHitAnimationDuration?: number;
  maxLife: number;
  currentLife?: number;
};

export abstract class CharacterGameObject extends Sprite {
  protected _controlsComponent: ControlsComponent;
  protected _speedComponent: SpeedComponent;
  protected _directionComponent: DirectionComponent;
  protected _animationComponent: AnimationComponent;
  protected _invulnerableComponent: InvulnerableComponent;
  protected _lifeComponent: LifeComponent;
  protected _stateMachine: StateMachine;
  protected _isPlayer: boolean;
  protected _isDefeated: boolean;
  // an inactive character is no longer updated (no state machine, no animation)
  #isActive = true;
  // a hidden character is not drawn
  #isVisible = true;
  // the body's own collision mask, restored when the body is enabled again
  readonly #collisionMask: number;
  // keep the character inside the viewport (no built-in equivalent in melonJS)
  #collideWorldBounds = false;
  // share of the velocity kept, reversed, when hitting the world bounds (0 stops, 1 fully rebounds)
  #bounce = 0;
  // velocity requested before the physics body exists, applied once the character is in the world
  #pendingVelocity: Position | undefined;
  // called every frame this character overlaps another character
  #overlapCallback: ((other: CharacterGameObject) => void) | undefined;
  // shapes of the physics body (read when the body is built), the whole frame by default
  readonly #bodyShapes: Rect[];

  constructor(config: CharacterConfig) {
    const {
      position,
      assetKey,
      speed,
      animationConfig,
      inputComponent,
      id,
      isPlayer,
      isInvulnerable,
      invulnerableAfterHitAnimationDuration,
      maxLife,
      currentLife,
    } = config;
    const { x, y } = position;
    // every frame of the atlas, plus one animation per Aseprite tag (and per extra spritesheet)
    super(x, y, getSpriteSettings(assetKey));
    this.#bodyShapes = [new Rect(0, 0, this.width, this.height)];

    // physics body covering the sprite frame; built when the character is added to the world.
    // the player and the enemies detect each other (see onCollision), enemies ignore each other
    const collisionType = isPlayer ? collision.types.PLAYER_OBJECT : collision.types.ENEMY_OBJECT;
    this.#collisionMask = collision.types.ALL_OBJECT & ~collisionType;
    this.bodyDef = {
      type: "dynamic",
      shapes: this.#bodyShapes,
      collisionType,
      collisionMask: this.#collisionMask,
    };

    // add components
    this._controlsComponent = new ControlsComponent(this, inputComponent);
    this._speedComponent = new SpeedComponent(this, speed);
    this._directionComponent = new DirectionComponent(this);
    this._animationComponent = new AnimationComponent(this, animationConfig);
    this._invulnerableComponent = new InvulnerableComponent(
      this,
      isInvulnerable || false,
      invulnerableAfterHitAnimationDuration,
    );
    this._lifeComponent = new LifeComponent(this, maxLife, currentLife);

    // add state machine
    this._stateMachine = new StateMachine(id);

    // general config
    this._isPlayer = isPlayer;
    this._isDefeated = false;
  }

  get isDefeated(): boolean {
    return this._isDefeated;
  }

  get isEnemy(): boolean {
    return !this._isPlayer;
  }

  get controls(): InputComponent {
    return this._controlsComponent.controls;
  }

  // in pixels per second
  get speed(): number {
    return this._speedComponent.speed;
  }

  get direction(): Direction {
    return this._directionComponent.direction;
  }

  set direction(value: Direction) {
    this._directionComponent.direction = value;
  }

  get animationComponent(): AnimationComponent {
    return this._animationComponent;
  }

  get invulnerableComponent(): InvulnerableComponent {
    return this._invulnerableComponent;
  }

  public hit(direction: Direction, damage: number): void {
    if (this._isDefeated) {
      return;
    }

    // check if character is invulnerable, if not update state to be hurt
    if (this._invulnerableComponent.invulnerable) {
      return;
    }

    // have character take damage and see if the character has died
    this._lifeComponent.takeDamage(damage);
    if (this._lifeComponent.life === 0) {
      this._isDefeated = true;
      this._stateMachine.setState(CHARACTER_STATES.DEATH_STATE, direction);
      return;
    }

    this._stateMachine.setState(CHARACTER_STATES.HURT_STATE, direction);
  }

  // stops the physics body from colliding with anything (it no longer triggers overlaps)
  public disableBody(): void {
    if (isPhysicsBody(this.body)) {
      this.body.setCollisionMask(collision.types.NO_OBJECT);
    }
  }

  public enableBody(): void {
    if (isPhysicsBody(this.body)) {
      this.body.setCollisionMask(this.#collisionMask);
    }
  }

  public disableObject(): void {
    // disable body on game object so we stop triggering the collision
    this.disableBody();

    // make not active and not visible until player re-enters room
    this.#isActive = false;
    if (!this._isPlayer) {
      this.#isVisible = false;
    }
  }

  public enableObject(): void {
    if (this._isDefeated) {
      return;
    }

    this.enableBody();
    this.#isActive = true;
    this.#isVisible = true;
  }

  // skips drawing a hidden character (the renderable stays in the world)
  override draw(renderer: Renderer): void {
    if (!this.#isVisible) {
      return;
    }
    super.draw(renderer);
  }

  // sets what happens while this character overlaps another one
  public setOverlapCallback(callback: (other: CharacterGameObject) => void): this {
    this.#overlapCallback = callback;
    return this;
  }

  // legacy collision callback, called by the built-in physics while this body overlaps another
  // (twice a frame for two moving bodies). Characters only overlap: returning false skips the
  // push-out, so they pass through each other. Anything else still blocks them
  override onCollision(_response: unknown, other: Renderable): boolean {
    if (!(other instanceof CharacterGameObject)) {
      return true;
    }
    this.#overlapCallback?.(other);
    return false;
  }

  // resizes the physics body to a box of the given size, offset from the top-left of the sprite
  // frame. Takes effect when the body is built, so call it before adding the character to the world
  public setBodySize(width: number, height: number, offsetX: number, offsetY: number): this {
    this.#bodyShapes[0] = new Rect(offsetX, offsetY, width, height);
    return this;
  }

  // sets the body velocity, in pixels per second
  public setVelocity(x: number, y: number): this {
    // the body is only built once the character is added to the world
    if (!isPhysicsBody(this.body)) {
      this.#pendingVelocity = { x, y };
      return this;
    }
    // the built-in physics counts velocity in pixels per step (60 steps a second)
    this.body.setVelocity(x / 60, y / 60);
    return this;
  }

  // how much of the velocity is kept, reversed, when hitting the world bounds
  public setBounce(value: number): this {
    this.#bounce = value;
    return this;
  }

  // called when the character is added to the world, right after its physics body is built
  override onActivateEvent(...args: unknown[]): void {
    super.onActivateEvent(...args);
    if (this.#pendingVelocity !== undefined) {
      this.setVelocity(this.#pendingVelocity.x, this.#pendingVelocity.y);
      this.#pendingVelocity = undefined;
    }
  }

  public setCollideWorldBounds(value: boolean): this {
    this.#collideWorldBounds = value;
    return this;
  }

  // called by the world every frame while the character is in it, right after the physics step
  override update(dt: number): boolean {
    if (!this.#isActive) {
      return false;
    }

    this._stateMachine.update();

    if (this.#collideWorldBounds) {
      this.#keepInsideWorldBounds();
    }

    // advances the animation; returns true when the sprite needs redrawing
    return super.update(dt);
  }

  // pushes the (unrotated, unscaled) sprite frame back inside the viewport and reverses the
  // velocity on the blocked axis, scaled by the bounce (0 stops it), like an arcade body
  // hitting the world bounds
  #keepInsideWorldBounds(): void {
    const { width: worldWidth, height: worldHeight } = this.parentApp.viewport;
    const minX = this.width * this.anchorPoint.x;
    const maxX = worldWidth - this.width * (1 - this.anchorPoint.x);
    const minY = this.height * this.anchorPoint.y;
    const maxY = worldHeight - this.height * (1 - this.anchorPoint.y);

    const x = Math.min(Math.max(this.pos.x, minX), maxX);
    const y = Math.min(Math.max(this.pos.y, minY), maxY);
    const isBlockedX = x !== this.pos.x;
    const isBlockedY = y !== this.pos.y;
    if (!isBlockedX && !isBlockedY) {
      return;
    }

    this.pos.x = x;
    this.pos.y = y;
    if (isPhysicsBody(this.body)) {
      const velocity = this.body.getVelocity();
      this.body.setVelocity(
        isBlockedX ? -velocity.x * this.#bounce : velocity.x,
        isBlockedY ? -velocity.y * this.#bounce : velocity.y,
      );
    }
  }
}
