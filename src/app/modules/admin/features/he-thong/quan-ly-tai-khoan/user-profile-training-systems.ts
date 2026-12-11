import { HeDt } from '@modules/shared/models/he-dt';

export function normalizeProfileTrainingIds(value: unknown): number[] {
    if (value == null) return [];
    if (!Array.isArray(value) || value.some(id => typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0)) {
        throw new Error('user-profile.he_dt phải là mảng ID số nguyên dương.');
    }
    return [...new Set<number>(value)].sort((a, b) => a - b);
}

export function profileTrainingLabel(value: unknown, systems: readonly HeDt[]): string {
    let ids: number[];
    try { ids = normalizeProfileTrainingIds(value); }
    catch { return 'Dữ liệu hệ đào tạo không hợp lệ'; }
    if (!ids.length) return 'Chưa phân hệ';
    const names = new Map(systems.map(item => [Number(item.id), item.title]));
    return ids.map(id => names.get(id) || `Hệ #${id}`).join(', ');
}

export function validateProfileTrainingIds(ids: unknown, systems: readonly HeDt[]): number[] {
    const normalized = normalizeProfileTrainingIds(ids);
    const allowed = new Set(systems.map(item => Number(item.id)));
    if (normalized.some(id => !allowed.has(id))) {
        throw new Error('user-profile.he_dt chứa ID không còn trong danh mục hệ đào tạo.');
    }
    return normalized;
}
