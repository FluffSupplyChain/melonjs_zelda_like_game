import type { Chest } from "../game-objects/objects/chest";

export const CUSTOM_EVENTS = {
  OPENED_CHEST: "OPENED_CHEST",
} as const;

// the payload each custom event carries
type CustomEventArgs = {
  [CUSTOM_EVENTS.OPENED_CHEST]: [chest: Chest];
};

type CustomEvent = keyof CustomEventArgs;
type Listener<E extends CustomEvent> = (...args: CustomEventArgs[E]) => void;

/**
 * Game-wide bus for the game's own events. melonJS's `event` bus is typed against
 * the engine's events only (and does not export its emitter class), so game events
 * get this small typed emitter instead.
 */
class EventBus {
  #listeners = new Map<CustomEvent, Set<Listener<CustomEvent>>>();

  /** Subscribes `listener` to `name`, and returns the function that unsubscribes it. */
  public on<E extends CustomEvent>(name: E, listener: Listener<E>): () => void {
    let listeners = this.#listeners.get(name);
    if (listeners === undefined) {
      listeners = new Set();
      this.#listeners.set(name, listeners);
    }
    listeners.add(listener as Listener<CustomEvent>);
    return () => this.off(name, listener);
  }

  public off<E extends CustomEvent>(name: E, listener: Listener<E>): void {
    this.#listeners.get(name)?.delete(listener as Listener<CustomEvent>);
  }

  public emit<E extends CustomEvent>(name: E, ...args: CustomEventArgs[E]): void {
    // a Set stays safe to iterate while a listener unsubscribes during the dispatch
    for (const listener of this.#listeners.get(name) ?? []) {
      (listener as Listener<E>)(...args);
    }
  }
}

export const EVENT_BUS = new EventBus();
