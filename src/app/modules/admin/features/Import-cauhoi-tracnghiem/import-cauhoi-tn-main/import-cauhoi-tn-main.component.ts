import { HelperService } from '@core/services/helper.service';
import { CoursePlanActivitiesService } from '@shared/services/course-plan-activities.service';
import { CourseQuestionsService } from '@modules/shared/services/course-questions.service';
import { NotificationService } from '@core/services/notification.service';
import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatListModule, MatSelectionListChange } from '@angular/material/list';
import { Paginator, PaginatorModule } from 'primeng/paginator';
import { DialogModule } from 'primeng/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { CHUAN_DAU_RA, ROUTERS } from '@modules/shared/utils/syscat';
import { ElnKhoaHoc, EXAMFORMAT } from '@modules/shared/models/elng-khoa-hoc';
import { SharedModule } from '@modules/shared/shared.module';
import { DonVi } from '@modules/shared/models/don-vi';
import { OvicQueryCondition } from '@core/models/dto';
import { ConditionOption } from '@modules/shared/models/condition-option';
import { ElngUserProfileService } from '@modules/shared/services/elearning-user-profile.service';
import { forkJoin, mergeMap, of } from 'rxjs';
import { DonViService } from '@modules/shared/services/don-vi.service';
import { ElngUserProfile } from '@modules/shared/models/elng-user-profile';
import { UserService } from '@core/services/user.service';
import { ElnKhoaHocService } from '@modules/shared/services/elearning-khoa-hoc.service';
import { ImportCauhoiTnSidebarComponent } from '../import-cauhoi-tn-sidebar/import-cauhoi-tn-sidebar.component';
import { CourseQuestions } from '@modules/shared/models/course-questions';
import { LoadMediaOnTextDirective } from '@modules/shared/directives/load-media-on-text.directive';
import { CoursePlanActivities } from '@modules/shared/models/course-plan-activities';
import { ButtonModule } from 'primeng/button';
import { NgbTooltipModule } from '@ng-bootstrap/ng-bootstrap';
import { OvicGroupsRadioV2Component } from '@modules/shared/components/ovic-groups-radio-v2/ovic-groups-radio-v2.component';
import { OvicGroupsCheckboxV2Component } from '@modules/shared/components/ovic-groups-checkbox-v2/ovic-groups-checkbox-v2.component';

@Component({
    selector: 'app-import-cauhoi-tn-main',
    standalone: true,
    imports: [
        CommonModule,
        SharedModule,
        MatListModule,
        PaginatorModule,
        DialogModule,
        MatProgressBarModule,
        ReactiveFormsModule,
        FormsModule,
        ImportCauhoiTnSidebarComponent,
        LoadMediaOnTextDirective,
        ButtonModule,
        NgbTooltipModule,
        OvicGroupsRadioV2Component,
        OvicGroupsCheckboxV2Component
    ],
    templateUrl: './import-cauhoi-tn-main.component.html',
    styleUrls: ['./import-cauhoi-tn-main.component.css']
})
export class ImportCauhoiTnMainComponent implements OnInit {
    @ViewChild('paginator', { static: false }) paginator: Paginator;

    @ViewChild('templateImportCauhoi') templateImportCauhoi: TemplateRef<any>;

    @ViewChild('paginator_q', { static: true }) paginator_q: Paginator;

    courseSelected: ElnKhoaHoc;

    dmKhoahoc: ElnKhoaHoc[];

    list_donvi_chuyenmon: DonVi[];

    totalCourse: number = 0;

    limitCourse: number = 20;

    closeLeft: boolean = false;

    canAdd: boolean = false;

    canUpdate: boolean = false;

    canDelete: boolean = false;

    routerAdmin: boolean = false;

    routerDaotao: boolean = false;

    routerGiangvien: boolean = false;

    routerLanhdaokhoa: boolean = false;

    routerKhaothi: boolean = false;

    routerLanhdaobomon: boolean = false;

    searchCourse: string;

    progressValue: number = 0;

    displayModal: boolean = false;

    pageIndex: number = 1;

    pageCourseIndex: number = 1;

    categoryFilter: number;

    userId: number = 0;

    donviId: number = 0;

    user_profile: ElngUserProfile;

    my_course: boolean = false;

    limit_question: number = 20;

    total_question: number = 0;

    list_question: CourseQuestions[] = [];

    chuandaura = CHUAN_DAU_RA;

    list_course_cdr: CoursePlanActivities[] = [];

    objectFillter = {
        course_id: null,
        hocky: null,
        namhoc: null,
        dotthi: null,
        status: null
    };

    list_week: CoursePlanActivities[] = [];

