import { useRef } from "react";
import { NativeSyntheticEvent, NativeScrollEvent } from "react-native";

export type TabBarAction = "show" | "hide" | "activity";

type Listener = (action: TabBarAction) => void;
const listeners = new Set<Listener>();

export function emitTabBarAction(action: TabBarAction): void {
  listeners.forEach((cb) => cb(action));
}

export function subscribeTabBarAction(cb: Listener): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/**
 * React hook returning an onScroll handler that hides the floating bottom bar
 * while scrolling down and restores it when scrolling up.
 */
export function useFloatingTabBarScroll() {
  const lastY = useRef(0);

  return (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = event.nativeEvent.contentOffset.y;
    if (y > lastY.current + 3 && y > 6) {
      emitTabBarAction("hide");
    } else if (y < lastY.current - 5 || y <= 4) {
      emitTabBarAction("show");
    }
    lastY.current = y;
  };
}
