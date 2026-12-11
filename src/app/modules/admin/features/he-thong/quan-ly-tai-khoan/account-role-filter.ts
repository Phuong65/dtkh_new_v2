import { Role } from '@core/models/role';

/** Choose from the current account's roles, not the entire role catalogue. */
export function lowestOrderedAccountRole(
    roles: Pick<Role, 'id' | 'ordering'>[],
    assignedIds: readonly (number | string)[]
): number | null {
    const assigned = new Set(assignedIds.map(String));
    const candidates = roles.filter(role => assigned.has(String(role.id))
        && role.ordering != null && String(role.ordering).trim() !== ''
        && Number.isFinite(Number(role.ordering)));
    const selected = candidates.reduce<(typeof candidates)[number] | null>((best, role) => {
        if (!best || Number(role.ordering) < Number(best.ordering)
            || (Number(role.ordering) === Number(best.ordering) && role.id < best.id)) return role;
        return best;
    }, null);
    return selected?.id ?? null;
}
