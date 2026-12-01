import {CommonModule} from '@angular/common';
import {Component, OnDestroy, OnInit, TemplateRef, ViewChild} from '@angular/core';
import {FormBuilder, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatIconModule} from '@angular/material/icon';
import {MatMenuModule} from '@angular/material/menu';
import {DomSanitizer} from '@angular/platform-browser';
import {Router, RouterModule} from '@angular/router';
import {TooltipModule} from 'primeng/tooltip';
import {InputTextModule} from 'primeng/inputtext';
import {Paginator, PaginatorModule} from 'primeng/paginator';
import {PopoverModule} from 'primeng/popover';
import {TableModule} from 'primeng/table';
import {TabsModule} from 'primeng/tabs';
import {forkJoin, Observable, of, mergeMap, switchMap} from 'rxjs';
import {OvicQueryCondition} from '@core/models/dto';
import {AuthService} from '@core/services/auth.service';
import {HelperService} from '@core/services/helper.service';
import {HttpParamsHeplerService} from '@core/services/http-params-hepler.service';
import {NotificationService} from '@core/services/notification.service';
import {RoleService} from '@core/services/role.service';
import {UserService} from '@core/services/user.service';
import {getLinkDownload_aws} from '@env';
import {SharedModule} from '@modules/shared/shared.module';
import {ResizingImageComponent} from '@modules/shared/components/resizing-image/resizing-image.component';
import {Classes} from '@modules/shared/models/classes';
import {ConditionOption} from '@modules/shared/models/condition-option';
import {ElngUserProfile} from '@modules/shared/models/elng-user-profile';
import {ClassStudentService} from '@modules/shared/services/class-student.service';
import {ClassesService} from '@modules/shared/services/classes.service';
import {DonViService} from '@modules/shared/services/don-vi.service';
import {ElnChuyenMucService} from '@modules/shared/services/elearning-chuyen-muc.service';
import {ElnKhoaHocService} from '@modules/shared/services/elearning-khoa-hoc.service';
import {ElngUserProfileService} from '@modules/shared/services/elearning-user-profile.service';
import {RptClassStudentPointsService} from '@modules/shared/services/rpt-class-student-points.service';
import {ROLES, ROUTERS} from '@modules/shared/utils/syscat';

@Component({
    selector: 'app-quanly-lophocphan-v2',
    standalone: true,
    imports: [CommonModule, SharedModule, ReactiveFormsModule, FormsModule, RouterModule,
        TableModule, PaginatorModule, PopoverModule, TabsModule, InputTextModule,
        MatButtonModule, MatIconModule, MatMenuModule, TooltipModule, ResizingImageComponent],
    templateUrl: './quanly-lophocphan-v2.component.html',
    styleUrls: ['./quanly-lophocphan-v2.component.css']
})
export class QuanlyLophocphanV2Component implements OnInit, OnDestroy {
    @ViewChild('paginator') paginator: Paginator;
    @ViewChild('createClass') createClass: TemplateRef<any>;

    readonly canAdd: boolean;
    readonly canUpdate: boolean;
    readonly canDelete: boolean;
    readonly routerAdmin: boolean;
    readonly routerDaotao: boolean;
    readonly routerGiangvien: boolean;
    readonly routerLanhdaokhoa: boolean;
    readonly routerLanhdaobomon: boolean;
    readonly userId: number;
    readonly donviId: number;
    readonly formClass = this.formBuilder.group({
        category_id: ['', Validators.required], course_id: ['', Validators.required],
        name: ['', Validators.required], slug: [''], course_info: [''],
        manager_ids: ['', Validators.required], manager_info: [''], user_id: [''], status: [''], image: [''],
        kyhieu: ['', Validators.required], sotinchi: ['', Validators.required], namhoc: ['', Validators.required],
        hocky: ['', Validators.required], khoa: [''], dothoc: [''], nganh_bomon_id: ['']
    });
    readonly arrayYear: {value: string}[];
    readonly cols_class = [
        {label: 'TT', class: 'text-center', key: 'index_', width: '50'},
        {label: 'Tên lớp học phần', class: 'text-left', key: 'name', width: '400'},
        {label: 'Môn học', class: 'text-left', key: 'show_mon', width: '300'},
        {label: 'Số tín chỉ', class: 'text-center', key: 'sotinchi', width: '100'},
        {label: 'Giảng viên', class: 'text-left', key: 'mainTeacher', width: '250'},
        {label: 'Số ĐTGV', class: 'text-center', key: 'sdt_teacher', width: '150'},
        {label: 'Năm học', class: 'text-center', key: 'namhoc', width: '100'},
        {label: 'Học kỳ', class: 'text-center', key: 'hocky', width: '100'}
    ];
    readonly limitList = 20;
    isUpdated = false;
    pageIndex = 0;
    countClass = 0;
    activeIndex_class = 0;
    kyhieuIsValid = true;
    slugIsValid = true;
    listClass: Classes[];
    user_profile: ElngUserProfile;
    selectedClass: Classes;
    listTeacher: any[];
    list_donvi_chuyenmon: any[];
    listCategory: any[];
    listCourse: any[];
    listNamhoc: any[] = [];
    listHocky: any[] = [];
    objectRoles: {[key: string]: any} = {};
    objectTeacher: {[key: string]: any} = {};
    objectFilter: {[key: string]: any} = {};
    emptyList: string;
    formTitle: string;

