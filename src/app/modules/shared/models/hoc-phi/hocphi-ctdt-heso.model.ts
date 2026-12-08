export enum LoaiMonHocPhi {
    // Chỉ đọc dữ liệu đã lưu; không đưa các mã cũ vào danh sách lựa chọn.
    THONG_THUONG = 'THONG_THUONG',
    DAI_CUONG = 'DAI_CUONG',
    CHUYEN_NGANH = 'CHUYEN_NGANH',
    TIEU_LUAN = 'TIEU_LUAN',
    BAI_TAP_LON = 'BAI_TAP_LON',
    THUC_TAP_TRAI_NGHIEM = 'THUC_TAP_TRAI_NGHIEM',
    THUC_HANH = 'THUC_HANH',
    THI_NGHIEM = 'THI_NGHIEM',
    THUC_TAP_DOANH_NGHIEP_1 = 'THUC_TAP_DOANH_NGHIEP_1',
    THUC_TAP_KHAC = 'THUC_TAP_KHAC',
    NGOAI_NGU = 'NGOAI_NGU',
    DO_AN = 'DO_AN',
    DO_AN_TOT_NGHIEP = 'DO_AN_TOT_NGHIEP',
    KHOA_LUAN_TOT_NGHIEP = 'KHOA_LUAN_TOT_NGHIEP',
    NGOAI_NGU_BO_TRO = 'NGOAI_NGU_BO_TRO',
    GIAO_DUC_THE_CHAT = 'GIAO_DUC_THE_CHAT',
    GIAO_DUC_QUOC_PHONG_AN = 'GIAO_DUC_QUOC_PHONG_AN',
    MIEN_PHI = 'MIEN_PHI',
    KHAC = 'KHAC',
    HS_LY_THUYET = 'HS_LY_THUYET',
    HS_TIEU_LUAN = 'HS_TIEU_LUAN',
    HS_BAI_TAP_LON = 'HS_BAI_TAP_LON',
    HS_THUC_TAP_TRAI_NGHIEM = 'HS_THUC_TAP_TRAI_NGHIEM',
    HS_THUC_HANH = 'HS_THUC_HANH',
    HS_THI_NGHIEM = 'HS_THI_NGHIEM',
    HTT_DN1 = 'HTT_DN1',
    HTT_CNKT = 'HTT_CNKT',
    HTT_KHAC = 'HTT_KHAC',
    HS_NGOAI_NGU = 'HS_NGOAI_NGU',
    HS_DO_AN = 'HS_DO_AN',
    HS_KHOA_LUAN_TOT_NGHIEP = 'HS_KHOA_LUAN_TOT_NGHIEP',
    HS_BO_TRO = 'HS_BO_TRO',
    HS_GDTC = 'HS_GDTC',
    HS_GDQP_AN = 'HS_GDQP_AN'
}

export enum MA_HESO_TCHP {
    HS_LY_THUYET = 'HS_LY_THUYET',
    HS_TIEU_LUAN = 'HS_TIEU_LUAN',
    HS_BAI_TAP_LON = 'HS_BAI_TAP_LON',
    HS_THUC_TAP_TRAI_NGHIEM = 'HS_THUC_TAP_TRAI_NGHIEM',
    HS_THUC_HANH = 'HS_THUC_HANH',
    HS_THI_NGHIEM = 'HS_THI_NGHIEM',
    HTT_DN1 = 'HTT_DN1',
    HTT_CNKT = 'HTT_CNKT',
    HTT_KHAC = 'HTT_KHAC',
    HS_NGOAI_NGU = 'HS_NGOAI_NGU',
    HS_DO_AN = 'HS_DO_AN',
    HS_KHOA_LUAN_TOT_NGHIEP = 'HS_KHOA_LUAN_TOT_NGHIEP',
    HS_BO_TRO = 'HS_BO_TRO',
    HS_GDTC = 'HS_GDTC',
    HS_GDQP_AN = 'HS_GDQP_AN'
}

