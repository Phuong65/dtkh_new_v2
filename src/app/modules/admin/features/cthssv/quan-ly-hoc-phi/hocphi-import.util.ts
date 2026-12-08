import { LinhVucHocPhi } from '@modules/shared/models/hoc-phi/hoc-phi.enum';
import { docNhomMonTchp, layMaHeSoTheoNhomMon, layTenNhomMonTchp, LoaiMonHocPhi, NHOM_MON_TCHP_OPTIONS } from '@modules/shared/models/hoc-phi/hocphi-ctdt-heso.model';
import { DoiChieuLoaiMon, DongImportHocphiCtdtMonhoc, HocphiCtdtMonhoc, HocphiCtdtMonhocImport, laMonHocCoNhomTchp } from '@modules/shared/models/hoc-phi/hocphi-ctdt-monhoc.model';
import { docKhoiKienThuc } from '@modules/shared/models/hoc-phi/hocphi-khoi-kien-thuc.model';
import * as XLSX from 'xlsx';


interface ExcelContext {
    ctdt_id: number;
    nganh_id: number;
    linh_vuc?: LinhVucHocPhi;
    danhSachMaDaCo?: string[];
    tinhPhi?: (mon: HocphiCtdtMonhoc) => import('@modules/shared/models/hoc-phi/hocphi-ctdt-monhoc.model').HocphiCtdtMonhocTinhPhi;
}

const HEADER_ALIASES: Record<string, string> = {
    tt: 'tt',
    'mã học phần': 'ma_mon',
    'ma hoc phan': 'ma_mon',
    'học phần': 'ten_mon',
    'hoc phan': 'ten_mon',
    'học kỳ': 'hocky',
    'hoc ky': 'hocky',
    tc: 'sotinchi',
    th: 'sotinchi_thuchanh',
    'đơn vị đảm nhận': 'donvi',
    'don vi dam nhan': 'donvi',
    'đề cương': 'de_cuong',
    'de cuong': 'de_cuong',
    in: 'in',
    'ghi chú': 'ghi_chu_excel',
    'ghi chu': 'ghi_chu_excel',
    'tỷ lệ điểm tx-thi': 'ty_le_diem',
    'ty le diem tx-thi': 'ty_le_diem',
    'nhóm môn tchp': 'loai_mon',
    'nhom mon tchp': 'loai_mon',
    'nhóm môn': 'loai_mon',
    'nhom mon': 'loai_mon',
    'loại môn': 'loai_mon',
    'loai mon': 'loai_mon',
    loai_mon: 'loai_mon',
    'khối kiến thức': 'khoikienthuc',
    'khoi kien thuc': 'khoikienthuc',
    khoikienthuc: 'khoikienthuc'
};

