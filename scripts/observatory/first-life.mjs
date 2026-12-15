// The CLI's strict default scenario. No arbitrary fields are passed through.
export function validateFirstLife(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object'
    || Object.keys(value).sort().join() !== 'actors,energy,observedAt,places,schema'
    || value.schema !== 1
    || !Number.isSafeInteger(value.actors) || value.actors < 1
    || !Number.isSafeInteger(value.places) || value.places < 1
    || (value.energy !== 0 && value.energy !== 1)
    || typeof value.observedAt !== 'string') throw Error('Invalid observation');
  return { schema: 1, observedAt: value.observedAt, actors: value.actors, places: value.places, energy: value.energy };
}