export interface HeSoTchpItem {
    ma_heso: MA_HESO_TCHP | string;
    ten_heso: string;
    gia_tri: number;
}

export interface NhomMonTchpOption {
    value: LoaiMonHocPhi;
    label: string;
    ma_heso: MA_HESO_TCHP[];
}

export interface HocPhiCtdtHeSo {
    id?: number;
    dongia: number;
    heso_lhp: number;
    heso_truotgia: number;
    heso_tchp: any[];
    ctdt_id?: number;
}

export interface LuuHocPhiCtdtHeSoDto {
    id?: number;
    dongia: number;
    heso_lhp: number;
    heso_truotgia: number;
    heso_tchp: any[];
}

export const DANH_SACH_HESO_TCHP_MAC_DINH: HeSoTchpItem[] = [
    { ma_heso: MA_HESO_TCHP.HS_LY_THUYET, ten_heso: 'Lý thuyết', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HS_TIEU_LUAN, ten_heso: 'Tiểu luận', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HS_BAI_TAP_LON, ten_heso: 'Bài tập lớn', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HS_THUC_TAP_TRAI_NGHIEM, ten_heso: 'Thực tập / trải nghiệm', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HS_THUC_HANH, ten_heso: 'Thực hành', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HS_THI_NGHIEM, ten_heso: 'Thí nghiệm', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HTT_DN1, ten_heso: 'Thực tập doanh nghiệp 1 (HTT)', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HTT_CNKT, ten_heso: 'Thực tập khác - Công nghệ kỹ thuật (HTT)', gia_tri: 2.5 },
    { ma_heso: MA_HESO_TCHP.HTT_KHAC, ten_heso: 'Thực tập khác - Lĩnh vực còn lại (HTT)', gia_tri: 2 },
    { ma_heso: MA_HESO_TCHP.HS_NGOAI_NGU, ten_heso: 'Ngoại ngữ', gia_tri: 1.5 },
    { ma_heso: MA_HESO_TCHP.HS_DO_AN, ten_heso: 'Đồ án / đồ án tốt nghiệp', gia_tri: 1.5 },
    { ma_heso: MA_HESO_TCHP.HS_KHOA_LUAN_TOT_NGHIEP, ten_heso: 'Khóa luận tốt nghiệp', gia_tri: 1.5 },
    { ma_heso: MA_HESO_TCHP.HS_BO_TRO, ten_heso: 'Ngoại ngữ bổ trợ / môn bổ trợ', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HS_GDTC, ten_heso: 'Giáo dục thể chất', gia_tri: 1 },
    { ma_heso: MA_HESO_TCHP.HS_GDQP_AN, ten_heso: 'Giáo dục quốc phòng - an ninh', gia_tri: 1 }
];

export const NHOM_MON_TCHP_OPTIONS: readonly NhomMonTchpOption[] = DANH_SACH_HESO_TCHP_MAC_DINH.map(item => ({
    value: item.ma_heso as LoaiMonHocPhi,
    label: item.ten_heso,
    ma_heso: [item.ma_heso as MA_HESO_TCHP]
}));

export function layMaHeSoTheoNhomMon(loaiMon: LoaiMonHocPhi): MA_HESO_TCHP[] {
    return [...(NHOM_MON_TCHP_OPTIONS.find(item => item.value === loaiMon)?.ma_heso || [])];
}

export function layDanhSachNhomMonTchp(): NhomMonTchpOption[] {
    return NHOM_MON_TCHP_OPTIONS.map(item => ({ ...item, ma_heso: [...item.ma_heso] }));
}

export function layTenNhomMonTchp(loaiMon: LoaiMonHocPhi | null | undefined): string {
    const canonical = docNhomMonTchp(loaiMon);
    return NHOM_MON_TCHP_OPTIONS.find(item => item.value === canonical)?.label
        || (loaiMon ? `Loại môn cũ (${loaiMon}) — cần chọn lại` : 'Chưa chọn loại môn');
}

