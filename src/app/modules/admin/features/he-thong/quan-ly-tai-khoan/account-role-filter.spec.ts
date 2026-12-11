import { lowestOrderedAccountRole } from './account-role-filter';

describe('lowestOrderedAccountRole', () => {
    const roles = [
        { id: 64, ordering: 50 },
        { id: 155, ordering: '5' },
        { id: 21, ordering: 10 },
        { id: 9, ordering: 1 }
    ];

    it('uses the smallest ordering among assigned roles, regardless of array order', () => {
        expect(lowestOrderedAccountRole(roles, ['64', '155', '21'])).toBe(155);
        expect(lowestOrderedAccountRole(roles, [21, 64, 155])).toBe(155);
    });

    it('never chooses a lower ordered role from another account', () => {
        expect(lowestOrderedAccountRole(roles, [64, 21])).toBe(21);
    });

    it('does not guess an exclusion if ordering is missing or invalid', () => {
        expect(lowestOrderedAccountRole([{ id: 64 }, { id: 155, ordering: 'invalid' }], [64, 155])).toBeNull();
        expect(lowestOrderedAccountRole(roles, [])).toBeNull();
    });
});
