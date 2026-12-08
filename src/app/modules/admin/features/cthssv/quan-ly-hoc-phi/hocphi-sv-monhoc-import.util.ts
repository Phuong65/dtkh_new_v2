import * as XLSX from 'xlsx';
import { ElngUserProfile } from '@shared/models/elng-user-profile';
import { HocPhiSvMonhoc } from '@shared/models/hoc-phi/hocphi-sv-monhoc.model';

export interface HocPhiSvMonhocImportRow extends HocPhiSvMonhoc {
    sheet_name: string;
    so_dong: number;
    ho_ten: string;
    hop_le: boolean;
    student_found: boolean;
    danh_sach_loi: string[];
    da_luu?: boolean;
}

export interface HocPhiSvMonhocExcelResult {
    sheetNames: string[];
    rows: HocPhiSvMonhocImportRow[];
}

export interface HocPhiSvMonhocExcelOptions {
    ctdt_id: number;
}

const HEADER_ALIASES: Record<string, string[]> = {
    masv: ['masv', 'mãsinhviên', 'mãsinhvien', 'studentcode', 'student_code'],
    ho_dem: ['họđệm', 'hodem', 'họvàtên', 'hovaten', 'fullname', 'full_name'],
    ten: ['tên', 'ten'],
    ma_hp: ['mãhọcphần', 'mahocphan', 'mãhp', 'mahp', 'subjectcode', 'subject_code'],
    ten_hp: ['tênhọcphần', 'tenhocphan', 'tênmôn', 'tenmon', 'subjectname', 'subject_name'],
    ten_lop_hp: ['lớphọcphần', 'lophocphan', 'tênlớphọcphần', 'tenlophocphan', 'classname', 'class_name']
};

const HEADER_LABELS: Record<string, string> = {
    masv: 'Mã SV',
    ma_hp: 'Mã học phần',
    ten_hp: 'Tên học phần',
    ten_lop_hp: 'Lớp học phần'
};

function normalize(value: unknown): string {
    return String(value ?? '')
        .trim()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[\s_\-./()]+/g, '');
}

function text(value: unknown): string {
    return String(value ?? '').trim();
}

function isSafeCode(value: string): boolean {
    return !!value && !/[,:;\r\n]/.test(value);
}

function toSafeExportCell(value: string): string {
    return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

function findColumn(headers: unknown[], field: keyof typeof HEADER_ALIASES): number {
    const aliases = HEADER_ALIASES[field].map(normalize);
    return headers.findIndex(header => aliases.includes(normalize(header)));
}

function headerIndexes(headers: unknown[]): Record<string, number> {
    return Object.keys(HEADER_ALIASES).reduce((result, field) => ({
        ...result,
        [field]: findColumn(headers, field as keyof typeof HEADER_ALIASES)
    }), {} as Record<string, number>);
}

function readName(row: unknown[], indexes: Record<string, number>): string {
    const fullName = text(indexes['ho_dem'] >= 0 ? row[indexes['ho_dem']] : '');
    const firstName = text(indexes['ten'] >= 0 ? row[indexes['ten']] : '');
    return [fullName, firstName].filter(Boolean).join(' ');
}

function getCell(row: unknown[], index: number): string {
    return index >= 0 ? text(row[index]) : '';
}

export function docDanhSachSvMonhocExcel(
    workbook: XLSX.WorkBook,
    options: HocPhiSvMonhocExcelOptions
): HocPhiSvMonhocExcelResult {
    const rows: HocPhiSvMonhocImportRow[] = [];
    const duplicateKeys = new Set<string>();

    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];
        const values = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', raw: false });
        if (!values.length) { return; }

        const indexes = headerIndexes(values[0]);
        const requiredFields: Array<keyof typeof HEADER_ALIASES> = ['masv', 'ma_hp', 'ten_hp', 'ten_lop_hp'];
        const missingHeaders = requiredFields.filter(field => indexes[field] < 0);
        values.slice(1).forEach((value, index) => {
            const row = Array.isArray(value) ? value : [];
            const masv = getCell(row, indexes['masv']);
            const maHp = getCell(row, indexes['ma_hp']);
            const tenHp = getCell(row, indexes['ten_hp']);
            const tenLopHp = getCell(row, indexes['ten_lop_hp']);
            const errors = [
                ...missingHeaders.map(field => `Thiếu cột ${HEADER_LABELS[field] || field}`),
                ...(!masv ? ['Thiếu mã sinh viên'] : []),
                ...(masv && !isSafeCode(masv) ? ['Mã sinh viên chứa ký tự phân cách không hợp lệ'] : []),
                ...(!maHp ? ['Thiếu mã học phần'] : []),
                ...(maHp && !isSafeCode(maHp) ? ['Mã học phần chứa ký tự phân cách không hợp lệ'] : []),
                ...(!tenHp ? ['Thiếu tên học phần'] : []),
                ...(!tenLopHp ? ['Thiếu lớp học phần'] : [])
            ];
            if (row.every(cell => text(cell) === '')) { return; }

            const duplicateKey = `${masv}|${maHp}|${tenLopHp}`.toLocaleLowerCase('vi-VN');
            if (masv && maHp && tenLopHp && duplicateKeys.has(duplicateKey)) { return; }
            if (masv && maHp && tenLopHp) { duplicateKeys.add(duplicateKey); }

            rows.push({
                ctdt_id: options.ctdt_id,
                masv,
                ten_hp: tenHp,
                ma_hp: maHp,
                ten_lop_hp: tenLopHp,
                sheet_name: sheetName,
                so_dong: index + 2,
                ho_ten: readName(row, indexes),
                hop_le: errors.length === 0,
                student_found: false,
                danh_sach_loi: errors
            });
        });
    });

    return { sheetNames: [...workbook.SheetNames], rows };
}