function chuanHoaLoaiMon(value: unknown): string {
    return String(value ?? '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
        .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[_/()-]+/g, ' ')
        .replace(/\s+/g, ' ').trim().toLowerCase();
}

// Chỉ chuyển các mã cũ có đúng một hệ số; nhóm gộp phải được chọn lại.
const MA_LOAI_MON_CU: Partial<Record<LoaiMonHocPhi, LoaiMonHocPhi>> = {
    [LoaiMonHocPhi.TIEU_LUAN]: LoaiMonHocPhi.HS_TIEU_LUAN,
    [LoaiMonHocPhi.BAI_TAP_LON]: LoaiMonHocPhi.HS_BAI_TAP_LON,
    [LoaiMonHocPhi.THUC_TAP_TRAI_NGHIEM]: LoaiMonHocPhi.HS_THUC_TAP_TRAI_NGHIEM,
    [LoaiMonHocPhi.THUC_HANH]: LoaiMonHocPhi.HS_THUC_HANH,
    [LoaiMonHocPhi.THI_NGHIEM]: LoaiMonHocPhi.HS_THI_NGHIEM,
    [LoaiMonHocPhi.THUC_TAP_DOANH_NGHIEP_1]: LoaiMonHocPhi.HTT_DN1,
    [LoaiMonHocPhi.NGOAI_NGU]: LoaiMonHocPhi.HS_NGOAI_NGU,
    [LoaiMonHocPhi.DO_AN]: LoaiMonHocPhi.HS_DO_AN,
    [LoaiMonHocPhi.DO_AN_TOT_NGHIEP]: LoaiMonHocPhi.HS_DO_AN,
    [LoaiMonHocPhi.KHOA_LUAN_TOT_NGHIEP]: LoaiMonHocPhi.HS_KHOA_LUAN_TOT_NGHIEP,
    [LoaiMonHocPhi.NGOAI_NGU_BO_TRO]: LoaiMonHocPhi.HS_BO_TRO,
    [LoaiMonHocPhi.GIAO_DUC_THE_CHAT]: LoaiMonHocPhi.HS_GDTC,
    [LoaiMonHocPhi.GIAO_DUC_QUOC_PHONG_AN]: LoaiMonHocPhi.HS_GDQP_AN
};

export function docNhomMonTchp(value: unknown): LoaiMonHocPhi | null {
    const normalized = chuanHoaLoaiMon(value);
    if (!normalized) { return null; }
    const current = NHOM_MON_TCHP_OPTIONS.find(item =>
        normalized === chuanHoaLoaiMon(item.value) || normalized === chuanHoaLoaiMon(item.label)
    );
    if (current) { return current.value; }
    const legacy = Object.keys(MA_LOAI_MON_CU).find(key => chuanHoaLoaiMon(key) === normalized);
    return legacy ? MA_LOAI_MON_CU[legacy as LoaiMonHocPhi] || null : null;
}

const MA_HESO_CU: Record<MA_HESO_TCHP, string> = {
    [MA_HESO_TCHP.HS_LY_THUYET]: 'HS_LT_TL_BTL_TRAI_NGHIEM',
    [MA_HESO_TCHP.HS_TIEU_LUAN]: 'HS_LT_TL_BTL_TRAI_NGHIEM',
    [MA_HESO_TCHP.HS_BAI_TAP_LON]: 'HS_LT_TL_BTL_TRAI_NGHIEM',
    [MA_HESO_TCHP.HS_THUC_TAP_TRAI_NGHIEM]: 'HS_LT_TL_BTL_TRAI_NGHIEM',
    [MA_HESO_TCHP.HS_THUC_HANH]: 'HS_TH_THI_NGHIEM',
    [MA_HESO_TCHP.HS_THI_NGHIEM]: 'HS_TH_THI_NGHIEM',
    [MA_HESO_TCHP.HTT_DN1]: 'HTT_DN1',
    [MA_HESO_TCHP.HTT_CNKT]: 'HTT_CNKT',
    [MA_HESO_TCHP.HTT_KHAC]: 'HTT_KHAC',
    [MA_HESO_TCHP.HS_NGOAI_NGU]: 'HS_NGOAI_NGU_DO_AN_KHOA_LUAN',
    [MA_HESO_TCHP.HS_DO_AN]: 'HS_NGOAI_NGU_DO_AN_KHOA_LUAN',
    [MA_HESO_TCHP.HS_KHOA_LUAN_TOT_NGHIEP]: 'HS_NGOAI_NGU_DO_AN_KHOA_LUAN',
    [MA_HESO_TCHP.HS_BO_TRO]: 'HS_BO_TRO_GDTC_GDQP',
    [MA_HESO_TCHP.HS_GDTC]: 'HS_BO_TRO_GDTC_GDQP',
    [MA_HESO_TCHP.HS_GDQP_AN]: 'HS_BO_TRO_GDTC_GDQP'
};

