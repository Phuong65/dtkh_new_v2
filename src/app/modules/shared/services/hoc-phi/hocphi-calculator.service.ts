import { Injectable } from '@angular/core';
import { LinhVucHocPhi } from '@modules/shared/models/hoc-phi/hoc-phi.enum';
import { HocPhiCtdtHeSo, LoaiMonHocPhi, MA_HESO_TCHP } from '@modules/shared/models/hoc-phi/hocphi-ctdt-heso.model';
import { HocphiCtdtMonhoc, HocphiCtdtMonhocTinhPhi } from '@modules/shared/models/hoc-phi/hocphi-ctdt-monhoc.model';


export interface TongHocPhiCtdt {
    danhSachMonTinh: HocphiCtdtMonhocTinhPhi[];
    tongTinChi: number;
    tongNchp: number;
    tongHocPhi: number;
}

@Injectable({ providedIn: 'root' })
export class HocPhiCalculatorService {
    tinhHocPhiMon(mon: HocphiCtdtMonhoc, cauHinh: HocPhiCtdtHeSo, linhVuc?: LinhVucHocPhi): HocphiCtdtMonhocTinhPhi {
        this.kiemTraMonHoc(mon);
        const dongia = this.kiemTraSoKhongAm(cauHinh.dongia, 'Đơn giá tín chỉ (dongia)');
        const hesoLhp = this.kiemTraSoKhongAm(cauHinh.heso_lhp, 'Hệ số lớp học phần (heso_lhp)');
        const hesoTruotGia = this.kiemTraSoKhongAm(cauHinh.heso_truotgia, 'Hệ số trượt giá');
        const ketQua = this.tinhNtchp(mon, cauHinh.heso_tchp, linhVuc);

        return {
            ...mon,
            n_tchp: Number(ketQua.n_tchp.toFixed(2)),
            ma_heso_ap_dung: ketQua.ma_heso_ap_dung,
            dongia_ap_dung: dongia,
            heso_lhp_ap_dung: hesoLhp,
            heso_truotgia_ap_dung: hesoTruotGia,
            thanh_tien: mon.loai_mon === LoaiMonHocPhi.MIEN_PHI
                ? 0
                : Math.round(ketQua.n_tchp * dongia * hesoLhp * hesoTruotGia)
        };
    }

    tinhTongHocPhi(danhSachMon: HocphiCtdtMonhoc[], cauHinh: HocPhiCtdtHeSo, linhVuc?: LinhVucHocPhi): TongHocPhiCtdt {
        const danhSachMonTinh = (danhSachMon || []).map(mon => this.tinhHocPhiMon(mon, cauHinh, linhVuc));
        return {
            danhSachMonTinh,
            tongTinChi: danhSachMonTinh.reduce((sum, mon) => sum + mon.sotinchi, 0),
            tongNchp: Number(danhSachMonTinh.reduce((sum, mon) => sum + mon.n_tchp, 0).toFixed(2)),
            tongHocPhi: danhSachMonTinh.reduce((sum, mon) => sum + mon.thanh_tien, 0)
        };
    }

    kiemTraMonHoc(mon: HocphiCtdtMonhoc): void {
        if (!mon.ma_mon?.trim() || !mon.ten_mon?.trim()) {
            throw new Error('Môn học phải có mã và tên môn');
        }
        if (!Number.isInteger(mon.hocky) || mon.hocky < 1) {
            throw new Error('Học kỳ phải là số nguyên dương');
        }
        if (!Number.isFinite(mon.sotinchi) || mon.sotinchi <= 0) {
            throw new Error('Số tín chỉ phải lớn hơn 0');
        }
        if (!Number.isFinite(mon.sotinchi_thuchanh) || mon.sotinchi_thuchanh < 0 || mon.sotinchi_thuchanh > mon.sotinchi) {
            throw new Error('Số tín chỉ thực hành phải từ 0 đến tổng số tín chỉ');
        }
        if (!Object.values(LoaiMonHocPhi).includes(mon.loai_mon)) {
            throw new Error('Loại môn học không hợp lệ');
        }
    }