    constructor(
        private router: Router,
        private auth: AuthService,
        private notificationService: NotificationService,
        private elngUserProfileService: ElngUserProfileService,
        private donViService: DonViService,
        private userService: UserService,
        private elnKhoaHocService: ElnKhoaHocService,
        private courseQuestionsService: CourseQuestionsService,
        private coursePlanActivitiesService: CoursePlanActivitiesService,
        private helperService: HelperService
    ) {
        const url = this.router.url.substring(7).split('?')[0];

        this.routerAdmin = this.auth.hasRouter(ROUTERS.admin);

        this.routerDaotao = this.auth.hasRouter(ROUTERS.daotao);

        this.routerLanhdaokhoa = this.auth.hasRouter(ROUTERS.lanhdao_khoa);

        this.routerGiangvien = this.auth.hasRouter(ROUTERS.giangvien);

        this.routerKhaothi = this.auth.hasRouter(ROUTERS.khaothi);

        this.routerLanhdaobomon = this.auth.hasRouter(ROUTERS.lanhdao_bomon);

        this.canAdd = this.auth.userCanAdd(url);

        this.canDelete = this.auth.userCanDelete(url);

        this.canUpdate = this.auth.userCanEdit(url);

        this.userId = this.auth.user.id;

        this.donviId = this.auth.user.donvi_id;
    }

