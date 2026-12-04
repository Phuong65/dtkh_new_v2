import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { MatListModule, MatSelectionListChange } from '@angular/material/list';
import { OvicQueryCondition } from '@core/models/dto';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { UserService } from '@core/services/user.service';
import { ConditionOption } from '@modules/shared/models/condition-option';
import { DonVi } from '@modules/shared/models/don-vi';
import { ElnKhoaHoc, EXAMFORMAT } from '@modules/shared/models/elng-khoa-hoc';
import { ElngUserProfile } from '@modules/shared/models/elng-user-profile';
import { DonViService } from '@modules/shared/services/don-vi.service';
import { ElnKhoaHocService } from '@modules/shared/services/elearning-khoa-hoc.service';
import { ElngUserProfileService } from '@modules/shared/services/elearning-user-profile.service';
import { CourseDsFormTx, CourseDsFormTxService } from '../services/course-ds-form-tx.service';
import { CourseFormTuluan } from '../models/course-form-tuluan';
import { CourseFormTuluanService } from '../services/course-form-tuluan.service';
import { SelectModule } from 'primeng/select';
import { CHUAN_DAU_RA, ROUTERS } from '@modules/shared/utils/syscat';
import { Paginator, PaginatorModule } from 'primeng/paginator';
import { EMPTY, Subject, finalize, forkJoin, switchMap, takeUntil } from 'rxjs';

const positiveIntegerValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    if (control.value === null || control.value === undefined || control.value === '') {
        return null;
    }

    const value = Number(control.value);
    return Number.isInteger(value) && value > 0 ? null : { positiveInteger: true };
};

@Component({
    selector: 'app-cauhoi-thuchanh-tx',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, SelectModule, MatListModule, PaginatorModule],
    templateUrl: './cauhoi-thuchanh-tx.component.html',
    styleUrls: ['./cauhoi-thuchanh-tx.component.css']
})
export class CauhoiThuchanhTxComponent implements OnInit, OnDestroy {

    @ViewChild('paginator', { static: true }) paginator: Paginator;

    @ViewChild('templateAddForm') templateAddForm: TemplateRef<any>;

    @ViewChild('templateFormDetail') templateFormDetail: TemplateRef<any>;

    closeLeft: boolean = false;

    courseSelected: ElnKhoaHoc;

    dmKhoahoc: ElnKhoaHoc[] = [];

    totalCourse: number = 0;

    limitCourse: number = 20;

    pageCourseIndex: number = 1;

    list_donvi_chuyenmon: DonVi[] = [];

    categoryFilter: number;

    searchCourse: string = '';

    userId: number;

    donviId: number;

    user_profile: ElngUserProfile;

    my_course: boolean = false;

    routerAdmin: boolean = false;

    routerDaotao: boolean = false;

    routerGiangvien: boolean = false;

    routerLanhdaokhoa: boolean = false;

    routerKhaothi: boolean = false;

    routerLanhdaobomon: boolean = false;

    activeTab: 'FORM_DE' | 'CAU_HOI' | 'SINH_DE' = 'FORM_DE';

    list_form: CourseDsFormTx[] = [];

    loading_form: boolean = false;

    isSubmittingForm: boolean = false;

    isDeletingForm: boolean = false;

    isUpdate: boolean = false;

    selectedForm: CourseDsFormTx;

    formData: FormGroup;

    formTitle: string = 'Tạo Form Đề Mới';

    selectedDetailForm: CourseDsFormTx = null;

    list_detail: CourseFormTuluan[] = [];

    detailData: FormGroup;

    loading_detail: boolean = false;

    detailLoadError: boolean = false;

    isSubmittingDetail: boolean = false;

    detailTotalQuestions: number = 0;

    detailTotalPoints: number = 0;

    detailQuestionError: boolean = false;

    detailPointError: boolean = false;

    detailOptions = CHUAN_DAU_RA;

    private detailRequestId: number = 0;

    private detailCourseId: number = null;

    private detailDialogOpen: boolean = false;

    private destroy$ = new Subject<void>();

    private formRequestId: number = 0;

    private courseRequestId: number = 0;

    private formDialogOpen: boolean = false;

