import { describe, expect, test } from 'vitest';
import { Context } from '../context';
import { deployCharacter, pokeCharacter, sendAllocateSkillpoint, fundCharacterWithXp } from '../lib';
import type { SimulatorTestbed } from 'signum-smartc-testbed';

// Execution fees are burned to account 0. In these scenarios only the
// character executes in the measured blocks, so the burn delta is exactly its
// activation cost. Budgets are regression guards, measured in SIGNA.
function feeOf(testbed: SimulatorTestbed, action: () => void): number {
    const before = testbed.getAccount(0n)?.balance ?? 0n;
    action();
    const after = testbed.getAccount(0n)?.balance ?? 0n;
    return Number(after - before) / 1e8;
}

describe('activation cost budget', () => {
    test('a no-op owner activation does not rewrite the unchanged public sheet', () => {
        const testbed = deployCharacter();
        pokeCharacter(testbed); // settle anything left over from deploy
        expect(feeOf(testbed, () => pokeCharacter(testbed))).toBeLessThanOrEqual(0.32);
    });

    test('a combat-profile republish (skill point allocation) stays within budget', () => {
        const testbed = deployCharacter();
        fundCharacterWithXp(testbed, { quantity: Context.LevelXpBase }); // level 2 → 1 skill point
        expect(feeOf(testbed, () => sendAllocateSkillpoint(testbed, Context.Attrs.Strength))).toBeLessThanOrEqual(1.40);
    });
});
