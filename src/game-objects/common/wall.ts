import { collision, Rect, Renderable } from "melonjs";

// thick enough that nothing moving at the game's speeds steps through it in a single frame
const WALL_THICKNESS = 32;

/**
 * An invisible, static physics body that blocks the enemies. The built-in physics pushes them
 * back out, and a body with a bounce (see CharacterGameObject.setBounce) rebounds off it.
 */
export class Wall extends Renderable {
  constructor(x: number, y: number, width: number, height: number) {
    super(x, y, width, height);
    this.anchorPoint.set(0, 0);
    this.bodyDef = {
      type: "static",
      shapes: [new Rect(0, 0, width, height)],
      collisionType: collision.types.WORLD_SHAPE,
      // only the enemies are kept inside the room, the player is not
      collisionMask: collision.types.ENEMY_OBJECT,
    };
  }
}

/**
 * Four walls lining the outside of a room of the given size, starting at the top-left corner.
 */
export function createRoomWalls(width: number, height: number): Wall[] {
  return [
    // top and bottom, overlapping the corners
    new Wall(-WALL_THICKNESS, -WALL_THICKNESS, width + WALL_THICKNESS * 2, WALL_THICKNESS),
    new Wall(-WALL_THICKNESS, height, width + WALL_THICKNESS * 2, WALL_THICKNESS),
    // left and right
    new Wall(-WALL_THICKNESS, 0, WALL_THICKNESS, height),
    new Wall(width, 0, WALL_THICKNESS, height),
  ];
}
