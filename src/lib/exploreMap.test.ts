import { MAX_LOG, applyPatch as apply, checkMap, checkPatch, type ExploreMap, type ExplorePatch } from './exploreMap';

const ann = { id: 'u-1', name: 'Ann' };
const bob = { id: 'u-2', name: 'Bob' };
const applyPatch = (m: ExploreMap, p: ExplorePatch, me = ann, now = 1000) => apply(m, p, me, now);

const node = (id: string, parent: string | null, label: string) => ({ id, parent, label, links: [] as string[] });
const base: ExploreMap = {
  v: 2,
  names: ['A', 'B'],
  nodes: { ether: node('ether', null, 'Ether'), air: node('air', 'ether', 'Air'), s1: node('s1', 'air', 'Painting') },
};

describe('applyPatch', () => {
  it('adds, changes and deletes topics without touching the others', () => {
    const out = applyPatch(base, {
      nodes: { s1: null, u1: node('u1', 'air', 'Film'), air: { ...base.nodes.air, note: 'hi' } },
    });
    expect(Object.keys(out.nodes).sort()).toEqual(['air', 'ether', 'u1']);
    expect(out.nodes.air.note).toBe('hi');
    expect(out.nodes.ether).toBe(base.nodes.ether);
    expect(base.nodes.s1).toBeDefined(); // input not changed
  });

  it('merges two people editing different topics', () => {
    const one = applyPatch(base, { nodes: { s1: { ...base.nodes.s1, note: 'from A' } } });
    const two = applyPatch(one, { nodes: { air: { ...base.nodes.air, talked: true } } });
    expect(two.nodes.s1.note).toBe('from A');
    expect(two.nodes.air.talked).toBe(true);
  });

  it('updates names only when given', () => {
    expect(applyPatch(base, {}).names).toEqual(['A', 'B']);
    expect(applyPatch(base, { names: ['Mel', 'C'] }).names).toEqual(['Mel', 'C']);
  });
});

describe('checkMap / checkPatch', () => {
  it('accepts a good map and rejects broken ones', () => {
    expect(checkMap(base)).toBeNull();
    expect(checkMap({ ...base, names: ['x'] })).not.toBeNull();
    expect(checkMap({ ...base, nodes: { ...base.nodes, bad: node('nope', 'air', 'x') } })).not.toBeNull();
    expect(checkMap([])).not.toBeNull();
  });

  it('rejects deleting an element and odd ids', () => {
    expect(checkPatch({ nodes: { s1: null } })).toBeNull();
    expect(checkPatch({ nodes: { fire: null } })).not.toBeNull();
    expect(checkPatch({ nodes: { '../x': null } })).not.toBeNull();
  });
});

describe('notes, log and seen', () => {
  const add = (m: ExploreMap, id: string, text: string, me = ann, now = 1000) => applyPatch(m, { notes: { s1: { [id]: { id, text } } } }, me, now);

  it('keeps notes both people add to the same topic, with author and time', () => {
    const out = add(add(base, 'n1', 'from Ann'), 'n2', 'from Bob', bob, 2000);
    expect(out.nodes.s1.notes?.n1).toMatchObject({ text: 'from Ann', by: 'u-1', who: 'Ann', at: 1000 });
    expect(out.nodes.s1.notes?.n2).toMatchObject({ text: 'from Bob', by: 'u-2', who: 'Bob', at: 2000 });
  });

  it('does not let a stale topic save remove notes', () => {
    const out = applyPatch(add(base, 'n1', 'keep me'), { nodes: { s1: { ...base.nodes.s1, label: 'Renamed' } } }, bob);
    expect(out.nodes.s1.label).toBe('Renamed');
    expect(out.nodes.s1.notes?.n1.text).toBe('keep me');
  });

  it('keeps the author when someone else edits, ignores a forged one, and deletes', () => {
    const forged = applyPatch(base, { notes: { s1: { n1: { id: 'n1', text: 'x', by: 'u-2', who: 'Bob', at: 5 } } } });
    expect(forged.nodes.s1.notes?.n1).toMatchObject({ by: 'u-1', at: 1000 });
    const edited = add(forged, 'n1', 'y', bob, 3000);
    expect(edited.nodes.s1.notes?.n1).toMatchObject({ text: 'y', by: 'u-1', at: 1000, edited: 3000 });
    expect(applyPatch(edited, { notes: { s1: { n1: null } } }).nodes.s1.notes).toEqual({});
  });

  it('ignores notes for a topic that is gone', () => {
    expect(applyPatch(base, { notes: { gone: { n1: { id: 'n1', text: 'x' } } } }).nodes.gone).toBeUndefined();
  });

  it('logs new topics, notes and questions, but not edits', () => {
    let m = applyPatch(base, { nodes: { u1: node('u1', 'air', 'Film') } });
    m = applyPatch(m, { nodes: { u1: { ...m.nodes.u1, label: 'Films', qs: ['Why?'] } } }, bob, 2000);
    m = add(add(m, 'n1', 'a', bob, 3000), 'n1', 'b', bob, 4000);
    expect(m.log).toEqual([
      { at: 1000, by: 'u-1', who: 'Ann', kind: 'topic', id: 'u1' },
      { at: 2000, by: 'u-2', who: 'Bob', kind: 'question', id: 'u1', q: 'Why?' },
      { at: 3000, by: 'u-2', who: 'Bob', kind: 'note', id: 's1', note: 'n1' },
    ]);
    for (let i = 0; i < MAX_LOG + 5; i++) m = add(m, `x${i}`, 'x');
    expect(m.log).toHaveLength(MAX_LOG);
  });

  it('remembers what each person has seen, never moving back or past now', () => {
    let m = applyPatch(base, { seen: 500 });
    m = applyPatch(m, { seen: 200 });
    m = applyPatch(m, { seen: 99999 }, bob, 1500);
    expect(m.seen).toEqual({ 'u-1': 500, 'u-2': 1500 });
  });

  it('checks notes', () => {
    expect(checkPatch({ notes: { s1: { n1: { id: 'n1', text: 'x' }, n2: null } } })).toBeNull();
    expect(checkPatch({ notes: { s1: { n1: { id: 'other', text: 'x' } } } })).not.toBeNull();
    expect(checkPatch({ notes: { s1: { n1: { id: 'n1' } } } })).not.toBeNull();
    expect(checkPatch({ seen: 'x' })).not.toBeNull();
  });
});
