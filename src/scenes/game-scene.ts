import { type Application, Stage, Text } from "melonjs";
import { ASSET_KEYS } from "../common/assets";
import { Player } from "../game-objects/player/player";
import { KeyboardComponent } from "../components/input/keyboard-component";
import { Spider } from "../game-objects/enemies/spider";
import { Wisp } from "../game-objects/enemies/wisp";
import { DIRECTION } from "../common/common";
import { PLAYER_START_MAX_HEALTH } from "../common/config";
import { createRoomWalls } from "../game-objects/common/wall";

export class GameScene extends Stage {
  #controls!: KeyboardComponent;
  #player!: Player;
  #spider!: Spider;
  #wisp!: Wisp;

  // runs every time the scene is entered
  override onResetEvent(app: Application): void {
    this.#controls = new KeyboardComponent();
    const center = { x: app.viewport.width / 2, y: app.viewport.height / 2 };

    app.world.addChild(
      new Text(center.x, center.y, {
        font: ASSET_KEYS.FONT_PRESS_START_2P,
        size: 16,
        fillStyle: "#ffffff",
        textAlign: "center",
        textBaseline: "middle",
        text: "Game Scene",
      }),
      1,
    );

    this.#player = new Player({
      position: center,
      controls: this.#controls,
      maxLife: PLAYER_START_MAX_HEALTH,
      currentLife: PLAYER_START_MAX_HEALTH,
    });
    // adding it to the world also creates its physics body
    app.world.addChild(this.#player, 2);

    // the world updates the enemies every frame, so no update() call is needed here
    this.#spider = new Spider({
      position: { x: center.x, y: center.y + 50 },
    });
    app.world.addChild(this.#spider, 2);

    this.#wisp = new Wisp({
      position: { x: center.x, y: center.y - 50 },
    });
    app.world.addChild(this.#wisp, 2);

    this.#registerColliders(app);
  }

  #registerColliders(app: Application): void {
    // register collisions between enemies and current "room": walls just outside the viewport
    for (const wall of createRoomWalls(app.viewport.width, app.viewport.height)) {
      app.world.addChild(wall);
    }

    // register collisions between player and enemies: enemies only touch the player,
    // so anything the player overlaps is an enemy
    this.#player.setOverlapCallback((enemy) => {
      this.#player.hit(DIRECTION.DOWN, 1);
      enemy.hit(this.#player.direction, 1);
    });
  }
}
