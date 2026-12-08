import { HocphiCtdtMonhoc } from '@modules/shared/models/hoc-phi/hocphi-ctdt-monhoc.model';
import { KhoiKienThucOption, NHOM_HOC_PHAN } from '@modules/shared/models/hoc-phi/hocphi-khoi-kien-thuc.model';

interface MonHocSortItem {
    monHoc: HocphiCtdtMonhoc;
    viTriNguon: number;
    thuTuNhom: number;
    thuTuHocKy: number;
}

export function taoDanhSachMonHocHienThi(
    monHoc: readonly HocphiCtdtMonhoc[],
    nhomMonOptions: readonly KhoiKienThucOption[] = NHOM_HOC_PHAN
): HocphiCtdtMonhoc[] {
    const thuTuNhomMon = new Map<string, number>();
    nhomMonOptions.forEach((option, index) => {
        const key = String(option.value);
        if (!thuTuNhomMon.has(key)) {
            thuTuNhomMon.set(key, index);
        }
    });

    const thuTuNhomMonKhac = new Map<string, number>();
    const items: MonHocSortItem[] = monHoc.map((item, viTriNguon) => {
        const nhomMon = String(item.khoikienthuc ?? '');
        let thuTuNhom = thuTuNhomMon.get(nhomMon);
        if (thuTuNhom === undefined) {
            if (!thuTuNhomMonKhac.has(nhomMon)) {
                thuTuNhomMonKhac.set(nhomMon, thuTuNhomMonKhac.size);
            }
            thuTuNhom = nhomMonOptions.length + thuTuNhomMonKhac.get(nhomMon)!;
        }

        const hocKy = Number(item.hocky);
        return {
            monHoc: item,
            viTriNguon,
            thuTuNhom,
            thuTuHocKy: Number.isFinite(hocKy) && hocKy >= 1 ? hocKy : Number.POSITIVE_INFINITY
        };
    });

    return items
        .sort((left, right) => left.thuTuNhom - right.thuTuNhom
            || left.thuTuHocKy - right.thuTuHocKy
            || left.viTriNguon - right.viTriNguon)
        .map(item => item.monHoc);
}

export function danhSoThuTuMonHoc(monHoc: readonly HocphiCtdtMonhoc[]): number[] {
    const ketQua: number[] = [];
    let nhomMonTruoc: string | undefined;
    let soThuTu = 0;

    monHoc.forEach(item => {
        const nhomMon = String(item.khoikienthuc ?? '');
        if (nhomMon !== nhomMonTruoc) {
            nhomMonTruoc = nhomMon;
            soThuTu = 1;
        } else {
            soThuTu += 1;
        }
        ketQua.push(soThuTu);
    });

    return ketQua;
}