    ngOnInit(): void {
        this.notificationService.isProcessing(true);
        const condition_profile: ConditionOption = {
            condition: [
                {
                    conditionName: 'user_id',
                    condition: OvicQueryCondition.equal,
                    value: this.userId.toString(),
                },
            ],
            set: [],
            page: null,
        };

        const condition_donvi: ConditionOption = {
            condition: [
                {
                    conditionName: 'parent_id',
                    condition: OvicQueryCondition.equal,
                    value: this.auth.user.donvi_id.toString(),
                },
                {
                    conditionName: 'status',
                    condition: OvicQueryCondition.greaterThan,
                    value: '0',
                    orWhere: 'and',
                },
            ],

            set: [
                { label: 'limit', value: '-1' },
                { label: 'order', value: 'ASC' },
                { label: 'orderby', value: 'title' }
            ],

            page: null,
        };

        forkJoin([
            this.elngUserProfileService.getUserProfileByPageNewV2(condition_profile),
            this.donViService.getDonviByPageNew(condition_donvi),
        ]).subscribe({
            next: ([_userProfile, _donvi]) => {

                this.list_donvi_chuyenmon = _donvi.data;

                if (_userProfile.recordsFiltered) {
                    this.user_profile = _userProfile.data[0];
                    if (this.routerLanhdaokhoa)
                        this.categoryFilter = this.user_profile.donvi_chuyenmon_id;
                }

                this.loadPageData_course(1);
            },
            error: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Lỗi kết nối, vui lòng thử lại');
            },
        });
    }

    loadPageData_course(page: number) {
        this.dmKhoahoc = [];
        const condition_course: ConditionOption = {
            condition: [
                { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' }
            ],
            set: [{ label: 'orderby', value: 'title' }, { label: 'limit', value: this.limitCourse.toString() }],
            page: page.toString()
        }

        if (this.routerLanhdaokhoa && (!this.user_profile || !this.user_profile.donvi_chuyenmon_id)) {
            this.notificationService.isProcessing(false)
            return this.notificationService.toastInfo("Thầy/Cô chưa được phân vào khoa trong hệ thống, vui lòng liên hệ phòng đào tạo");
        }

        if (this.categoryFilter || this.routerLanhdaokhoa) {
            condition_course.condition.push({ conditionName: 'category_ids', condition: OvicQueryCondition.equal, value: this.categoryFilter.toString(), orWhere: 'and' });
        }

        if (this.routerLanhdaobomon) {
            if (this.user_profile.bomon_id) {
                condition_course.condition.push({ conditionName: 'nganh_bomon_id', condition: OvicQueryCondition.equal, value: this.user_profile.bomon_id.toString(), orWhere: 'and' });
            } else {
                this.notificationService.isProcessing(false)
                return this.notificationService.toastInfo("Thầy/Cô chưa được phân vào bộ môn trong hệ thống, vui lòng liên hệ phòng đào tạo");
            }
        }

        if (this.routerGiangvien) {
            this.my_course = true;
        }

        if (this.my_course) {
            condition_course.condition.push({ conditionName: 'creator_plan_id', condition: OvicQueryCondition.equal, value: this.user_profile.user_id.toString(), orWhere: 'and' });
        }

        if (this.searchCourse) {
            condition_course.condition.push({ conditionName: 'title', condition: OvicQueryCondition.like, value: '%' + this.searchCourse.toString() + '%', orWhere: 'and' });
        }

        this.notificationService.isProcessing(true);

        this.elnKhoaHocService.getKhoaHocByPageNew_2(condition_course).pipe(mergeMap(_course => {
            let teacher_ids = [];
            _course.data.forEach((f, key) => {
                teacher_ids.push(f.creator_plan_id);

                f['creator_name'] = 'Chưa có giảng viên';

                f['display_name'] = 'Chưa có giảng viên';

                f['info_'] = '';

                if (f.params) {
                    if (f.params.sotinchi) {
                        f['sotinchi'] = f.params.sotinchi;
                    }

                    if (f.params.exam_format) {
                        const index = EXAMFORMAT.findIndex((m) => m.key === f.params.exam_format);
                        if (index !== -1) {
                            f['hinhthucthi'] = EXAMFORMAT[index].label;
                        }
                    }

                    if (f.params.cdr) {
                        const index = CHUAN_DAU_RA.findIndex((m) => m.id === f.params.cdr);
                        if (index !== -1) {
                            f['chuandaura'] = CHUAN_DAU_RA[index].label;
                        }
                    }

                    const sotinchi = f.params.sotinchi ? f.params.sotinchi : 0;

                    const index_m = EXAMFORMAT.findIndex((m) => m.key === f.params.exam_format);

                    let exam = 'Chưa có thông tin';

                    if (index_m !== -1) {
                        exam = EXAMFORMAT[index_m].label;
                    }
                    f['info_'] = ' - TC: ' + sotinchi.toString().concat(' - ', exam);
                }
            });

            if (teacher_ids.length !== 0) {
                const condition_teacher: ConditionOption = {
                    condition: [],
                    set: [
                        { label: 'limit', value: '-1' },
                        { label: 'include', value: [...new Set(teacher_ids)].toString() },
                        { label: 'include_by', value: 'id' },
                    ],
                    page: null,
                };

                return this.userService.getUserByPageNew(condition_teacher).pipe(mergeMap(_user => {
                    _course.data.forEach((f) => {
                        const index_creator = _user.data.findIndex((m) => m.id === f.creator_plan_id);

                        if (index_creator !== -1) {
                            f['creator_name'] = ''.concat(_user.data[index_creator].display_name);
                            f['display_name'] = _user.data[index_creator].display_name;
                        }
                    });
                    return of(_course);
                }))
            }
            return of(_course)
        })).subscribe({
            next: (_course) => {

                if (_course.data.length) {

                    this.totalCourse = _course.recordsFiltered;

                    this.dmKhoahoc = _course.data;

                    if (this.dmKhoahoc && this.dmKhoahoc.length) {
                        if (this.courseSelected) {
                            const index = this.dmKhoahoc.findIndex(m => m.id === this.courseSelected.id);
                            if (index !== -1) {
                                this.courseSelected = this.dmKhoahoc[index];
                            }
                        } else {
                            this.courseSelected = this.dmKhoahoc[0];
                        }
                        this.loadCourseQuestion(this.pageIndex);
                    }
                } else {
                    this.notificationService.isProcessing(false);
                }

            },

            error: () => {
                this.notificationService.isProcessing(false);
            }
        })

    }

    closeLeftBody() {
        this.closeLeft = !this.closeLeft;
    }

    onSelectCourse(event: MatSelectionListChange) {
        this.courseSelected = event.options[0].value;
        this.pageIndex = 1;
        this.list_question = null;
        this.total_question = 0;
        this.resetPageQuestion(1);
    }

    onChangeFilterChuyenmon(event) {
        if (event) {
            this.categoryFilter = event.id;
        } else {
            this.categoryFilter = null;
        }
        this.onResetPageCourse();
    }

    onSearchByTitle(event) {
        if (event) {
            if (event.code === 'Enter' || event.code === "NumpadEnter") {
                const value = event.target.value.trim();
                this.searchCourse = value;
                this.onResetPageCourse();
            }

            if (!event.target.value || !event.target.value.trim()) {
                this.searchCourse = null;
                this.onResetPageCourse();
            }
        } else {
            this.searchCourse = null;
            this.onResetPageCourse();
        }
    }

    onResetPageCourse() {
        if (!this.paginator.empty()) {
            this.paginator.changePage(0);
        } else {
            this.loadPageData_course(1);
        }
    }

    changePage(event) {
        this.pageCourseIndex = event.page + 1;
        this.loadPageData_course(event.page + 1);
    }

    closeSideMenu() {
        this.notificationService.closeSideNavigationMenu();
    }

    openImportQuestion() {
        this.notificationService.openSideNavigationMenu({ template: this.templateImportCauhoi, size: window.innerWidth, offsetTop: '0px' })
    }

    loadCourseQuestion(page: number) {
        this.list_course_cdr = [];

        const condition_question: ConditionOption = {
            condition: [
                { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: this.courseSelected.id.toString(), orWhere: 'and' },
                { conditionName: 'group_id', condition: OvicQueryCondition.equal, value: '0', orWhere: 'and' }
            ],
            set: [
                { label: 'limit', value: this.limit_question.toString() },
                { label: 'order', value: 'ASC' },
                { label: 'orderby', value: 'id' }
            ],
            page: page.toString()
        }

        this.notificationService.isProcessing(true);

        const condition_plan_activity: ConditionOption = {
            condition: [
                { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: this.courseSelected.id.toString(), orWhere: 'and' },
                { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-3', orWhere: 'and' },
            ],
            set: [
                { label: 'limit', value: '-1' },
                { label: 'include', value: 'ACTIVITY_CDR,PLAN' },
                { label: 'include_by', value: 'type' },
                { label: 'order', value: 'ASC' },
                { label: 'orderby', value: 'ordering' }
            ],
            page: null
        }

        const filter_like = { 'name': 1 };

        if (this.objectFillter && Object.keys(this.objectFillter)) {
            Object.keys(this.objectFillter).forEach(f => {
                if (this.objectFillter[f] !== null) {
                    if (filter_like[f]) {
                        condition_question.condition.push({ conditionName: f, condition: OvicQueryCondition.like, value: '%' + this.objectFillter[f] + '%', orWhere: 'and' })
                    } else {
                        condition_question.condition.push({ conditionName: f, condition: OvicQueryCondition.equal, value: this.objectFillter[f], orWhere: 'and' })
                    }
                }
            })
        }

        forkJoin([
            this.courseQuestionsService.getCourseQuestionsByPageNew(condition_question).pipe(mergeMap(_course => {
                const group_ids = _course.data.map(m => m.id);
                if (group_ids.length) {
                    const condition_course_child: ConditionOption = {
                        condition: [
                            { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: this.courseSelected.id.toString(), orWhere: 'and' },
                        ],
                        set: [
                            { label: 'limit', value: '-1' },
                            { label: 'include', value: group_ids.toString() },
                            { label: 'include_by', value: 'group_id' },
                        ],
                        page: null
                    }

                    return this.courseQuestionsService.getCourseQuestionsByPageNew(condition_course_child).pipe(mergeMap(_course_child => {
                        _course.data.forEach(f => {
                            f['children'] = _course_child.data.filter(m => m.group_id === f.id);
                        })

                        return of(_course);
                    }))
                }
                return of(_course);
            })),
            this.coursePlanActivitiesService.getCoursePlanActivitiesByPageNew(condition_plan_activity)
        ]).subscribe({
            next: ([_course_question, _cdr]) => {

                this.list_question = _course_question.data;
                this.total_question = _course_question.recordsFiltered;
                const parent = _cdr.data.filter(m => m.parent_id === 0);
                parent.forEach(f => {
                    const child = _cdr.data.filter(m => m.parent_id === f.id);
                    child.forEach(c => {
                        c['_stt'] = parseFloat(c.kyhieu.replace(/\D/gi, ''));
                    })
                    f.children = this.helperService.sort(child, '_stt');
                    f['label'] = f.week === 100 ? 'TKTHP' : 'Bài '.concat(f.week.toString());
                })
                this.list_course_cdr = parent;
                this.list_week = parent.filter(m => m.week <= 100 && m.week > 0);
                this.notificationService.isProcessing(false);
            },
            error: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastError("Lỗi kết nối, vui lòng thử lại");
            }
        })
    }

    changePageQuestion(event) {
        this.pageCourseIndex = event.page + 1;
        this.loadCourseQuestion(event.page + 1);
    }

    resetPageQuestion(page_order: number) {
        if (this.paginator_q) {
            if (!this.paginator_q.empty()) {
                this.paginator_q.changePage(page_order - 1);
            } else {
                this.loadCourseQuestion(1);
            }
        } else {
            this.loadCourseQuestion(1);
        }
    }

    deleteCourseQuestion(parent: CourseQuestions) {
        if (parent.status === 0) {
            this.notificationService.confirmDelete().then(a => {
                if (a) {
                    const id_delete = [parent.id];
                    if (parent.children && parent.children.length) {
                        parent.children.forEach(f => {
                            id_delete.push(f.id);
                        })
                    }
                    this.notificationService.isProcessing(true);
                    this.courseQuestionsService.deleteCourseQuestions(id_delete.toString()).subscribe({
                        next: () => {
                            this.notificationService.isProcessing(false);
                            this.loadCourseQuestion(1);
                        },
                        error: () => {
                            this.notificationService.isProcessing(false);
                            this.notificationService.toastError("Xóa thất bại, vui lòng thử lại")
                        }
                    })
                }
            })
        }
    }

    startFilter(event, key) {
        if (event && event.toString().trim() || event === 0) {
            this.objectFillter[key] = event;
        } else {
            this.objectFillter[key] = null;
        }
        this.resetPageQuestion(1);
    }
}
