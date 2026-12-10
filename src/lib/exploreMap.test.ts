import { applyPatch, checkMap, checkPatch, type ExploreMap } from './exploreMap';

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
