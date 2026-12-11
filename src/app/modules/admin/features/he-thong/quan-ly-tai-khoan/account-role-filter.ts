import { Role } from '@core/models/role';

/** Return the ID of the role with the smallest valid ordering. */
export function lowestOrderedRoleId(
    roles: Pick<Role, 'id' | 'ordering'>[]
): number | null {
    const candidates = roles.filter(role => role.ordering != null
        && String(role.ordering).trim() !== ''
        && Number.isFinite(Number(role.ordering)));
    const selected = candidates.reduce<(typeof candidates)[number] | null>((best, role) => {
        if (!best || Number(role.ordering) < Number(best.ordering)
            || (Number(role.ordering) === Number(best.ordering) && role.id < best.id)) return role;
        return best;
    }, null);
    return selected?.id ?? null;
}