    constructor(
        private formBuilder: FormBuilder,
        private auth: AuthService,
        private router: Router,
        private helperService: HelperService,
        private classesService: ClassesService,
        private classStudentService: ClassStudentService,
        private khoaHocService: ElnKhoaHocService,
        private chuyenMucService: ElnChuyenMucService,
        private userService: UserService,
        private roleService: RoleService,
        private donViService: DonViService,
        private userProfileService: ElngUserProfileService,
        private reportService: RptClassStudentPointsService,
        private httpHelper: HttpParamsHeplerService,
        private notification: NotificationService,
        private sanitizer: DomSanitizer
    ) {
        const route = this.router.url.substring(7).split('?')[0];
        this.routerAdmin = this.auth.hasRouter(ROUTERS.admin);
        this.routerDaotao = this.auth.hasRouter(ROUTERS.daotao);
        this.routerLanhdaokhoa = this.auth.hasRouter(ROUTERS.lanhdao_khoa);
        this.routerGiangvien = this.auth.hasRouter(ROUTERS.giangvien);
        this.routerLanhdaobomon = this.auth.hasRouter(ROUTERS.lanhdao_bomon);
        this.canAdd = this.auth.userCanAdd(route);
        this.canDelete = this.auth.userCanDelete(route);
        this.canUpdate = this.auth.userCanEdit(route);
        this.userId = this.auth.user.id;
        this.donviId = this.auth.user.donvi_id;
        const year = new Date().getFullYear();
        this.arrayYear = [{value: `${year - 1}_${year}`}, {value: `${year}_${year + 1}`}];
    }

    get fC() { return this.formClass.controls; }

    ngOnInit(): void { this.initData(); }

    ngOnDestroy(): void {}

    getRolesPromise(): Promise<any> {
        this.objectRoles = {};
        const option: ConditionOption = {
            condition: [], page: null,
            set: [{label: 'limit', value: '-1'}, {label: 'include', value: ROLES.giangvien},
                {label: 'include_by', value: 'name'}]
        };
        return new Promise(resolve => this.roleService.getRolesByPageNew(option).subscribe({
            next: roles => {
                roles.data.forEach(role => this.objectRoles[role.name] = role);
                resolve(this.objectRoles);
            },
            error: () => {
                this.notification.isProcessing(false);
                this.notification.toastError('Lỗi kết nối, vui lòng thử lại, hoặc liên hệ với kỹ thuật viên nếu thử lại không thành công');
                resolve(null);
            }
        }));
    }

