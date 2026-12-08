import { FormBuilder } from '@angular/forms';
import { NotificationService } from '@core/services/notification.service';
import { CategoriesService, Category } from '@modules/shared/services/categories.service';
import { DonViService } from '@modules/shared/services/don-vi.service';
import { DANH_SACH_HESO_TCHP_MAC_DINH, LoaiMonHocPhi } from '@modules/shared/models/hoc-phi/hocphi-ctdt-heso.model';
import { HocphiCtdtMonhoc } from '@modules/shared/models/hoc-phi/hocphi-ctdt-monhoc.model';
import { HocPhiCalculatorService } from '@shared/services/hoc-phi/hocphi-calculator.service';
import { HocPhiCtdtService } from '@shared/services/hoc-phi/hocphi-ctdt.service';
import { HocPhiCtdtHesoService } from '@shared/services/hoc-phi/hocphi-ctdt-heso.service';
import { HocPhiCtdtMonhocService } from '@shared/services/hoc-phi/hocphi-ctdt-monhoc.service';
import { HocPhiExcelExportService } from '@shared/services/hoc-phi/hocphi-excel-export.service';
import { of, Subject, throwError } from 'rxjs';
import { ElngUserProfileService } from '@shared/services/elearning-user-profile.service';
import { ElngUserProfile } from '@shared/models/elng-user-profile';
import { HocPhiSvMonhocService } from '@shared/services/hoc-phi/hocphi-sv-monhoc.service';
import { HocPhiSvMonhocImportRow } from './hocphi-sv-monhoc-import.util';
import { QuanLyHocPhiComponent } from './quan-ly-hoc-phi.component';