export function chiaThanhLo<T>(items: T[], size: number): T[][] {
    if (!Number.isInteger(size) || size <= 0) { throw new Error('Kích thước lô phải lớn hơn 0.'); }
    const chunks: T[][] = [];
    for (let index = 0; index < items.length; index += size) {
        chunks.push(items.slice(index, index + size));
    }
    return chunks;
}

export function doiChieuSinhVien(
    rows: HocPhiSvMonhocImportRow[],
    profiles: ElngUserProfile[]
): HocPhiSvMonhocImportRow[] {
    const profileCodes = new Map<string, ElngUserProfile[]>();
    profiles.forEach(profile => {
        const code = text(profile.student_code).toUpperCase();
        profileCodes.set(code, [...(profileCodes.get(code) || []), profile]);
    });
    return rows.map(row => {
        if (!row.hop_le) { return { ...row }; }
        const matches = profileCodes.get(row.masv.toUpperCase()) || [];
        if (matches.length > 1) {
            return { ...row, hop_le: false, student_found: false,
                danh_sach_loi: [...row.danh_sach_loi, 'Mã sinh viên có nhiều hồ sơ trên hệ thống'] };
        }
        const found = matches.length === 1;
        return {
            ...row,
            student_found: found,
            hop_le: found,
            danh_sach_loi: found ? [...row.danh_sach_loi] : [...row.danh_sach_loi, 'Không tìm thấy sinh viên !']
        };
    });
}

export function taoWorkbookDanhSachSvMonhocThatBai(rows: HocPhiSvMonhocImportRow[]): XLSX.WorkBook {
    const data: unknown[][] = [
        ['Dòng', 'Sheet', 'Mã SV', 'Họ tên', 'Mã học phần', 'Tên học phần', 'Lớp học phần', 'Lỗi'],
        ...rows.map(row => [
            row.so_dong,
            toSafeExportCell(row.sheet_name),
            toSafeExportCell(row.masv),
            toSafeExportCell(row.ho_ten),
            toSafeExportCell(row.ma_hp),
            toSafeExportCell(row.ten_hp),
            toSafeExportCell(row.ten_lop_hp),
            row.danh_sach_loi.join('; ')
        ])
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(data), 'Import_That_Bai');
    return workbook;
}
