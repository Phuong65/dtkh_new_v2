import {Component, EventEmitter, Input, Output, ViewEncapsulation} from '@angular/core';
import {ComponentFixture, TestBed, fakeAsync, tick} from '@angular/core/testing';
import {HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi} from '@angular/common/http';
import {InterceptorsService} from '@core/services/interceptors.service';
import {ACCESS_TOKEN, getHost, X_APP_ID} from '@env';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {By} from '@angular/platform-browser';
import {provideRouter, Router} from '@angular/router';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {of, Subject, throwError} from 'rxjs';
import {providePrimeNG} from 'primeng/config';
import Lara from '@primeuix/themes/lara';
import {Popover} from 'primeng/popover';
import {AuthService} from '@core/services/auth.service';
import {HelperService} from '@core/services/helper.service';
import {NotificationService} from '@core/services/notification.service';
import {HttpParamsHeplerService} from '@core/services/http-params-hepler.service';
import {RoleService} from '@core/services/role.service';
import {UserService} from '@core/services/user.service';
import {SharedModule} from '@modules/shared/shared.module';
import {ClassesService} from '@modules/shared/services/classes.service';
import {ClassStudentService} from '@modules/shared/services/class-student.service';
import {ElnKhoaHocService} from '@modules/shared/services/elearning-khoa-hoc.service';
import {ElnChuyenMucService} from '@modules/shared/services/elearning-chuyen-muc.service';
import {ElngUserProfileService} from '@modules/shared/services/elearning-user-profile.service';
import {DonViService} from '@modules/shared/services/don-vi.service';
import {RptClassStudentPointsService} from '@modules/shared/services/rpt-class-student-points.service';
import {ResizingImageComponent} from '@modules/shared/components/resizing-image/resizing-image.component';
import {OvicDropdownComponent} from '@modules/shared/components/ovic-dropdown/ovic-dropdown.component';
import {FileService} from '@core/services/file.service';
import {OpenFileManagerService} from '@modules/shared/services/open-file-manager.service';
import {NgbModal} from '@ng-bootstrap/ng-bootstrap';
import {ROLES, ROUTERS} from '@modules/shared/utils/syscat';
import {QuanlyLophocphanV2Component} from './quanly-lophocphan-v2.component';

@Component({selector: 'ovic-dropdown', standalone: true, template: ''})
class DropdownStub {
    @Input() options: any; @Input() defaultValue: any; @Input() optionId: any;
    @Input() optionLabel: any; @Input() formField: any; @Input() placeholder: any;
    @Input() filter: any; @Input() showClear: any; @Input() filterBy: any;
    @Input() disabled: any; @Input() styleClass: any; @Input() scrollHeight: any;
    @Output() onChange = new EventEmitter<any>();
}
@Component({selector: 'resizing-image', standalone: true, template: ''})
class ImageStub {
    @Input() default: any; @Input() formField: any; @Input() aspectRatio: any;
}

