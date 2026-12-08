import { CtdtHocphanService } from '@shared/services/ctdt-hocphan.service';
import { ElngUserProfile } from '@modules/shared/models/elng-user-profile';
import { CtdtConfigService } from '@modules/shared/services/ctdt-config.service';
import { CtdtService } from '@modules/shared/services/ctdt.service';
import { DonViService } from '@modules/shared/services/don-vi.service';
import { NotificationService } from '@core/services/notification.service';
import { ElngUserProfileService } from '@modules/shared/services/elearning-user-profile.service';
import { ElnKhoaHocService } from '@modules/shared/services/elearning-khoa-hoc.service';
import { Component, DestroyRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LoadingProgressComponent } from '@core-new/components/loading-progress/loading-progress.component';
import { AppState } from '@core-new/models/app-state';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from '@modules/shared/shared.module';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { User } from '@core/models/user';
import { UserService } from '@core/services/user.service';
import { ConditionOption } from '@modules/shared/models/condition-option';
import { OvicQueryCondition } from '@core/models/dto';
import { ElnKhoaHoc, EXAMFORMAT } from '@modules/shared/models/elng-khoa-hoc';
import { AuthService } from '@core/services/auth.service';
import { CHUAN_DAU_RA, DINHDANG_BAITRACNGHIEM, ROLES, ROUTERS, THUONGXUYEN_TEST_TYPE } from '@modules/shared/utils/syscat';
import { firstValueFrom, forkJoin, Observable, catchError, distinctUntilChanged, map, of } from 'rxjs';
import { ElnChuyenMuc } from '@modules/shared/models/Elng';
import { DonVi } from '@modules/shared/models/don-vi';
import { ElnChuyenMucService } from '@modules/shared/services/elearning-chuyen-muc.service';
import { HelperService } from '@core/services/helper.service';
import { FieldsetModule } from 'primeng/fieldset';
import { PanelModule } from 'primeng/panel';
import { CoursePlanActivitiesService } from '@modules/shared/services/course-plan-activities.service';
import { CoursePlanActivities } from '@modules/shared/models/course-plan-activities';
import { TableModule } from 'primeng/table';
import { key_server } from '@env';
import { SelectModule } from 'primeng/select';
import { SelectItemGroup } from 'primeng/api';
import { MultiSelectModule } from 'primeng/multiselect';
import { Ctdt } from '@modules/shared/models/ctdt';
import { CtdtHocphan } from '@modules/shared/models/ctdt_hocphan';
import { OvicGroupsRadioV2Component } from '@modules/shared/components/ovic-groups-radio-v2/ovic-groups-radio-v2.component';
import { FormDocumentFileAndLinkComponent } from '@modules/shared/components/form-document-file-and-link/form-document-file-and-link.component';
import { OvicEditorComponent } from '@modules/shared/components/ovic-editor/ovic-editor.component';
import { MatButtonModule } from '@angular/material/button';
import { COURSE_DESCRIPTION_HEADINGS } from '@modules/shared/components/ovic-editor/protected-headings';


interface ItemGroupExTend extends SelectItemGroup {
    hocky?: number;
    select_item?: string;
    hp_hoctruoc?: number[];
    hp_tienquyet?: number[];
    hp_songhanh?: number[];
}

interface QuickInfoProgram {
    name: string;
    knowledgeBlock: string;
}

type TeacherField = 'creator_plan_id' | 'creator_exam_id';
type TeacherOption = Pick<User, 'id' | 'display_name' | 'email'> & { showName: string };

