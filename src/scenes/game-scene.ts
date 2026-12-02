import { type Application, type Renderable, Stage, Text } from "melonjs";
import { ASSET_KEYS } from "../common/assets";
import { Player } from "../game-objects/player/player";
import { KeyboardComponent } from "../components/input/keyboard-component";
import { Spider } from "../game-objects/enemies/spider";
import { Wisp } from "../game-objects/enemies/wisp";
import { DIRECTION } from "../common/common";
import { PLAYER_START_MAX_HEALTH } from "../common/config";
import { createRoomWalls } from "../game-objects/common/wall";
import { Pot } from "../game-objects/objects/pot";
import { Chest } from "../game-objects/objects/chest";
import { CUSTOM_EVENTS, EVENT_BUS } from "../common/event-bus";

export class GameScene extends Stage {
  #controls!: KeyboardComponent;
  #player!: Player;
  #spider!: Spider;
  #wisp!: Wisp;
  #blockingObjects!: Renderable[];
  // unsubscribes the scene from the game events it listens to
  #unsubscribeCustomEvents: (() => void)[] = [];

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

    // objects that block the player and the enemies (doors, pots, chests, etc.)
    this.#blockingObjects = [
      new Pot({
        position: { x: center.x + 90, y: center.y },
      }),
      new Chest({
        position: { x: center.x - 90, y: center.y },
        requiresBossKey: false,
      }),
      new Chest({
        position: { x: center.x - 90, y: center.y - 80 },
        requiresBossKey: true,
      }),
    ];
    for (const blockingObject of this.#blockingObjects) {
      app.world.addChild(blockingObject, 2);
    }

    this.#registerColliders(app);
    this.#registerCustomEvents();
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

    // register collisions between the player / enemies and blocking game objects (doors, pots,
    // chests, etc.): their static bodies collide with both (see createBlockingBodyDef), and the
    // built-in physics pushes the characters back out of them
    this.#player.setCollideCallback((gameObject) => {
      // add game object to players collision list
      this.#player.collidedWithGameObject(gameObject);
    });
  }

  // runs when leaving the scene for another state
  override onDestroyEvent(): void {
    for (const unsubscribe of this.#unsubscribeCustomEvents) {
      unsubscribe();
    }
    this.#unsubscribeCustomEvents = [];
  }

  #registerCustomEvents(): void {
    this.#unsubscribeCustomEvents.push(
      EVENT_BUS.on(CUSTOM_EVENTS.OPENED_CHEST, (chest) => this.#handleOpenChest(chest)),
    );
  }

  #handleOpenChest(_chest: Chest): void {
    console.log("chest opened");

    // TODO
  }
}