// API được mock, PrimeNG table/tabs/popover/paginator và template feature là thật.
describe('QuanlyLophocphanV2 rebuild — contract bản gốc', () => {
    let fixture: ComponentFixture<QuanlyLophocphanV2Component>;
    let c: QuanlyLophocphanV2Component;
    let classes: any, students: any, roles: any, users: any, profiles: any, courses: any, categories: any, reports: any, notice: any;
    let auth: any, init: jasmine.Spy, formView: any;
    const rows = () => [
        {id: 101, name: 'Lớp A', category_id: 2, course_id: 11, manager_ids: '|7|8|', manager_info: 'GV A *,GV B', namhoc: '2025_2026', hocky: '2', sotinchi: '3'},
        {id: 102, name: 'Lớp B', category_id: 2, course_id: 12, manager_ids: '|7|', manager_info: 'GV A *', namhoc: '2025_2026', hocky: '2', sotinchi: '2'}
    ];
    const spy = (name: string, methods: string[]) => jasmine.createSpyObj(name, methods);
    const query = (s: string): HTMLElement => fixture.nativeElement.querySelector(s);
    const all = (s: string): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll(s));
    const render = () => { fixture.changeDetectorRef.markForCheck(); fixture.detectChanges(); };
    const wait = () => new Promise<void>(r => setTimeout(r, 450));
    const panel = () => document.querySelector('.lhp-filter')?.closest('.p-popover') as HTMLElement;
    const mountForm = () => {
        formView = c.createClass.createEmbeddedView({}); formView.detectChanges();
        formView.rootNodes.forEach((node: Node) => fixture.nativeElement.appendChild(node));
    };
    const fill = () => c.formClass.patchValue({category_id: 2, course_id: 11, name: 'Lop A', manager_ids: 7,
        manager_info: 'GV A *', kyhieu: 'A1', sotinchi: 3, namhoc: '2025_2026', hocky: 2} as any);

    beforeEach(async () => {
        classes = spy('classes', ['getClassesByCols', 'getClassesByPageNew', 'createDataClasses', 'updateDataClasses', 'deleteDataClasses']);
        students = spy('students', ['deleteClassStudentByCol']);
        roles = spy('roles', ['getRolesByPageNew']); users = spy('users', ['getUserByCol']);
        profiles = spy('profiles', ['getElngUserProfileByItem', 'getUserProfileByPageNewV2']);
        courses = spy('courses', ['getElnKhoaHocByCol', 'getKhoaHocByPageNew_2']);
        categories = spy('categories', ['getElnChuyenMucByCols']); reports = spy('reports', ['getDataByPageNew']);
        notice = spy('notice', ['isProcessing', 'toastError', 'toastWarning', 'toastSuccess', 'toastInfo', 'confirmDelete', 'openSideNavigationMenu', 'closeSideNavigationMenu']);
        auth = {user: {id: 7, donvi_id: 1, display_name: 'GV A'}, accessToken: 'test-only', roles: [{id: 4, name: ROLES.giangvien}],
            hasRouter: (role: string) => role === ROUTERS.daotao, userCanAdd: () => true, userCanEdit: () => true, userCanDelete: () => true};
        roles.getRolesByPageNew.and.returnValue(of({data: [{id: 4, name: ROLES.giangvien}]}));
        users.getUserByCol.and.returnValue(of([{id: 7, display_name: 'GV A', email: 'a@example.invalid', phone: '000', status: 1}, {id: 9, status: -1}]));
        profiles.getElngUserProfileByItem.and.returnValue(of([{user_id: 7, donvi_chuyenmon_id: 2, bomon_id: 3}]));
        profiles.getUserProfileByPageNewV2.and.returnValue(of({data: [{user_id: 7, google_meet: 'abc-defg-hij'}]}));
        courses.getKhoaHocByPageNew_2.and.returnValue(of({data: [{id: 11, maso: 'M1', title: 'Môn A'}, {id: 12, maso: 'M2', title: 'Môn B'}]}));
        courses.getElnKhoaHocByCol.and.returnValue(of([])); categories.getElnChuyenMucByCols.and.returnValue(of([]));
        reports.getDataByPageNew.and.returnValue(of({data: []}));
        classes.getClassesByCols.and.callFake((p: any) => of(p.get('groupby') === 'namhoc' ? [{namhoc: '2025_2026'}] : [{hocky: '2'}]));
        classes.getClassesByPageNew.and.callFake(() => of({data: rows(), recordsFiltered: 2}));
        for (const method of ['createDataClasses', 'updateDataClasses', 'deleteDataClasses']) classes[method].and.returnValue(of({}));
        students.deleteClassStudentByCol.and.returnValue(of({})); notice.confirmDelete.and.returnValue(Promise.resolve(true));
        init = spyOn(QuanlyLophocphanV2Component.prototype, 'initData').and.stub();
        await TestBed.configureTestingModule({imports: [QuanlyLophocphanV2Component], providers: [
            provideRouter([]), provideNoopAnimations(), providePrimeNG({theme: {preset: Lara}}), HttpParamsHeplerService,
            {provide: AuthService, useValue: auth}, {provide: HelperService, useValue: {slugVietnamese: (s: string) => s.toLowerCase().replace(/ /g, '-')}},
            {provide: ClassesService, useValue: classes}, {provide: ClassStudentService, useValue: students},
            {provide: RoleService, useValue: roles}, {provide: UserService, useValue: users},
            {provide: ElngUserProfileService, useValue: profiles}, {provide: ElnKhoaHocService, useValue: courses},
            {provide: DonViService, useValue: {getDonViByCols: () => of([{id: 2, title: 'Khoa A'}])}},
            {provide: ElnChuyenMucService, useValue: categories}, {provide: RptClassStudentPointsService, useValue: reports},
            {provide: NotificationService, useValue: notice}
        ]}).overrideComponent(QuanlyLophocphanV2Component, {
            remove: {imports: [SharedModule, ResizingImageComponent]}, add: {imports: [DropdownStub, ImageStub]}
        }).compileComponents();
        fixture = TestBed.createComponent(QuanlyLophocphanV2Component); c = fixture.componentInstance;
        c.listClass = rows() as any; c.listTeacher = []; c.list_donvi_chuyenmon = []; c.listCourse = []; c.listCategory = [];
        render();
    });
    afterEach(() => { formView?.destroy(); formView = undefined; const overlay = panel(); fixture?.destroy(); overlay?.remove(); });

    it('dùng shell core-new và đúng 8 cột, không thêm cột thao tác', () => {
        expect(query('.admin-wrap-table')).toBeTruthy(); expect(query('table.admin-table')).toBeTruthy();
        expect(all('thead th').length).toBe(8); expect(all('tbody tr').length).toBe(2); expect(all('tbody td').length).toBe(16);
        expect(query('.admin-wrap-table__foot p-paginator')).toBeTruthy();
        // course-management dùng toolbar 58px, khác mặc định 55px của core-new.
        expect(getComputedStyle(query('.admin-wrap-table__head')).minHeight).toBe('58px');
        expect(getComputedStyle(query('table.admin-table')).borderCollapse).toBe('collapse');
        expect(getComputedStyle(query('.lhp-search-wrap input')).height).toBe('38px');
        expect(getComputedStyle(query('.lhp-search-wrap input')).fontSize).toBe('13px');
        expect(getComputedStyle(query('thead th')).padding).toBe('9px 10px');
        expect(getComputedStyle(query('thead th')).fontWeight).toBe('600');
        expect(getComputedStyle(query('thead th')).backgroundColor).toBe('rgb(248, 250, 252)');
        expect(getComputedStyle(query('tbody td')).padding).toBe('9px 10px');
        expect(getComputedStyle(query('tbody td')).color).toBe('rgb(51, 65, 85)');
        expect(getComputedStyle(query('.lhp-shell')).borderTopColor).toBe('rgb(217, 226, 236)');
        expect(getComputedStyle(query('.lhp-footer')).minHeight).toBe('52px');
        expect(getComputedStyle(query('.lhp-name-cell__link')).fontWeight).toBe('600');
    });
    it('khởi tạo chờ roles trước metadata, giữ defaults và enrichment', async () => {
        const pending = new Subject<any>(); roles.getRolesByPageNew.and.returnValue(pending);
        init.and.callThrough(); const started = c.initData();
        expect(classes.getClassesByCols).not.toHaveBeenCalled();
        pending.next({data: [{id: 4, name: ROLES.giangvien}]}); pending.complete(); await started;
        expect(users.getUserByCol).toHaveBeenCalledWith('role_ids', 4);
        expect(c.objectFilter).toEqual({namhoc: '2025_2026', hocky: '2'});
        expect(classes.getClassesByPageNew.calls.mostRecent().args[0].page).toBe(1);
        expect(c.listTeacher.length).toBe(1); expect(c.listClass[0]['show_mon']).toBe('[M1] - Môn A');
        expect(c.listClass[0]['sdt_teacher']).toBe('000'); expect(c.listClass[0]['mainTeacher']).toBe('GV A , GV B');
        expect(c.listClass[1]['google_meet']).toBe('abc-defg-hij');
        expect(reports.getDataByPageNew).not.toHaveBeenCalled();
    });
    it('fallback teacher từ roles response và error path metadata', async () => {
        auth.roles = []; init.and.callThrough(); await c.initData(); expect(users.getUserByCol).toHaveBeenCalledWith('role_ids', 4);
        users.getUserByCol.and.returnValue(throwError(() => new Error('offline'))); await c.initData();
        expect(notice.toastError).toHaveBeenCalledWith('Lỗi kết nối'); expect(notice.isProcessing.calls.mostRecent().args).toEqual([false]);
    });
    it('roles lỗi vẫn dùng auth; không có năm dừng loading', async () => {
        roles.getRolesByPageNew.and.returnValue(throwError(() => new Error('offline')));
        classes.getClassesByCols.and.returnValue(of([])); init.and.callThrough(); await c.initData();
        expect(notice.toastError).toHaveBeenCalled(); expect(users.getUserByCol).toHaveBeenCalledWith('role_ids', 4);
        expect(classes.getClassesByPageNew).not.toHaveBeenCalled(); expect(notice.isProcessing.calls.mostRecent().args).toEqual([false]);
    });
    it('lỗi học kỳ mới nhất dừng loading; học kỳ rỗng dùng fallback', async () => {
        classes.getClassesByCols.and.callFake((p: any) => p.get('condition[1][key]') === 'namhoc' ? throwError(() => new Error('offline')) : of(p.get('groupby') === 'namhoc' ? [{namhoc: '2025_2026'}] : [{hocky: '2'}]));
        init.and.callThrough(); await c.initData(); expect(notice.toastError).toHaveBeenCalledWith('Lỗi kết nối');
        classes.getClassesByCols.and.callFake((p: any) => of(p.get('condition[1][key]') === 'namhoc' ? [] : p.get('groupby') === 'namhoc' ? [{namhoc: '2025_2026'}] : [{hocky: '2'}]));
        await c.initData(); expect(c.objectFilter['hocky']).toBe('2');
    });
    const flags = ['routerDaotao', 'routerAdmin', 'routerLanhdaokhoa', 'routerLanhdaobomon', 'routerGiangvien'];
    for (const role of flags) it(`quyền toolbar/table/card/form/filter: ${role}`, async () => {
        flags.forEach(f => (c as any)[f] = f === role); render();
        const manage = ['routerDaotao', 'routerAdmin', 'routerLanhdaokhoa'].includes(role);
        expect(!!query('[data-action="add"]')).toBe(role === 'routerDaotao');
        expect(all('[data-action="edit"]').length).toBe(manage ? 2 : 0);
        expect(all('[data-action="delete"]').length).toBe(manage ? 2 : 0);
        expect(all('[data-action="menu"]').length).toBe(manage ? 2 : 0);
        mountForm(); expect(!!query('[data-field="teacher"]')).toBe(manage);
        query('[data-action="filter"]').click(); render(); await wait();
        expect(panel().textContent.includes('Khoa:')).toBe(role === 'routerDaotao' || role === 'routerAdmin');
    });
    it('permission false ẩn edit/delete; canAdd không tham gia điều kiện thêm', () => {
        (c as any).canUpdate = false; (c as any).canDelete = false; (c as any).canAdd = false; render();
        expect(all('[data-action="edit"]').length).toBe(0); expect(all('[data-action="delete"]').length).toBe(0);
        expect(query('[data-action="add"]')).toBeTruthy();
    });
    it('row action/link và @for giữ đúng dữ liệu khi reorder/clear', () => {
        const action = spyOn(c, 'actionsEvent'); all('[data-action="edit"]')[1].click();
        expect(action).toHaveBeenCalledWith({key: 'editDataClasses'}, c.listClass[1]);
        expect(all('tbody a')[1].getAttribute('href')).toContain('code=102');
        c.listClass = rows().reverse() as any; render(); expect(all('.lhp-card__title')[0].textContent.trim()).toBe('Lớp B');
        c.listClass = []; render(); expect(all('.lhp-card').length).toBe(0);
    });
    it('list/grid chỉ hiện một panel, không reset trang/filter', () => {
        c.pageIndex = 3; c.objectFilter = {namhoc: '2025_2026'};
        const panels = all('p-tabpanel'); expect(getComputedStyle(panels[1]).display).toBe('none');
        query('[data-action="grid"]').click(); render(); expect(getComputedStyle(panels[0]).display).toBe('none');
        expect(getComputedStyle(panels[1]).display).not.toBe('none');
        query('[data-action="list"]').click(); render(); expect(c.activeIndex_class).toBe(0); expect(c.pageIndex).toBe(3);
        expect(c.objectFilter).toEqual({namhoc: '2025_2026'});
    });
    it('popover toggle nhiều lần, click ngoài, không xóa overlay khác', async () => {
        const popover = fixture.debugElement.query(By.directive(Popover)).componentInstance as Popover;
        const button = query('[data-action="filter"]');
        for (let i = 0; i < 2; i++) {
            button.querySelector('i').click(); render(); await wait(); expect(popover.target).toBe(button); expect(panel().parentElement).toBe(document.body);
            button.click(); render(); await wait(); render(); expect(panel()).toBeFalsy();
        }
        const other = document.createElement('div'); other.className = 'p-popover'; document.body.appendChild(other);
        try { button.click(); render(); await wait(); document.body.click(); render(); await wait(); render(); expect(panel()).toBeFalsy(); expect(other.isConnected).toBeTrue(); }
        finally { other.remove(); }
    });
    it('destroy trả panel về host, không sót panel gắn body', async () => {
        query('[data-action="filter"]').click(); render(); await wait(); const overlay = panel();
        fixture.destroy(); await wait(); expect(overlay.parentElement).not.toBe(document.body);
        fixture.nativeElement.remove(); expect(overlay.isConnected).toBeFalse();
    });
    it('header dùng reverse và giữ trạng thái nút list/grid', () => {
        const list = query('[data-action="list"]');
        const grid = query('[data-action="grid"]');
        expect(list.classList.contains('ictu-badge-btn--primary-reverse')).toBeTrue();
        expect(grid.classList.contains('ictu-badge-btn--secondary-reverse')).toBeTrue();
        expect(query('[data-action="filter"]').classList.contains('ictu-badge-btn--info-reverse')).toBeTrue();
        expect(query('[data-action="add"]').classList.contains('ictu-badge-btn--success-reverse')).toBeTrue();
        expect(list.className).not.toContain('ictu-button-');
        expect(getComputedStyle(list).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
        grid.click(); render();
        expect(grid.classList.contains('ictu-badge-btn--primary-reverse')).toBeTrue();
        expect(list.classList.contains('ictu-badge-btn--secondary-reverse')).toBeTrue();
    });
    it('form core-new đủ controls/default và ảnh không required', async () => {
        expect(Object.keys(c.fC).length).toBe(17); mountForm(); expect(query('form.ictu-form.ictu-form--label-on-top')).toBeTruthy();
        expect(getComputedStyle(query('form .ictu-form__label')).position).toBe('absolute');
        expect(all('.lhp-form-grid > .ictu-form__row').length).toBe(6);
        expect(query('resizing-image')).toBeTruthy(); expect(all('input.ictu-form__input-field').length).toBe(6);
        expect(getComputedStyle(query('input.ictu-form__input-field')).height).toBe('43px');
        const saveButton = query('.ictu-admin-footer-button');
        const closeButton = query('.lhp-side-form__head button');
        expect(getComputedStyle(saveButton).borderRadius).toBe('4px');
        expect(saveButton.classList.contains('ictu-badge-btn--primary-reverse')).toBeTrue();
        expect(closeButton.classList.contains('lhp-side-form__close')).toBeTrue();
        expect(closeButton.className).not.toContain('ictu-badge-btn');
        expect(getComputedStyle(saveButton).backgroundColor).toBe('rgb(1, 98, 232)');
        expect(getComputedStyle(closeButton).backgroundColor).toBe('rgba(0, 0, 0, 0)');
        expect(getComputedStyle(closeButton).width).toBe('28px');
        expect(getComputedStyle(query('.lhp-side-form__head')).height).toBe('55px');
        expect(getComputedStyle(query('.lhp-side-form__head')).backgroundColor).toBe('rgb(248, 250, 252)');
        await c.resetForm(); expect(c.fC['image'].value['id']).toBe(21271); expect(c.fC['manager_ids'].value as any).toBe(7);
        fill(); c.fC['image'].setValue(null); expect(c.formClass.valid).toBeTrue();
    });
    it('search giữ double reset Enter rỗng; filter clear đúng key; paginator mapping', () => {
        const reset = spyOn(c, 'onResetPage'); c.searchClass({code: 'Enter', target: {value: ' A '}}); expect(c.objectFilter['name']).toBe('A');
        c.searchClass({code: 'NumpadEnter', target: {value: ''}}); expect(reset).toHaveBeenCalledTimes(3);
        c.searchClass({code: 'KeyX', target: {value: 'x'}}); c.searchClass(null);
        c.onChangeFilter({id: 2}, 'category_id'); expect(c.objectFilter['category_id']).toBe(2);
        c.onChangeFilter(null, 'category_id'); expect(c.objectFilter['category_id']).toBeUndefined();
        c.objectFilter = {name: 'a', category_id: 2, manager_ids: 7}; c.cancelFilter(); expect(c.objectFilter).toEqual({manager_ids: 7});
        const load = spyOn(c, 'loadPageClass'); c.changePage({page: 2}); expect(load).toHaveBeenCalledWith(3);
        reset.and.callThrough(); c.countClass = 0; render(); c.onResetPage(); expect(load).toHaveBeenCalledWith(1);
        c.countClass = 40; render(); const page = spyOn(c.paginator, 'changePage'); c.onResetPage(); expect(page).toHaveBeenCalledWith(0);
    });
    it('scope/query giữ role restrictions và thiếu phân khoa/bộ môn dừng API', () => {
        (c as any).routerLanhdaokhoa = true; c.loadPageClass(1); expect(classes.getClassesByPageNew).not.toHaveBeenCalled();
        (c as any).routerLanhdaokhoa = false; (c as any).routerLanhdaobomon = true; c.loadPageClass(1); expect(classes.getClassesByPageNew).not.toHaveBeenCalled();
        (c as any).routerLanhdaokhoa = true; (c as any).routerGiangvien = true;
        c.user_profile = {donvi_chuyenmon_id: 2, bomon_id: 3} as any; c.objectFilter = {name: 'A', manager_ids: 8, hocky: 2}; c.loadPageClass(3);
        const req = classes.getClassesByPageNew.calls.mostRecent().args[0]; expect(req.page).toBe(3);
        for (const [key, value] of [['category_id','2'],['nganh_bomon_id','3'],['name','%A%'],['manager_ids','%|8|%'],['manager_ids','%|7|%']]) expect(req.condition).toContain(jasmine.objectContaining({conditionName: key, value}));
        expect(req.set).toEqual([{label: 'limit', value: '20'}]);
    });
    it('0 records bỏ lookup; thiếu môn/teacher và ảnh vẫn map như gốc', () => {
        classes.getClassesByPageNew.and.returnValue(of({data: [], recordsFiltered: 0})); c.loadPageClass(1);
        expect(courses.getKhoaHocByPageNew_2).not.toHaveBeenCalled(); expect(c.listClass).toEqual([]);
        classes.getClassesByPageNew.and.returnValue(of({data: [{...rows()[0], image: {id: 12}, course_info: {title: 'Môn A'}}], recordsFiltered: 1}));
        courses.getKhoaHocByPageNew_2.and.returnValue(of({data: []})); c.loadPageClass(2);
        expect(c.listClass[0]['show_mon']).toBe(''); expect(c.listClass[0]['sdt_teacher']).toBe('Chưa xác định'); expect(c.listClass[0]['index_']).toBe(21);
        expect(c.listClass[0]['course_name']).toBe('Môn A'); expect(c.listClass[0]['blob']).toBeTruthy();
    });
    it('reset/edit/cascade giữ thứ tự, defaults và label môn', async () => {
        c.user_profile = {donvi_chuyenmon_id: 2, bomon_id: 3} as any;
        courses.getElnKhoaHocByCol.and.callFake(() => of([{id: 11, status: 1, title: 'Môn A', maso: 'M1'}, {status: -1}]));
        await c.resetForm(); expect(c.fC['nganh_bomon_id'].value as any).toBe(3); expect(c.listCourse[0].title).toBe('Môn A - [M1]');
        c.list_donvi_chuyenmon = [{id: 2}]; await c.editClass({...rows()[0], manager_ids: ['7','8'], image: {id: 20}} as any);
        expect(c.formTitle).toBe('Sửa thông tin lớp học'); expect(c.fC['manager_info'].value).toBe('GV A *');
        await c.onChangeDonviCM({id: 2}); const lastCourses = c.listCourse; await c.onChangeDonviCM(null); expect(c.listCourse).toBe(lastCourses);
        await c.loadCourse({id: 3}, 'nganh_bomon_id'); expect(courses.getElnKhoaHocByCol).toHaveBeenCalledWith('category_ids','3');
        await c.loadCourse(null, 'x'); expect(c.listCourse).toEqual([]);
        categories.getElnChuyenMucByCols.and.returnValue(throwError(() => new Error())); expect(await c.getDonviPromise(2)).toEqual([]);
        courses.getElnKhoaHocByCol.and.returnValue(throwError(() => new Error())); expect(await c.getCoursePromise('category_ids',2)).toEqual([]); expect(notice.toastError).toHaveBeenCalled();
    });
    it('course/teacher setters và warning trùng không chặn lưu', fakeAsync(() => {
        c.onChangeCourse({id: 11, title: 'Môn A'}); expect(c.fC['course_info'].value as any).toEqual({title: 'Môn A'}); c.onChangeCourse(null);
        c.onChangeTeacher({id: 8, display_name: 'GV B'}); expect(c.fC['manager_info'].value).toBe('GV B *'); c.onChangeTeacher(null);
        fill(); classes.getClassesByCols.and.returnValue(of([{id: 5}])); c.onFocusoutTitle('name', true); tick(1000); expect(c.slugIsValid).toBeFalse();
        c.isUpdated = true; c.selectedClass = {...rows()[0], manager_ids: null} as any; c.onFocusoutTitle('kyhieu',true); tick(1000); expect(c.kyhieuIsValid).toBeFalse();
        expect(classes.getClassesByCols.calls.mostRecent().args[0].get('condition[2][value]')).toBe('101');
        classes.getClassesByCols.and.returnValue(of([])); c.checkIsValid('slug','a',false); c.checkIsValid('kyhieu','b',false); tick(1000);
        expect(c.slugIsValid).toBeTrue(); expect(c.kyhieuIsValid).toBeTrue();
        c.isUpdated = false; c.slugIsValid = false; spyOn(c,'onResetPage'); c.addClass(); tick(); expect(classes.createDataClasses).toHaveBeenCalled();
    }));
    it('actions và menu giữ thứ tự mở/đóng, permission và Meet', () => {
        spyOn(c,'resetForm').and.returnValue(Promise.resolve()); const edit = spyOn(c,'editClass').and.returnValue(Promise.resolve());
        const remove = spyOn(c,'deleteClass'); const open = spyOn(window,'open');
        c.actionsEvent({key:'editDataClasses'}, rows()[0] as any); expect(edit).toHaveBeenCalled(); expect(notice.openSideNavigationMenu).toHaveBeenCalledWith({template:c.createClass,size:700,offsetTop:'0px'});
        c.actionsEvent({key:'requireDelete'},rows()[0] as any); expect(remove).toHaveBeenCalled();
        (c as any).routerDaotao=false; c.actionsEvent({key:'editDataClasses'},rows()[0] as any); c.actionsEvent({key:'requireDelete'},rows()[0] as any); expect(notice.toastError).toHaveBeenCalledWith('Bạn không có quyền');
        c.actionsEvent({key:'google_meet'}, {...rows()[0], google_meet:'abc-defg-hij'} as any); expect(open).toHaveBeenCalledWith('https://meet.google.com/abc-defg-hij','_blank');
        c.actionsEvent(null,rows()[0] as any); c.actionsEvent({key:'other'},rows()[0] as any);
        c.openFormAddClass(false); expect(c.isUpdated).toBeFalse(); c.openFormAddClass(true,rows()[0] as any); expect(edit).toHaveBeenCalled();
        c.closeSideMenu(); expect(notice.closeSideNavigationMenu).toHaveBeenCalled();
    });
    it('POST/PUT giữ payload và mutation bản gốc, reload trang hiện tại', () => {
        c.addClass(); expect(classes.createDataClasses).not.toHaveBeenCalled(); fill(); spyOn(c,'onResetPage'); c.addClass();
        const created=classes.createDataClasses.calls.mostRecent().args[0]; expect(created.manager_ids).toBe('|7|'); expect(created.slug).toBe('lop-a'); expect(created.image).toBeUndefined();
        fill(); c.isUpdated=true; c.selectedClass={...rows()[0],manager_ids:['7','8']} as any; c.pageIndex=0; const reload=spyOn(c,'loadPageClass'); c.addClass();
        expect(classes.updateDataClasses.calls.mostRecent().args[1].manager_ids).toBe('|7|8|'); expect(c.selectedClass.manager_ids).toEqual(['7']); expect(reload).toHaveBeenCalledWith(0);
        fill(); c.isUpdated=true; c.selectedClass={...rows()[0],manager_ids:null} as any; classes.updateDataClasses.and.returnValue(throwError(()=>new Error())); c.addClass(); expect(notice.toastWarning).toHaveBeenCalledWith('Cập nhật thất bại');
        c.isUpdated=false; classes.createDataClasses.and.returnValue(throwError(()=>new Error())); c.addClass(); expect(notice.toastWarning).toHaveBeenCalledWith('Thêm thất bại');
    });
    it('DELETE song song chỉ sau confirm, cancel/error giữ feedback', async () => {
        const reload=spyOn(c,'loadPageClass'); c.pageIndex=2; c.deleteClass(rows()[0] as any); await Promise.resolve();
        expect(classes.deleteDataClasses).toHaveBeenCalledWith(101); expect(students.deleteClassStudentByCol).toHaveBeenCalledWith('101','class_id'); expect(reload).toHaveBeenCalledWith(2);
        classes.deleteDataClasses.calls.reset(); notice.confirmDelete.and.returnValue(Promise.resolve(false)); c.deleteClass(rows()[0] as any); await Promise.resolve(); expect(classes.deleteDataClasses).not.toHaveBeenCalled();
        notice.confirmDelete.and.returnValue(Promise.resolve(true)); classes.deleteDataClasses.and.returnValue(throwError(()=>new Error())); c.deleteClass(rows()[0] as any); await Promise.resolve(); expect(notice.toastError).toHaveBeenCalledWith('Xóa thất bại, lỗi kết nối');
    });
    it('báo cáo thử nghiệm chỉ chạy khi gọi riêng', () => {
        expect(reports.getDataByPageNew).not.toHaveBeenCalled(); spyOn(console,'log'); c.btngetClass(); expect(reports.getDataByPageNew).toHaveBeenCalledTimes(2);
    });
});

