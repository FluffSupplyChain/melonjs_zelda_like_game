import { type BodyDefinition, collision, Rect } from "melonjs";

/**
 * Physics body of an object that blocks the player and the enemies (pots, chests, doors, ...):
 * a static body never moves, and the built-in physics pushes moving bodies back out of it.
 * The box is offset from the top-left of the sprite frame.
 */
export function createBlockingBodyDef(
  width: number,
  height: number,
  offsetX = 0,
  offsetY = 0,
): BodyDefinition {
  return {
    type: "static",
    shapes: [new Rect(offsetX, offsetY, width, height)],
    collisionType: collision.types.WORLD_SHAPE,
    collisionMask: collision.types.PLAYER_OBJECT | collision.types.ENEMY_OBJECT,
  };
}