@Component({
    selector: 'app-monhoc-thongtin',
    standalone: true,
    imports: [
        CommonModule,
        SharedModule,
        FormsModule,
        ReactiveFormsModule,
        FieldsetModule,
        PanelModule,
        TableModule,
        MultiSelectModule,
        OvicGroupsRadioV2Component,
        FormDocumentFileAndLinkComponent,
        SelectModule,
        LoadingProgressComponent,
        MatButtonModule
    ],
    templateUrl: './monhoc-thongtin.component.html',
    styleUrls: ['./monhoc-thongtin.component.css']
})
export class MonhocThongtinComponent implements OnInit {
    private activatedRoute = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);
    private elnKhoaHocService = inject(ElnKhoaHocService);
    private auth = inject(AuthService);
    private userService = inject(UserService);
    private elngUserProfileService = inject(ElngUserProfileService);
    private router = inject(Router);
    private notificationService = inject(NotificationService);
    formBuilder = inject(FormBuilder);
    private elnChuyenMucService = inject(ElnChuyenMucService);
    private donViService = inject(DonViService);
    private helperService = inject(HelperService);
    private coursePlanActivitiesService = inject(CoursePlanActivitiesService);
    private ctdtService = inject(CtdtService);
    private ctdtConfigService = inject(CtdtConfigService);
    private ctdtHocphanService = inject(CtdtHocphanService);

    @ViewChild('descriptionEditor') descriptionEditor?: OvicEditorComponent;

    isLanhDaoKhoa: boolean = false;

    isLanhDaoBomon: boolean = false;

    isManager: boolean = false;

    selectedCourse: ElnKhoaHoc;

    userId: number;

    routerDaotao: boolean = false;

    routerAdmin: boolean = false;

    routerLanhdaokhoa: boolean = false;

    routerGiangvien: boolean = false;

    routerLanhdaobomon: boolean = false;

    formKhoaHoc: FormGroup;

    chuandaura = CHUAN_DAU_RA;

    EXAMFORMAT = EXAMFORMAT;

    list_nganh_bomon: ElnChuyenMuc[];

    list_donvi_chuyenmon: DonVi[];

    listGiangvien: TeacherOption[] = [];

    readonly teacherFields: readonly TeacherField[] = ['creator_plan_id', 'creator_exam_id'];

    get canAssignTeacher(): boolean {
        return this.isLanhDaoKhoa
            || this.auth.userHasRole(ROLES.manager)
            || this.auth.userHasRole(ROLES.troly_pdt)
            || this.auth.userHasRole(ROLES.chuyenvien_pdt)
            || this.auth.userHasRole(ROLES.daotao_new)
            || this.auth.userHasRole(ROLES.daotao_cv_1);
    }

    slugIsValid: boolean = true;

    donvi_chuyenmon_id: number;

    bomon_id: number;

    list_plan: CoursePlanActivities[];

    list_test_thuongxuyen: CoursePlanActivities[];

    THUONGXUYEN_TEST_TYPE = THUONGXUYEN_TEST_TYPE;

    key_server = key_server;

    DINHDANG_BAITRACNGHIEM = DINHDANG_BAITRACNGHIEM;

    readonly protectedDescriptionHeadings = COURSE_DESCRIPTION_HEADINGS;

    group_ctdt: ItemGroupExTend[] = [];

    selectCtdts: ItemGroupExTend[] = [];

    selectedCtdtsId: number[] = [];

    quickInfoPrograms: QuickInfoProgram[] = [];

    quickInfoContentTeacher: User | null = null;

    quickInfoExamTeacher: User | null = null;

    private loadVersion = 0;

    activeDescTab: 'desc' | 'yeucau' = 'desc';

    readonly state = signal<AppState>('loading');
    readonly isSaving = signal(false);
    readonly errorMessage = signal('');

    /** Inserted by Angular inject() migration for backwards compatibility */
    constructor(...args: unknown[]);

    constructor() {
        this.isManager = this.auth.userHasRole(ROLES.manager) || this.auth.userHasRole(ROLES.admin) || this.auth.userHasRole(ROLES.troly_pdt) || this.auth.userHasRole(ROLES.chuyenvien_pdt) ? true : false;

        this.isLanhDaoKhoa = this.auth.userHasRole(ROLES.lanhdaokhoa);

        this.isLanhDaoBomon = this.auth.userHasRole(ROLES.lanhdaobomon);

        this.routerAdmin = this.auth.hasRouter(ROUTERS.admin, '/monhoc-thongtin');

        this.routerDaotao = this.auth.hasRouter(ROUTERS.daotao, '/monhoc-thongtin')
            || this.router.url.split('?')[0] === '/hoc-phan';

        this.routerLanhdaokhoa = this.auth.hasRouter(ROUTERS.lanhdao_khoa, '/monhoc-thongtin');

        this.routerGiangvien = this.auth.hasRouter(ROUTERS.giangvien, '/monhoc-thongtin');

        this.routerLanhdaobomon = this.auth.hasRouter(ROUTERS.lanhdao_bomon, '/monhoc-thongtin');

        this.userId = this.auth.user.id;

        this.formKhoaHoc = this.formBuilder.group(
            {
                title: ['', Validators.required],
                maso: ['', Validators.required],
                category_ids: ['', Validators.required],
                nganh_bomon_id: [''],
                slug: [''],
                desc: [''],
                yeucau_sinhvien: [''],
                tailieu_chinh: [''],
                tailieu_thamkhao: [''],
                sotinchi: ['', Validators.required],
                exam_format: [''],
                cdr: [''],
                sotinchi_th: ['', Validators.required],
                exam_type: [''],
                tongsogio: [''],
                lythuyet: [''],
                thaoluan_baitap: [''],
                th_thinghiem: [''],
                kiemtra_dinhky: [''],
                tuhoc: [''],
                av: [''],
                creator_plan_id: [null],
                creator_exam_id: [null],
            }
        );
    }

    get f() {
        return this.formKhoaHoc.controls;
    }

    get quickInfoDepartment(): string {
        const department = this.list_nganh_bomon?.find(item => item.id === this.selectedCourse?.nganh_bomon_id);
        if (department?.title) return department.title;
        return this.list_donvi_chuyenmon?.find(item => item.id === this.selectedCourse?.category_ids)?.title || '—';
    }

    get quickInfoCtdtNames(): string {
        return this.quickInfoPrograms.length ? this.quickInfoPrograms.map(item => item.name).join(', ') : '—';
    }

    private teacherFor(field: TeacherField): TeacherOption | User | null {
        const selectedId = this.f[field].value;
        const quick = field === 'creator_plan_id' ? this.quickInfoContentTeacher : this.quickInfoExamTeacher;
        return this.listGiangvien.find(item => String(item.id) === String(selectedId))
            || (String(quick?.id) === String(selectedId) ? quick : null);
    }

    teacherName(field: TeacherField): string {
        const teacher = this.teacherFor(field);
        const selectedId = this.f[field].value;
        return teacher?.display_name || (selectedId ? `Giảng viên #${selectedId}` : '—');
    }

    teacherEmail(field: TeacherField): string {
        return this.teacherFor(field)?.email || '—';
    }

    private displayQuickValue(value: unknown, fallback = '—'): string {
        if (value === null || value === undefined || String(value).trim() === '') return fallback;
        return String(value);
    }

    private updateQuickInfoPrograms(): void {
        this.quickInfoPrograms = this.selectCtdts.map(item => ({
            name: this.displayQuickValue(item.label),
            knowledgeBlock: item.items?.find(option => option.value === item.select_item)?.label || 'Chưa phân khối'
        }));
    }

    private teacherOption(teacher: User): TeacherOption {
        const id = this.normalizeTeacherId(teacher.id) || Number(teacher.id);
        return { ...teacher, id, showName: `${teacher.display_name || `Giảng viên #${id}`} - ${teacher.email || '—'}` };
    }

    private addTeacherOption(teacher: User | null): void {
        const id = this.normalizeTeacherId(teacher?.id);
        if (!teacher || !id || this.listGiangvien.some(item => Number(item.id) === id)) return;
        this.listGiangvien = [this.teacherOption({ ...teacher, id } as User), ...this.listGiangvien];
    }

    private normalizeTeacherId(value: unknown): number | null {
        const id = Number(value);
        return Number.isSafeInteger(id) && id > 0 ? id : null;
    }

    private isCurrentCourse(version: number, courseId: number): boolean {
        return version === this.loadVersion && Number(this.selectedCourse?.id) === Number(courseId);
    }

    private async lookupTeacher(id: number | null, version: number, courseId: number): Promise<User | null> {
        if (!id) return null;
        const existing = this.listGiangvien.find(item => Number(item.id) === id);
        if (existing) return existing as unknown as User;
        try {
            const teacher = await firstValueFrom(this.userService.getUser(id, 'id,display_name,email,donvi_id'));
            if (!this.isCurrentCourse(version, courseId)) return null;
            return teacher || { id, display_name: `Giảng viên #${id}`, email: '' } as User;
        } catch {
            return this.isCurrentCourse(version, courseId)
                ? { id, display_name: `Giảng viên #${id}`, email: '' } as User
                : null;
        }
    }

    private async hydrateAssignedTeachers(version: number): Promise<void> {
        const selectedCourse = this.selectedCourse;
        if (!selectedCourse?.id) return;
        const course = { ...selectedCourse };
        const courseId = Number(course.id);
        const contentId = this.normalizeTeacherId(course.creator_plan_id);
        const examId = this.normalizeTeacherId(course.creator_exam_id);
        const ids = [...new Set([contentId, examId].filter((id): id is number => id !== null))];
        const teachers = await Promise.all(ids.map(async id => {
            const relation = [this.quickInfoContentTeacher, this.quickInfoExamTeacher]
                .find(teacher => Number(teacher?.id) === id);
            return [id, relation || await this.lookupTeacher(id, version, courseId)] as const;
        }));
        if (!this.isCurrentCourse(version, courseId)) return;
        const teachersById = new Map<number, User | null>(teachers);
        const content = contentId ? teachersById.get(contentId) || null : null;
        const exam = examId ? teachersById.get(examId) || null : null;
        this.quickInfoContentTeacher = content;
        this.quickInfoExamTeacher = exam;
        this.addTeacherOption(content);
        this.addTeacherOption(exam);
    }


    ngOnInit(): void {
        this.activatedRoute.queryParamMap.pipe(
            map(params => params.get('code')),
            distinctUntilChanged(),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe(code => {
            if (code) {
                this.loadCourse(code);
            } else {
                this.loadVersion++;
                this.selectedCourse = undefined;
                this.isSaving.set(false);
                this.state.set('error');
                this.errorMessage.set('ID học phần không hợp lệ.');
            }
        });
    }

    reloadData(): void {
        const code = this.activatedRoute.snapshot.queryParamMap.get('code');
        if (code) this.loadCourse(code);
    }

    private loadCourse(course_id: string): void {
        this.state.set('loading');
        this.errorMessage.set('');
        this.quickInfoPrograms = [];
        this.quickInfoContentTeacher = null;
        this.quickInfoExamTeacher = null;
        this.listGiangvien = [];
        this.selectedCourse = undefined;
        this.isSaving.set(false);
        const version = ++this.loadVersion;

        const contition_course: ConditionOption = {
            condition: [{ conditionName: 'id', condition: OvicQueryCondition.equal, value: course_id, orWhere: 'and' }],
            set: [{ label: 'limit', value: '1' }, { label: 'with', value: 'creatorPlan' }],
            page: null
        };
        const condition_user: ConditionOption = {
            condition: [{ conditionName: 'user_id', condition: OvicQueryCondition.equal, value: this.userId.toString(), orWhere: 'and' }],
            set: [{ label: 'limit', value: '1' }], page: null
        };
        const condition_donvi: ConditionOption = {
            condition: [
                { conditionName: 'status', condition: OvicQueryCondition.greaterThan, value: '0', orWhere: 'and' },
                { conditionName: 'parent_id', condition: OvicQueryCondition.equal, value: this.auth.user.donvi_id.toString(), orWhere: 'and' }
            ],
            set: [{ label: 'limit', value: '-1' }, { label: 'order', value: 'ASC' }, { label: 'orderby', value: 'title' }], page: null
        };
        const condition_nganh: ConditionOption = {
            condition: [
                { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' },
                { conditionName: 'type', condition: OvicQueryCondition.equal, value: 'bomon', orWhere: 'and' }
            ],
            set: [{ label: 'limit', value: '-1' }], page: null
        };
        const condition_ctdt: ConditionOption = { condition: [], set: [{ label: 'limit', value: '-1' }], page: null };
        const condition_teacher: ConditionOption = {
            condition: [{ conditionName: 'teacher', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and' }],
            set: [
                { label: 'limit', value: '-1' },
                { label: 'select', value: 'user_id' },
                { label: 'with', value: 'user' }
            ],
            page: null
        };
        const condition_ctdt_khoi_kienthuc: ConditionOption = {
            condition: [{ conditionName: 'GROUP', condition: OvicQueryCondition.equal, value: 'KHOI_KIEN_THUC', orWhere: 'and' }],
            set: [{ label: 'limit', value: '-1' }], page: null
        };

        forkJoin([
            this.elnKhoaHocService.getKhoaHocByPageNew_2(contition_course),
            this.elngUserProfileService.getUserProfileByPageNewV2(condition_user),
            this.donViService.getDonviByPageNew(condition_donvi),
            this.elnChuyenMucService.getChuyemucByPageNew(condition_nganh),
            this.ctdtService.getCtdtByPageNew(condition_ctdt),
            this.ctdtConfigService.getCtdtConfigByPageNew(condition_ctdt_khoi_kienthuc),
            this.elngUserProfileService.getUserProfileByPageNewV2(condition_teacher).pipe(
                catchError(() => of({ data: [], recordsFiltered: 0 }))
            )
        ]).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: async ([_course, _user_profile, _donvi, _nganh, _ctdt, _ctdt_khoi_kienthuc, _teachers]) => {
                if (version !== this.loadVersion) return;
                if (!_course.recordsFiltered) {
                    this.state.set('error');
                    this.errorMessage.set('Không tìm thấy học phần.');
                    return;
                }

                this.selectedCourse = _course.data[0];
                const course = this.selectedCourse;
                this.quickInfoContentTeacher = course.creatorPlan || null;
                if (this.routerLanhdaokhoa && (_user_profile.recordsFiltered === 0 || this.selectedCourse.category_ids !== _user_profile.data[0].donvi_chuyenmon_id)) {
                    this.router.navigate(['/admin/content-none']);
                    return;
                }
                if (this.routerLanhdaobomon && (_user_profile.recordsFiltered === 0 || this.selectedCourse.nganh_bomon_id !== _user_profile.data[0].bomon_id)) {
                    this.router.navigate(['/admin/content-none']);
                    return;
                }

                this.list_nganh_bomon = _nganh.data;
                this.list_donvi_chuyenmon = _donvi.data;
                const teacherOptions = (_teachers.data || [])
                    .filter((profile: ElngUserProfile) => profile.user)
                    .map((profile: ElngUserProfile) => this.teacherOption({
                        ...profile.user,
                        id: Number(profile.user.id)
                    } as User))
                    .filter(teacher => this.normalizeTeacherId(teacher.id) !== null);
                this.listGiangvien = [...new Map(teacherOptions.map(teacher => [Number(teacher.id), teacher])).values()];
                await this.hydrateAssignedTeachers(version);
                if (!this.isCurrentCourse(version, Number(course.id))) return;
                const khungTrinhDo = this.auth.getSysConfigParams('KHOI_KIEN_THUC');
                this.group_ctdt = _ctdt.data.map(ctdt => {
                    const child = _ctdt_khoi_kienthuc.data.filter(item => item.ctdt_id === ctdt.id);
                    const items = child.length
                        ? child.map(item => ({ label: item.title, value: item.key, parent_id: ctdt.id }))
                        : (Array.isArray(khungTrinhDo) ? khungTrinhDo.map(item => ({ label: item.title, value: item.key, parent_id: ctdt.id })) : []);
                    return { label: ctdt.ten, value: ctdt.id, items, select_item: null, hocky: null };
                });

                try {
                    await this.editKhoaHoc(course, version);
                    if (!this.isCurrentCourse(version, Number(course.id))) return;
                    this.state.set('success');
                } catch {
                    if (!this.isCurrentCourse(version, Number(course.id))) return;
                    this.state.set('error');
                    this.errorMessage.set('Không thể tải thông tin chi tiết học phần.');
                }
            },
            error: () => {
                if (version !== this.loadVersion) return;
                this.state.set('error');
                this.errorMessage.set('Không thể tải học phần. Vui lòng thử lại.');
            }
        });
    }


    onChangeExam(event) {
        if (event) {
            const index = this.EXAMFORMAT.findIndex(m => m.id === event);
            if (index !== -1) {
                this.f['exam_format'].setValue(this.EXAMFORMAT[index].key);
            }
        }
    }

    selectDescTab(tab: 'desc' | 'yeucau', tabElement?: HTMLButtonElement) {
        this.activeDescTab = tab;
        tabElement?.focus();
    }

    resetForm() {
        this.f['sotinchi_th'].setValue(0);
    }

    async editKhoaHoc(course = this.selectedCourse, version = this.loadVersion) {
        if (course) {
            const condition_ctdt_hocphan: ConditionOption = {
                condition: [
                    { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: course.id.toString(), orWhere: 'and' },
                ],
                set: [
                    { label: 'limit', value: '-1' }
                ],
                page: null
            }

            const request_ctdt_hocphan = await firstValueFrom(this.ctdtHocphanService.getCtdtHocphanByPageNew(condition_ctdt_hocphan));
            if (!this.isCurrentCourse(version, Number(course.id))) return;

            const data_ctdt_select = [];

            const select_ctdt_ids = [];

            this.group_ctdt.forEach(f => {
                const index = request_ctdt_hocphan.data.findIndex(m => m.ctdt_id === f.value);
                if (index !== -1) {
                    select_ctdt_ids.push(f.value);
                    const index_kkt = f.items.findIndex(m => m.value === request_ctdt_hocphan.data[index].khoikienthuc);
                    if (index_kkt !== -1) {
                        f.select_item = f.items[index_kkt].value;
                        f.hocky = request_ctdt_hocphan.data[index].hocky;
                        f.hp_hoctruoc = request_ctdt_hocphan.data[index].hp_hoctruoc;
                        f.hp_songhanh = request_ctdt_hocphan.data[index].hp_songhanh;
                        f.hp_tienquyet = request_ctdt_hocphan.data[index].hp_tienquyet;
                    }
                    data_ctdt_select.push(f)
                }
            })
            this.selectedCtdtsId = select_ctdt_ids;
            this.selectCtdts = data_ctdt_select;
            this.updateQuickInfoPrograms();
            this.resetForm();
            this.f['title'].setValue(course.title);
            this.f['slug'].setValue(course.slug);
            this.f['maso'].setValue(course.maso);
            this.f['desc'].setValue(course.desc || '');
            this.f['category_ids'].setValue(course.category_ids ? course.category_ids : null);
            this.f['tailieu_chinh'].setValue(course.tailieu_chinh);
            this.f['tailieu_thamkhao'].setValue(course.tailieu_thamkhao);
            this.f['nganh_bomon_id'].setValue(course.nganh_bomon_id);
            this.f['av'].setValue(course.av);
            this.f['yeucau_sinhvien'].setValue(course.yeucau_sinhvien);
            this.f['creator_plan_id'].setValue(this.normalizeTeacherId(course.creator_plan_id));
            this.f['creator_exam_id'].setValue(this.normalizeTeacherId(course.creator_exam_id));
            if (course.params) {
                this.f['sotinchi'].setValue(course.params.sotinchi);
                this.f['exam_format'].setValue(course.params.exam_format);
                this.f['cdr'].setValue(course.params.cdr);
                this.f['sotinchi_th'].setValue(course.params.sotinchi_th);
                this.f['exam_type'].setValue(course.params.exam_type ? course.params.exam_type : null);
                this.f['tongsogio'].setValue(course.params.tongsogio ? course.params.tongsogio : null);
                this.f['lythuyet'].setValue(course.params.lythuyet ? course.params.lythuyet : null);
                this.f['thaoluan_baitap'].setValue(course.params.thaoluan_baitap ? course.params.thaoluan_baitap : null);
                this.f['th_thinghiem'].setValue(course.params.th_thinghiem ? course.params.th_thinghiem : null);
                this.f['kiemtra_dinhky'].setValue(course.params.kiemtra_dinhky ? course.params.kiemtra_dinhky : null);
                this.f['tuhoc'].setValue(course.params.tuhoc ? course.params.tuhoc : null);
            }
        }
    }

    onCheckMaHpPromise(courseId = this.selectedCourse.id, maso = this.f['maso'].value): Promise<any> {
        return new Promise((resolve, reject) => {
            const condition_monhoc: ConditionOption = {
                condition: [
                    { conditionName: 'status', condition: OvicQueryCondition.greaterThan, value: '-1', orWhere: 'and' },
                    { conditionName: "maso", condition: OvicQueryCondition.equal, value: maso, orWhere: 'and' },
                ],
                set: [],
                page: null
            }

            condition_monhoc.condition.push({ conditionName: 'id', condition: OvicQueryCondition.notEqual, value: courseId.toString(), orWhere: 'and' })

            this.elnKhoaHocService.getKhoaHocByPageNew_2(condition_monhoc).subscribe({
                next: (_monhoc) => {
                    if (_monhoc.recordsFiltered) {
                        resolve(false);
                    } else {
                        resolve(true);
                    }
                },
                error: () => {
                    resolve(null);
                }
            })

        });
    }

    async addCtdtHocPhan(
        _monhoc,
        course = this.selectedCourse,
        selectedCtdts = this.selectCtdts,
        departments = this.list_donvi_chuyenmon
    ): Promise<any> {
        const request: Observable<any>[] = [];
        const index_cate = departments.findIndex(m => m.id === _monhoc.category_ids)
        selectedCtdts.forEach(f => {
            const data: CtdtHocphan = {
                course_id: course.id,
                course_name: _monhoc.title,
                khoikienthuc: f['select_item'] ? f['select_item'] : null,
                sotinchi: _monhoc.params.sotinchi,
                sotinchi_thuchanh: _monhoc.params.sotinchi_th,
                hocky: f.hocky ? f.hocky : null,
                category_title: index_cate !== -1 ? departments[index_cate].title : null,
                status: 1,
                category_id: _monhoc.category_ids,
                ctdt_id: f.value,
                hp_hoctruoc: f.hp_hoctruoc ? f.hp_hoctruoc : null,
                hp_tienquyet: f.hp_tienquyet ? f.hp_tienquyet : null,
                hp_songhanh: f.hp_songhanh ? f.hp_songhanh : null,
                ordering: 100
            }
            request.push(this.ctdtHocphanService.addCtdtHocphan(data));
        })

        await firstValueFrom(this.ctdtHocphanService.deleteCtdtHocphanByCol(course.id, 'course_id'));
        if (request.length) await firstValueFrom(forkJoin(request));
        return true;
    }


    async saveCourse() {
        if (this.isSaving()) return;
        if (!this.descriptionEditor?.prepareProtectedValue()) {
            this.notificationService.toastWarning('Đang khởi tạo cấu trúc mô tả học phần. Vui lòng thử lại.');
            return;
        }
        if (!this.formKhoaHoc.valid) {
            this.notificationService.toastError('Thông tin nhập vào chưa đúng, vui lòng kiểm tra lại', 'Lỗi nhập liệu');
            this.formKhoaHoc.markAllAsTouched();
            return;
        }

        const selectedCourse = this.selectedCourse;
        if (!selectedCourse?.id) return;
        const course = { ...selectedCourse };
        const version = this.loadVersion;
        const isCurrent = () => this.isCurrentCourse(version, Number(course.id));
        const canAssignTeacher = this.canAssignTeacher;
        const submittedValues = { ...this.formKhoaHoc.getRawValue() };
        const data = { ...submittedValues };
        const sentTeacherIds: Record<TeacherField, number | null> = {
            creator_plan_id: this.normalizeTeacherId(submittedValues.creator_plan_id),
            creator_exam_id: this.normalizeTeacherId(submittedValues.creator_exam_id)
        };
        const teacherOptions = [...this.listGiangvien];
        const contentTeacherBeforeSave = this.quickInfoContentTeacher;
        const examTeacherBeforeSave = this.quickInfoExamTeacher;
        const selectedCtdts = (this.selectCtdts || []).map(item => ({
            ...item,
            hp_hoctruoc: item.hp_hoctruoc ? [...item.hp_hoctruoc] : item.hp_hoctruoc,
            hp_tienquyet: item.hp_tienquyet ? [...item.hp_tienquyet] : item.hp_tienquyet,
            hp_songhanh: item.hp_songhanh ? [...item.hp_songhanh] : item.hp_songhanh
        }));
        const departments = [...(this.list_donvi_chuyenmon || [])];

        if (!canAssignTeacher) {
            delete data['creator_plan_id'];
            delete data['creator_exam_id'];
        } else {
            for (const field of this.teacherFields) {
                const nextId = sentTeacherIds[field];
                if (nextId === this.normalizeTeacherId(course[field])) delete data[field];
                else data[field] = nextId;
            }
        }

        data['maso'] = data['maso'] ? data['maso'].trim() : data['maso'];
        data['slug'] = this.helperService.slugVietnamese(data['title']);
        data['params'] = {
            sotinchi: data['sotinchi'],
            exam_format: data['exam_format'],
            cdr: data['cdr'],
            sotinchi_th: data['sotinchi_th'],
            exam_type: data['exam_type'],
            tongsogio: data['tongsogio'],
            lythuyet: data['lythuyet'],
            thaoluan_baitap: data['thaoluan_baitap'],
            th_thinghiem: data['th_thinghiem'],
            kiemtra_dinhky: data['kiemtra_dinhky'],
            tuhoc: data['tuhoc'],
        };

        if (canAssignTeacher) {
            for (const field of this.teacherFields) {
                if (data[field] === undefined) sentTeacherIds[field] = this.normalizeTeacherId(course[field]);
            }
        }

        if (selectedCtdts.some(item => !item.select_item)) {
            this.notificationService.toastWarning("Vui lòng chọn Khung Trình Độ và Học Kỳ cho môn học ở Chương Trinh Đào Tạo");
            return;
        }

        delete data['sotinchi'];
        delete data['exam_format'];
        delete data['cdr'];
        delete data['sotinchi_th'];
        delete data['exam_type'];
        delete data['tongsogio'];
        delete data['lythuyet'];
        delete data['thaoluan_baitap'];
        delete data['th_thinghiem'];
        delete data['kiemtra_dinhky'];
        delete data['tuhoc'];

        this.isSaving.set(true);
        try {
            const checkMa = await this.onCheckMaHpPromise(course.id, submittedValues.maso);
            if (!isCurrent()) return;
            if (checkMa === null) {
                this.notificationService.toastError('Lỗi kết nối, vui lòng thử lại');
                return;
            }
            if (!checkMa) {
                this.notificationService.toastWarning('Mã học phần đã tồn tại, vui lòng thử lại');
                return;
            }

            if (selectedCtdts.length) {
                await this.addCtdtHocPhan(data, course, selectedCtdts, departments);
            } else {
                await firstValueFrom(this.ctdtHocphanService.deleteCtdtHocphanByCol(course.id, 'course_id'));
            }
            if (!isCurrent()) return;

            await firstValueFrom(this.elnKhoaHocService.updateElnKhoaHoc(course.id, data));
            if (!isCurrent()) return;

            if (canAssignTeacher) {
                const teacherForSavedId = (field: TeacherField, id: number | null): User | null => {
                    if (!id) return null;
                    const option = teacherOptions.find(teacher => Number(teacher.id) === id);
                    if (option) return option as unknown as User;
                    const previous = field === 'creator_plan_id' ? contentTeacherBeforeSave : examTeacherBeforeSave;
                    if (Number(previous?.id) === id) return previous;
                    return { id, display_name: `Giảng viên #${id}`, email: '' } as User;
                };
                this.selectedCourse.creator_plan_id = sentTeacherIds.creator_plan_id;
                this.selectedCourse.creator_exam_id = sentTeacherIds.creator_exam_id;
                this.quickInfoContentTeacher = teacherForSavedId('creator_plan_id', sentTeacherIds.creator_plan_id);
                this.quickInfoExamTeacher = teacherForSavedId('creator_exam_id', sentTeacherIds.creator_exam_id);
                this.selectedCourse.creator_name = this.quickInfoContentTeacher?.display_name || '';
            }
            this.notificationService.toastSuccess('Sửa thông tin thành công');
        } catch {
            if (isCurrent()) this.notificationService.toastError('Sửa thông tin thất bại');
        } finally {
            if (isCurrent()) this.isSaving.set(false);
        }
    }

    onChangeTypeTest(event, test: CoursePlanActivities) {
        if (event) {
            test.type = event.key;
        }
    }

    createTestThuongxuyen(exam_format: string, sotinchi: number) {
        this.list_test_thuongxuyen = [];
        if (sotinchi && sotinchi !== 0 && exam_format) {
            let type = null;
            switch (exam_format) {
                case 'DUAN':
                    type = "THUONGXUYEN_DUAN";
                    break;
                case 'THUCHANH':
                    type = "THUONGXUYEN_TULUAN";
                    break;
                case 'TRACNGHIEM':
                    type = "THUONGXUYEN_TRACNGHIEM";
                    break;
            }


            switch (key_server) {
                case 'ictu':
                    this.createTestIctu(type, exam_format, sotinchi);
                    break;
                case 'hvu':
                    this.createTestHvu(type, exam_format, sotinchi);
                    break;
                default:
                    break;
            }

        } else {
            this.notificationService.toastWarning('Vui lòng cài đặt số tín chỉ cho môn học');
        }
    }

    createTestIctu(type, exam_format: string, sotinchi: number) {
        if (sotinchi) {
            const index = this.list_plan.findIndex(m => m.week === 1000);
            if (index !== -1) {
                const data: CoursePlanActivities[] = [];
                const data_duan: CoursePlanActivities[] = [];
                this.list_plan[index].children.forEach(f => {
                    const test: CoursePlanActivities = {
                        id: f.id,
                        course_id: f.course_id,
                        week: 1000,
                        title: f.title,
                        desc: f.desc,
                        video: f.video,
                        files: f.files,
                        ordering: f.ordering,
                        status: 1,
                        course_lesson_id: f.course_lesson_id,
                        parent_id: f.parent_id,
                        type: f.type,
                        desc_title: f.desc_title,
                        edit: f.edit,
                        slides: f.slides,
                        disabled_type: f.disabled_type
                    }

                    if (f.ordering !== 0 && f.ordering !== 100) {
                        data.push(test);
                    } else {
                        if (exam_format === 'DUAN')
                            data_duan.push(test);
                    }
                })

                if (sotinchi) {
                    if (data.length < sotinchi) {
                        for (let i = data.length + 1; i <= sotinchi; i++) {
                            const test: CoursePlanActivities = {
                                course_id: this.selectedCourse.id,
                                week: 1000,
                                title: 'Bài kiểm tra thường xuyên '.concat(i.toString()),
                                desc: null,
                                video: null,
                                files: null,
                                ordering: i,
                                status: 1,
                                course_lesson_id: 0,
                                parent_id: this.list_plan[index].id,
                                type: type,
                                desc_title: null,
                                edit: 1,
                                slides: null
                            }
                            data.push(test);
                        }
                    }
                }

                if (data_duan.length > 0) {
                    data_duan.splice(1, 0, ...data);
                    this.list_test_thuongxuyen = data_duan;
                } else {
                    this.list_test_thuongxuyen = data;
                }

            } else {
                const data: CoursePlanActivities[] = [];
                for (let i = 1; i <= sotinchi; i++) {
                    const test: CoursePlanActivities = {
                        course_id: this.selectedCourse.id,
                        week: 1000,
                        title: 'Bài kiểm tra thường xuyên '.concat(i.toString()),
                        desc: null,
                        video: null,
                        files: null,
                        ordering: i,
                        status: 1,
                        course_lesson_id: 0,
                        parent_id: null,
                        type: type,
                        desc_title: null,
                        edit: 1,
                        slides: null
                    }
                    data.push(test);
                }
                this.list_test_thuongxuyen = data;
            }

            if (exam_format === 'DUAN') {

                const index_0 = this.list_test_thuongxuyen.findIndex(m => m.ordering === 0);

                if (index_0 === -1) {
                    const test: CoursePlanActivities = {
                        course_id: this.selectedCourse.id,
                        week: 1000,
                        title: 'Danh sách dự án',
                        desc: null,
                        video: null,
                        files: null,
                        ordering: 0,
                        status: 1,
                        course_lesson_id: 0,
                        parent_id: this.list_plan[index].id,
                        type: type,
                        desc_title: null,
                        edit: 1,
                        slides: null
                    }
                    this.list_test_thuongxuyen.splice(0, 0, test);
                }

                const index_100 = this.list_test_thuongxuyen.findIndex(m => m.ordering === 100);

                if (index_100 === -1) {
                    const test: CoursePlanActivities = {
                        course_id: this.selectedCourse.id,
                        week: 1000,
                        title: 'Thi kết thúc học phần',
                        desc: null,
                        video: null,
                        files: null,
                        ordering: 100,
                        status: 1,
                        course_lesson_id: 0,
                        parent_id: this.list_plan[index].id,
                        type: type,
                        desc_title: null,
                        edit: 1,
                        slides: null
                    }

                    this.list_test_thuongxuyen.push(test);
                }
            }
        } else {
            this.notificationService.toastWarning('Vui lòng cài đặt số tín chỉ cho môn học');
        }
    }

    createTestHvu(type, exam_format: string, sotinchi: number) {
        const index = this.list_plan.findIndex(m => m.week === 1000);

        let maxTest = 1;

        if (Number(sotinchi) > 2) {
            maxTest = 2;
        }

        if (index !== -1) {
            const data: CoursePlanActivities[] = [];
            const data_duan: CoursePlanActivities[] = [];
            this.list_plan[index].children.forEach(f => {
                const test: CoursePlanActivities = {
                    id: f.id,
                    course_id: f.course_id,
                    week: 1000,
                    title: f.title,
                    desc: f.desc,
                    video: f.video,
                    files: f.files,
                    ordering: f.ordering,
                    status: 1,
                    course_lesson_id: f.course_lesson_id,
                    parent_id: f.parent_id,
                    type: f.type,
                    desc_title: f.desc_title,
                    edit: f.edit,
                    slides: f.slides,
                    disabled_type: f.disabled_type
                }

                if (f.ordering !== 0 && f.ordering !== 100) {
                    data.push(test);
                } else {
                    if (exam_format === 'DUAN')
                        data_duan.push(test);
                }
            })


            if (data.length < maxTest) {
                for (let i = data.length + 1; i <= maxTest; i++) {
                    const test: CoursePlanActivities = {
                        course_id: this.selectedCourse.id,
                        week: 1000,
                        title: 'Bài kiểm tra thường xuyên '.concat(i.toString()),
                        desc: null,
                        video: null,
                        files: null,
                        ordering: i,
                        status: 1,
                        course_lesson_id: 0,
                        parent_id: this.list_plan[index].id,
                        type: type,
                        desc_title: null,
                        edit: 1,
                        slides: null
                    }
                    data.push(test);
                }
            }

            if (data_duan.length > 0) {
                data_duan.splice(1, 0, ...data);
                this.list_test_thuongxuyen = data_duan;
            } else {
                this.list_test_thuongxuyen = data;
            }


        } else {
            const data: CoursePlanActivities[] = [];

            for (let i = 1; i <= maxTest; i++) {
                const test: CoursePlanActivities = {
                    course_id: this.selectedCourse.id,
                    week: 1000,
                    title: type,
                    desc: null,
                    video: null,
                    files: null,
                    ordering: i,
                    status: 1,
                    course_lesson_id: 0,
                    parent_id: null,
                    type: type,
                    desc_title: null,
                    edit: 1,
                    slides: null
                }
                data.push(test);
            }

            this.list_test_thuongxuyen = data;
        }

        if (exam_format === 'DUAN') {
            const index_0 = this.list_test_thuongxuyen.findIndex(m => m.ordering === 0);
            if (index_0 === -1) {
                const test: CoursePlanActivities = {
                    course_id: this.selectedCourse.id,
                    week: 1000,
                    title: 'Danh sách dự án',
                    desc: null,
                    video: null,
                    files: null,
                    ordering: 0,
                    status: 1,
                    course_lesson_id: 0,
                    parent_id: this.list_plan[index].id,
                    type: type,
                    desc_title: null,
                    edit: 1,
                    slides: null
                }
                this.list_test_thuongxuyen.splice(0, 0, test);
            }

            const index_100 = this.list_test_thuongxuyen.findIndex(m => m.ordering === 100);

            if (index_100 === -1) {
                const test: CoursePlanActivities = {
                    course_id: this.selectedCourse.id,
                    week: 1000,
                    title: 'Thi kết thúc học phần',
                    desc: null,
                    video: null,
                    files: null,
                    ordering: 100,
                    status: 1,
                    course_lesson_id: 0,
                    parent_id: this.list_plan[index].id,
                    type: type,
                    desc_title: null,
                    edit: 1,
                    slides: null
                }

                this.list_test_thuongxuyen.push(test);
            }
        }
    }

    onChangeSelectCtdt() {
        if (this.selectedCtdtsId && this.selectedCtdtsId.length) {
            this.selectCtdts = this.group_ctdt.filter(m => this.selectedCtdtsId.includes(m.value));
        } else {
            this.selectCtdts = [];
        }
        this.updateQuickInfoPrograms();
    }
}
