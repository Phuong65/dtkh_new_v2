import { LoaiMonHocPhi, NHOM_MON_TCHP_OPTIONS } from './hocphi-ctdt-heso.model';
import { KhoiKienThuc } from './hocphi-khoi-kien-thuc.model';

export interface HocphiCtdtMonhoc {
    id?: number;
    ctdt_id: number;
    nganh_id: number;
    ma_mon: string;
    ten_mon: string;
    hocky: number;
    sotinchi: number;
    sotinchi_thuchanh: number;
    donvi: string;
    loai_mon: LoaiMonHocPhi;
    khoikienthuc?: KhoiKienThuc | string | null;
}

export interface HocphiCtdtMonhocImport extends Omit<HocphiCtdtMonhoc, 'loai_mon'> {
    loai_mon: LoaiMonHocPhi | null;
}

export function laMonHocCoNhomTchp(mon: HocphiCtdtMonhocImport): mon is HocphiCtdtMonhoc {
    return mon.loai_mon !== null && NHOM_MON_TCHP_OPTIONS.some(item => item.value === mon.loai_mon);
}

export interface HocphiCtdtMonhocTinhPhi extends HocphiCtdtMonhoc {
    n_tchp: number;
    ma_heso_ap_dung: string[];
    dongia_ap_dung: number;
    heso_lhp_ap_dung: number;
    heso_truotgia_ap_dung: number;
    thanh_tien: number;
}

export interface DoiChieuLoaiMon {
    loai_mon_goi_y: LoaiMonHocPhi | null;
    ma_heso_goi_y: string[];
    ly_do: string;
    can_xac_nhan: boolean;
}

export interface DongImportHocphiCtdtMonhoc {
    so_dong: number;
    du_lieu: HocphiCtdtMonhocImport;
    hop_le: boolean;
    danh_sach_loi: string[];
    loi_du_lieu?: string[];
    trung_ma: boolean;
    doi_chieu: DoiChieuLoaiMon;
    ghi_chu_excel?: string;
    de_cuong?: string;
    in?: string;
    ty_le_diem?: string;
    tinh_phi?: HocphiCtdtMonhocTinhPhi;
    da_luu?: boolean;
}