export function chuanHoaTieuDeExcel(value: unknown): string {
    return String(value ?? '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
}

export function doiChieuLoaiMonDaChon(loaiMon: LoaiMonHocPhi): DoiChieuLoaiMon {
    const maHeso = layMaHeSoTheoNhomMon(loaiMon);
    return {
        loai_mon_goi_y: maHeso.length ? loaiMon : null,
        ma_heso_goi_y: maHeso,
        ly_do: maHeso.length
            ? `Loại môn “${layTenNhomMonTchp(loaiMon)}” áp dụng hệ số ${maHeso[0]}.`
            : 'Loại môn không thuộc danh sách hệ số TCHP mặc định. Vui lòng chọn lại.',
        can_xac_nhan: maHeso.length === 0
    };
}

export function docBangMonHocExcel(rows: unknown[][], context: ExcelContext): DongImportHocphiCtdtMonhoc[] {
    if (!rows || rows.length < 2) { return []; }

    const headerRowIndex = rows.findIndex(row =>
        Array.isArray(row) && row.some(cell => {
            const normalized = chuanHoaTieuDeExcel(cell);
            return normalized === 'ma hoc phan' || normalized === 'hoc phan';
        })
    );
    if (headerRowIndex === -1) {
        return [];
    }

    const header = (rows[headerRowIndex] as unknown[]).map((value, index) => {
        const normalized = chuanHoaTieuDeExcel(value);
        return HEADER_ALIASES[normalized] || normalized || `cot_${index}`;
    });
    const requiredHeaders = ['ma_mon', 'ten_mon', 'hocky', 'sotinchi', 'sotinchi_thuchanh', 'donvi', 'loai_mon', 'khoikienthuc'];
    const missingHeaders = requiredHeaders.filter(key => !header.includes(key));
    if (missingHeaders.length) {
        throw new Error(`Thiếu cột bắt buộc: ${missingHeaders.join(', ')}`);
    }

    const maDaCo = new Set((context.danhSachMaDaCo || []).map(value => value.trim().toLowerCase()));
    const maTrongFile = new Set<string>();

    return rows.slice(headerRowIndex + 1).filter(row => Array.isArray(row) && row.some(cell => String(cell ?? '').trim() !== '')).map((raw, index) => {
        const row = raw as unknown[];
        const get = (key: string): unknown => {
            const colIndex = header.indexOf(key);
            return colIndex >= 0 ? row[colIndex] : undefined;
        };
        const loaiMonRaw = get('loai_mon');
        const loaiMon = docNhomMonTchp(loaiMonRaw);
        const khoiKienThucRaw = get('khoikienthuc');
        const khoikienthuc = docKhoiKienThuc(khoiKienThucRaw);
        const doiChieu = loaiMon ? doiChieuLoaiMonDaChon(loaiMon) : {
            loai_mon_goi_y: null,
            ma_heso_goi_y: [],
            ly_do: 'Loại môn không hợp lệ hoặc đang để trống.',
            can_xac_nhan: true
        };
        const sotinchi = Number(get('sotinchi'));
        const sotinchiThucHanh = Number(get('sotinchi_thuchanh'));
        const mon: HocphiCtdtMonhocImport = {
            ctdt_id: context.ctdt_id,
            nganh_id: context.nganh_id,
            ma_mon: String(get('ma_mon') ?? '').trim(),
            ten_mon: String(get('ten_mon') ?? '').trim(),
            hocky: Number(get('hocky')),
            sotinchi,
            sotinchi_thuchanh: sotinchiThucHanh,
            donvi: String(get('donvi') ?? '').trim(),
            loai_mon: loaiMon,
            khoikienthuc
        };
        const errors: string[] = [];
        const rawSoTc = get('sotinchi');
        const rawSoTcTh = get('sotinchi_thuchanh');
        const rawHocky = get('hocky');

        if (rawHocky === '' || rawHocky === null || rawHocky === undefined) {
            errors.push('Thiếu học kỳ');
        } else if (!Number.isInteger(mon.hocky) || mon.hocky < 1) {
            errors.push('Học kỳ không hợp lệ');
        }

        if (rawSoTc === '' || rawSoTc === null || rawSoTc === undefined) {
            errors.push('Thiếu số TC');
        } else if (!Number.isFinite(sotinchi) || sotinchi <= 0) {
            errors.push('Số TC không hợp lệ');
        }

        if (rawSoTcTh === '' || rawSoTcTh === null || rawSoTcTh === undefined) {
            errors.push('Thiếu số TC thực hành (nhập 0 nếu không có)');
        } else if (!Number.isFinite(sotinchiThucHanh) || sotinchiThucHanh < 0 || sotinchiThucHanh > sotinchi) {
            errors.push('Số tín chỉ thực hành phải từ 0 đến tổng số tín chỉ');
        }

        if (!mon.ma_mon) { errors.push('Thiếu mã học phần'); }
        if (!mon.ten_mon) { errors.push('Thiếu tên học phần'); }
        if (!mon.donvi) { errors.push('Thiếu đơn vị đảm nhận'); }
        const maChuanHoa = mon.ma_mon.toLowerCase();
        const trung_ma = maChuanHoa ? (maDaCo.has(maChuanHoa) || maTrongFile.has(maChuanHoa)) : false;
        if (trung_ma) { errors.push('Trùng mã học phần'); }
        if (maChuanHoa) { maTrongFile.add(maChuanHoa); }
        const loiDuLieu = [...errors];
        if (!khoikienthuc) { errors.push(`Khối kiến thức không hợp lệ: ${String(khoiKienThucRaw ?? '')}`); }
        if (doiChieu.can_xac_nhan) { errors.push(doiChieu.ly_do); }

        let tinh_phi: import('@shared/models/hoc-phi/hocphi-ctdt-monhoc.model').HocphiCtdtMonhocTinhPhi | undefined;
        if (!errors.length && context.tinhPhi && laMonHocCoNhomTchp(mon)) {
            try {
                tinh_phi = context.tinhPhi(mon);
            } catch (error) {
                errors.push(error instanceof Error ? error.message : 'Không thể tính học phí');
            }
        }

        const dongImport: DongImportHocphiCtdtMonhoc = {
            so_dong: headerRowIndex + index + 2,
            du_lieu: mon,
            hop_le: errors.length === 0,
            danh_sach_loi: errors,
            loi_du_lieu: loiDuLieu,
            trung_ma,
            doi_chieu: doiChieu,
            ghi_chu_excel: String(get('ghi_chu_excel') ?? ''),
            de_cuong: String(get('de_cuong') ?? ''),
            in: String(get('in') ?? ''),
            ty_le_diem: String(get('ty_le_diem') ?? ''),
            tinh_phi
        };
        return dongImport;
    });
}

export function taoWorkbookMauImportMonHoc(): XLSX.WorkBook {
    const rows = [
        ['TT', 'Mã học phần', 'Học phần', 'Học kỳ', 'TC', 'TH', 'Đơn vị đảm nhận', 'Đề cương', 'In', 'Ghi chú', 'Tỷ lệ điểm TX-Thi', 'Loại môn', 'Khối kiến thức'],
        [1, 'MH001', 'Môn lý thuyết mẫu', 1, 3, 1, 'Khoa chuyên môn', '', '', '', '', 'HS_LY_THUYET', 'gddc'],
        [2, 'MH002', 'Môn tiểu luận mẫu', 1, 2, 0, 'Khoa chuyên môn', '', '', '', '', 'HS_TIEU_LUAN', 'gddc'],
        [3, 'MH003', 'Môn bài tập lớn mẫu', 2, 2, 0, 'Khoa chuyên môn', '', '', '', '', 'HS_BAI_TAP_LON', 'csn'],
        [4, 'MH004', 'Môn trải nghiệm mẫu', 2, 2, 0, 'Khoa chuyên môn', '', '', '', '', 'HS_THUC_TAP_TRAI_NGHIEM', 'csn'],
        [5, 'MH005', 'Môn thực hành mẫu', 2, 2, 2, 'Khoa chuyên môn', '', '', '', '', 'HS_THUC_HANH', 'nganh'],
        [6, 'MH006', 'Môn thí nghiệm mẫu', 2, 2, 2, 'Khoa chuyên môn', '', '', '', '', 'HS_THI_NGHIEM', 'nganh'],
        [7, 'MH007', 'Thực tập doanh nghiệp 1 mẫu', 6, 2, 0, 'Khoa chuyên môn', '', '', '', '', 'HTT_DN1', 'tttn'],
        [8, 'MH008', 'Thực tập công nghệ kỹ thuật mẫu', 7, 3, 0, 'Khoa chuyên môn', '', '', '', '', 'HTT_CNKT', 'chuyensau_ks'],
        [9, 'MH009', 'Thực tập lĩnh vực khác mẫu', 7, 3, 0, 'Khoa chuyên môn', '', '', '', '', 'HTT_KHAC', 'chuyensau_ks'],
        [10, 'MH010', 'Ngoại ngữ mẫu', 3, 3, 0, 'Khoa Ngoại ngữ', '', '', '', '', 'HS_NGOAI_NGU', 'gddc'],
        [11, 'MH011', 'Đồ án mẫu', 3, 2, 0, 'Khoa chuyên môn', '', '', '', '', 'HS_DO_AN', 'nganh'],
        [12, 'MH012', 'Khóa luận tốt nghiệp mẫu', 8, 4, 0, 'Khoa chuyên môn', '', '', '', '', 'HS_KHOA_LUAN_TOT_NGHIEP', 'tttn'],
        [13, 'MH013', 'Ngoại ngữ bổ trợ mẫu', 3, 2, 0, 'Khoa Ngoại ngữ', '', '', '', '', 'HS_BO_TRO', 'tuchon'],
        [14, 'MH014', 'Giáo dục thể chất mẫu', 3, 1, 0, 'Bộ môn GDTC', '', '', '', '', 'HS_GDTC', 'gdtc'],
        [15, 'MH015', 'Giáo dục quốc phòng mẫu', 3, 2, 0, 'Bộ môn GDQP', '', '', '', '', 'HS_GDQP_AN', 'gddc']
    ];
    const workbook = XLSX.utils.book_new();
    const mauMonHocSheet = XLSX.utils.aoa_to_sheet(rows);
    mauMonHocSheet['!cols'] = [
        { wch: 6 }, { wch: 16 }, { wch: 36 }, { wch: 10 }, { wch: 8 }, { wch: 8 },
        { wch: 24 }, { wch: 14 }, { wch: 8 }, { wch: 24 }, { wch: 20 }, { wch: 42 }, { wch: 34 }
    ];
    XLSX.utils.book_append_sheet(workbook, mauMonHocSheet, 'Mau_MonHoc');
    const huongDanSheet = XLSX.utils.aoa_to_sheet([
        ['HƯỚNG DẪN CHỌN LOẠI MÔN VÀ HỆ SỐ ÁP DỤNG'],
        ['Mã loại môn', 'Tên loại môn', 'Mã hệ số TCHP', 'Ghi chú'],
        ...NHOM_MON_TCHP_OPTIONS.map(item => [
            item.value,
            item.label,
            item.ma_heso[0],
            'N_TCHP = TC × hệ số của loại môn đã chọn'
        ]),
        [],
        ['LƯU Ý KHI SỬ DỤNG'],
        ['Dữ liệu minh họa', 'Thay hoặc xóa các dòng MH001–MH015 trước khi nhập dữ liệu thật.'],
        ['Cấu trúc file', 'Giữ nguyên 13 cột và tên tiêu đề; nhập dữ liệu ở sheet Mau_MonHoc đầu tiên.'],
        ['TC / TH', 'TC > 0; 0 <= TH <= TC. Nhập TH = 0 nếu không có tín chỉ thực hành.'],
        ['Loại môn', 'Nhập mã hoặc tên loại môn trong bảng hướng dẫn; mỗi loại môn áp dụng đúng một mã hệ số.'],
        ['Khối kiến thức', 'Nhập mã gddc, csn, nganh, tttn, gdtc, tuchon hoặc chuyensau_ks; không quyết định hệ số.'],
        ['Thực tập', 'Chọn trực tiếp HTT_CNKT hoặc HTT_KHAC theo loại môn thực tế.'],
        ['Giá trị hệ số', 'Lấy từ cấu hình riêng của CTĐT, không cố định theo file mẫu.'],
        ['Mã học phần', 'Không trùng trong file hoặc danh sách môn đã lưu.']
    ]);
    huongDanSheet['!cols'] = [{ wch: 42 }, { wch: 50 }, { wch: 34 }, { wch: 72 }];
    XLSX.utils.book_append_sheet(workbook, huongDanSheet, 'Huong_Dan');
    return workbook;
}