    constructor(
        private elnKhoaHocService: ElnKhoaHocService,
        private userService: UserService,
        private auth: AuthService,
        private noitifi: NotificationService,
        private elngUserProfileService: ElngUserProfileService,
        private donViService: DonViService,
        private courseDsFormTxService: CourseDsFormTxService,
        private courseFormTuluanService: CourseFormTuluanService,
        private formBuilder: FormBuilder
    ) {
        this.formData = this.formBuilder.group({
            title: ['', [Validators.required]],
            time: [null, [Validators.required, positiveIntegerValidator]],
            limit_question: [null, [Validators.required, positiveIntegerValidator]]
        });
        this.detailData = this.formBuilder.group({
            cdr: [null, [Validators.required]],
            ordering: [null, [Validators.required, positiveIntegerValidator]],
            question_take: [null, [Validators.required, positiveIntegerValidator]],
            point: [null, [Validators.required, Validators.min(0.01)]]
        });

        this.routerAdmin = this.auth.hasRouter(ROUTERS.admin);
        this.routerDaotao = this.auth.hasRouter(ROUTERS.daotao);
        this.routerLanhdaokhoa = this.auth.hasRouter(ROUTERS.lanhdao_khoa);
        this.routerGiangvien = this.auth.hasRouter(ROUTERS.giangvien);
        this.routerKhaothi = this.auth.hasRouter(ROUTERS.khaothi);
        this.routerLanhdaobomon = this.auth.hasRouter(ROUTERS.lanhdao_bomon);
        this.userId = this.auth.user.id;
        this.donviId = this.auth.user.donvi_id;
    }
    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    ngOnInit(): void {
        this.noitifi.isProcessing(true);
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
                    if (this.routerLanhdaokhoa) {
                        this.categoryFilter = this.user_profile.donvi_chuyenmon_id;
                    }
                }

