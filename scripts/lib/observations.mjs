// The public file is deliberately smaller than any game response. Extend both
// the vocabulary and its checks when the world gains new rules.
function requireReading(condition) {
  if (!condition) throw Error('Missing or inconsistent First Life observation');
}

export function validateHistory(frames) {
  requireReading(Array.isArray(frames) && frames.length > 0);
  let previous;
  for (const frame of frames) {
    requireReading(frame && Object.keys(frame).sort().join() === 'actors,date,energy,event,places');
    const { date, event, actors, places, energy } = frame;
    requireReading(typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
      && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date)
      && (!previous || previous.date <= date));
    if (event === 'empty') {
      requireReading(!previous && actors === 0 && places === 0 && energy === null);
    } else {
      requireReading(Number.isSafeInteger(actors) && actors >= 1 && Number.isSafeInteger(places) && places >= 1);
      if (event === 'survey') {
        requireReading(previous?.actors > 0 && (energy === 0 || energy === 1));
        previous = frame;
        continue;
      }
      if (event !== 'arrival') requireReading(actors === previous?.actors && places === previous?.places);
      if (event === 'arrival') requireReading(previous?.event === 'empty' && energy === 0);
      else if (event === 'fed') requireReading(previous?.energy === 0 && energy === 1);
      else requireReading(event === 'refused' && previous?.energy === 1 && energy === 1);
    }
    previous = frame;
  }
  return frames;
}

function inventory(result, kind, expected) {
  const d = result?.details;
  const coverage = d?.read_coverage;
  requireReading(result?.ok === true && d?.kind === kind && d.source === 'workspace+live'
    && Array.isArray(coverage?.readable_kinds) && coverage.readable_kinds.includes(kind)
    && Array.isArray(coverage.unavailable_kinds) && coverage.unavailable_kinds.length === 0
    && Array.isArray(d.items) && coverage.row_counts?.[kind] === d.items.length
    && d.items.every(item => typeof item.id === 'string' && item.id.length)
    && new Set(d.items.map(item => item.id)).size === d.items.length
    && (!d.items.length || d.items.some(item => item.id === expected)));
  return d.items.length;
}

function reserve(result) {
  const energy = result?.details?.items?.filter(item => item.state_id === 'first_cell/energy');
  requireReading(result?.ok === true && energy?.length === 1 && [0, 1].includes(energy[0].value_int));
  return energy[0].value_int;
}

// One batch per observation. Never copy identifiers, labels, diagnostics or
// free text into the output, including on failure.
export function observe(history, date, results) {
  let frame;
  if (results[0]?.details?.kind === 'place_nodes') {
    const places = inventory(results[0], 'place_nodes', 'first_cell/pool_graph/pool');
    const actors = inventory(results[1], 'actors', 'first_cell/cell');
    requireReading(results.length === (actors ? 3 : 2));
    frame = { date, event: history.at(-1)?.actors ? 'survey' : actors ? 'arrival' : 'empty', actors, places, energy: actors ? reserve(results[2]) : null };
  } else {
    const [orientation, action, read] = results;
    const view = orientation?.details?.view;
    const receipt = action?.details?.receipt;
    const meal = receipt?.manipulate;
    requireReading(results.length === 3 && orientation?.ok === true && view?.selfSummary?.place_node_id === 'first_cell/pool_graph/pool'
      && receipt?.status === 'dispatched'
      && meal?.action_id === 'first_cell/feed' && typeof meal.actor_id === 'string'
      && view.selfSummary.actor_id === meal.actor_id && /^entity:[0-9]+$/.test(view.selfTargetRef)
      && meal.target_id === view.selfTargetRef);
    const success = action.ok === true && receipt.outcome === 'accepted' && meal.status === 'success';
    requireReading(success || (action.ok === false && receipt.outcome === 'rejected'
      && meal.status === 'rejected' && meal.failure_kind === 'predicate_rejected'));
    const previous = history.at(-1);
    frame = { date, event: success ? 'fed' : 'refused', actors: previous?.actors,
      places: previous?.places, energy: reserve(read) };
  }
  return validateHistory([...history, frame]);
}