@Component({standalone: true, selector: 'style-host', encapsulation: ViewEncapsulation.None, template: `
    <div class="admin-wrap-table">
      <div class="admin-wrap-table__head"></div>
      <table class="admin-table"><tbody><tr><td>style</td></tr></tbody></table>
    </div>
    <form class="ictu-form"><div class="ictu-form__row"><label class="ictu-form__label">Tên</label><input class="ictu-form__input-field"></div><button class="ictu-button-primary-light">Lưu</button></form>
`})
class CoreNewStyleHost {}

describe('Interceptor header contract', () => {
    it('thêm Authorization, X-APP-ID và request signature cho request cùng host', () => {
        const auth = {appLanguageSettings: () => of(null), removeSession: () => {}, logout: () => Promise.resolve(true)} as any;
        const notice = {closeALlActiveModal: () => {}, isProcessing: () => {}, toastError: () => {}} as any;
        const router = {isActive: () => true} as any;
        TestBed.configureTestingModule({providers: [
            {provide: AuthService, useValue: auth}, {provide: NotificationService, useValue: notice}, {provide: Router, useValue: router},
            provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting(),
            {provide: HTTP_INTERCEPTORS, useClass: InterceptorsService, multi: true}
        ]});
        const http = TestBed.inject(HttpClient);
        const controller = TestBed.inject(HttpTestingController);
        const previousToken = localStorage.getItem(ACCESS_TOKEN);
        try {
            localStorage.setItem(ACCESS_TOKEN, 'test-access-token');
            http.get(getHost() + '/lcms/api/test').subscribe();
            const request = controller.expectOne(getHost() + '/lcms/api/test');
            expect(request.request.headers.get('Authorization')).toBe('Bearer test-access-token');
            expect(request.request.headers.get('X-APP-ID')).toBe(X_APP_ID);
            expect(request.request.headers.get('x-request-signature')).toBeTruthy();
            request.flush({data: []});
            controller.verify();
        } finally {
            if (previousToken === null) localStorage.removeItem(ACCESS_TOKEN);
            else localStorage.setItem(ACCESS_TOKEN, previousToken);
        }
    });
});