                this.noitifi.isProcessing(false);
                this.loadPageData_course(1);
            },
            error: () => {
                this.noitifi.isProcessing(false);
                this.noitifi.toastError('Lỗi kết nối, vui lòng thử lại');
            },
        });
    }

    loadPageData_course(page: number) {
        const requestId = ++this.courseRequestId;
        this.dmKhoahoc = [];
        this.courseSelected = null;
        this.loadListForm();
        const condition_course: ConditionOption = {
            condition: [
                { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' },
                { conditionName: 'params', condition: OvicQueryCondition.like, value: '%THUCHANH%', orWhere: 'and' },
            ],
            set: [{ label: 'orderby', value: 'title' }, { label: 'limit', value: this.limitCourse.toString() }],
            page: page.toString()
        };

        if (this.routerLanhdaokhoa && (!this.user_profile || !this.user_profile.donvi_chuyenmon_id)) {
            this.noitifi.isProcessing(false);
            return this.noitifi.toastInfo('Thầy/Cô chưa được phân vào khoa trong hệ thống, vui lòng liên hệ phòng đào tạo');
        }

        if (this.categoryFilter || this.routerLanhdaokhoa) {
            condition_course.condition.push({ conditionName: 'category_ids', condition: OvicQueryCondition.equal, value: this.categoryFilter.toString(), orWhere: 'and' });
        }

        if (this.routerLanhdaobomon) {
            if (this.user_profile.bomon_id) {
                condition_course.condition.push({ conditionName: 'nganh_bomon_id', condition: OvicQueryCondition.equal, value: this.user_profile.bomon_id.toString(), orWhere: 'and' });
            } else {
                this.noitifi.isProcessing(false);
                return this.noitifi.toastInfo('Thầy/Cô chưa được phân vào bộ môn trong hệ thống, vui lòng liên hệ phòng đào tạo');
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

        this.elnKhoaHocService.getKhoaHocByPageNew_2(condition_course).subscribe({
            next: (_course) => {
                if (requestId !== this.courseRequestId) {
                    return;
                }

                this.totalCourse = _course.recordsFiltered;
                if (_course.data && _course.data.length) {
                    const teacher_ids = _course.data.map(f => f.creator_plan_id);

                    _course.data.forEach(f => {
                        if (f.params) {
                            if (f.params.sotinchi) {
                                f['sotinchi'] = f.params.sotinchi;
                            }

                            if (!f.params.exam_type) {
                                const index = EXAMFORMAT.findIndex(m => m.key === f.params.exam_format);
                                if (index !== -1) {
                                    f['hinhthucthi'] = EXAMFORMAT[index].label;
                                }
                            } else {
                                const index = EXAMFORMAT.findIndex(m => m.id === f.params.exam_type);
                                if (index !== -1) {
                                    f['hinhthucthi'] = EXAMFORMAT[index].label;
                                }
                            }

                            if (f.params.cdr) {
                                const index = CHUAN_DAU_RA.findIndex(m => m.id === f.params.cdr);
                                if (index !== -1) {
                                    f['chuandaura'] = CHUAN_DAU_RA[index].label;
                                }
                            }
                        }
                    });

                    const condition_teacher: ConditionOption = {
                        condition: [],
                        set: [
                            { label: 'limit', value: '-1' },
                            { label: 'include', value: [...new Set(teacher_ids)].toString() },
                            { label: 'include_by', value: 'id' },
                        ],
                        page: null,
                    };

                    this.dmKhoahoc = _course.data;
                    this.userService.getUserByPageNew(condition_teacher).subscribe({
                        next: (_user) => {
                            this.dmKhoahoc.forEach(f => {
                                const creator = _user.data.find(m => m.id === f.creator_plan_id);
                                f['creator_name'] = creator ? creator.display_name : 'Chưa có giảng viên';
                                f['display_name'] = f['creator_name'];
                                f['info_'] = '';

                                if (f.params) {
                                    const sotinchi = f.params.sotinchi ? f.params.sotinchi : 0;
                                    const sotinchi_th = f.params['sotinchi_th'] ? f.params['sotinchi_th'] : 0;
                                    f['info_'] = ' - TC: ' + sotinchi.toString().concat('-', sotinchi_th.toString(), ' - ', f['hinhthucthi']);
                                }
                            });
                        },
                        error: () => { },
                    });

                    if (this.courseSelected) {
                        const index = this.dmKhoahoc.findIndex(m => m.id === this.courseSelected.id);
                        if (index !== -1) {
                            this.courseSelected = this.dmKhoahoc[index];
                        } else {
                            this.courseSelected = this.dmKhoahoc[0];
                        }
                    } else {
                        this.courseSelected = this.dmKhoahoc[0];
                    }

                    this.loadListForm(this.courseSelected);
                }
                this.noitifi.isProcessing(false);
            },
            error: () => {
                this.noitifi.isProcessing(false);
            }
        });
    }

    loadListForm(course: ElnKhoaHoc = this.courseSelected): void {
        const requestId = ++this.formRequestId;
        this.list_form = [];

        if (!course || !course.id) {
            this.loading_form = false;
            return;
        }

        this.loading_form = true;
        const condition: ConditionOption = {
            condition: [
                { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: course.id.toString() }
            ],
            set: [
                { label: 'limit', value: '-1' },
                { label: 'orderby', value: 'id' },
                { label: 'order', value: 'DESC' }
            ],
            page: null
        };

        this.courseDsFormTxService.getByPage(condition).subscribe({
            next: response => {
                if (requestId !== this.formRequestId || !this.courseSelected || this.courseSelected.id !== course.id) {
                    return;
                }

                this.list_form = response.data || [];
                this.loading_form = false;
            },
            error: () => {
                if (requestId !== this.formRequestId || !this.courseSelected || this.courseSelected.id !== course.id) {
                    return;
                }

                this.loading_form = false;
                this.noitifi.toastError('Không thể tải danh sách form đề, vui lòng thử lại');
            }
        });
    }

    changeTab(tab: 'FORM_DE' | 'CAU_HOI' | 'SINH_DE'): void {
        this.activeTab = tab;
    }

    openFormDetail(form: CourseDsFormTx): void {
        if (!form || !form.id || !this.courseSelected || this.isSubmittingDetail) {
            return;
        }

        this.selectedDetailForm = form;
        this.detailCourseId = this.courseSelected.id;
        this.list_detail = [];
        this.detailData.reset();
        this.detailLoadError = false;
        this.updateDetailTotals();
        this.detailDialogOpen = true;
        this.noitifi.openSideNavigationMenu({ template: this.templateFormDetail, size: 760, offsetTop: '0px' });
        this.loadFormDetails(form);
    }

    loadFormDetails(form: CourseDsFormTx = this.selectedDetailForm): void {
        const requestId = ++this.detailRequestId;
        const courseId = this.detailCourseId;
        this.list_detail = [];
        this.detailLoadError = false;
        this.updateDetailTotals();

        if (!form || !form.id || !courseId) {
            this.loading_detail = false;
            return;
        }

        this.loading_detail = true;
        const condition: ConditionOption = {
            condition: [
                { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: courseId.toString(), orWhere: 'and' },
                { conditionName: 'course_ds_form_tx_id', condition: OvicQueryCondition.equal, value: form.id.toString(), orWhere: 'and' },
                { conditionName: 'form_type', condition: OvicQueryCondition.equal, value: 'TX', orWhere: 'and' }
            ],
            set: [
                { label: 'limit', value: '-1' },
                { label: 'orderby', value: 'ordering' },
                { label: 'order', value: 'ASC' }
            ],
            page: null
        };

        this.courseFormTuluanService.getByPage(condition).subscribe({
            next: response => {
                if (!this.isCurrentDetailRequest(requestId, courseId, form.id)) {
                    return;
                }

                this.list_detail = (response.data || []).map(detail => ({
                    ...detail,
                    cdr_label: this.detailOptions.find(option => Number(option.id) === Number(detail.cdr))?.label || 'CDR ' + detail.cdr
                }));
                this.loading_detail = false;
                this.updateDetailTotals();
                this.prepareNextDetail();
            },
            error: () => {
                if (!this.isCurrentDetailRequest(requestId, courseId, form.id)) {
                    return;
                }

                this.loading_detail = false;
                this.detailLoadError = true;
                this.noitifi.toastError('Không thể tải chi tiết form đề, vui lòng thử lại');
            }
        });
    }

    saveFormDetail(): void {
        if (!this.selectedDetailForm || !this.selectedDetailForm.id || !this.detailCourseId || this.isSubmittingDetail || this.loading_detail || this.detailLoadError) {
            return;
        }

        this.detailData.markAllAsTouched();
        this.updateDetailValidation();
        if (this.detailData.invalid || this.detailQuestionError || this.detailPointError) {
            return;
        }

        const formId = this.selectedDetailForm.id;
        const courseId = this.detailCourseId;
        const data: CourseFormTuluan = {
            course_id: courseId,
            week: 0,
            cdr: Number(this.detailData.controls['cdr'].value),
            ordering: Number(this.detailData.controls['ordering'].value),
            question_take: Number(this.detailData.controls['question_take'].value),
            point: Number(this.detailData.controls['point'].value),
            course_plan_activity_id: 0,
            course_ds_form_tx_id: formId,
            form_type: 'TX'
        };

        this.isSubmittingDetail = true;
        this.courseFormTuluanService.add(data).subscribe({
            next: () => {
                this.isSubmittingDetail = false;
                this.noitifi.toastSuccess('Tạo chi tiết form đề thành công');
                if (this.detailDialogOpen && this.isSameDetailContext(courseId, formId)) {
                    this.detailData.reset();
                    this.loadFormDetails(this.selectedDetailForm);
                }
            },
            error: () => {
                this.isSubmittingDetail = false;
                this.noitifi.toastError('Tạo chi tiết form đề không thành công');
            }
        });
    }

    closeFormDetail(): void {
        if (this.isSubmittingDetail) {
            return;
        }

        this.detailDialogOpen = false;
        this.detailRequestId++;
        this.selectedDetailForm = null;
        this.detailCourseId = null;
        this.list_detail = [];
        this.loading_detail = false;
        this.noitifi.closeSideNavigationMenu();
    }

    onDetailValueChange(): void {
        this.updateDetailValidation();
    }

    getDetailCdrLabel(detail: CourseFormTuluan): string {
        const option = this.detailOptions.find(item => Number(item.id) === Number(detail.cdr));
        return option ? option.label : 'CDR ' + detail.cdr;
    }

    private prepareNextDetail(): void {
        const nextOrdering = this.list_detail.reduce((maximum, detail) => Math.max(maximum, Number(detail.ordering) || 0), 0) + 1;
        this.detailData.controls['ordering'].setValue(nextOrdering);
        this.updateDetailValidation();
    }

    private updateDetailTotals(): void {
        this.detailTotalQuestions = this.list_detail.reduce((total, detail) => total + (Number(detail.question_take) || 0), 0);
        this.detailTotalPoints = this.list_detail.reduce((total, detail) => total + (Number(detail.point) || 0), 0);
        this.updateDetailValidation();
    }

    private updateDetailValidation(): void {
        const questionTake = Number(this.detailData && this.detailData.controls['question_take'].value) || 0;
        const point = Number(this.detailData && this.detailData.controls['point'].value) || 0;
        const questionLimit = this.selectedDetailForm ? Number(this.selectedDetailForm.limit_question) || 0 : 0;
        this.detailQuestionError = this.detailTotalQuestions + questionTake > questionLimit;
        this.detailPointError = this.detailTotalPoints + point > 10;
    }

    private isCurrentDetailRequest(requestId: number, courseId: number, formId: number): boolean {
        return requestId === this.detailRequestId
            && this.detailDialogOpen
            && this.isSameDetailContext(courseId, formId);
    }

    private isSameDetailContext(courseId: number, formId: number): boolean {
        return !!this.courseSelected
            && this.courseSelected.id === courseId
            && !!this.selectedDetailForm
            && this.selectedDetailForm.id === formId;
    }

    openAddForm(): void {
        if (!this.courseSelected || this.isSubmittingForm) {
            return;
        }

        this.isUpdate = false;
        this.selectedForm = null;
        this.formTitle = 'Tạo Form Đề Mới';
        this.formData.reset();
        this.formDialogOpen = true;
        this.noitifi.openSideNavigationMenu({ template: this.templateAddForm, size: 700, offsetTop: '0px' });
    }

    openEditForm(form: CourseDsFormTx): void {
        if (!form || this.isSubmittingForm) {
            return;
        }

        this.isUpdate = true;
        this.selectedForm = form;
        this.formTitle = 'Sửa Form Đề';
        this.formData.setValue({
            title: form.title,
            time: form.time,
            limit_question: form.limit_question
        });
        this.formDialogOpen = true;
        this.noitifi.openSideNavigationMenu({ template: this.templateAddForm, size: 700, offsetTop: '0px' });
    }

    closeForm(): void {
        if (this.isSubmittingForm) {
            return;
        }

        this.formDialogOpen = false;
        this.noitifi.closeSideNavigationMenu();
    }

    saveForm(): void {
        if (!this.courseSelected || this.isSubmittingForm) {
            return;
        }

        const title = this.formData.controls['title'].value ? this.formData.controls['title'].value.trim() : '';
        this.formData.controls['title'].setValue(title);
        this.formData.markAllAsTouched();

        if (this.formData.invalid) {
            return;
        }

        const data: CourseDsFormTx = {
            course_id: this.courseSelected.id,
            title,
            time: Number(this.formData.controls['time'].value),
            limit_question: Number(this.formData.controls['limit_question'].value)
        };
        const courseId = this.courseSelected.id;
        this.isSubmittingForm = true;
        const request = this.isUpdate && this.selectedForm && this.selectedForm.id
            ? this.courseDsFormTxService.update(this.selectedForm.id, data)
            : this.courseDsFormTxService.add(data);

        request.subscribe({
            next: () => {
                this.isSubmittingForm = false;
                this.formDialogOpen = false;
                this.noitifi.closeSideNavigationMenu();
                this.noitifi.toastSuccess(this.isUpdate ? 'Sửa form đề thành công' : 'Tạo form đề thành công');

                if (this.courseSelected && this.courseSelected.id === courseId) {
                    this.loadListForm(this.courseSelected);
                }
            },
            error: () => {
                this.isSubmittingForm = false;
                this.noitifi.toastError(this.isUpdate ? 'Sửa form đề không thành công' : 'Tạo form đề không thành công');
            }
        });
    }

    deleteForm(form: CourseDsFormTx): void {
        if (!form || !form.id || this.isDeletingForm) {
            return;
        }

        this.noitifi.confirmDelete('Bạn có chắc chắn muốn xóa form đề "' + form.title + '"?').then(confirmed => {
            if (!confirmed || this.isDeletingForm) {
                return;
            }

            const courseId = this.courseSelected ? this.courseSelected.id : null;
            this.isDeletingForm = true;
            this.courseDsFormTxService.delete(form.id).subscribe({
                next: () => {
                    this.isDeletingForm = false;
                    this.noitifi.toastSuccess('Xóa form đề thành công');

                    if (this.courseSelected && this.courseSelected.id === courseId) {
                        this.loadListForm(this.courseSelected);
                    }
                },
                error: () => {
                    this.isDeletingForm = false;
                    this.noitifi.toastError('Xóa form đề không thành công');
                }
            });
        }, () => { });
    }

    closeLeftBody() {
        this.closeLeft = !this.closeLeft;
    }

    onSelectCourse(event: MatSelectionListChange) {
        this.courseSelected = event.options[0].value;
        this.loadListForm(this.courseSelected);
    }

    changePage(event) {
        this.pageCourseIndex = event.page + 1;
        this.loadPageData_course(event.page + 1);
    }

    onChangeFilterChuyenmon(value: number) {
        this.categoryFilter = value;
        this.onSearchByTitle();
    }

    onSearchByTitle() {
        if (!this.paginator.empty()) {
            this.paginator.changePage(0);
        } else {
            this.loadPageData_course(1);
        }
    }

    changeToMyCourse() {
        this.my_course = !this.my_course;
        this.onSearchByTitle();
    }
}
