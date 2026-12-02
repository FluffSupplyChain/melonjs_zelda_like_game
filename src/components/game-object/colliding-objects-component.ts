import type { GameObject } from "../../common/types";
import { BaseGameObjectComponent } from "./base-game-object-component";

// game objects this object ran into during the current frame
export class CollidingObjectsComponent extends BaseGameObjectComponent {
  #objects: GameObject[];

  constructor(gameObject: GameObject) {
    super(gameObject);
    this.#objects = [];
  }

  get objects(): GameObject[] {
    return this.#objects;
  }

  public add(gameObject: GameObject): void {
    this.#objects.push(gameObject);
  }

  public reset(): void {
    this.#objects = [];
  }
}