    async initData(): Promise<void> {
        this.listClass = [];
        this.pageIndex = 0;
        this.notification.isProcessing(true);
        await this.getRolesPromise();
        const namhoc = this.httpHelper.paramsConditionBuilder([
            {conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and'}
        ]).set('order', 'DESC').set('orderby', 'namhoc').set('groupby', 'namhoc').set('limit', -1);
        const hocky = this.httpHelper.paramsConditionBuilder([
            {conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and'}
        ]).set('order', 'DESC').set('orderby', 'hocky').set('groupby', 'hocky').set('limit', -1);
        const donvi = this.httpHelper.paramsConditionBuilder([
            {conditionName: 'status', condition: OvicQueryCondition.greaterThan, value: '0', orWhere: 'and'},
            {conditionName: 'parent_id', condition: OvicQueryCondition.equal, value: this.auth.user.donvi_id.toString(), orWhere: 'and'}
        ]).set('limit', -1).set('order', 'ASC').set('orderby', 'title');
        const teacher = this.auth.roles.find(role => role.name === ROLES.giangvien);
        forkJoin([
            this.classesService.getClassesByCols(namhoc),
            this.classesService.getClassesByCols(hocky),
            this.userService.getUserByCol('role_ids', teacher ? teacher['id'] : this.objectRoles[ROLES.giangvien].id),
            this.donViService.getDonViByCols(donvi),
            this.userProfileService.getElngUserProfileByItem(this.userId.toString(), 'user_id')
        ]).subscribe({
            next: ([years, semesters, users, departments, profiles]) => {
                this.listNamhoc = years.filter(row => row['namhoc']).map(row => ({value: row['namhoc'], label: 'Năm học '.concat(row['namhoc'])}));
                this.listHocky = semesters.filter(row => row['hocky']).map(row => ({value: row['hocky'], label: 'HK '.concat(row['hocky'])}));
                this.user_profile = profiles[0];
                const teachers: any[] = [];
                const teacherById: {[key: string]: any} = {};
                users.forEach(user => {
                    if (user.status !== -1) {
                        user['show_name'] = user.display_name.concat(' (', user.email, ')');
                        if (!teacherById[user.id]) teacherById[user.id] = user;
                        teachers.push(user);
                    }
                });
                this.objectTeacher = teacherById;
                this.listTeacher = teachers;
                this.list_donvi_chuyenmon = departments;
                if (this.listNamhoc && this.listNamhoc[0] && this.listNamhoc[0]['value']) {
                    const latestSemester = this.httpHelper.paramsConditionBuilder([
                        {conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1'},
                        {conditionName: 'namhoc', condition: OvicQueryCondition.equal, value: this.listNamhoc[0]['value'], orWhere: 'and'}
                    ]).set('order', 'DESC').set('orderby', 'hocky').set('groupby', 'hocky');
                    this.classesService.getClassesByCols(latestSemester).subscribe({
                        next: result => {
                            const fallback = this.listHocky && this.listHocky[0] && this.listHocky[0]['value'] ? this.listHocky[0]['value'] : null;
                            this.objectFilter['namhoc'] = this.listNamhoc && this.listNamhoc[0] && this.listNamhoc[0]['value'] ? this.listNamhoc[0]['value'] : null;
                            this.objectFilter['hocky'] = result.length && result[0] && result[0]['hocky'] ? result[0]['hocky'] : fallback;
                            this.loadPageClass(1);
                        },
                        error: () => { this.notification.toastError('Lỗi kết nối'); this.notification.isProcessing(false); }
                    });
                } else this.notification.isProcessing(false);
            },
            error: () => { this.notification.toastError('Lỗi kết nối'); this.notification.isProcessing(false); }
        });
    }

    loadPageClass(page: number): void {
        this.notification.isProcessing(true);
        if (this.routerLanhdaokhoa && (!this.user_profile || !this.user_profile.donvi_chuyenmon_id || this.user_profile.donvi_chuyenmon_id === 0)) {
            this.notification.isProcessing(false);
            this.notification.toastInfo('Thầy/Cô chưa được phân khoa trên hệ thống, vui lòng liên hệ phòng Đào tạo');
            return;
        }
        if (this.routerLanhdaobomon && (!this.user_profile || !this.user_profile.bomon_id)) {
            this.notification.isProcessing(false);
            this.notification.toastInfo('Thầy/Cô chưa được phân bộ môn trên hệ thống, vui lòng liên hệ phòng Đào tạo');
            return;
        }
        const option: ConditionOption = {
            condition: [{conditionName: 'status', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and'}],
            set: [{label: 'limit', value: this.limitList.toString()}], page: page as any
        };
        if (this.user_profile && this.user_profile.donvi_chuyenmon_id && this.routerLanhdaokhoa) {
            option.condition.push({conditionName: 'category_id', condition: OvicQueryCondition.equal, value: this.user_profile.donvi_chuyenmon_id.toString(), orWhere: 'and'});
        }
        if (this.user_profile && this.user_profile.bomon_id && this.routerLanhdaobomon) {
            option.condition.push({conditionName: 'nganh_bomon_id', condition: OvicQueryCondition.equal, value: this.user_profile.bomon_id.toString(), orWhere: 'and'});
        }
        Object.keys(this.objectFilter).forEach(key => {
            if (key === 'manager_ids') {
                option.condition.push({conditionName: key, condition: OvicQueryCondition.like, value: '%|'.concat(this.objectFilter[key], '|%'), orWhere: 'and'});
            } else if (key === 'name') {
                option.condition.push({conditionName: key, condition: OvicQueryCondition.like, value: '%'.concat(this.objectFilter[key], '%'), orWhere: 'and'});
            } else {
                option.condition.push({conditionName: key, condition: OvicQueryCondition.equal, value: this.objectFilter[key].toString(), orWhere: 'and'});
            }
        });
        if (this.routerGiangvien) {
            option.condition.push({conditionName: 'manager_ids', condition: OvicQueryCondition.like, value: '%|'.concat(this.userId.toString(), '|%'), orWhere: 'and'});
        }
        this.classesService.getClassesByPageNew(option).pipe(mergeMap(result => {
            const managerIds: any[] = [0];
            const courseIds: any[] = [0];
            result.data.forEach(row => {
                courseIds.push(row.course_id);
                if (row.manager_ids) managerIds.push(row.manager_ids.split('|').filter(item => item));
            });
            const meet: ConditionOption = {condition: [], page: null, set: [
                {label: 'include', value: [...new Set(managerIds)].toString()},
                {label: 'include_by', value: 'user_id'}, {label: 'limit', value: '-1'}]};
            const courses: ConditionOption = {condition: [], page: null, set: [
                {label: 'include', value: [...new Set(courseIds)].toString()},
                {label: 'include_by', value: 'id'}, {label: 'limit', value: '-1'}]};
            if (!result.recordsFiltered) return of(result);
            return forkJoin([this.khoaHocService.getKhoaHocByPageNew_2(courses), this.userProfileService.getUserProfileByPageNewV2(meet)]).pipe(
                mergeMap(([courseResult, profileResult]) => {
                    result.data.forEach(row => {
                        const index = courseResult.data.findIndex(item => item.id === row.course_id);
                        row['show_mon'] = index !== -1 ? '['.concat(courseResult.data[index].maso, '] - ', courseResult.data[index].title) : '';
                        if (row.manager_ids) {
                            const ids = row.manager_ids.split('|').filter(item => item);
                            const profileIndex = profileResult.data.findIndex(item => item.user_id.toString() === ids.toString());
                            row['google_meet'] = profileIndex !== -1 ? profileResult.data[profileIndex]['google_meet'] : null;
                        }
                    });
                    return of(result);
                })
            );
        })).subscribe(result => {
            if (!result.recordsFiltered) {
                this.emptyList = 'Đến thời điểm hiện tại, Học kỳ ' + this.objectFilter['hocky'] + ' năm học ' +
                    this.objectFilter['namhoc'] + ' Thầy/cô chưa có lớp học phần nào được phân công, vui lòng liên hệ với phòng Đào tạo nếu thấy thiếu sót, trân trọng cảm ơn!';
            }
            this.countClass = result.recordsFiltered;
            this.listClass = result.data.map((row, index) => {
                row['index_'] = (page - 1) * this.limitList + index + 1;
                row['blob'] = row.image && row.image['id'] ?
                    this.sanitizer.bypassSecurityTrustUrl(getLinkDownload_aws(row.image['id'].toString()).concat('?token=', this.auth.accessToken)) :
                    '..\\assets\\images\\class_avatar.jpg';
                row.manager_ids = row.manager_ids ? row.manager_ids.split('|').filter(item => item) : null;
                if (row.manager_info) row['mainTeacher'] = row.manager_info.replace(/\*/gi, '').replace(/,/gi, ', ');
                if (row.manager_ids) row['sdt_teacher'] = this.objectTeacher[row.manager_ids[0]] && this.objectTeacher[row.manager_ids[0]]['phone'] ? this.objectTeacher[row.manager_ids[0]]['phone'] : 'Chưa xác định';
                if (row.course_id && row.course_info && row.course_info['title']) row['course_name'] = row.course_info['title'];
                return row;
            });
            this.notification.isProcessing(false);
        });
    }

    searchClass(event: any): void {
        if (event) {
            if (event.code === 'Enter' || event.code === 'NumpadEnter') {
                this.objectFilter['name'] = event.target.value.trim();
                this.onResetPage();
            }
            if (!event.target.value || !event.target.value.trim()) {
                delete this.objectFilter['name'];
                this.onResetPage();
            }
        } else { delete this.objectFilter['name']; this.onResetPage(); }
    }
    onChangeFilter(event: any, key: string): void {
        if (event) this.objectFilter[key] = event['value'] ? event['value'] : event['id'];
        else delete this.objectFilter[key];
        this.onResetPage();
    }
    onResetPage(): void {
        if (!this.paginator.empty()) this.paginator.changePage(0);
        else this.loadPageClass(1);
    }
    changePage(event: any): void { this.pageIndex = event.page + 1; this.loadPageClass(event.page + 1); }
    chooseStyleClass(index: number): void { this.activeIndex_class = index; }
    cancelFilter(): void {
        delete this.objectFilter['name'];
        if (this.routerDaotao || this.routerAdmin) delete this.objectFilter['category_id'];
        this.onResetPage();
    }
    closeSideMenu(): void { this.notification.closeSideNavigationMenu(); }

    async resetForm(): Promise<void> {
        this.formClass.reset();
        this.fC['user_id'].setValue(this.userId as any);
        this.fC['status'].setValue(1 as any);
        this.isUpdated = false;
        this.fC['image'].setValue({ext: 'jpg', file_size: '77.3 KB', id: 21271,
            name: 'upload_c5f9b0067cbea71bd6fa8ca7445cd03d.jpg', size: 36142,
            title: 'cartoon-background-with-empty-classroom-interior-inside_1441-1735.jpg', type: 'image/jpg'} as any);
        this.fC['manager_ids'].setValue(this.userId as any);
        this.fC['manager_info'].setValue(this.auth.user.display_name.concat(' *'));
        if (this.user_profile && this.user_profile.donvi_chuyenmon_id) {
            this.fC['category_id'].setValue(this.user_profile.donvi_chuyenmon_id as any);
            this.notification.isProcessing(true);
            this.listCategory = await this.getDonviPromise(this.user_profile.donvi_chuyenmon_id);
            this.listCourse = await this.getCoursePromise('category_ids', this.user_profile.donvi_chuyenmon_id);
            this.notification.isProcessing(false);
        }
        if (this.user_profile && this.user_profile.bomon_id) this.fC['nganh_bomon_id'].setValue(this.user_profile.bomon_id as any);
    }

    actionsEvent(action: any, row: Classes): void {
        if (!action) return;
        this.selectedClass = row;
        switch (action.key) {
            case 'editDataClasses':
                this.resetForm();
                if (this.routerDaotao || this.routerLanhdaokhoa || this.routerAdmin) {
                    this.isUpdated = true;
                    this.editClass(this.selectedClass);
                    this.notification.openSideNavigationMenu({template: this.createClass, size: 700, offsetTop: '0px'});
                } else this.notification.toastError('Bạn không có quyền');
                break;
            case 'requireDelete':
                if (this.routerDaotao || this.routerLanhdaokhoa || this.routerAdmin) this.deleteClass(this.selectedClass);
                else this.notification.toastError('Bạn không có quyền');
                break;
            case 'google_meet':
                if (row['google_meet']) window.open('https://meet.google.com/'.concat(row['google_meet']), '_blank');
                break;
        }
    }
    openFormAddClass(flag: boolean, row?: Classes): void {
        this.resetForm();
        this.formTitle = 'Thêm lớp học';
        this.isUpdated = flag;
        this.notification.openSideNavigationMenu({template: this.createClass, size: 700, offsetTop: '0px'});
        if (this.isUpdated) this.editClass(row);
    }
    async editClass(row: Classes): Promise<void> {
        this.formTitle = 'Sửa thông tin lớp học';
        this.selectedClass = row;
        this.fC['category_id'].setValue(row.category_id as any);
        this.fC['nganh_bomon_id'].setValue(row.nganh_bomon_id as any);
        this.fC['course_id'].setValue(row.course_id as any);
        this.fC['image'].setValue(row.image as any);
        this.fC['kyhieu'].setValue(row.kyhieu);
        this.fC['sotinchi'].setValue(row.sotinchi);
        this.fC['status'].setValue(row.status as any);
        this.fC['namhoc'].setValue(row.namhoc);
        this.fC['manager_ids'].setValue(row.manager_ids ? Number(row.manager_ids[0]) as any : null);
        this.fC['manager_info'].setValue(row.manager_info ? row.manager_info.split(',')[0] : null);
        this.fC['hocky'].setValue(row.hocky);
        this.fC['name'].setValue(row.name);
        this.fC['khoa'].setValue(row.khoa);
        this.fC['dothoc'].setValue(row.dothoc as any);
        if (row.category_id) {
            const index = this.list_donvi_chuyenmon.findIndex(item => item.id === row.category_id);
            if (index !== -1) {
                this.notification.isProcessing(true);
                this.listCategory = await this.getDonviPromise(this.list_donvi_chuyenmon[index].id);
                this.listCourse = await this.getCoursePromise('category_ids', this.list_donvi_chuyenmon[index].id);
                this.notification.isProcessing(false);
            }
        }
    }
    deleteClass(row: Classes): void {
        this.notification.confirmDelete().then(confirmed => {
            if (confirmed) {
                this.notification.isProcessing(true);
                forkJoin([this.classesService.deleteDataClasses(row.id), this.classStudentService.deleteClassStudentByCol(row.id.toString(), 'class_id')]).subscribe({
                    next: () => { this.notification.toastSuccess('Xóa thành công'); this.loadPageClass(this.pageIndex); },
                    error: () => { this.notification.toastError('Xóa thất bại, lỗi kết nối'); this.notification.isProcessing(false); }
                });
            }
        }, () => null);
    }
    getDonviPromise(id: number): Promise<any[]> {
        const params = this.httpHelper.paramsConditionBuilder([
            {conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and'},
            {conditionName: 'donvi_id', condition: OvicQueryCondition.equal, value: this.donviId.toString(), orWhere: 'and'},
            {conditionName: 'type', condition: OvicQueryCondition.equal, value: 'bomon', orWhere: 'and'},
            {conditionName: 'donvi_chuyenmon_id', condition: OvicQueryCondition.equal, value: id.toString(), orWhere: 'and'}
        ]).set('limit', '-1');
        return new Promise(resolve => this.chuyenMucService.getElnChuyenMucByCols(params).subscribe({next: resolve, error: () => resolve([])}));
    }
    getCoursePromise(col: string, id: number): Promise<any[]> {
        return new Promise(resolve => this.khoaHocService.getElnKhoaHocByCol(col, id.toString()).subscribe({
            next: courses => {
                const active = courses.filter(item => item.status > -1);
                active.forEach(item => item.title = item.title.concat(' - [', item.maso, ']'));
                resolve(active);
            },
            error: () => { this.notification.toastError('Lỗi kết nối'); resolve([]); }
        }));
    }
    async onChangeDonviCM(event: any): Promise<void> {
        if (event) {
            this.notification.isProcessing(true);
            this.listCategory = await this.getDonviPromise(event.id);
            this.listCourse = await this.getCoursePromise('category_ids', event.id);
            this.notification.isProcessing(false);
        } else this.listCategory = [];
    }
    async loadCourse(event: any, col: string): Promise<void> {
        if (event) {
            this.notification.isProcessing(true);
            this.listCourse = await this.getCoursePromise('category_ids', event.id);
            this.notification.isProcessing(false);
        } else this.listCourse = [];
    }
    onChangeCourse(event: any): void {
        this.fC['course_id'].setValue(event ? event.id : null);
        this.fC['course_info'].setValue(event ? {title: event.title} as any : null);
    }
    onChangeTeacher(event: any): void {
        this.fC['manager_ids'].setValue(event ? event.id : this.userId as any);
        this.fC['manager_info'].setValue(event ? event.display_name.concat(' *') : this.auth.user.display_name.concat(' *'));
    }
    onFocusoutTitle(key: string, valid: any): void {
        if (this.fC[key].value) {
            const value = key === 'name' ? this.helperService.slugVietnamese(this.fC[key].value) : this.fC[key].value;
            this.checkIsValid(key === 'name' ? 'slug' : key, value, key === 'name' ? this.slugIsValid : this.kyhieuIsValid);
        }
    }
    checkIsValid(col: string, item: string, valid: any): void {
        if (!item) return;
        const conditions = [
            {conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and'},
            {conditionName: col, condition: OvicQueryCondition.equal, value: item, orWhere: 'and'}
        ];
        if (this.isUpdated && this.selectedClass) conditions.push({conditionName: 'id', condition: OvicQueryCondition.notEqual, value: this.selectedClass.id.toString(), orWhere: 'and'});
        const params = this.httpHelper.paramsConditionBuilder(conditions);
        setTimeout(() => this.classesService.getClassesByCols(params).subscribe(rows => {
            if (col === 'slug') this.slugIsValid = !rows.length;
            else this.kyhieuIsValid = !rows.length;
        }), 1000);
    }
    addClass(): void {
        if (!this.formClass.valid) {
            this.notification.toastWarning('Vui lòng điền đầy đủ thông tin cần thiết');
            return;
        }
        const data: any = this.formClass.getRawValue();
        data.slug = this.helperService.slugVietnamese(data.name);
        data.manager_ids = !data.manager_ids ? [this.userId] : [data.manager_ids];
        data.manager_info = !data.manager_ids ? this.auth.user.display_name.concat(' *') : data.manager_info;
        if (!data.course_info) delete data.course_info;
        if (!data.image) delete data.image;
        this.notification.isProcessing(true);
        if (this.isUpdated) {
            if (this.selectedClass.manager_ids) {
                const others = this.selectedClass.manager_ids.splice(1, this.selectedClass.manager_ids.length);
                const otherNames = this.selectedClass.manager_info.split(',').splice(1, this.selectedClass.manager_info.split(',').length);
                data.manager_ids = data.manager_ids.concat(others);
                data.manager_info = data.manager_info.concat(',', otherNames.toString());
                data.manager_ids = data.manager_ids ? '|'.concat(data.manager_ids.join('|'), '|') : '';
            } else if (Array.isArray(data.manager_ids) && data.manager_ids.length === 1) {
                data.manager_ids = data.manager_ids ? '|'.concat(data.manager_ids.join('|'), '|') : '';
            }
            this.classesService.updateDataClasses(this.selectedClass.id, data).subscribe({
                next: () => { this.notification.toastSuccess('Cập nhật thành công'); this.resetForm(); this.loadPageClass(this.pageIndex); this.closeSideMenu(); },
                error: () => { this.notification.toastWarning('Cập nhật thất bại'); this.notification.isProcessing(false); }
            });
        } else {
            data.manager_ids = data.manager_ids ? '|'.concat(data.manager_ids.join('|'), '|') : '';
            this.classesService.createDataClasses(data).subscribe({
                next: () => { this.notification.toastSuccess('Thêm thành công'); this.resetForm(); this.onResetPage(); this.closeSideMenu(); },
                error: () => { this.notification.toastWarning('Thêm thất bại'); this.notification.isProcessing(false); }
            });
        }
    }

    // Chức năng thử nghiệm có trong bản gốc; không gọi khi mở màn hình.
    btngetClass(): void {
        const option: ConditionOption = {condition: [
            {conditionName: 'namhoc', condition: OvicQueryCondition.equal, value: '2025_2026'},
            {conditionName: 'hocky', condition: OvicQueryCondition.equal, value: '2'}
        ], page: '1', set: [{label: 'limit', value: '-1'}]};
        this.classesService.getClassesByPageNew(option).pipe(switchMap(result => forkJoin([of(result.data), this.getStudent(result.data, [])])))
            .subscribe({next: ([classes, students]) => { console.log(classes); console.log(students); }});
    }
    private getStudent(classes: Classes[], data: any[]): Observable<any[]> {
        const index = classes.findIndex(row => !row['haveGet']);
        if (index === -1) return of(data);
        const option: ConditionOption = {condition: [
            {conditionName: 'class_id', condition: OvicQueryCondition.equal, value: classes[index].id.toString()},
            {conditionName: 'check_ban', condition: OvicQueryCondition.equal, value: 'CAM'},
            {conditionName: 'nghi_20_pecent', condition: OvicQueryCondition.equal, value: 'CẤM THI', orWhere: 'or'}
        ], page: '1', set: [{label: 'limit', value: '-1'}, {label: 'select', value: 'id,class_id,so_buoinghi,check_ban,nghi_20_pecent'}]};
        return this.reportService.getDataByPageNew(option).pipe(switchMap(result => {
            classes[index]['haveGet'] = true;
            data.push(...result.data);
            return this.getStudent(classes, data);
        }));
    }
}
