import { LinhVucHocPhi } from '@modules/shared/models/hoc-phi/hoc-phi.enum';
import { DANH_SACH_HESO_TCHP_MAC_DINH, docNhomMonTchp, layMaHeSoTheoNhomMon, LoaiMonHocPhi, MA_HESO_TCHP, NHOM_MON_TCHP_OPTIONS } from '@modules/shared/models/hoc-phi/hocphi-ctdt-heso.model';
import * as XLSX from 'xlsx';
import { HocPhiCalculatorService } from '@shared/services/hoc-phi/hocphi-calculator.service';
import { docBangMonHocExcel, taoWorkbookMauImportMonHoc } from './hocphi-import.util';

const HEADERS = [
    'Mã học phần',
    'Học phần',
    'Học kỳ',
    'TC',
    'TH',
    'Đơn vị đảm nhận',
    'Loại môn',
    'Khối kiến thức'
];

function createRow(loaiMon: string): unknown[] {
    return ['MH001', 'Môn kiểm thử', 1, 3, 0, 'Khoa chuyên môn', loaiMon, 'gddc'];
}

describe('docBangMonHocExcel', () => {
    it('lấy danh sách loại môn trực tiếp từ hệ số TCHP mặc định', () => {
        expect(NHOM_MON_TCHP_OPTIONS.map(item => item.value)).toEqual(
            DANH_SACH_HESO_TCHP_MAC_DINH.map(item => item.ma_heso as LoaiMonHocPhi)
        );
        expect(NHOM_MON_TCHP_OPTIONS.map(item => item.label)).toEqual(
            DANH_SACH_HESO_TCHP_MAC_DINH.map(item => item.ten_heso)
        );
        expect(NHOM_MON_TCHP_OPTIONS.map(item => item.value)).not.toContain(LoaiMonHocPhi.DAI_CUONG);
        expect(NHOM_MON_TCHP_OPTIONS.map(item => item.value)).not.toContain(LoaiMonHocPhi.CHUYEN_NGANH);
    });

    it('lấy loai_mon từ tên loại môn, không tạo dữ liệu hình thức thi', () => {
        const [result] = docBangMonHocExcel(
            [HEADERS, createRow('Đồ án')],
            { ctdt_id: 1, nganh_id: 2 }
        );

        expect(result.du_lieu.loai_mon).toBe(LoaiMonHocPhi.HS_DO_AN);
        expect('hinhthucthi' in result.du_lieu).toBeFalse();
        expect(result.doi_chieu.ma_heso_goi_y).toEqual(['HS_DO_AN']);
    });

    it('ánh xạ tên Lý thuyết sang loại môn thông thường', () => {
        const [result] = docBangMonHocExcel(
            [HEADERS, createRow('Lý thuyết')],
            { ctdt_id: 1, nganh_id: 2 }
        );

        expect(result.du_lieu.loai_mon).toBe(LoaiMonHocPhi.HS_LY_THUYET);
        expect(result.hop_le).toBeTrue();
    });

    it('không chấp nhận cột Hình thức thi thay cho cột Loại môn', () => {
        const legacyHeaders = HEADERS.map(header => header === 'Loại môn' ? 'Hình thức thi' : header);

        expect(() => docBangMonHocExcel(
            [legacyHeaders, createRow('Tự luận')],
            { ctdt_id: 1, nganh_id: 2 }
        )).toThrowError(/loai_mon|Loại môn/i);
    });

    it('đánh dấu lỗi khi giá trị loại môn không hợp lệ', () => {
        const [result] = docBangMonHocExcel(
            [HEADERS, createRow('LOAI_KHONG_TON_TAI')],
            { ctdt_id: 1, nganh_id: 2 }
        );

        expect(result.hop_le).toBeFalse();
        expect(result.du_lieu.loai_mon).toBeNull();
        expect(result.danh_sach_loi.join('; ')).toContain('Loại môn không hợp lệ');
    });

    it('nhận diện mã, tên loại môn có dấu, viết hoa và ký tự phân cách', () => {
        NHOM_MON_TCHP_OPTIONS.forEach(option => {
            expect(docNhomMonTchp(option.value)).toBe(option.value);
            expect(docNhomMonTchp(option.label)).toBe(option.value);
        });
        expect(docNhomMonTchp('  LÝ THUYẾT  ')).toBe(LoaiMonHocPhi.HS_LY_THUYET);
        expect(docNhomMonTchp('Môn thông thường (lý thuyết / thực hành)')).toBeNull();
        expect(docNhomMonTchp('  ĐỒ ÁN  ')).toBe(LoaiMonHocPhi.HS_DO_AN);
        expect(docNhomMonTchp('  DO_AN_TOT_NGHIEP  ')).toBe(LoaiMonHocPhi.HS_DO_AN);
        expect(docNhomMonTchp(null)).toBeNull();
        expect(docNhomMonTchp('không có nhóm')).toBeNull();
    });

    it('ánh xạ đúng một hệ số theo từng loại môn, không suy từ lĩnh vực', () => {
        DANH_SACH_HESO_TCHP_MAC_DINH.forEach(item => {
            expect(docNhomMonTchp(item.ten_heso)).toBe(item.ma_heso as LoaiMonHocPhi);
            expect(layMaHeSoTheoNhomMon(item.ma_heso as LoaiMonHocPhi)).toEqual([item.ma_heso as MA_HESO_TCHP]);
        });
        ['DAI_CUONG', 'CHUYEN_NGANH', 'THONG_THUONG', 'KHAC', 'MIEN_PHI', 'THUC_TAP_KHAC'].forEach(value => {
            expect(docNhomMonTchp(value)).toBeNull();
            expect(layMaHeSoTheoNhomMon(value as LoaiMonHocPhi)).toEqual([]);
        });
    });

    it('giữ lỗi dữ liệu và mã trùng khi loại môn hợp lệ', () => {
        const first = createRow('Đồ án');
        const second = ['MH001', 'Môn trùng', 0, 'x', 4, '', 'Đồ án', 'invalid'];
        const results = docBangMonHocExcel(
            [HEADERS, first, second],
            { ctdt_id: 1, nganh_id: 2, danhSachMaDaCo: ['MH001'] }
        );

        expect(results[0].du_lieu.loai_mon).toBe(LoaiMonHocPhi.HS_DO_AN);
        expect(results[0].danh_sach_loi).toContain('Trùng mã học phần');
        expect(results[1].danh_sach_loi).toContain('Học kỳ không hợp lệ');
        expect(results[1].danh_sach_loi).toContain('Số TC không hợp lệ');
        expect(results[1].danh_sach_loi).toContain('Thiếu đơn vị đảm nhận');
    });

    it('đọc asset mẫu tĩnh thực tế với cột Loại môn', async () => {
        const response = await fetch('assets/files/hocphi/mau_Import_monhoc.xlsx');
        expect(response.ok).toBeTrue();
        const workbook = XLSX.read(await response.arrayBuffer(), { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
        const imported = docBangMonHocExcel(rows, { ctdt_id: 1, nganh_id: 2 });

        expect(rows[0]).toContain('Loại môn');
        expect(rows[0]).not.toContain('Hình thức thi');
        expect(imported.length).toBeGreaterThan(0);
        expect(imported.every(row => row.hop_le)).toBeTrue();
        expect(imported.every(row => row.du_lieu.loai_mon === LoaiMonHocPhi.HS_LY_THUYET)).toBeTrue();
        const guide = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets['Huong_Dan'], { header: 1, defval: '' });
        expect(guide.slice(2, 17).map(row => [row[0], row[1]])).toEqual(
            DANH_SACH_HESO_TCHP_MAC_DINH.map(item => [item.ma_heso, item.ten_heso])
        );
    });

    it('sinh mẫu chỉ có một cột Loại môn và round-trip được qua SheetJS', () => {
        const bytes = XLSX.write(taoWorkbookMauImportMonHoc(), { bookType: 'xlsx', type: 'array' });
        const workbook = XLSX.read(bytes, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
        const headers = rows[0] as unknown[];
        const config = {
            dongia: 100000,
            heso_lhp: 1,
            heso_truotgia: 1,
            heso_tchp: DANH_SACH_HESO_TCHP_MAC_DINH.map(item => ({ ...item }))
        };
        const calculator = new HocPhiCalculatorService();
        const imported = docBangMonHocExcel(rows, {
            ctdt_id: 1,
            nganh_id: 2,
            linh_vuc: LinhVucHocPhi.KHAC,
            tinhPhi: mon => calculator.tinhHocPhiMon(mon, config, LinhVucHocPhi.KHAC)
        });

        expect(headers).toContain('Loại môn');
        expect(headers).not.toContain('Hình thức thi');
        expect(headers).not.toContain('Nhóm môn TCHP');
        expect(imported).toHaveSize(15);
        expect(imported.every(row => row.hop_le && row.tinh_phi !== undefined)).toBeTrue();
        expect(imported.map(row => row.du_lieu.loai_mon)).toEqual(DANH_SACH_HESO_TCHP_MAC_DINH.map(item => item.ma_heso as LoaiMonHocPhi));
        expect(imported.every(row => row.du_lieu.loai_mon !== null)).toBeTrue();
        expect(imported.every(row => !('hinhthucthi' in row.du_lieu))).toBeTrue();
    });
});