export function taoCauHinhHocPhiMacDinh(): HocPhiCtdtHeSo {
    return {
        dongia: 0,
        heso_lhp: 1,
        heso_truotgia: 1,
        heso_tchp: DANH_SACH_HESO_TCHP_MAC_DINH.map(item => ({ ...item }))
    };
}

export function docCauHinhHocPhi(value: unknown): HocPhiCtdtHeSo | null {
    if (!value || typeof value !== 'object') {
        return null;
    }

    const config = value as Partial<HocPhiCtdtHeSo>;
    const hesoTruotGia = config.heso_truotgia === undefined ? 1 : config.heso_truotgia;
    if (!laSoKhongAm(config.dongia) || !laSoKhongAm(config.heso_lhp) || !laSoKhongAm(hesoTruotGia) || !Array.isArray(config.heso_tchp)) {
        return null;
    }

    const items = config.heso_tchp.map(item => item as Partial<HeSoTchpItem>);
    const required = Object.values(MA_HESO_TCHP);
    const maDaCo = new Set(items.map(item => item.ma_heso));
    const legacyKeys = new Set(Object.values(MA_HESO_CU));
    if (items.some(item => typeof item.ten_heso !== 'string' || !laSoKhongAm(item.gia_tri))) {
        return null;
    }

    const isLegacy = items.length === legacyKeys.size
        && maDaCo.size === legacyKeys.size
        && [...legacyKeys].every(ma => maDaCo.has(ma));
    const isCurrent = items.length === required.length
        && maDaCo.size === required.length
        && required.every(ma => maDaCo.has(ma));
    if (!isLegacy && !isCurrent) {
        return null;
    }

    const heso_tchp: HeSoTchpItem[] = isLegacy
        ? DANH_SACH_HESO_TCHP_MAC_DINH.map(macDinh => ({
            ...macDinh,
            gia_tri: items.find(item => item.ma_heso === MA_HESO_CU[macDinh.ma_heso as MA_HESO_TCHP])!.gia_tri as number
        }))
        : items.map(item => ({
            ma_heso: item.ma_heso as MA_HESO_TCHP,
            ten_heso: item.ten_heso as string,
            gia_tri: item.gia_tri as number
        }));

    const result: HocPhiCtdtHeSo = {
        dongia: config.dongia,
        heso_lhp: config.heso_lhp,
        heso_truotgia: hesoTruotGia,
        heso_tchp
    };
    if (typeof config.id === 'number') {
        result.id = config.id;
    }
    return result;
}

export function bangNhauCauHinhHocPhi(a: HocPhiCtdtHeSo, b: HocPhiCtdtHeSo): boolean {
    const sort = (items: any[]): any[] => [...items].sort((left, right) => String(left.ma_heso).localeCompare(String(right.ma_heso)));
    return a.dongia === b.dongia
        && a.heso_lhp === b.heso_lhp
        && a.heso_truotgia === b.heso_truotgia
        && JSON.stringify(sort(a.heso_tchp)) === JSON.stringify(sort(b.heso_tchp));
}

function laSoKhongAm(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