describe('Style core-new ở browser', () => {
    it('head/table/input/button nhận CSS thật, không chỉ có tên class', async () => {
        await TestBed.configureTestingModule({imports: [CoreNewStyleHost]}).compileComponents();
        const fixture = TestBed.createComponent(CoreNewStyleHost);
        fixture.detectChanges();
        const root = fixture.nativeElement as HTMLElement;
        expect(getComputedStyle(root.querySelector('.admin-wrap-table__head')).minHeight).toBe('55px');
        expect(getComputedStyle(root.querySelector('table.admin-table')).borderCollapse).toBe('collapse');
        expect(getComputedStyle(root.querySelector('input.ictu-form__input-field')).height).toBe('43px');
        expect(getComputedStyle(root.querySelector('.ictu-button-primary-light')).borderRadius).toBe('4px');
        expect(getComputedStyle(root.querySelector('.ictu-button-primary-light')).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
        fixture.destroy();
    });
});

// Tái hiện đúng stylesheet legacy đang có trong application build.
@Component({standalone: true, selector: 'legacy-select-style-host', template: '',
    encapsulation: ViewEncapsulation.None,
    styleUrls: ['../../../../../../assets/css/secondary.css']})
class LegacySelectStyleHost {}

describe('QuanlyLophocphanV2 — widgets thật của form/filter', () => {
    it('giữ select theo mẫu core-new trong drawer, không đổi select bộ lọc ngoài drawer', async () => {
        const auth = {user: {id: 7, donvi_id: 1, display_name: 'GV A'}, roles: [{id: 4, name: ROLES.giangvien}],
            hasRouter: (route: string) => route === ROUTERS.lanhdao_khoa,
            userCanAdd: () => true, userCanDelete: () => true, userCanEdit: () => true};
        const file = {awsGetFileAsBlob: () => of(new Blob(['test'], {type: 'image/png'}))};
        const fakeService = (methods: string[]) => Object.fromEntries(methods.map(method => [method, () => of({data: []})]));
        await TestBed.configureTestingModule({imports: [QuanlyLophocphanV2Component, LegacySelectStyleHost], providers: [
            provideRouter([]), provideNoopAnimations(), providePrimeNG({theme: {preset: Lara}}),
            provideHttpClient(), provideHttpClientTesting(), HttpParamsHeplerService,
            {provide: AuthService, useValue: auth}, {provide: HelperService, useValue: {slugVietnamese: (v: string) => v}},
            {provide: FileService, useValue: file}, {provide: OpenFileManagerService, useValue: {}},
            {provide: NgbModal, useValue: {}},
            {provide: NotificationService, useValue: {isProcessing: () => {}, openSideNavigationMenu: () => {}}},
            {provide: ClassesService, useValue: fakeService(['getClassesByPageNew'])},
            {provide: ClassStudentService, useValue: {}}, {provide: RoleService, useValue: fakeService(['getRolesByPageNew'])},
            {provide: UserService, useValue: {}}, {provide: ElnKhoaHocService, useValue: {}},
            {provide: DonViService, useValue: {}}, {provide: ElnChuyenMucService, useValue: {}},
            {provide: ElngUserProfileService, useValue: {}}, {provide: RptClassStudentPointsService, useValue: {}}
        ]}).compileComponents();
        const legacyStyles = TestBed.createComponent(LegacySelectStyleHost);
        legacyStyles.detectChanges();
        const fixture = TestBed.createComponent(QuanlyLophocphanV2Component);
        spyOn(fixture.componentInstance, 'initData');
        fixture.componentInstance.listClass = [];
        fixture.componentInstance.formTitle = 'Thêm lớp học';
        fixture.componentInstance.listNamhoc = [{value: '2025_2026', label: 'Năm học 2025_2026'}];
        fixture.componentInstance.listHocky = [{value: '2', label: 'HK 2'}];
        fixture.componentInstance.listTeacher = [];
        fixture.componentInstance.listCategory = [];
        fixture.componentInstance.listCourse = [];
        fixture.componentInstance.list_donvi_chuyenmon = [{id: 2, title: 'Khoa mẫu'}] as any;
        fixture.componentInstance.listCategory = [{id: 3, title: 'Bộ môn mẫu'}] as any;
        fixture.componentInstance.fC['category_id'].setValue(2 as any);
        fixture.componentInstance.fC['nganh_bomon_id'].setValue(3 as any);
        fixture.detectChanges();
        const filter = fixture.nativeElement.querySelector('[data-action="filter"]') as HTMLButtonElement;
        filter.click(); fixture.detectChanges();
        await new Promise<void>(resolve => setTimeout(resolve, 450));
        expect(document.querySelectorAll('.lhp-filter ovic-dropdown').length).toBeGreaterThan(0);
        const dropdown = fixture.debugElement.query(By.directive(OvicDropdownComponent));
        expect(dropdown).toBeTruthy();
        const filterSelect = document.querySelector('.lhp-filter .p-select') as HTMLElement;
        // Selector fix chỉ áp drawer; filter popover vẫn giữ kích thước contract riêng.
        expect(getComputedStyle(filterSelect).height).toBe('30px');
        const form = fixture.componentInstance.createClass.createEmbeddedView({});
        form.detectChanges();
        // Side navigation render TemplateRef ngoài host component, như dashboard thực tế.
        const outlet = document.createElement('div');
        document.body.appendChild(outlet);
        form.rootNodes.forEach((node: Node) => outlet.appendChild(node));
        try {
            // ngModel của p-select cập nhật qua microtask; đợi giá trị option thật.
            await fixture.whenStable();
            form.detectChanges();
            const image = outlet.querySelector('resizing-image');
            const selects = Array.from(outlet.querySelectorAll('.lhp-side-form .ctdt-field .p-select')) as HTMLElement[];
            const inputs = Array.from(outlet.querySelectorAll('.lhp-side-form input.ictu-form__input-field')) as HTMLInputElement[];
            expect(image).toBeTruthy();
            expect(selects.length).toBe(5);
            expect(inputs.length).toBe(6);
            for (const select of selects) {
                expect(getComputedStyle(select).height).withContext('select core-new cao 42px').toBe('42px');
                expect(getComputedStyle(select).borderRadius).withContext('select bo góc 4px').toBe('4px');
            }
            for (const input of inputs) {
                expect(getComputedStyle(input).height).withContext('input ictu-form cao 43px').toBe('43px');
                expect(getComputedStyle(input).borderRadius).withContext('input bo góc 4px').toBe('4px');
            }
            const selectLabel = selects[0].querySelector('.p-select-label');
            const selectDropdown = selects[0].querySelector('.p-select-dropdown');
            expect(getComputedStyle(selectLabel).fontSize).toBe('14px');
            expect(getComputedStyle(selectLabel).paddingLeft).toBe('10px');
            expect(getComputedStyle(selectDropdown).width).toBe('32px');
            expect(getComputedStyle(selectDropdown).height).toBe('40px');
            expect(getComputedStyle(selects[1]).backgroundColor).toBe('rgb(255, 255, 255)');
            const departmentLabel = selects[1].querySelector('.p-select-label');
            expect(getComputedStyle(departmentLabel).color).toBe('rgb(51, 65, 85)');
            // Giữ business disabled Khoa ngoài vai trò Đào tạo/Admin.
            expect(selects[0].classList.contains('p-disabled')).toBeTrue();
            const imageButton = outlet.querySelector('resizing-image .call-file-picker');
            expect(getComputedStyle(imageButton).height).toBe('43px');
            expect(getComputedStyle(imageButton).borderRadius).toBe('4px');
        } finally {
            form.destroy(); fixture.destroy(); legacyStyles.destroy(); outlet.remove();
            document.querySelectorAll('body > .p-popover').forEach(node => node.remove());
        }
    });
});
