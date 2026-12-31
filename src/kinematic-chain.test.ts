import { describe, expect, it } from 'vitest';
import { chainTipTransform, computeChainTransforms, createKinematicChain, setChainAngles } from './kinematic-chain';

describe('kinematic chain', () => {
  it('generalizes an excavator-style boom->stick->bucket chain', () => {
    const chain = createKinematicChain([
      { pivot: [0, 0.6, 0.2], axis: [1, 0, 0], minAngle: -1.6, maxAngle: 1.6 }, // boom
      { pivot: [0, 0, 3.2], axis: [1, 0, 0], minAngle: -2.6, maxAngle: 0.2 }, // stick (offset along boom's local +Z)
      { pivot: [0, 0, 2.1], axis: [1, 0, 0], minAngle: -2, maxAngle: 1.2 }, // bucket
    ]);
    expect(chain.links).toHaveLength(3);
    setChainAngles(chain, [0.55, -1.15, -0.6]);
    const transforms = computeChainTransforms(chain);
    expect(transforms).toHaveLength(3);
    // The stick's world position is offset from the boom's, not left at the
    // chain's root -- each link really is relative to the one before it.
    expect(transforms[1].position).not.toEqual(transforms[0].position);
  });

  it('setChainAngles accepts fewer angles than links and leaves the rest untouched', () => {
    const chain = createKinematicChain([{ angle: 0.1 }, { angle: 0.2 }, { angle: 0.3 }]);
    setChainAngles(chain, [0.9]);
    expect(chain.links[0].angle).toBeCloseTo(0.9, 10);
    expect(chain.links[1].angle).toBeCloseTo(0.2, 10);
    expect(chain.links[2].angle).toBeCloseTo(0.3, 10);
  });

  it('rejects more angles than the chain has links', () => {
    const chain = createKinematicChain([{}, {}]);
    expect(() => setChainAngles(chain, [0.1, 0.2, 0.3])).toThrow(RangeError);
  });

  it('each link clamps to its own angle limits independently', () => {
    const chain = createKinematicChain([
      { minAngle: -0.1, maxAngle: 0.1 },
      { minAngle: -5, maxAngle: 5 },
    ]);
    setChainAngles(chain, [10, 10]);
    expect(chain.links[0].angle).toBeCloseTo(0.1, 10);
    expect(chain.links[1].angle).toBeCloseTo(5, 10);
  });

  it('chainTipTransform returns the last link, matching computeChainTransforms', () => {
    const chain = createKinematicChain([{ pivot: [0, 0, 1] }, { pivot: [0, 0, 1] }]);
    const transforms = computeChainTransforms(chain);
    expect(chainTipTransform(chain)).toEqual(transforms[transforms.length - 1]);
  });

  it('an empty chain returns the root transform unchanged as its tip', () => {
    const chain = createKinematicChain([]);
    expect(computeChainTransforms(chain)).toEqual([]);
    const tip = chainTipTransform(chain);
    expect(tip.position).toEqual([0, 0, 0]);
  });

  it('is deterministic: the same chain and angles produce the same transforms every time', () => {
    const build = () => {
      const chain = createKinematicChain([
        { pivot: [0, 0.5, 0], axis: [1, 0, 0] },
        { pivot: [0, 0, 2], axis: [1, 0, 0] },
      ]);
      setChainAngles(chain, [0.4, -0.9]);
      return computeChainTransforms(chain);
    };
    expect(build()).toEqual(build());
  });
});
