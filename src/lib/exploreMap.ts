// Pure helpers for the Explore map (/explore). No database here, so they are easy to test.
//
// The whole map is one JSON object: { v, names: [string, string], nodes: { [id]: node } }.
// The page sends changes topic by topic ("patches"), and the server applies them to the
// stored map. Two people editing different topics at the same time therefore never
// overwrite each other; if both edit the same topic, the later save wins for that topic.
//
// Notes live on their topic as `notes: { [noteId]: note }` but are saved one by one through
// `patch.notes`, so two people can add notes to the same topic at once. The server, not the
// page, records who added a note and when. It also keeps a short `log` of additions and, per
// account, how far each person has `seen`; the page builds its "What's new" list from those.

export type ExploreNote = { id: string; text: string; title?: string; by?: string; who?: string; at?: number; edited?: number };
export type ExploreNode = { id: string; parent: string | null; label: string; notes?: Record<string, ExploreNote> } & Record<string, unknown>;
export type ExploreLogEntry = { at: number; by: string; who: string; kind: 'topic' | 'note' | 'question'; id: string; note?: string; q?: string };
// Who is saving: the account id, and a name to show.
export type ExplorePerson = { id: string; name: string };
export type ExploreMap = {
  v: number;
  names: [string, string];
  nodes: Record<string, ExploreNode>;
  log?: ExploreLogEntry[];
  seen?: Record<string, number>;
} & Record<string, unknown>;

// A patch: each entry in `nodes` is the topic's new value, or null to delete it.
// `notes` is the same per note, by topic. `seen` is the time of the newest log entry this person has seen.
export type ExplorePatch = {
  nodes?: Record<string, ExploreNode | null>;
  names?: [string, string];
  notes?: Record<string, Record<string, ExploreNote | null>>;
  seen?: number;
};

// The seeded map is ~100 KB; leave plenty of room for years of notes.
export const MAX_MAP_BYTES = 4 * 1024 * 1024;
export const MAX_LOG = 300;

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
  if (x.seen !== undefined && !Number.isFinite(x.seen)) return 'Expected seen: number';
  if (x.notes !== undefined) {
    if (!isObj(x.notes)) return 'Expected notes: {...}';
    for (const [topic, notes] of Object.entries(x.notes)) {
      if (!ID.test(topic) || !isObj(notes)) return `Bad notes for topic: ${topic.slice(0, 64)}`;
      for (const [id, n] of Object.entries(notes)) {
        const ok = n === null || (isObj(n) && n.id === id && typeof n.text === 'string' && (n.title === undefined || typeof n.title === 'string'));
        if (!ID.test(id) || !ok) return `Bad note: ${id.slice(0, 64)}`;
      }
    }
  }
  return null;
}

const own = <T>(o: Record<string, T> | undefined, k: string): T | undefined =>
  o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
const questions = (n: ExploreNode | undefined) => (Array.isArray(n?.qs) ? (n.qs as unknown[]).filter((q): q is string => typeof q === 'string') : []);

// Applies a (checked) patch to a map and returns a new map. The input is not changed.
export function applyPatch(map: ExploreMap, patch: ExplorePatch, me: ExplorePerson, now: number): ExploreMap {
  const nodes = { ...map.nodes };
  const log = [...(map.log ?? [])];
  const add = (entry: Pick<ExploreLogEntry, 'kind' | 'id' | 'note' | 'q'>) => log.push({ at: now, by: me.id, who: me.name, ...entry });
  for (const [id, n] of Object.entries(patch.nodes ?? {})) {
    if (n === null) {
      delete nodes[id];
      continue;
    }
    const old = own(map.nodes, id);
    // A saved topic's notes only change through patch.notes, so a stale page can't undo them.
    nodes[id] = old ? { ...n, notes: old.notes } : n;
    if (!old) add({ kind: 'topic', id });
    const before = questions(old);
    for (const q of questions(n)) if (!before.includes(q)) add({ kind: 'question', id, q });
  }
  for (const [topic, changes] of Object.entries(patch.notes ?? {})) {
    const t = own(nodes, topic);
    if (!t) continue; // the topic was deleted meanwhile
    const saved = own(map.nodes, topic)?.notes;
    const notes = { ...t.notes };
    for (const [id, n] of Object.entries(changes)) {
      if (n === null) {
        delete notes[id];
        continue;
      }
      const old = own(saved, id);
      const { text, title } = n;
      if (old) notes[id] = { ...old, text, title, edited: now };
      else {
        notes[id] = { id, text, title, by: me.id, who: me.name, at: now };
        add({ kind: 'note', id: topic, note: id });
      }
    }
    nodes[topic] = { ...t, notes };
  }
  const seen = { ...map.seen };
  if (patch.seen !== undefined) seen[me.id] = Math.max(own(seen, me.id) ?? 0, Math.min(patch.seen, now));
  return { ...map, names: patch.names ?? map.names, nodes, log: log.slice(-MAX_LOG), seen };
}