    private tinhNtchp(mon: HocphiCtdtMonhoc, danhSachHeSo: any[], linhVuc?: LinhVucHocPhi): { n_tchp: number; ma_heso_ap_dung: string[] } {
        const maHeso = Object.values(MA_HESO_TCHP).find(ma => String(mon.loai_mon) === ma);
        if (maHeso) {
            return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, maHeso);
        }
        // Giữ nguyên cách tính của dữ liệu cũ; không tự chuyển đổi tiền đã lưu.
        switch (mon.loai_mon) {
            case LoaiMonHocPhi.THUC_TAP_DOANH_NGHIEP_1:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HTT_DN1);
            case LoaiMonHocPhi.THUC_TAP_KHAC:
                if (!linhVuc || !Object.values(LinhVucHocPhi).includes(linhVuc)) {
                    throw new Error('Thiếu lĩnh vực đào tạo để tính thực tập khác');
                }
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo,
                    linhVuc === LinhVucHocPhi.CONG_NGHE_KY_THUAT ? MA_HESO_TCHP.HTT_CNKT : MA_HESO_TCHP.HTT_KHAC);
            case LoaiMonHocPhi.TIEU_LUAN:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_TIEU_LUAN);
            case LoaiMonHocPhi.BAI_TAP_LON:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_BAI_TAP_LON);
            case LoaiMonHocPhi.THUC_TAP_TRAI_NGHIEM:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_THUC_TAP_TRAI_NGHIEM);
            case LoaiMonHocPhi.THUC_HANH:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_THUC_HANH);
            case LoaiMonHocPhi.THI_NGHIEM:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_THI_NGHIEM);
            case LoaiMonHocPhi.NGOAI_NGU:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_NGOAI_NGU);
            case LoaiMonHocPhi.DO_AN:
            case LoaiMonHocPhi.DO_AN_TOT_NGHIEP:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_DO_AN);
            case LoaiMonHocPhi.KHOA_LUAN_TOT_NGHIEP:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_KHOA_LUAN_TOT_NGHIEP);
            case LoaiMonHocPhi.NGOAI_NGU_BO_TRO:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_BO_TRO);
            case LoaiMonHocPhi.GIAO_DUC_THE_CHAT:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_GDTC);
            case LoaiMonHocPhi.GIAO_DUC_QUOC_PHONG_AN:
                return this.tinhTheoHeSo(mon.sotinchi, danhSachHeSo, MA_HESO_TCHP.HS_GDQP_AN);
            case LoaiMonHocPhi.MIEN_PHI:
                return { n_tchp: mon.sotinchi, ma_heso_ap_dung: [] };
            default: {
                const hsLyThuyet = this.layHeSo(danhSachHeSo, MA_HESO_TCHP.HS_LY_THUYET);
                const hsThucHanh = this.layHeSo(danhSachHeSo, MA_HESO_TCHP.HS_THUC_HANH);
                return {
                    n_tchp: (mon.sotinchi - mon.sotinchi_thuchanh) * hsLyThuyet + mon.sotinchi_thuchanh * hsThucHanh,
                    ma_heso_ap_dung: [MA_HESO_TCHP.HS_LY_THUYET, MA_HESO_TCHP.HS_THUC_HANH]
                };
            }
        }
    }

    private tinhTheoHeSo(soTinChi: number, danhSachHeSo: any[], maHeso: MA_HESO_TCHP): { n_tchp: number; ma_heso_ap_dung: string[] } {
        return { n_tchp: soTinChi * this.layHeSo(danhSachHeSo, maHeso), ma_heso_ap_dung: [maHeso] };
    }

    private layHeSo(danhSachHeSo: any[], maHeso: MA_HESO_TCHP): number {
        const item = danhSachHeSo.find(value => value?.ma_heso === maHeso);
        if (!item || !this.laSoKhongAm(item.gia_tri)) {
            throw new Error(`Thiếu hoặc sai hệ số ${maHeso}`);
        }
        return item.gia_tri;
    }

    private kiemTraSoKhongAm(value: unknown, tenTruong: string): number {
        if (!this.laSoKhongAm(value)) {
            throw new Error(`${tenTruong} phải là số không âm`);
        }
        return value;
    }

    private laSoKhongAm(value: unknown): value is number {
        return typeof value === 'number' && Number.isFinite(value) && value >= 0;
    }
}

