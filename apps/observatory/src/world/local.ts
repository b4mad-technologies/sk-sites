import { connect } from '@spellkave/world-client';
import { createWorldConnection, type WorldTarget } from './connection';
import type { World } from './model';

/** Compatibility for the existing viewer; all transport work belongs to the controller. */
export function watch(
  target: WorldTarget,
  receive: (snapshot: World | null) => void,
  open = connect,
) {
  const controller = createWorldConnection(target, { open });
  let started = false;
  const unsubscribe = controller.subscribe((state) => {
    if (state.status === 'ready') receive(state.frame.world);
    else if (state.status === 'unavailable' || state.status === 'disconnected') {
      // Initial disconnected state is delivered before connect, without clearing the caller.
      if (started) receive(null);
    }
  });
  started = true;
  controller.connect();
  return () => {
    unsubscribe();
    controller.stop();
  };
}
