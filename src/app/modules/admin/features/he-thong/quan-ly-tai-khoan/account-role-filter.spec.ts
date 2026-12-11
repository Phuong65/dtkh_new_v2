import { lowestOrderedRoleId } from './account-role-filter';

describe('lowestOrderedRoleId', () => {
    it('returns the role ID whose ordering is smallest', () => {
        expect(lowestOrderedRoleId([
            { id: 64, ordering: 50 },
            { id: 155, ordering: '5' },
            { id: 21, ordering: 10 },
            { id: 9, ordering: 1 }
        ])).toBe(9);
    });

    it('does not depend on input order', () => {
        expect(lowestOrderedRoleId([
            { id: 21, ordering: 10 },
            { id: 9, ordering: 1 },
            { id: 155, ordering: 5 }
        ])).toBe(9);
    });

    it('uses the smaller ID to break equal-order ties', () => {
        expect(lowestOrderedRoleId([{ id: 20, ordering: 1 }, { id: 9, ordering: 1 }])).toBe(9);
    });

    it('returns null when no valid ordering exists', () => {
        expect(lowestOrderedRoleId([{ id: 64 }, { id: 155, ordering: 'invalid' }])).toBeNull();
        expect(lowestOrderedRoleId([])).toBeNull();
    });
});
