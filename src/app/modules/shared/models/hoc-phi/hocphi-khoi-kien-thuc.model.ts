export type KhoiKienThuc = 'gddc' | 'csn' | 'nganh' | 'tttn' | 'gdtc' | 'tuchon' | 'chuyensau_ks';

export interface KhoiKienThucOption {
    value: KhoiKienThuc;
    label: string;
}

export const NHOM_HOC_PHAN: readonly KhoiKienThucOption[] = [
    { value: 'gddc', label: 'Kiến thức giáo dục đại cương' },
    { value: 'csn', label: 'Kiến thức cơ sở ngành' },
    { value: 'nganh', label: 'Kiến thức ngành' },
    { value: 'tttn', label: 'Thực tập, tốt nghiệp' },
    { value: 'gdtc', label: 'Giáo dục thể chất' },
    { value: 'tuchon', label: 'Học phần tự chọn' },
    { value: 'chuyensau_ks', label: 'Học phần chuyên sâu cấp bằng Kỹ sư' }
];

function normalize(value: unknown): string {
    return String(value ?? '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[_,-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

export function docKhoiKienThuc(value: unknown): KhoiKienThuc | null {
    const key = normalize(value);
    return NHOM_HOC_PHAN.find(option => normalize(option.value) === key || normalize(option.label) === key)?.value || null;
}

export function layTenKhoiKienThuc(value: unknown): string {
    const key = docKhoiKienThuc(value);
    if (!key) {
        const raw = String(value ?? '').trim();
        return raw || 'Chưa phân nhóm';
    }
    return NHOM_HOC_PHAN.find(item => item.value === key)?.label || key;
}
