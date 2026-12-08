import { LoaiMonHocPhi } from '@modules/shared/models/hoc-phi/hocphi-ctdt-heso.model';
import { HocphiCtdtMonhoc } from '@modules/shared/models/hoc-phi/hocphi-ctdt-monhoc.model';
import { danhSoThuTuMonHoc, taoDanhSachMonHocHienThi } from './hocphi-monhoc-sort.util';

function taoMon(ma_mon: string, hocky: number, khoikienthuc: string): HocphiCtdtMonhoc {
    return {
        ctdt_id: 1,
        nganh_id: 1,
        ma_mon,
        ten_mon: `Môn ${ma_mon}`,
        hocky,
        sotinchi: 3,
        sotinchi_thuchanh: 0,
        donvi: 'Khoa mẫu',
        loai_mon: LoaiMonHocPhi.THONG_THUONG,
        khoikienthuc
    };
}

describe('danh sách môn học theo khối kiến thức', () => {
    it('gom môn theo thứ tự khối kiến thức và học kỳ', () => {
        const input = [
            taoMon('MH02', 2, 'nganh'),
            taoMon('MH01', 1, 'gddc'),
            taoMon('MH03', 1, 'nganh')
        ];

        expect(taoDanhSachMonHocHienThi(input).map(mon => mon.ma_mon)).toEqual(['MH01', 'MH03', 'MH02']);
    });

    it('đánh số thứ tự lại trong từng khối kiến thức', () => {
        const monHoc = [
            taoMon('MH01', 1, 'gddc'),
            taoMon('MH02', 1, 'nganh'),
            taoMon('MH03', 2, 'nganh')
        ];

        expect(danhSoThuTuMonHoc(monHoc)).toEqual([1, 1, 2]);
    });
});
