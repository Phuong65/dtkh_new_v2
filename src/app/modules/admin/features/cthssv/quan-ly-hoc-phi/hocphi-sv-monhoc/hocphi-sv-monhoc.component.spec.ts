import { of, Subject, throwError } from 'rxjs';
import { TemplateRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HocphiSvMonhocComponent } from './hocphi-sv-monhoc.component';
import { ElngUserProfileService } from '@shared/services/elearning-user-profile.service';
import { NotificationService } from '@core/services/notification.service';
import { HocPhiSvMonhocService } from '@shared/services/hoc-phi/hocphi-sv-monhoc.service';
import { HocPhiCtdtMonhocService } from '@shared/services/hoc-phi/hocphi-ctdt-monhoc.service';
import { HocPhiCtdtHesoService } from '@shared/services/hoc-phi/hocphi-ctdt-heso.service';
import { HocPhiCalculatorService } from '@shared/services/hoc-phi/hocphi-calculator.service';
import { ElngUserProfile } from '@shared/models/elng-user-profile';
import { HocPhiSvMonhoc } from '@shared/models/hoc-phi/hocphi-sv-monhoc.model';
import { DANH_SACH_HESO_TCHP_MAC_DINH, LoaiMonHocPhi } from '@shared/models/hoc-phi/hocphi-ctdt-heso.model';

