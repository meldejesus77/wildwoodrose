// Pure helpers for the Explore map (/explore). No database here, so they are easy to test.
//
// The whole map is one JSON object: { v, names: [string, string], nodes: { [id]: node } }.
// The page sends changes topic by topic ("patches"), and the server applies them to the
// stored map. Two people editing different topics at the same time therefore never
// overwrite each other; if both edit the same topic, the later save wins for that topic.

export type ExploreNode = { id: string; parent: string | null; label: string } & Record<string, unknown>;
export type ExploreMap = { v: number; names: [string, string]; nodes: Record<string, ExploreNode> } & Record<string, unknown>;

// A patch: each entry in `nodes` is the topic's new value, or null to delete it.
export type ExplorePatch = { nodes?: Record<string, ExploreNode | null>; names?: [string, string] };

// The seeded map is ~100 KB; leave plenty of room for years of notes.
export const MAX_MAP_BYTES = 4 * 1024 * 1024;

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

function isNode(id: string, n: unknown): n is ExploreNode {
  return (
    isObj(n) &&
    n.id === id &&
    typeof n.label === 'string' &&
    (n.parent === null || typeof n.parent === 'string')
  );
}

function isNames(x: unknown): x is [string, string] {
  return Array.isArray(x) && x.length === 2 && x.every((s) => typeof s === 'string');
}

// Checks a whole map (from an import or a first save). Returns an error message, or null if fine.
export function checkMap(x: unknown): string | null {
  if (!isObj(x)) return 'Expected a map object';
  if (!isNames(x.names)) return 'Expected names: [string, string]';
  if (!isObj(x.nodes)) return 'Expected nodes: {...}';
  for (const [id, n] of Object.entries(x.nodes)) {
    if (!ID.test(id) || !isNode(id, n)) return `Bad topic: ${id.slice(0, 64)}`;
  }
  if (!isNode('ether', x.nodes.ether)) return 'The map needs its Ether topic';
  return null;
}

// Checks a patch. Returns an error message, or null if fine.
export function checkPatch(x: unknown): string | null {
  if (!isObj(x)) return 'Expected a patch object';
  if (x.names !== undefined && !isNames(x.names)) return 'Expected names: [string, string]';
  if (x.nodes !== undefined) {
    if (!isObj(x.nodes)) return 'Expected nodes: {...}';
    for (const [id, n] of Object.entries(x.nodes)) {
      if (!ID.test(id)) return `Bad topic id: ${id.slice(0, 64)}`;
      if (n !== null && !isNode(id, n)) return `Bad topic: ${id}`;
      if (n === null && ['ether', 'air', 'fire', 'water', 'earth'].includes(id)) return 'The five elements cannot be deleted';
    }
  }
  return null;
}

// Applies a (checked) patch to a map and returns a new map. The input is not changed.
export function applyPatch(map: ExploreMap, patch: ExplorePatch): ExploreMap {
  const nodes = { ...map.nodes };
  for (const [id, n] of Object.entries(patch.nodes ?? {})) {
    if (n === null) delete nodes[id];
    else nodes[id] = n;
  }
  return { ...map, names: patch.names ?? map.names, nodes };
}