describe('QuanLyHocPhiComponent course form without examination format', () => {
    let component: QuanLyHocPhiComponent;
    let monhocService: jasmine.SpyObj<HocPhiCtdtMonhocService>;
    let calculator: jasmine.SpyObj<HocPhiCalculatorService>;
    let notification: jasmine.SpyObj<NotificationService>;
    let profiles: jasmine.SpyObj<ElngUserProfileService>;
    let registrations: jasmine.SpyObj<HocPhiSvMonhocService>;
    const registration = (code: string, sheet = 'Lớp A', line = 2): HocPhiSvMonhocImportRow => ({
        ctdt_id: 10, masv: code, ma_hp: 'MAT140', ten_hp: 'Toán', ten_lop_hp: sheet,
        sheet_name: sheet, so_dong: line, ho_ten: 'Sinh viên mẫu', hop_le: true,
        student_found: true, danh_sach_loi: []
    });

    const formValue = () => ({
        ma_mon: 'MH01', ten_mon: 'Cơ sở dữ liệu', hocky: 1,
        sotinchi: 3, sotinchi_thuchanh: 1, donvi: 'CNTT',
        loai_mon: LoaiMonHocPhi.HS_LY_THUYET, khoikienthuc: 'csn' as const
    });
    const legacyCourse = (): HocphiCtdtMonhoc & { hinhthucthi: string } => ({
        ...formValue(), id: 41, ctdt_id: 10, nganh_id: 20, hinhthucthi: 'legacy-exam'
    });

    beforeEach(() => {
        monhocService = jasmine.createSpyObj<HocPhiCtdtMonhocService>(
            'HocPhiCtdtMonhocService', ['create', 'update', 'getDataByPageNew']
        );
        monhocService.create.and.returnValue(of(42));
        monhocService.update.and.returnValue(of(41));
        monhocService.getDataByPageNew.and.returnValue(of({ data: [], recordsFiltered: 0 }));
        notification = jasmine.createSpyObj<NotificationService>('NotificationService', ['toastError', 'toastSuccess', 'toastInfo', 'confirm', 'loadingAnimationV2', 'disableLoadingAnimationV2']);
        profiles = jasmine.createSpyObj<ElngUserProfileService>('ElngUserProfileService', ['getUserProfileByPageNewV2']);
        registrations = jasmine.createSpyObj<HocPhiSvMonhocService>('HocPhiSvMonhocService', ['create']);
        registrations.create.and.returnValue(of(1));
        calculator = jasmine.createSpyObj<HocPhiCalculatorService>(
            'HocPhiCalculatorService', ['tinhHocPhiMon', 'tinhTongHocPhi']
        );
        calculator.tinhHocPhiMon.and.callFake(mon => ({
            ...mon, n_tchp: 3, ma_heso_ap_dung: [], dongia_ap_dung: 100000,
            heso_lhp_ap_dung: 1, heso_truotgia_ap_dung: 1, thanh_tien: 300000
        }));
        calculator.tinhTongHocPhi.and.returnValue({
            danhSachMonTinh: [], tongTinChi: 0, tongNchp: 0, tongHocPhi: 0
        });
        component = new QuanLyHocPhiComponent(
            new FormBuilder(), notification,
            jasmine.createSpyObj<HocPhiCtdtService>('HocPhiCtdtService', ['getDataByPageNew']),
            jasmine.createSpyObj<HocPhiCtdtHesoService>('HocPhiCtdtHesoService', ['create']),
            monhocService, {} as HocPhiExcelExportService, calculator,
            jasmine.createSpyObj<DonViService>('DonViService', ['getDonviByPageNew']),
            jasmine.createSpyObj<CategoriesService>('CategoriesService', ['getDataByPageNew']),
            profiles,
            registrations
        );
        component.selectedCtdt = {
            id: 10, nganh_id: 20, donvi_id: 1, title: 'Công nghệ thông tin', code: 'CNTT',
            he_daotao: 'DH', khoa: 'K20', nam_hoc: '2025_2026', status: 1
        };
        component.listNganh = [{ id: 20, title: 'Công nghệ thông tin' } as Category];
        component.canCauHinh = true;
        component.formHeSo.patchValue({ dongia: 100000, heso_lhp: 1, heso_truotgia: 1 });
        component.danhSachChiSo = DANH_SACH_HESO_TCHP_MAC_DINH.map(item => ({ ...item }));
    });

    afterEach(() => component.ngOnDestroy());

    it('không gọi API khi chỉ mở dialog import', () => {
        component.moDialogSvMonhoc();
        expect(profiles.getUserProfileByPageNewV2).not.toHaveBeenCalled();
        expect(component.hienDialogSvMonhoc).toBeTrue();
    });

    it('lọc sheet trước khi phân trang đúng 200 dòng', () => {
        component.danhSachSvMonhoc = [registration('OTHER', 'Lớp B'),
            ...Array.from({ length: 201 }, (_, i) => registration(`SV${i}`, 'Lớp A', i + 2))];
        component.tenSheetSvMonhoc = 'Lớp A';
        component.locSheetSvMonhoc();
        expect(component.tongSvMonhocDaLoc).toBe(201);
        expect(component.danhSachSvMonhocHienThi.length).toBe(200);
        component.doiTrangSvMonhoc({ page: 1 });
        expect(component.danhSachSvMonhocHienThi.map(row => row.masv)).toEqual(['SV200']);
    });

    it('tải đủ trang 200 profile theo khoadaotao AND category_name, đối chiếu mã SV cục bộ', () => {
        const all = Array.from({ length: 401 }, (_, i) => ({ student_code: `SV${i}` } as ElngUserProfile));
        component.listNganh = [{ id: 20, title: 'Công nghệ thông tin' } as Category];
        profiles.getUserProfileByPageNewV2.and.callFake(option => {
            const start = (Number(option.page) - 1) * 200;
            return of({ data: all.slice(start, start + 200), recordsFiltered: all.length });
        });
        component['taiDanhSachSinhVien']([registration('SV400'), registration('OTHER')], component['svMonhocVersion']);
        const options = profiles.getUserProfileByPageNewV2.calls.allArgs().map(args => args[0]);
        expect(options.map(option => option.page)).toEqual(['1', '2', '3']);
        options.forEach(option => {
            expect(option.condition).toEqual([
                jasmine.objectContaining({ conditionName: 'khoadaotao', value: '20', condition: '=', orWhere: 'and' }),
                jasmine.objectContaining({ conditionName: 'category_name', value: 'Công nghệ thông tin', condition: '=', orWhere: 'and' })
            ]);
            expect(option.set).toContain({ label: 'limit', value: '200' });
            expect(option.set).toContain({ label: 'orderby', value: 'id' });
            expect(option.set).toContain({ label: 'order', value: 'ASC' });
            expect(option.set.some(set => set.label === 'include' || set.label === 'include_by')).toBeFalse();
        });
        expect(component.danhSachSvMonhoc[0].student_found).toBeTrue();
        expect(component.danhSachSvMonhoc[1].student_found).toBeFalse();
    });

    it('chuẩn hóa K20, k20 và 20 thành cùng khóa 20', () => {
        profiles.getUserProfileByPageNewV2.and.returnValue(of({ data: [], recordsFiltered: 0 }));
        ['K20', '20', ' k20 '].forEach(khoa => {
            component.selectedCtdt = { ...component.selectedCtdt!, khoa };
            component['taiDanhSachSinhVien']([registration('SV1')], component['svMonhocVersion']);
            expect(profiles.getUserProfileByPageNewV2.calls.mostRecent().args[0].condition[0].value).toBe('20');
        });
    });

    it('chặn query thiếu khóa hoặc ngành, không tải tất cả profile', () => {
        component.selectedCtdt = { ...component.selectedCtdt!, khoa: '' };
        component['taiDanhSachSinhVien']([registration('SV1')], component['svMonhocVersion']);
        component.selectedCtdt = { ...component.selectedCtdt!, khoa: 'K20', nganh_id: 0 };
        component['taiDanhSachSinhVien']([registration('SV1')], component['svMonhocVersion']);
        expect(profiles.getUserProfileByPageNewV2).not.toHaveBeenCalled();
        expect(component.danhSachSvMonhoc[0].hop_le).toBeFalse();
    });

    it('đóng dialog hủy request đang chạy và không tải trang tiếp theo', () => {
        const pending = new Subject<{ data: ElngUserProfile[]; recordsFiltered: number }>();
        profiles.getUserProfileByPageNewV2.and.returnValue(pending);
        component.moDialogSvMonhoc();
        component['taiDanhSachSinhVien']([registration('SV1')], component['svMonhocVersion']);
        component.dongDialogSvMonhoc();
        pending.next({ data: [], recordsFiltered: 400 });
        pending.complete();
        expect(profiles.getUserProfileByPageNewV2).toHaveBeenCalledTimes(1);
        expect(component.danhSachSvMonhoc).toEqual([]);
    });

    it('lỗi query không bị coi là sinh viên không tồn tại', () => {
        profiles.getUserProfileByPageNewV2.and.returnValue(throwError(() => new Error('network')));
        component['taiDanhSachSinhVien']([registration('SV1')], component['svMonhocVersion']);
        expect(component.danhSachSvMonhoc[0].danh_sach_loi).toContain('Không thể tải danh sách sinh viên theo khóa và ngành');
        expect(component.dangTaiSvMonhoc).toBeFalse();
    });

    it('không lưu khi vẫn đang kiểm tra sinh viên', async () => {
        component.danhSachSvMonhoc = [registration('SV1')];
        component.dangTaiSvMonhoc = true;
        await component.xacNhanLuuSvMonhoc();
        expect(notification.confirm).not.toHaveBeenCalled();
        expect(registrations.create).not.toHaveBeenCalled();
    });

    it('giữ kết quả sau lưu, không gán thành công cho dòng trùng bị loại', async () => {
        component.moDialogSvMonhoc();
        component.danhSachSvMonhoc = [registration('SV1'), {
            ...registration('SV1', 'Lớp A', 3), hop_le: false, danh_sach_loi: ['Trùng đăng ký môn học']
        }];
        await component.xacNhanLuuSvMonhoc();
        expect(registrations.create).toHaveBeenCalledTimes(1);
        expect(component.hienDialogSvMonhoc).toBeTrue();
        expect(component.danhSachSvMonhoc[0].da_luu).toBeTrue();
        expect(component.danhSachSvMonhoc[1].da_luu).not.toBeTrue();
        expect(Object.keys(registrations.create.calls.mostRecent().args[0]).sort())
            .toEqual(['ctdt_id', 'ma_hp', 'masv', 'ten_hp', 'ten_lop_hp']);
    });

    it('tiếp tục lưu khi một dòng lỗi, không tự retry dòng đã gửi', async () => {
        registrations.create.and.returnValues(throwError(() => new Error('network')), of(2));
        component.moDialogSvMonhoc();
        component.danhSachSvMonhoc = [registration('SV1'), registration('SV2', 'Lớp A', 3)];
        await component.xacNhanLuuSvMonhoc();
        expect(component.danhSachSvMonhoc[0].hop_le).toBeFalse();
        expect(component.danhSachSvMonhoc[1].da_luu).toBeTrue();
        await component.xacNhanLuuSvMonhoc();
        expect(registrations.create).toHaveBeenCalledTimes(2);
    });

    it('lưu trực tiếp từ nút xác nhận, không mở thêm modal xác nhận', () => {
        component.moDialogSvMonhoc();
        component.danhSachSvMonhoc = [registration('SV1')];
        component.xacNhanLuuSvMonhoc();
        expect(notification.confirm).not.toHaveBeenCalled();
        expect(registrations.create).toHaveBeenCalledTimes(1);
    });

    it('hiển thị Lý thuyết cho loại môn THONG_THUONG từ file import', () => {
        expect(component.tenLoaiMon(LoaiMonHocPhi.HS_LY_THUYET)).toBe('Lý thuyết');
        expect(component.tenLoaiMon(LoaiMonHocPhi.HS_TIEU_LUAN)).toBe('Tiểu luận');
    });

    it('chỉ cung cấp đúng mã và tên trong bộ hệ số mặc định', () => {
        expect(component.loaiMonOptions).toEqual(DANH_SACH_HESO_TCHP_MAC_DINH.map(item => ({
            value: item.ma_heso as LoaiMonHocPhi, label: item.ten_heso
        })));
    });

    it('buộc chọn lại nhóm cũ mơ hồ, không tự đổi học phí', () => {
        const mon = { ...legacyCourse(), loai_mon: LoaiMonHocPhi.DAI_CUONG };
        component.moFormSuaMon(mon);
        expect(component.formMonHoc.get('loai_mon')!.value).toBeNull();
        component.luuMonHoc();
        expect(monhocService.update).not.toHaveBeenCalled();
        expect(mon.loai_mon).toBe(LoaiMonHocPhi.DAI_CUONG);
    });

    it('chuyển mã cũ một hệ số sang mã chuẩn khi sửa', () => {
        component.moFormSuaMon({ ...legacyCourse(), loai_mon: LoaiMonHocPhi.DO_AN_TOT_NGHIEP });
        expect(component.formMonHoc.get('loai_mon')!.value).toBe(LoaiMonHocPhi.HS_DO_AN);
        component.luuMonHoc();
        expect(monhocService.update).toHaveBeenCalledWith(41, jasmine.objectContaining({ loai_mon: LoaiMonHocPhi.HS_DO_AN }));
    });

    it('chặn sao chép danh sách còn nhóm cũ trước khi tạo bất kỳ môn nào', () => {
        const courses = [legacyCourse(), { ...legacyCourse(), ma_mon: 'MH02', loai_mon: LoaiMonHocPhi.DAI_CUONG }];
        let error: Error | undefined;
        component.loopAddMonhoc(99, courses).subscribe({ error: value => error = value });
        expect(error?.message).toContain('loại môn');
        expect(monhocService.create).not.toHaveBeenCalled();
    });

    it('does not construct a hinhthucthi control', () => {
        expect(component.formMonHoc.get('hinhthucthi')).toBeNull();
        expect(Object.prototype.hasOwnProperty.call(component.formMonHoc.getRawValue(), 'hinhthucthi')).toBe(false);
    });

    it('opens a new course form without restoring the legacy examination field', () => {
        component.moFormSuaMon(legacyCourse());
        component.moFormThemMon();

        expect(component.monDangSua).toBeNull();
        expect(component.hienDialogMonHoc).toBe(true);
        expect(component.formMonHoc.get('hinhthucthi')).toBeNull();
        expect(component.formMonHoc.getRawValue()).toEqual({
            ma_mon: '', ten_mon: '', hocky: 1, sotinchi: 3, sotinchi_thuchanh: 0,
            donvi: '', loai_mon: null, khoikienthuc: null
        });
    });

    it('loads legacy courses for editing without adding hinhthucthi to the form', () => {
        const legacy = legacyCourse();
        component.moFormSuaMon(legacy);

        expect(component.hienDialogMonHoc).toBe(true);
        expect(component.formMonHoc.get('hinhthucthi')).toBeNull();
        expect(component.formMonHoc.getRawValue()).toEqual(formValue());
        expect(component.formMonHoc.valid).toBe(true);
        expect(legacy.hinhthucthi).toBe('legacy-exam');
    });

    it('previews a valid course using loai_mon without hinhthucthi', () => {
        component.moFormThemMon();
        component.formMonHoc.patchValue(formValue());

        const preview = component.monHocDuTinh;

        expect(component.formMonHoc.valid).toBe(true);
        expect(calculator.tinhHocPhiMon).toHaveBeenCalledTimes(1);
        expect(calculator.tinhHocPhiMon).toHaveBeenCalledWith(
            jasmine.objectContaining({ ...formValue(), ctdt_id: 10, nganh_id: 20 }),
            component.cauHinhDuTinh!, component.selectedCtdt!.linh_vuc_dao_tao
        );
        expect(preview).toEqual(jasmine.objectContaining({
            loai_mon: LoaiMonHocPhi.HS_LY_THUYET, thanh_tien: 300000
        }));
        expect(Object.prototype.hasOwnProperty.call(preview, 'hinhthucthi')).toBe(false);
    });

    it('creates a valid course without leaking a previously loaded legacy examination field', () => {
        component.moFormSuaMon(legacyCourse());
        component.moFormThemMon();
        component.formMonHoc.patchValue(formValue());

        component.luuMonHoc();

        expect(component.formMonHoc.valid).toBe(true);
        expect(monhocService.create).toHaveBeenCalledTimes(1);
        expect(monhocService.update).not.toHaveBeenCalled();
        const payload = monhocService.create.calls.mostRecent().args[0];
        expect(payload).toEqual(jasmine.objectContaining({ ...formValue(), ctdt_id: 10, nganh_id: 20 }));
        expect(Object.keys(payload)).not.toContain('hinhthucthi');
        expect(payload.id).toBeUndefined();
        expect(component.hienDialogMonHoc).toBe(false);
        expect(notification.toastError).not.toHaveBeenCalled();
    });

    it('updates a legacy course with the selected loai_mon but without hinhthucthi', () => {
        const legacy = legacyCourse();
        component.moFormSuaMon(legacy);
        component.formMonHoc.patchValue({ loai_mon: LoaiMonHocPhi.HS_TIEU_LUAN });

        component.luuMonHoc();

        expect(monhocService.update).toHaveBeenCalledTimes(1);
        expect(monhocService.update).toHaveBeenCalledWith(41, jasmine.objectContaining({
            ...formValue(), id: 41, ctdt_id: 10, nganh_id: 20, loai_mon: LoaiMonHocPhi.HS_TIEU_LUAN
        }));
        expect(monhocService.create).not.toHaveBeenCalled();
        const payload = monhocService.update.calls.mostRecent().args[1];
        expect(Object.keys(payload)).not.toContain('hinhthucthi');
        expect(legacy.hinhthucthi).toBe('legacy-exam');
        expect(component.hienDialogMonHoc).toBe(false);
        expect(notification.toastError).not.toHaveBeenCalled();
    });

    it('copies every legacy course with loai_mon but without hinhthucthi', () => {
        const courses = [
            legacyCourse(),
            { ...legacyCourse(), id: 42, ma_mon: 'MH02', loai_mon: LoaiMonHocPhi.HS_TIEU_LUAN }
        ];
        const completed = jasmine.createSpy('completed');

        component.loopAddMonhoc(99, courses).subscribe({ complete: completed });

        expect(completed).toHaveBeenCalledTimes(1);
        expect(monhocService.create).toHaveBeenCalledTimes(2);
        courses.forEach((course, index) => {
            const payload = monhocService.create.calls.argsFor(index)[0];
            expect(payload).toEqual({
                ...formValue(), ctdt_id: 99, nganh_id: 20,
                ma_mon: course.ma_mon, loai_mon: course.loai_mon
            } as unknown as HocphiCtdtMonhoc);
            expect(Object.keys(payload)).not.toContain('hinhthucthi');
        });
    });
});
