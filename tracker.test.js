'use strict';

const { checkMilestones, MILESTONES, generateUUID } = require('./tracker');

// ── checkMilestones ───────────────────────────────────────────────────────────

describe('checkMilestones', () => {
  test('MILESTONES constant contains the four required thresholds', () => {
    expect(MILESTONES).toEqual([25, 50, 75, 100]);
  });

  test('fires the 25% milestone when the video is exactly at the quarter mark', () => {
    const firedMap = {};
    const result = checkMilestones(15, 60, firedMap); // 25 % of 60 s = 15 s
    expect(result).toContain(25);
    expect(firedMap[25]).toBe(true);
  });

  test('does not fire any milestone before the first threshold is reached', () => {
    const firedMap = {};
    const result = checkMilestones(10, 60, firedMap); // ≈16.7 %
    expect(result).toHaveLength(0);
  });

  test('fires multiple milestones when the position jumps past several thresholds', () => {
    const firedMap = {};
    const result = checkMilestones(45, 60, firedMap); // 75 %
    expect(result).toEqual(expect.arrayContaining([25, 50, 75]));
    expect(result).not.toContain(100);
  });

  test('fires the 100% milestone when currentTime equals duration', () => {
    const firedMap = {};
    const result = checkMilestones(60, 60, firedMap);
    expect(result).toContain(100);
  });

  test('does not re-fire milestones already present in firedMap', () => {
    const firedMap = { 25: true, 50: true };
    const result = checkMilestones(45, 60, firedMap); // 75 %
    expect(result).not.toContain(25);
    expect(result).not.toContain(50);
    expect(result).toContain(75);
  });

  test('updates firedMap so a second call at the same position fires nothing', () => {
    const firedMap = {};
    checkMilestones(15, 60, firedMap); // fires 25 %
    const second = checkMilestones(15, 60, firedMap);
    expect(second).toHaveLength(0);
  });

  test('returns an empty array when duration is 0', () => {
    expect(checkMilestones(5, 0, {})).toEqual([]);
  });

  test('returns an empty array when duration is NaN', () => {
    expect(checkMilestones(5, NaN, {})).toEqual([]);
  });

  test('returns an empty array when duration is Infinity', () => {
    expect(checkMilestones(5, Infinity, {})).toEqual([]);
  });

  test('fires 50% and 75% but not 25% when 25% is already fired', () => {
    const firedMap = { 25: true };
    const result = checkMilestones(45, 60, firedMap);
    expect(result).toEqual(expect.arrayContaining([50, 75]));
    expect(result).not.toContain(25);
  });

  test('fires all four milestones when the video is at 100%', () => {
    const firedMap = {};
    const result = checkMilestones(60, 60, firedMap);
    expect(result).toEqual(expect.arrayContaining([25, 50, 75, 100]));
  });
});

// ── generateUUID ──────────────────────────────────────────────────────────────

describe('generateUUID', () => {
  test('returns a string matching the UUID v4 format', () => {
    const uuid = generateUUID();
    expect(uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
    );
  });

  test('generates unique values across repeated calls', () => {
    const ids = new Set(Array.from({ length: 200 }, generateUUID));
    expect(ids.size).toBe(200);
  });
});
