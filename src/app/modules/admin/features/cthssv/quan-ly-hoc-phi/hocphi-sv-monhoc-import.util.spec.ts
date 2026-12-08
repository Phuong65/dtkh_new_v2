import * as XLSX from 'xlsx';
import { ElngUserProfile } from '@shared/models/elng-user-profile';
import {
    chiaThanhLo,
    docDanhSachSvMonhocExcel,
    doiChieuSinhVien,
    taoWorkbookDanhSachSvMonhocThatBai
} from './hocphi-sv-monhoc-import.util';

function createWorkbook(): XLSX.WorkBook {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
        ['Mã SV', 'Họ đệm', 'Tên', 'Mã học phần', 'Tên học phần', 'Lớp học phần'],
        ['SV001', 'Nguyễn', 'An', 'MAT140', 'Toán cao cấp', 'Toán cao cấp - K25'],
        ['SV002', 'Trần', 'Bình', 'MAT140', 'Toán cao cấp', 'Toán cao cấp - K25']
    ]), 'Toán cao cấp');
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
        ['Mã SV', 'Mã học phần', 'Tên học phần', 'Lớp học phần'],
        ['SV001', 'IDA131', 'Nhập môn công nghệ số', 'Nhập môn - K25'],
        ['', 'IDA131', 'Thiếu mã sinh viên', 'Nhập môn - K25']
    ]), 'Nhập môn');
    return workbook;
}

function profile(studentCode: string): ElngUserProfile {
    return {
        user_id: 1,
        student_code: studentCode,
        full_name: 'Sinh viên kiểm thử',
        full_name_slug: 'sinh-vien-kiem-thu',
        name: 'Kiểm thử',
        birthday: '',
        gender: '',
        address: ''
    };
}

describe('hocphi-sv-monhoc-import.util', () => {
    it('đọc toàn bộ sheet, giữ tên sheet và mã học phần dạng chuỗi', () => {
        const result = docDanhSachSvMonhocExcel(createWorkbook(), { ctdt_id: 12 });

        expect(result.sheetNames).toEqual(['Toán cao cấp', 'Nhập môn']);
        expect(result.rows).toHaveSize(4);
        expect(result.rows[0]).toEqual(jasmine.objectContaining({
            sheet_name: 'Toán cao cấp',
            masv: 'SV001',
            ma_hp: 'MAT140',
            ten_lop_hp: 'Toán cao cấp - K25',
            ctdt_id: 12
        }));
    });

    it('đánh dấu lỗi dữ liệu bắt buộc và không đưa dòng lỗi vào trạng thái hợp lệ', () => {
        const result = docDanhSachSvMonhocExcel(createWorkbook(), { ctdt_id: 12 });
        const invalid = result.rows.find(row => row.sheet_name === 'Nhập môn' && row.so_dong === 3);

        expect(invalid?.hop_le).toBeFalse();
        expect(invalid?.danh_sach_loi).toContain('Thiếu mã sinh viên');
    });

    it('không gộp mã sinh viên khác nhau do dấu phân cách', () => {
        const rows = docDanhSachSvMonhocExcel(createWorkbook(), { ctdt_id: 12 }).rows;
        expect(doiChieuSinhVien([{ ...rows[0], masv: 'SV-001' }], [profile('SV001')])[0].student_found).toBeFalse();
    });

    it('chặn sheet có dữ liệu nhưng thiếu header bắt buộc', () => {
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Sai cột'], ['Dữ liệu']]), 'Sai');
        const result = docDanhSachSvMonhocExcel(workbook, { ctdt_id: 12 });
        expect(result.rows[0].hop_le).toBeFalse();
        expect(result.rows[0].danh_sach_loi.join('; ')).toContain('Thiếu cột');
    });

    it('loại bỏ bản ghi trùng, giữ lại bản ghi xuất hiện đầu tiên', () => {
        const workbook = createWorkbook();
        XLSX.utils.sheet_add_aoa(workbook.Sheets['Toán cao cấp'],
            [['SV001', 'Nguyễn', 'An', 'MAT140', 'Toán cao cấp', 'Toán cao cấp - K25']], { origin: -1 });
        const rows = docDanhSachSvMonhocExcel(workbook, { ctdt_id: 12 }).rows;
        expect(rows).toHaveSize(4);
        expect(rows.filter(row => row.masv === 'SV001' && row.ma_hp === 'MAT140')).toHaveSize(1);
        expect(rows.find(row => row.ma_hp === 'IDA131' && row.masv === 'SV001')!.hop_le).toBeTrue();
    });

    it('đánh dấu mã chứa dấu phẩy là dữ liệu lỗi', () => {
        const workbook = createWorkbook();
        workbook.Sheets['Toán cao cấp']['A2'] = { t: 's', v: 'SV1,SV2' };
        expect(docDanhSachSvMonhocExcel(workbook, { ctdt_id: 12 }).rows[0].hop_le).toBeFalse();
    });

    it('chia chính xác tối đa 200 mã sinh viên mỗi lô', () => {
        const codes = Array.from({ length: 401 }, (_, index) => `SV${index + 1}`);

        expect(chiaThanhLo(codes, 200).map(chunk => chunk.length)).toEqual([200, 200, 1]);
    });

    it('đánh dấu sinh viên không tồn tại sau khi đối chiếu mà không làm thay đổi dữ liệu gốc', () => {
        const rows = docDanhSachSvMonhocExcel(createWorkbook(), { ctdt_id: 12 }).rows;
        const checked = doiChieuSinhVien(rows, [profile('SV001')]);

        expect(checked.filter(row => row.student_found).map(row => row.masv)).toEqual(['SV001', 'SV001']);
        expect(checked.find(row => row.masv === 'SV002')?.danh_sach_loi).toContain('Không tìm thấy mã sinh viên trên hệ thống');
        expect(rows.find(row => row.masv === 'SV002')?.hop_le).toBeTrue();
    });

    it('tạo workbook chỉ chứa các dòng import thất bại', () => {
        const rows = docDanhSachSvMonhocExcel(createWorkbook(), { ctdt_id: 12 }).rows;
        const workbook = taoWorkbookDanhSachSvMonhocThatBai(rows.filter(row => !row.hop_le));
        const exported = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets['Import_That_Bai'], { header: 1 });

        expect(exported).toHaveSize(2);
        expect(exported[0]).toEqual(['Dòng', 'Sheet', 'Mã SV', 'Họ tên', 'Mã học phần', 'Tên học phần', 'Lớp học phần', 'Lỗi']);
    });
});