describe('HocphiSvMonhocComponent student tuition', () => {
    let component: HocphiSvMonhocComponent;
    let profiles: jasmine.SpyObj<ElngUserProfileService>;
    let registrations: jasmine.SpyObj<HocPhiSvMonhocService>;
    let courses: jasmine.SpyObj<HocPhiCtdtMonhocService>;
    let config: jasmine.SpyObj<HocPhiCtdtHesoService>;
    let notification: jasmine.SpyObj<NotificationService>;
    let sidebarClosed: Subject<string>;
    let deleteConfirmation = true;
    const student = (code: string): ElngUserProfile => ({
        id: 1, user_id: 2, student_code: code, full_name: 'Sinh viên mẫu', full_name_slug: '',
        name: 'Mẫu', birthday: '', gender: '', address: ''
    });
    const registration = (id = 91, code = 'SV1', course = 'MAT140'): HocPhiSvMonhoc => ({
        id, ctdt_id: 10, masv: code, ma_hp: course, ten_hp: 'Toán', ten_lop_hp: 'Lớp A'
    });

    beforeEach(() => {
        profiles = jasmine.createSpyObj('profiles', ['getUserProfileByPageNewV2']);
        registrations = jasmine.createSpyObj('registrations', ['getDataByPageNew', 'delete']);
        courses = jasmine.createSpyObj('courses', ['getDataByPageNew', 'delete']);
        config = jasmine.createSpyObj('config', ['getTheoCtdt']);
        profiles.getUserProfileByPageNewV2.and.returnValue(of({ data: [student('SV1'), student('SV2')], recordsFiltered: 2 }));
        registrations.getDataByPageNew.and.returnValue(of({ data: [registration()], recordsFiltered: 1 }));
        courses.getDataByPageNew.and.returnValue(of({ data: [{
            id: 7, ctdt_id: 10, nganh_id: 20, ma_mon: 'MAT140', ten_mon: 'Toán', hocky: 1,
            sotinchi: 3, sotinchi_thuchanh: 0, donvi: 'CNTT', loai_mon: LoaiMonHocPhi.HS_LY_THUYET
        }], recordsFiltered: 1 }));
        config.getTheoCtdt.and.returnValue(of({
            dongia: 100000, heso_lhp: 1, heso_truotgia: 1, heso_tchp: DANH_SACH_HESO_TCHP_MAC_DINH
        }));
        sidebarClosed = new Subject<string>();
        notification = jasmine.createSpyObj<NotificationService>('NotificationService',
            ['openSideNavigationMenu', 'closeSideNavigationMenu', 'onSideNavigationMenuClosed', 'confirmDelete', 'isProcessing']);
        deleteConfirmation = true;
        notification.confirmDelete.and.callFake(() => Promise.resolve(deleteConfirmation));
        notification.onSideNavigationMenuClosed.and.returnValue(sidebarClosed.asObservable());
        component = new HocphiSvMonhocComponent(profiles, registrations, courses, config, new HocPhiCalculatorService(), notification);
        component.ctdt = { id: 10, nganh_id: 20, donvi_id: 1, title: 'CTĐT', code: 'CT', khoa: 'K20', he_daotao: 'DH', nam_hoc: '2026_2027', status: 1 };
        component.tenNganh = 'Công nghệ thông tin';
        component.templateChiTietSinhVien = {} as TemplateRef<unknown>;
    });
    afterEach(() => component.ngOnDestroy());

    it('opens detail through NotificationService template and closes through the same service', () => {
        component.taiDanhSach();
        component.moChiTiet(component.danhSach[0]);
        expect(notification.openSideNavigationMenu).toHaveBeenCalledWith(jasmine.objectContaining({
            name: 'hocphi-student-detail', template: component.templateChiTietSinhVien
        }));
        component.dongChiTiet();
        expect(notification.closeSideNavigationMenu).toHaveBeenCalledWith('hocphi-student-detail');
    });

    it('clears selected detail when dashboard closes the sidebar overlay', () => {
        component.taiDanhSach();
        component.moChiTiet(component.danhSach[0]);
        sidebarClosed.next('hocphi-student-detail');
        expect(component.hienChiTiet).toBeFalse();
        expect(component.sinhVienChiTiet).toBeNull();
    });

    it('loads registrations only after the selected student page returns', () => {
        const pending = new Subject<{ data: ElngUserProfile[]; recordsFiltered: number }>();
        profiles.getUserProfileByPageNewV2.and.returnValue(pending);
        component.taiDanhSach();
        expect(registrations.getDataByPageNew).not.toHaveBeenCalled();
        pending.next({ data: [student('SV1')], recordsFiltered: 1 });
        pending.complete();
        expect(registrations.getDataByPageNew).toHaveBeenCalledTimes(1);
        const registrationQuery = registrations.getDataByPageNew.calls.mostRecent().args[0];
        expect(registrationQuery.condition[0].value).toBe('10');
        expect(registrationQuery.set).toContain({ label: 'include_by', value: 'masv' });
        expect(registrationQuery.set).toContain({ label: 'include', value: 'SV1' });
        expect(profiles.getUserProfileByPageNewV2.calls.first().args[0].condition).toEqual([
            jasmine.objectContaining({ conditionName: 'khoadaotao', value: '20', orWhere: 'and' }),
            jasmine.objectContaining({ conditionName: 'category_name', value: 'Công nghệ thông tin', orWhere: 'and' })
        ]);
    });

    it('loads only page 1 initially and loads page 2 only when selected', () => {
        profiles.getUserProfileByPageNewV2.and.returnValue(of({ data: [student('SV1')], recordsFiltered: 401 }));
        component.taiDanhSach();
        expect(profiles.getUserProfileByPageNewV2).toHaveBeenCalledTimes(1);
        expect(profiles.getUserProfileByPageNewV2.calls.first().args[0].page).toBe('1');
        expect(profiles.getUserProfileByPageNewV2.calls.first().args[0].set).toContain({ label: 'limit', value: '20' });
        expect(component.tongSinhVien).toBe(401);
        component.doiTrang({ page: 1 });
        expect(profiles.getUserProfileByPageNewV2).toHaveBeenCalledTimes(2);
        expect(profiles.getUserProfileByPageNewV2.calls.mostRecent().args[0].page).toBe('2');
    });

    it('reuses cached courses and fee config when moving to another student page', () => {
        component.taiDanhSach();
        component.doiTrang({ page: 1 });
        expect(courses.getDataByPageNew).toHaveBeenCalledTimes(1);
        expect(config.getTheoCtdt).toHaveBeenCalledTimes(1);
        expect(registrations.getDataByPageNew).toHaveBeenCalledTimes(2);
    });

    it('skips registration query for an empty student page', () => {
        profiles.getUserProfileByPageNewV2.and.returnValue(of({ data: [], recordsFiltered: 0 }));
        component.taiDanhSach();
        expect(registrations.getDataByPageNew).not.toHaveBeenCalled();
        expect(component.danhSach).toEqual([]);
    });

    it('loads shared CTDT data before querying students', () => {
        const pending = new Subject<null>();
        config.getTheoCtdt.and.returnValue(pending);
        component.taiDanhSach();
        expect(profiles.getUserProfileByPageNewV2).not.toHaveBeenCalled();
        pending.next(null);
        pending.complete();
        expect(profiles.getUserProfileByPageNewV2).toHaveBeenCalledTimes(1);
    });

    it('invalidates shared data after Excel import refresh without resetting selected page', () => {
        component.ngOnChanges();
        component.doiTrang({ page: 1 });
        component.refreshVersion = 1;
        component.ngOnChanges();
        expect(component.trang).toBe(2);
        expect(courses.getDataByPageNew).toHaveBeenCalledTimes(2);
        expect(config.getTheoCtdt).toHaveBeenCalledTimes(2);
    });

    it('reloads CTDT data after changing programs', () => {
        component.ngOnChanges();
        component.ctdt = { ...component.ctdt!, id: 99 };
        component.ngOnChanges();
        expect(config.getTheoCtdt.calls.allArgs()).toEqual([[10], [99]]);
        expect(courses.getDataByPageNew).toHaveBeenCalledTimes(2);
    });

    it('retries a failed config load rather than caching failure', () => {
        config.getTheoCtdt.and.returnValues(throwError(() => new Error('network')), of(null));
        component.taiDanhSach();
        expect(profiles.getUserProfileByPageNewV2).not.toHaveBeenCalled();
        component.taiDanhSach();
        expect(component.loi).toBe('');
        expect(profiles.getUserProfileByPageNewV2).toHaveBeenCalledTimes(1);
    });

    it('shows students without registrations and calculates saved tuition', () => {
        component.taiDanhSach();
        expect(component.danhSach).toHaveSize(2);
        expect(component.danhSach[0]).toEqual(jasmine.objectContaining({ soMon: 1, tongTinChi: 3, tongTien: 300000 }));
        expect(component.danhSach[1]).toEqual(jasmine.objectContaining({ soMon: 0, tongTinChi: 0, tongTien: 0 }));
        component.moChiTiet(component.danhSach[0]);
        expect(component.hienChiTiet).toBeTrue();
        expect(component.sinhVienChiTiet!.monHoc[0].dangKy.id).toBe(91);
    });

    it('does not turn unmatched courses into zero fees', () => {
        registrations.getDataByPageNew.and.returnValue(of({ data: [registration(91, 'SV1', 'UNKNOWN')], recordsFiltered: 1 }));
        component.taiDanhSach();
        expect(component.danhSach[0].tongTien).toBeNull();
        expect(component.danhSach[0].tongTinChi).toBeNull();
        expect(component.danhSach[0].monHoc[0].loi).toBeTruthy();
    });

    it('groups student courses by semester with per-semester totals', () => {
        registrations.getDataByPageNew.and.returnValue(of({ data: [
            registration(91, 'SV1', 'MAT140'), registration(92, 'SV1', 'ENG101')
        ], recordsFiltered: 2 }));
        courses.getDataByPageNew.and.returnValue(of({ data: [
            { id: 7, ctdt_id: 10, nganh_id: 20, ma_mon: 'MAT140', ten_mon: 'Toán', hocky: 2,
                sotinchi: 3, sotinchi_thuchanh: 0, donvi: 'CNTT', loai_mon: LoaiMonHocPhi.HS_LY_THUYET },
            { id: 8, ctdt_id: 10, nganh_id: 20, ma_mon: 'ENG101', ten_mon: 'Anh văn', hocky: 1,
                sotinchi: 2, sotinchi_thuchanh: 0, donvi: 'CNTT', loai_mon: LoaiMonHocPhi.HS_LY_THUYET }
        ], recordsFiltered: 2 }));
        component.taiDanhSach();

        const chiTiet = component.danhSach[0];
        expect(chiTiet.soMon).toBe(2);
        expect(chiTiet.tongTinChi).toBe(5);
        expect(chiTiet.tongTien).toBe(500000);
        expect(chiTiet.monHocTheoHocKy.map(item => item.hocKy)).toEqual([1, 2]);
        expect(chiTiet.monHocTheoHocKy[0].monHoc[0].tinhPhi!.n_tchp).toBe(2);
        expect(chiTiet.monHocTheoHocKy[0].tongTinChi).toBe(2);
        expect(chiTiet.monHocTheoHocKy[0].tongTien).toBe(200000);
        expect(chiTiet.monHocTheoHocKy[1].tongTinChi).toBe(3);
        expect(chiTiet.monHocTheoHocKy[1].tongTien).toBe(300000);
    });

    it('marks semester totals unknown when a course cannot be resolved', () => {
        registrations.getDataByPageNew.and.returnValue(of({ data: [
            registration(91, 'SV1', 'UNKNOWN')
        ], recordsFiltered: 1 }));
        component.taiDanhSach();

        const semester = component.danhSach[0].monHocTheoHocKy[0];
        expect(semester.hocKy).toBeNull();
        expect(semester.tongTinChi).toBeNull();
        expect(semester.tongTien).toBeNull();
    });

    it('renders summary, semester rows and N_TCHP in the detail table', async () => {
        await TestBed.configureTestingModule({
            imports: [HocphiSvMonhocComponent],
            providers: [
                { provide: ElngUserProfileService, useValue: profiles },
                { provide: HocPhiSvMonhocService, useValue: registrations },
                { provide: HocPhiCtdtMonhocService, useValue: courses },
                { provide: HocPhiCtdtHesoService, useValue: config },
                { provide: NotificationService, useValue: notification }
            ]
        }).compileComponents();
        const fixture = TestBed.createComponent(HocphiSvMonhocComponent);
        const instance = fixture.componentInstance;
        instance.ctdt = component.ctdt;
        instance.tenNganh = component.tenNganh;
        fixture.detectChanges();
        instance.taiDanhSach();
        instance.moChiTiet(instance.danhSach[0]);
        const view = instance.templateChiTietSinhVien!.createEmbeddedView({});
        view.detectChanges();
        const root = view.rootNodes.find(node => node.nodeType === Node.ELEMENT_NODE) as HTMLElement;

        expect(root.querySelector('.student-tuition-summary')!.textContent).toContain('Tổng số môn học');
        expect(root.querySelector('.semester-header-row')!.textContent).toContain('Học kỳ 1');
        expect(root.querySelector('.semester-total-row')!.textContent).toContain('300,000 VND');
        expect(root.textContent).toContain('N_TCHP');
        const cells = root.querySelectorAll('.semester-course-table tbody tr')[1].querySelectorAll('td');
        expect(cells[3].textContent!.trim()).toBe('3');
        view.destroy();
        fixture.destroy();
    });

    it('validates credits before rendering numbers', () => {
        expect(component.laTinChiHopLe(3)).toBeTrue();
        [0, -1, NaN, Infinity, null, undefined, '3'].forEach(value => {
            expect(component.laTinChiHopLe(value)).toBeFalse();
        });
    });

    it('keeps credits but shows unknown fees when saved fee config is missing', () => {
        config.getTheoCtdt.and.returnValue(of(null));
        component.taiDanhSach();
        expect(component.danhSach[0].tongTinChi).toBe(3);
        expect(component.danhSach[0].tongTien).toBeNull();
    });

    it('filters registrations from other programs and students', () => {
        registrations.getDataByPageNew.and.returnValue(of({ data: [registration(), { ...registration(92), ctdt_id: 99 }, registration(93, 'OTHER')], recordsFiltered: 3 }));
        component.taiDanhSach();
        expect(component.danhSach[0].soMon).toBe(1);
    });

    it('removes locally, deletes by registration id only and reloads on success', async () => {
        const pending = new Subject<number>();
        registrations.delete.and.returnValue(pending);
        component.taiDanhSach();
        component.moChiTiet(component.danhSach[0]);
        await component.yeuCauXoa(component.sinhVienChiTiet!.monHoc[0]);
        expect(registrations.delete).toHaveBeenCalledOnceWith(91);
        expect(courses.delete).not.toHaveBeenCalled();
        expect(component.sinhVienChiTiet!.soMon).toBe(0);
        expect(component.sinhVienChiTiet!.monHocTheoHocKy).toEqual([]);
        expect(component.danhSach[0].tongTien).toBe(0);
        registrations.getDataByPageNew.and.returnValue(of({ data: [], recordsFiltered: 0 }));
        pending.next(1);
        pending.complete();
        expect(registrations.getDataByPageNew).toHaveBeenCalledTimes(2);
        expect(profiles.getUserProfileByPageNewV2.calls.mostRecent().args[0].page).toBe('1');
    });

    it('reloads page 2 after deletion without resetting to page 1', async () => {
        profiles.getUserProfileByPageNewV2.and.returnValue(of({ data: [student('SV1')], recordsFiltered: 401 }));
        registrations.delete.and.returnValue(of(1));
        component.doiTrang({ page: 1 });
        component.moChiTiet(component.danhSach[0]);
        registrations.getDataByPageNew.and.returnValue(of({ data: [], recordsFiltered: 0 }));
        await component.yeuCauXoa(component.sinhVienChiTiet!.monHoc[0]);
        expect(component.trang).toBe(2);
        expect(profiles.getUserProfileByPageNewV2.calls.allArgs().map(args => args[0].page)).toEqual(['2', '2']);
        expect(component.hienChiTiet).toBeTrue();
        expect(component.sinhVienChiTiet!.tongTien).toBe(0);
    });

    it('does not restore old student data when deletion fails after context changes', async () => {
        const pending = new Subject<number>();
        registrations.delete.and.returnValue(pending);
        component.taiDanhSach();
        component.moChiTiet(component.danhSach[0]);
        await component.yeuCauXoa(component.sinhVienChiTiet!.monHoc[0]);
        component.ctdt = null;
        component.ngOnChanges();
        pending.error(new Error('network'));
        expect(component.danhSach).toEqual([]);
        expect(component.sinhVienChiTiet).toBeNull();
    });

    it('rejects duplicate course codes instead of picking an arbitrary fee', () => {
        courses.getDataByPageNew.and.returnValue(of({ data: [
            { id: 7, ctdt_id: 10, nganh_id: 20, ma_mon: 'MAT140', ten_mon: 'Toán', hocky: 1,
                sotinchi: 3, sotinchi_thuchanh: 0, donvi: 'CNTT', loai_mon: LoaiMonHocPhi.HS_LY_THUYET },
            { id: 8, ctdt_id: 10, nganh_id: 20, ma_mon: 'MAT140', ten_mon: 'Toán', hocky: 2,
                sotinchi: 4, sotinchi_thuchanh: 0, donvi: 'CNTT', loai_mon: LoaiMonHocPhi.HS_LY_THUYET }
        ], recordsFiltered: 2 }));
        component.taiDanhSach();
        expect(component.danhSach[0].tongTien).toBeNull();
        expect(component.danhSach[0].monHoc[0].loi).toContain('trùng');
    });

    it('reports registration load failure rather than showing zero totals', () => {
        registrations.getDataByPageNew.and.returnValue(throwError(() => new Error('network')));
        component.taiDanhSach();
        expect(component.danhSach).toEqual([]);
        expect(component.dangTai).toBeFalse();
        expect(component.loi).toBeTruthy();
    });

    it('restores local state if deletion fails', async () => {
        registrations.delete.and.returnValue(throwError(() => new Error('network')));
        component.taiDanhSach();
        component.moChiTiet(component.danhSach[0]);
        await component.yeuCauXoa(component.sinhVienChiTiet!.monHoc[0]);
        expect(component.sinhVienChiTiet!.tongTien).toBe(300000);
        expect(component.sinhVienChiTiet!.soMon).toBe(1);
        expect(component.loi).toBeTruthy();
    });

    it('does not delete without explicit selection and confirmation', async () => {
        component.taiDanhSach();
        notification.confirmDelete.and.resolveTo(false);
        component.moChiTiet(component.danhSach[0]);
        await component.yeuCauXoa(component.sinhVienChiTiet!.monHoc[0]);
        expect(registrations.delete).not.toHaveBeenCalled();
    });

    it('does not query unfiltered profiles when cohort or major is missing', () => {
        component.tenNganh = '';
        component.taiDanhSach();
        expect(profiles.getUserProfileByPageNewV2).not.toHaveBeenCalled();
        expect(component.loi).toBeTruthy();
    });

    it('cancels stale requests on input changes', () => {
        const pending = new Subject<{ data: ElngUserProfile[]; recordsFiltered: number }>();
        profiles.getUserProfileByPageNewV2.and.returnValue(pending);
        component.taiDanhSach();
        component.ctdt = null;
        component.ngOnChanges();
        pending.next({ data: [student('SV1')], recordsFiltered: 1 });
        pending.complete();
        expect(registrations.getDataByPageNew).not.toHaveBeenCalled();
        expect(component.danhSach).toEqual([]);
    });
});
