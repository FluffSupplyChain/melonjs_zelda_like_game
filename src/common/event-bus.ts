import { CozyEvent } from "cozyevent";
import type { Chest } from "../game-objects/objects/chest";

export const CUSTOM_EVENTS = {
  OPENED_CHEST: "OPENED_CHEST",
} as const;

// the payload each custom event carries
type CustomEvents = {
  [CUSTOM_EVENTS.OPENED_CHEST]: Chest;
};

/**
 * Game-wide bus for the game's own events: melonJS's `event` bus is typed against
 * the engine's events only. `on` returns the function that unsubscribes the listener.
 */
export const EVENT_BUS = new CozyEvent<CustomEvents>();
