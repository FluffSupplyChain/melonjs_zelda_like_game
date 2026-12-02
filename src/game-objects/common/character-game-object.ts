import { type BodyDefinition, collision, Container, Rect, type Renderable, Sprite } from "melonjs";
import type { Direction, Position } from "../../common/types";
import { isPhysicsBody } from "../../common/utils";
import { getTextureAtlas } from "../../common/textures";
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
  // the body's own collision mask, restored when the body is enabled again
  readonly #collisionMask: number;
  // description of the physics body, built from it when the character is added to the world
  readonly #bodyDefinition: BodyDefinition;
  // velocity requested before the physics body exists, applied once the character is in the world
  #pendingVelocity: Position | undefined;
  // called every frame this character overlaps another character
  #overlapCallback: ((other: CharacterGameObject) => void) | undefined;
  // called every frame this character runs into an object that blocks it
  #collideCallback: ((other: Renderable) => void) | undefined;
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
    // every frame of the atlas, plus one animation per Aseprite tag
    super(x, y, getTextureAtlas(assetKey).getAnimationSettings());
    this.#bodyShapes = [new Rect(0, 0, this.width, this.height)];

    // physics body covering the sprite frame; built when the character is added to the world.
    // the player and the enemies detect each other (see onCollision), enemies ignore each other
    const collisionType = isPlayer ? collision.types.PLAYER_OBJECT : collision.types.ENEMY_OBJECT;
    this.#collisionMask = collision.types.ALL_OBJECT & ~collisionType;
    this.#bodyDefinition = {
      type: "dynamic",
      shapes: this.#bodyShapes,
      collisionType,
      collisionMask: this.#collisionMask,
    };
    this.bodyDef = this.#bodyDefinition;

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

  // takes the character out of play: a defeated enemy leaves the world (kept alive, so a room
  // can add it back), which stops its updates, its drawing and its physics body. The player
  // stays in the world, holding the last frame of its death animation
  public disableObject(): void {
    // disable body on game object so we stop triggering the collision
    this.disableBody();

    if (!this._isPlayer && this.ancestor instanceof Container) {
      // deferred by the world until the end of the frame
      this.ancestor.removeChild(this, true);
    }
  }

  // sets what happens while this character overlaps another one
  public setOverlapCallback(callback: (other: CharacterGameObject) => void): this {
    this.#overlapCallback = callback;
    return this;
  }

  // sets what happens when this character runs into an object that blocks it (pot, chest, ...)
  public setCollideCallback(callback: (other: Renderable) => void): this {
    this.#collideCallback = callback;
    return this;
  }

  // legacy collision callback, called by the built-in physics while this body overlaps another
  // (twice a frame for two moving bodies). Characters only overlap: returning false skips the
  // push-out, so they pass through each other. Anything else still blocks them
  override onCollision(response: { overlap: number }, other: Renderable): boolean {
    if (!(other instanceof CharacterGameObject)) {
      // bodies that only touch along an edge also collide, with nothing to push out:
      // only report the objects this character actually runs into
      if (response.overlap > 0) {
        this.#collideCallback?.(other);
      }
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

  // how much of the velocity is kept, reversed, when hitting a wall (0 stops, 1 fully rebounds)
  public setBounce(value: number): this {
    if (isPhysicsBody(this.body)) {
      this.body.setBounce?.(value);
    } else {
      // the body is only built once the character is added to the world
      this.#bodyDefinition.restitution = value;
    }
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

  // called by the world every frame while the character is in it, right after the physics step
  override update(dt: number): boolean {
    this._stateMachine.update();

    // advances the animation; returns true when the sprite needs redrawing
    return super.update(dt);
  }
}
