import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { DialogModule } from 'primeng/dialog';
import { PaginatorModule } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { MultiSelectModule } from 'primeng/multiselect';
import { ProgressBarModule } from 'primeng/progressbar';
import { TooltipModule } from 'primeng/tooltip';
import { SharedModule } from '@modules/shared/shared.module';
import { NotificationService } from '@core/services/notification.service';
import { AuthService } from '@core/services/auth.service';
import { ROLES, ROUTERS } from '@modules/shared/utils/syscat';
import { OvicConditionParam, OvicQueryCondition } from '@core/models/dto';
import { ConditionOption } from '@modules/shared/models/condition-option';
import { ElnKhoaHoc } from '@modules/shared/models/elng-khoa-hoc';
import { CoursePlanActivities } from '@modules/shared/models/course-plan-activities';
import { CourseTesters } from '@modules/shared/models/course-testers';
import { ElngUserProfile } from '@modules/shared/models/elng-user-profile';
import { ElnKhoaHocService } from '@modules/shared/services/elearning-khoa-hoc.service';
import { CoursePlanActivitiesService } from '@modules/shared/services/course-plan-activities.service';
import { ElngUserProfileService } from '@modules/shared/services/elearning-user-profile.service';
import { CourseTesterDucService } from '@modules/shared/services/course-tester-duc.service';
import { DonViService } from '@modules/shared/services/don-vi.service';
import { ElnChuyenMucService } from '@modules/shared/services/elearning-chuyen-muc.service';
import { DonVi } from '@modules/shared/models/don-vi';
import { ElnChuyenMuc } from '@modules/shared/models/Elng';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { concatMap, forkJoin, from, Observable, of, Subscription, toArray } from 'rxjs';
import { ImportCanbothiComponent } from '@modules/admin/features/quanly-kehoach-hoctap/import-canbothi/import-canbothi.component';
import { CourseQuestions } from '@modules/shared/models/course-questions';
import { CourseTesterSession } from '@modules/shared/models/course-tester-session';
import { CourseTesterResults } from '@modules/shared/models/course-tester-results';
import { CourseQuestionsService } from '@modules/shared/services/course-questions.service';
import { CourseTesterSessionService } from '@modules/shared/services/course-tester-session.service';
import { CourseTesterResultsService } from '@modules/shared/services/course-tester-results.service';
import { map, switchMap } from 'rxjs/operators';

interface CourseTestingProgressData {
    questions: CourseQuestions[];
    cdr: CoursePlanActivities[];
    sessions: CourseTesterSession[];
    results: CourseTesterResults[];
}

export interface LessonProgress {
    week: number;
    planId: number;
    courseTesterId: number;
    testedCount: number;
    passedCount: number;
    totalCount: number;
    isPassed: boolean;
    isEmpty: boolean;
    chipClass: string;
    displayLabel: string;
    tooltipText: string;
}

export interface TeacherTesterGroup {
    user_id: number;
    teacherName: string;
    teacherCode: string;
    teacherEmail: string;
    weeks: number[];
    weeksText: string;
    totalLessons: number;
    testedQuestionsCount: number;
    totalQuestionsCount: number;
    questionProgressText: string;
    questionProgressSummary: string;
    testerRecords: CourseTesters[];
    lessonProgress: LessonProgress[];
}

@Component({
    standalone: true,
    imports: [
        CommonModule,
        SharedModule,
        FormsModule,
        ReactiveFormsModule,
        TableModule,
        DialogModule,
        PaginatorModule,
        SelectModule,
        MultiSelectModule,
        ProgressBarModule,
        TooltipModule,
        ImportCanbothiComponent
    ],
    selector: 'app-canbo-kiemthu',
    templateUrl: './canbo-kiemthu.component.html',
    styleUrls: ['./canbo-kiemthu.component.css']
})
export class CanboKiemthuComponent implements OnInit, OnDestroy {
    @ViewChild('templateImporCbthi') templateImporCbthi: TemplateRef<any>;

    private loadPlansSub: Subscription | null = null;
    private loadTestersSub: Subscription | null = null;

    isManager: boolean = false;
    isLanhDaoKhoa: boolean = false;
    isLanhDaoBomon: boolean = false;
    routerLanhdaokhoa: boolean = false;
    routerLanhdaobomon: boolean = false;

    userId: number;
    donviId: number;
    currentUserProfile: ElngUserProfile | null = null;

    listCourses: ElnKhoaHoc[] = [];
    filteredCourses: ElnKhoaHoc[] = [];
    selectedCourseId: number | null = null;
    selectedCourse: ElnKhoaHoc | null = null;
    searchCourseKeyword: string = '';
    courseRowsPerPage: number = 25;
    courseTotalRecords: number = 0;
    coursePageIndex: number = 1;
    courseFilterKhoaId: number | null = null;
    listCourseKhoa: DonVi[] = [];

    listPlans: CoursePlanActivities[] = [];
    planMap: { [planId: number]: CoursePlanActivities } = {};

    listTeachers: ElngUserProfile[] = [];
    userProfileMap: { [userId: number]: ElngUserProfile } = {};

    groupedTesters: TeacherTesterGroup[] = [];
    filteredGroupedTesters: TeacherTesterGroup[] = [];
    courseTesterCountByCourseId: { [courseId: number]: number } = {};
    searchTeacherKeyword: string = '';

    isLoadingCourses: boolean = false;
    isLoadingTesters: boolean = false;
    testersLoadError: string = '';
    isSaving: boolean = false;
    isExporting: boolean = false;

    // Add dialog
    displayAddModal: boolean = false;
    modalSelectedUserIds: number[] = [];
    modalSelectedPlanIds: number[] = [];

    listModalKhoa: DonVi[] = [];
    listModalBomon: ElnChuyenMuc[] = [];
    modalFilterKhoaId: number | null = null;
    modalFilterBomonId: number | null = null;
    modalFilteredTeachers: ElngUserProfile[] = [];
    isLoadingModalBomon: boolean = false;

    get totalSelectedPairs(): number {
        return (this.modalSelectedUserIds ? this.modalSelectedUserIds.length : 0) *
            (this.modalSelectedPlanIds ? this.modalSelectedPlanIds.length : 0);
    }

    constructor(
        private auth: AuthService,
        private notificationService: NotificationService,
        private elnKhoaHocService: ElnKhoaHocService,
        private coursePlanActivitiesService: CoursePlanActivitiesService,
        private elngUserProfileService: ElngUserProfileService,
        private courseTesterDucService: CourseTesterDucService,
        private courseQuestionsService: CourseQuestionsService,
        private courseTesterSessionService: CourseTesterSessionService,
        private courseTesterResultsService: CourseTesterResultsService,
        private donViService: DonViService,
        private elnChuyenMucService: ElnChuyenMucService,
        private httpHelper: HttpParamsHeplerService
    ) {
        this.userId = this.auth.user.id;
        this.donviId = this.auth.user.donvi_id;
        this.isManager = this.auth.userHasRole(ROLES.manager) ||
            this.auth.userHasRole(ROLES.admin) ||
            this.auth.userHasRole(ROLES.troly_pdt) ||
            this.auth.userHasRole(ROLES.chuyenvien_pdt);

        this.isLanhDaoKhoa = this.auth.userHasRole(ROLES.lanhdaokhoa);
        this.isLanhDaoBomon = this.auth.userHasRole(ROLES.lanhdaobomon);

        this.routerLanhdaokhoa = this.auth.hasRouter(ROUTERS.lanhdao_khoa);
        this.routerLanhdaobomon = this.auth.hasRouter(ROUTERS.lanhdao_bomon);
    }

    ngOnInit(): void {
        this.loadInitialData();
    }

    ngOnDestroy(): void {
        this.loadPlansSub?.unsubscribe();
        this.loadTestersSub?.unsubscribe();
    }

    loadInitialData(): void {
        this.isLoadingCourses = true;
        this.notificationService.isProcessing(true);

        const conditionProfile: ConditionOption = {
            condition: [
                { conditionName: 'user_id', condition: OvicQueryCondition.equal, value: this.userId.toString(), orWhere: 'and' }
            ],
            set: [{ label: 'limit', value: '1' }],
            page: null
        };

        const conditionTeachers: ConditionOption = {
            condition: [
                { conditionName: 'teacher', condition: OvicQueryCondition.equal, value: '1' }
            ],
            set: [{ label: 'limit', value: '-1' }],
            page: null
        };

        const conditionDonVi = this.httpHelper.paramsConditionBuilder([
            { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' },
            { conditionName: 'parent_id', condition: OvicQueryCondition.equal, value: this.donviId.toString(), orWhere: 'and' }
        ]).set('limit', '-1').set('order', 'ASC').set('orderby', 'title');

        forkJoin({
            profile: this.elngUserProfileService.getUserProfileByPageNewV2(conditionProfile),
            teachers: this.elngUserProfileService.getUserProfileByPageNewV2(conditionTeachers),
            khoa: this.donViService.getDonViByCols(conditionDonVi)
        }).subscribe({
            next: ({ profile: profileRes, teachers: teachersRes, khoa }) => {
                if (profileRes && profileRes.data && profileRes.data.length > 0) {
                    this.currentUserProfile = profileRes.data[0];
                }

                if (teachersRes && teachersRes.data) {
                    this.listTeachers = teachersRes.data;
                    this.modalFilteredTeachers = [...this.listTeachers];
                    this.userProfileMap = {};
                    this.listTeachers.forEach(t => {
                        this.userProfileMap[t.user_id] = t;
                    });
                }

                const khoaList = khoa || [];
                this.listModalKhoa = khoaList;
                this.listCourseKhoa = this.isManager ? khoaList : [];

                this.loadCourses();
            },
            error: () => {
                this.isLoadingCourses = false;
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Lỗi tải dữ liệu người dùng');
            }
        });
    }

    loadCourseKhoa(): void {
        if (!this.isManager) {
            this.listCourseKhoa = [];
            return;
        }

        const conditionDonVi = this.httpHelper.paramsConditionBuilder([
            { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' },
            { conditionName: 'parent_id', condition: OvicQueryCondition.equal, value: this.donviId.toString(), orWhere: 'and' }
        ]).set('limit', '-1').set('order', 'ASC').set('orderby', 'title');

        this.donViService.getDonViByCols(conditionDonVi).subscribe({
            next: (data) => {
                this.listCourseKhoa = data || [];
            },
            error: () => {
                this.listCourseKhoa = [];
                this.notificationService.toastError('Lỗi tải danh sách khoa');
            }
        });
    }

    loadCourses(page: number = this.coursePageIndex): void {
        const conditionCourse: ConditionOption = {
            condition: [
                { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' }
            ],
            set: [
                { label: 'limit', value: this.courseRowsPerPage.toString() }
            ],
            page: page.toString()
        };

        if (this.routerLanhdaokhoa || (!this.isManager && this.isLanhDaoKhoa)) {
            if (this.currentUserProfile && this.currentUserProfile.donvi_chuyenmon_id) {
                conditionCourse.condition.push({
                    conditionName: 'category_ids',
                    condition: OvicQueryCondition.equal,
                    value: this.currentUserProfile.donvi_chuyenmon_id.toString(),
                    orWhere: 'and'
                });
            } else {
                this.isLoadingCourses = false;
                this.notificationService.isProcessing(false);
                this.notificationService.toastWarning('Thầy/Cô chưa được phân vào khoa trong hệ thống');
                return;
            }
        } else if (this.routerLanhdaobomon || (!this.isManager && this.isLanhDaoBomon)) {
            if (this.currentUserProfile && this.currentUserProfile.bomon_id) {
                conditionCourse.condition.push({
                    conditionName: 'nganh_bomon_id',
                    condition: OvicQueryCondition.equal,
                    value: this.currentUserProfile.bomon_id.toString(),
                    orWhere: 'and'
                });
            } else {
                this.isLoadingCourses = false;
                this.notificationService.isProcessing(false);
                this.notificationService.toastWarning('Thầy/Cô chưa được phân vào bộ môn trong hệ thống');
                return;
            }
        }

        if (this.isManager && this.courseFilterKhoaId) {
            conditionCourse.condition.push({
                conditionName: 'category_ids',
                condition: OvicQueryCondition.equal,
                value: this.courseFilterKhoaId.toString(),
                orWhere: 'and'
            });
        }

        const kw = this.searchCourseKeyword ? this.searchCourseKeyword.trim() : '';
        if (kw) {
            const likeKw = `%${kw}%`;
            conditionCourse.condition.push({ conditionName: 'title', condition: OvicQueryCondition.like, value: likeKw, orWhere: 'and' });
            conditionCourse.condition.push({ conditionName: 'maso', condition: OvicQueryCondition.like, value: likeKw, orWhere: 'or' });
        }

        this.isLoadingCourses = true;
        this.notificationService.isProcessing(true);

        this.elnKhoaHocService.getKhoaHocByPageNew_2(conditionCourse).subscribe({
            next: (res) => {
                this.isLoadingCourses = false;
                this.notificationService.isProcessing(false);
                this.coursePageIndex = page;
                this.listCourses = (res && res.data) ? res.data : [];
                this.courseTotalRecords = res ? res.recordsFiltered : 0;
                this.applyCourseSearch();
                this.loadCourseTesterCounts(this.listCourses.map(course => course.id));

                if (this.listCourses.length > 0) {
                    this.onSelectCourse(this.listCourses[0]);
                } else {
                    this.selectedCourse = null;
                    this.selectedCourseId = null;
                    this.listPlans = [];
                    this.groupedTesters = [];
                    this.filteredGroupedTesters = [];
                }
            },
            error: () => {
                this.isLoadingCourses = false;
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Lỗi tải danh sách môn học');
            }
        });
    }

    onPageChangeCourse(event: any): void {
        this.coursePageIndex = event.page + 1;
        this.loadCourses(this.coursePageIndex);
    }

    onCourseFilterKhoaChange(): void {
        this.coursePageIndex = 1;
        this.loadCourses(1);
    }

    onSearchCourseChange(): void {
        this.coursePageIndex = 1;
        this.loadCourses(1);
    }

    loadCourseTesterCounts(courseIds: number[]): void {
        this.courseTesterCountByCourseId = {};
        courseIds.forEach(courseId => this.courseTesterCountByCourseId[courseId] = 0);

        if (courseIds.length === 0) {
            return;
        }

        const condition: ConditionOption = {
            condition: [],
            set: [
                { label: 'include', value: courseIds.join(',') },
                { label: 'include_by', value: 'course_id' },
                { label: 'limit', value: '-1' },
                { label: 'select', value: 'course_id,user_id' }
            ],
            page: null
        };

        this.courseTesterDucService.getCourseTesterByPageNew(condition).subscribe({
            next: (res) => {
                const testerIdsByCourseId: { [courseId: number]: Set<number> } = {};
                const rawData = (res && res.data) ? res.data : [];

                rawData.forEach(item => {
                    if (!testerIdsByCourseId[item.course_id]) {
                        testerIdsByCourseId[item.course_id] = new Set<number>();
                    }
                    testerIdsByCourseId[item.course_id].add(item.user_id);
                });

                courseIds.forEach(courseId => {
                    this.courseTesterCountByCourseId[courseId] = testerIdsByCourseId[courseId]
                        ? testerIdsByCourseId[courseId].size
                        : 0;
                });
            },
            error: () => {
                courseIds.forEach(courseId => this.courseTesterCountByCourseId[courseId] = 0);
                this.notificationService.toastError('Lỗi tải số lượng giảng viên thi thử');
            }
        });
    }

    applyCourseSearch(): void {
        this.filteredCourses = [...this.listCourses];
    }

    onSelectCourse(course: ElnKhoaHoc): void {
        const courseId = course.id;
        if (!courseId) {
            return;
        }

        this.loadPlansSub?.unsubscribe();
        this.loadTestersSub?.unsubscribe();
        this.planMap = {};
        this.selectedCourse = course;
        this.selectedCourseId = courseId;
        this.searchTeacherKeyword = '';
        this.testersLoadError = '';
        this.listPlans = [];
        this.groupedTesters = [];
        this.filteredGroupedTesters = [];

        const conditionPlan: ConditionOption = {
            condition: [
                { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: course.id.toString() },
                { conditionName: 'parent_id', condition: OvicQueryCondition.equal, value: '0', orWhere: 'and' },
                { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-3', orWhere: 'and' }
            ],
            set: [
                { label: 'limit', value: '-1' },
                { label: 'orderby', value: 'week' },
                { label: 'order', value: 'ASC' }
            ],
            page: null
        };

        this.isLoadingTesters = true;
        this.loadPlansSub = this.coursePlanActivitiesService.getCoursePlanActivitiesByPageNew(conditionPlan).subscribe({
            next: (res) => {
                this.listPlans = (res && res.data) ? res.data.filter(p => p.week > 0 && p.week < 100) : [];
                this.planMap = {};
                this.listPlans.forEach(p => {
                    this.planMap[p.id] = p;
                });
                this.loadCourseTesters();
            },
            error: () => {
                this.isLoadingTesters = false;
                this.notificationService.toastError('Lỗi tải kế hoạch bài học');
            }
        });
    }

    loadCourseTesters(): void {
        if (!this.selectedCourseId || !this.selectedCourse) {
            this.groupedTesters = [];
            this.filteredGroupedTesters = [];
            this.isLoadingTesters = false;
            return;
        }

        const course = this.selectedCourse;
        const courseId = this.selectedCourseId;
        this.testersLoadError = '';
        const condition: ConditionOption = {
            condition: [
                { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: courseId.toString() }
            ],
            set: [
                { label: 'limit', value: '-1' }
            ],
            page: null
        };

        this.loadTestersSub?.unsubscribe();
        this.isLoadingTesters = true;
        this.loadTestersSub = this.courseTesterDucService.getCourseTesterByPageNew(condition).pipe(
            switchMap(res => {
                const testers = (res && res.data) ? res.data : [];
                return this.loadCourseTestingProgress(course, testers).pipe(
                    map(progressData => ({ testers, progressData }))
                );
            })
        ).subscribe({
            next: ({ testers, progressData }) => {
                if (this.selectedCourseId !== courseId) {
                    return;
                }

                this.testersLoadError = '';
                this.groupedTesters = this.groupTestersByTeacher(testers);
                this.applyLessonProgress(this.groupedTesters, course, progressData);
                this.courseTesterCountByCourseId[courseId] = this.groupedTesters.length;
                this.applyTeacherSearch();
                this.isLoadingTesters = false;
            },
            error: () => {
                if (this.selectedCourseId !== courseId) {
                    return;
                }

                this.testersLoadError = 'Không thể tải tiến độ thi thử của môn học này.';
                this.groupedTesters = [];
                this.filteredGroupedTesters = [];
                this.isLoadingTesters = false;
                this.notificationService.toastError('Lỗi tải tiến độ cán bộ thi thử');
            }
        });
    }

    private loadCourseTestingProgress(course: ElnKhoaHoc, testers: CourseTesters[]): Observable<CourseTestingProgressData> {
        const courseId = course.id!;
        const testerIds = testers.map(tester => tester.id).filter(id => !!id) as number[];
        const cdrConditions: OvicConditionParam[] = [
            { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: courseId.toString() },
            { conditionName: 'type', condition: OvicQueryCondition.equal, value: 'ACTIVITY_CDR', orWhere: 'and' },
            { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-3', orWhere: 'and' }
        ];
        const questionConditions: OvicConditionParam[] = [
            { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: courseId.toString() },
            { conditionName: 'reference', condition: OvicQueryCondition.equal, value: 'course_plan_activities', orWhere: 'and' },
            { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-3', orWhere: 'and' }
        ];
        const sessionConditions: OvicConditionParam[] = [
            { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: courseId.toString() },
            { conditionName: 'status', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and' }
        ];
        const resultConditions: OvicConditionParam[] = [
            { conditionName: 'result', condition: OvicQueryCondition.equal, value: '1' }
        ];

        return forkJoin({
            questions: this.courseQuestionsService.query<CourseQuestions>(questionConditions, {
                limit: -1,
                paged: 1,
                select: 'id,group_id,question_type,reference_id,status,old_status'
            }),
            cdr: this.coursePlanActivitiesService.query<CoursePlanActivities>(cdrConditions, {
                limit: -1,
                paged: 1,
                select: 'id,parent_id,type,cdr_cauhoi'
            }),
            sessions: testers.length
                ? this.courseTesterSessionService.query<CourseTesterSession>(sessionConditions, {
                    limit: -1,
                    paged: 1,
                    include_by: 'course_tester_id',
                    include: testerIds.join(','),
                    select: 'id,user_id,course_tester_id,status,structure'
                })
                : of([]),
            results: testerIds.length
                ? this.courseTesterResultsService.query<CourseTesterResults>(resultConditions, {
                    limit: -1,
                    paged: 1,
                    include_by: 'course_tester_id',
                    include: testerIds.join(','),
                    select: 'id,result,course_tester_id,question_id'
                })
                : of([])
        });
    }

    private applyLessonProgress(
        groups: TeacherTesterGroup[],
        course: ElnKhoaHoc,
        data: CourseTestingProgressData
    ): void {

        const cdrIdsByPlan = new Map<number, Set<number>>();
        const verifiedPlanIds = new Set<number>();
        const cdrByPlan = new Map<number, CoursePlanActivities[]>();
        data.cdr.forEach(cdr => {
            if (!cdr.id || !cdr.parent_id) {
                return;
            }
            if (!cdrIdsByPlan.has(cdr.parent_id)) {
                cdrIdsByPlan.set(cdr.parent_id, new Set<number>());
                cdrByPlan.set(cdr.parent_id, []);
            }
            cdrIdsByPlan.get(cdr.parent_id)!.add(cdr.id);
            cdrByPlan.get(cdr.parent_id)!.push(cdr);
        });
        cdrByPlan.forEach((cdrList, planId) => {
            if (cdrList.length && cdrList.every(cdr => cdr.cdr_cauhoi?.status === 1)) {
                verifiedPlanIds.add(planId);
            }
        });

        const questionsByPlan = new Map<number, CourseQuestions[]>();
        this.listPlans.forEach(plan => {
            if (!plan.id) {
                return;
            }
            const cdrIds = cdrIdsByPlan.get(plan.id) || new Set<number>();
            const candidateQuestions = data.questions.filter(question => !!question.reference_id && cdrIds.has(question.reference_id));
            const candidateIds = new Set(candidateQuestions.map(question => question.id).filter(id => !!id) as number[]);
            questionsByPlan.set(plan.id, candidateQuestions.filter(question => question.group_id === 0 || candidateIds.has(question.group_id)));
        });

        const sessionsByTester = new Map<number, CourseTesterSession[]>();
        data.sessions.forEach(session => {
            if (!sessionsByTester.has(session.course_tester_id)) {
                sessionsByTester.set(session.course_tester_id, []);
            }
            sessionsByTester.get(session.course_tester_id)!.push(session);
        });

        const correctQuestionIdsByTester = new Map<number, Set<number>>();
        data.results.forEach(result => {
            if (!correctQuestionIdsByTester.has(result.course_tester_id)) {
                correctQuestionIdsByTester.set(result.course_tester_id, new Set<number>());
            }
            correctQuestionIdsByTester.get(result.course_tester_id)!.add(result.question_id);
        });

        groups.forEach(group => {
            const lessonProgress = group.testerRecords
                .filter(tester => !!tester.id && tester.week > 0 && tester.week < 100)
                .map(tester => {
                    const planId = tester.course_plan_activity_id;
                    const questions = questionsByPlan.get(planId) || [];
                    const countedQuestions = questions.filter(question => this.isCountedQuestion(question, course.av));
                    const testedQuestionIds = new Set<number>();
                    (sessionsByTester.get(tester.id!) || []).forEach(session => {
                        (session.structure?.map || []).forEach(questionId => testedQuestionIds.add(questionId));
                    });
                    const correctQuestionIds = correctQuestionIdsByTester.get(tester.id!) || new Set<number>();
                    const planQuestionById = new Map<number, CourseQuestions>();
                    questions.forEach(question => {
                        if (question.id) {
                            planQuestionById.set(question.id, question);
                        }
                    });
                    let testedCount = 0;
                    let passedCount = 0;

                    countedQuestions.forEach(question => {
                        if (!question.id) {
                            return;
                        }
                        const parent = question.group_id ? planQuestionById.get(question.group_id) : null;
                        const isPassed = correctQuestionIds.has(question.id)
                            || (question.group_id === 0 && (question.status === 1 || question.old_status === 1))
                            || (question.group_id !== 0 && (parent?.status === 1 || parent?.old_status === 1));
                        if (isPassed) {
                            passedCount++;
                            testedCount++;
                        } else if (testedQuestionIds.has(question.id)) {
                            testedCount++;
                        }
                    });

                    const totalCount = countedQuestions.length;
                    const parentQuestions = questions.filter(question => question.group_id === 0);
                    const allParentsPassed = parentQuestions.length > 0
                        && parentQuestions.every(question => question.status === 1);
                    const isEmpty = totalCount === 0 || !verifiedPlanIds.has(planId);
                    const isPassed = !isEmpty && (passedCount === totalCount || allParentsPassed);
                    const pendingCount = Math.max(0, totalCount - passedCount);
                    const displayLabel = totalCount === 0
                        ? `Bài ${tester.week}: 0 câu`
                        : `Bài ${tester.week}: ${testedCount}/${totalCount}`;
                    let tooltipText = `Chưa đạt • Đã làm: ${testedCount}/${totalCount} câu (Đúng: ${passedCount} câu, Cần test: ${pendingCount} câu)`;
                    let chipClass = 'week-chip--failed';

                    if (isEmpty) {
                        chipClass = 'week-chip--empty';
                        tooltipText = totalCount === 0
                            ? 'Chưa có câu hỏi trong ngân hàng cho bài này'
                            : 'Chuẩn đầu ra của bài chưa sẵn sàng để thi thử';
                    } else if (isPassed) {
                        chipClass = 'week-chip--passed';
                        tooltipText = `Đã đạt yêu cầu thi thử • Đã làm: ${testedCount}/${totalCount} câu`;
                    }

                    return {
                        week: tester.week,
                        planId,
                        courseTesterId: tester.id!,
                        testedCount,
                        passedCount,
                        totalCount,
                        isPassed,
                        isEmpty,
                        chipClass,
                        displayLabel,
                        tooltipText
                    };
                })
                .sort((a, b) => a.week - b.week);

            group.lessonProgress = lessonProgress;
            group.testedQuestionsCount = lessonProgress.reduce((sum, item) => sum + item.testedCount, 0);
            group.totalQuestionsCount = lessonProgress.reduce((sum, item) => sum + item.totalCount, 0);
            group.questionProgressSummary = `${group.testedQuestionsCount}/${group.totalQuestionsCount}`;
            group.questionProgressText = lessonProgress.length > 0
                ? lessonProgress.map(item => `Bài ${item.week}: ${item.testedCount}/${item.totalCount}`).join('; ')
                : 'Chưa có bài';
        });
    }

    private isCountedQuestion(question: CourseQuestions, av: number | undefined): boolean {
        return question.group_id !== 0
            || (av !== 1 && !['group-input', 'group-radio', 'grouping', 'drag_drop'].includes(question.question_type));
    }

    groupTestersByTeacher(testers: CourseTesters[]): TeacherTesterGroup[] {
        const groupMap: { [userId: number]: { records: CourseTesters[]; weeksSet: Set<number> } } = {};

        testers.forEach(item => {
            if (!groupMap[item.user_id]) {
                groupMap[item.user_id] = {
                    records: [],
                    weeksSet: new Set<number>()
                };
            }
            groupMap[item.user_id].records.push(item);
            if (item.week && item.week > 0 && item.week < 100) {
                groupMap[item.user_id].weeksSet.add(item.week);
            }
        });

        const result: TeacherTesterGroup[] = [];

        Object.keys(groupMap).forEach(userIdStr => {
            const uId = Number(userIdStr);
            const teacher = this.userProfileMap[uId];
            const sortedWeeks = Array.from(groupMap[uId].weeksSet).sort((a, b) => a - b);
            const weeksText = sortedWeeks.length > 0 ? `Bài ${sortedWeeks.join(', ')}` : 'Chưa có bài';

            result.push({
                user_id: uId,
                teacherName: teacher ? teacher.full_name : `Cán bộ #${uId}`,
                teacherCode: teacher ? (teacher.student_code || '') : '',
                teacherEmail: (teacher && teacher.user) ? teacher.user.email : '',
                weeks: sortedWeeks,
                weeksText: weeksText,
                totalLessons: sortedWeeks.length,
                testedQuestionsCount: 0,
                totalQuestionsCount: 0,
                questionProgressText: 'Chưa có dữ liệu tiến độ',
                questionProgressSummary: '—',
                testerRecords: groupMap[uId].records,
                lessonProgress: []
            });
        });

        // Sắp xếp theo họ tên giảng viên
        result.sort((a, b) => a.teacherName.localeCompare(b.teacherName));
        return result;
    }

    applyTeacherSearch(): void {
        const kw = this.searchTeacherKeyword ? this.searchTeacherKeyword.trim().toLowerCase() : '';
        if (!kw) {
            this.filteredGroupedTesters = [...this.groupedTesters];
            return;
        }

        this.filteredGroupedTesters = this.groupedTesters.filter(item => {
            const nameMatch = item.teacherName ? item.teacherName.toLowerCase().includes(kw) : false;
            const codeMatch = item.teacherCode ? item.teacherCode.toLowerCase().includes(kw) : false;
            const emailMatch = item.teacherEmail ? item.teacherEmail.toLowerCase().includes(kw) : false;
            const weekMatch = item.weeksText ? item.weeksText.toLowerCase().includes(kw) : false;
            return nameMatch || codeMatch || emailMatch || weekMatch;
        });
    }

    onSearchTeacherChange(): void {
        this.applyTeacherSearch();
    }

    // Modal Add
    loadModalDonVi(): void {
        const conditionDonVi = this.httpHelper.paramsConditionBuilder([
            { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' },
            { conditionName: 'parent_id', condition: OvicQueryCondition.equal, value: this.donviId.toString(), orWhere: 'and' }
        ]).set('limit', '-1').set('order', 'ASC').set('orderby', 'title');

        this.donViService.getDonViByCols(conditionDonVi).subscribe({
            next: (data) => {
                this.listModalKhoa = data || [];
            },
            error: () => {
                this.listModalKhoa = [];
                this.notificationService.toastError('Lỗi tải danh sách khoa');
            }
        });
    }

    onModalKhoaChange(): void {
        this.modalFilterBomonId = null;
        this.listModalBomon = [];
        this.applyModalTeacherFilter();

        if (!this.modalFilterKhoaId) {
            return;
        }

        const conditionNganh = this.httpHelper.paramsConditionBuilder([
            { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' },
            { conditionName: 'donvi_id', condition: OvicQueryCondition.equal, value: this.donviId.toString(), orWhere: 'and' },
            { conditionName: 'donvi_chuyenmon_id', condition: OvicQueryCondition.equal, value: this.modalFilterKhoaId.toString(), orWhere: 'and' },
            { conditionName: 'type', condition: OvicQueryCondition.equal, value: 'nganh', orWhere: 'and' }
        ]).set('limit', '-1');

        this.isLoadingModalBomon = true;
        this.elnChuyenMucService.getElnChuyenMucByCols(conditionNganh).subscribe({
            next: (data) => {
                this.listModalBomon = data || [];
                this.isLoadingModalBomon = false;
            },
            error: () => {
                this.listModalBomon = [];
                this.isLoadingModalBomon = false;
                this.notificationService.toastError('Lỗi tải danh sách ngành');
            }
        });
    }

    onModalBomonChange(): void {
        this.applyModalTeacherFilter();
    }

    applyModalTeacherFilter(): void {
        const selectedUserIds = new Set(this.modalSelectedUserIds || []);

        this.modalFilteredTeachers = this.listTeachers.filter(teacher => {
            if (selectedUserIds.has(teacher.user_id)) {
                return true;
            }

            const matchKhoa = !this.modalFilterKhoaId || teacher.donvi_chuyenmon_id === this.modalFilterKhoaId;
            const matchBomon = !this.modalFilterBomonId || teacher.bomon_id === this.modalFilterBomonId;
            return matchKhoa && matchBomon;
        });
    }

    openImportDialog(): void {
        this.notificationService.openSideNavigationMenu({
            template: this.templateImporCbthi,
            size: window.innerWidth,
            offsetTop: '0px'
        });
    }

    closeImportDialog(): void {
        this.notificationService.closeSideNavigationMenu();
    }

    openAddDialog(): void {
        if (!this.selectedCourseId) {
            this.notificationService.toastWarning('Vui lòng chọn môn học trước');
            return;
        }

        this.modalSelectedUserIds = [];
        this.modalSelectedPlanIds = [];
        this.modalFilterKhoaId = null;
        this.modalFilterBomonId = null;
        this.listModalBomon = [];
        this.modalFilteredTeachers = [...this.listTeachers];
        this.displayAddModal = true;
    }

    saveAddTesters(): void {
        if (!this.selectedCourseId) {
            this.notificationService.toastWarning('Vui lòng chọn môn học');
            return;
        }

        if (!this.modalSelectedUserIds || this.modalSelectedUserIds.length === 0) {
            this.notificationService.toastWarning('Vui lòng chọn ít nhất một giảng viên thi thử');
            return;
        }

        if (!this.modalSelectedPlanIds || this.modalSelectedPlanIds.length === 0) {
            this.notificationService.toastWarning('Vui lòng chọn ít nhất một bài học');
            return;
        }

        this.isSaving = true;
        this.notificationService.isProcessing(true);

        const checkCondition: ConditionOption = {
            condition: [
                { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: this.selectedCourseId.toString() }
            ],
            set: [{ label: 'limit', value: '-1' }],
            page: null
        };

        this.courseTesterDucService.getCourseTesterByPageNew(checkCondition).subscribe({
            next: (existingRes) => {
                const existingPairs = new Set<string>();
                if (existingRes && existingRes.data) {
                    existingRes.data.forEach(item => {
                        existingPairs.add(`${item.user_id}:${item.course_plan_activity_id}`);
                    });
                }

                const plansToAdd: { user_id: number; plan: CoursePlanActivities }[] = [];
                let duplicateCount = 0;

                this.modalSelectedUserIds.forEach(uid => {
                    this.modalSelectedPlanIds.forEach(planId => {
                        if (existingPairs.has(`${uid}:${planId}`)) {
                            duplicateCount++;
                        } else {
                            const p = this.planMap[planId] || this.listPlans.find(lp => lp.id === planId);
                            if (p) {
                                plansToAdd.push({ user_id: uid, plan: p });
                            }
                        }
                    });
                });

                if (plansToAdd.length === 0) {
                    this.isSaving = false;
                    this.notificationService.isProcessing(false);
                    this.notificationService.toastWarning(`Tất cả các cặp (giảng viên, bài học) đã được phân công trước đó (${duplicateCount} cặp trùng)`);
                    return;
                }

                from(plansToAdd).pipe(
                    concatMap(({ user_id, plan }) => {
                        const newTester: CourseTesters = {
                            user_id: user_id,
                            course_id: this.selectedCourseId!,
                            course_plan_activity_id: plan.id!,
                            week: plan.week,
                            status: 1
                        };
                        return this.courseTesterDucService.addCourseTester(newTester);
                    }),
                    toArray()
                ).subscribe({
                    next: () => {
                        this.isSaving = false;
                        this.notificationService.isProcessing(false);
                        this.displayAddModal = false;

                        if (duplicateCount > 0) {
                            this.notificationService.toastSuccess(`Đã phân công ${plansToAdd.length} lượt (${duplicateCount} lượt đã có trước đó)`);
                        } else {
                            this.notificationService.toastSuccess(`Đã phân công ${plansToAdd.length} lượt thi thử thành công`);
                        }

                        this.loadCourseTesters();
                    },
                    error: () => {
                        this.isSaving = false;
                        this.notificationService.isProcessing(false);
                        this.notificationService.toastError('Lỗi khi phân công cán bộ thi thử');
                    }
                });
            },
            error: () => {
                this.isSaving = false;
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Lỗi kiểm tra trùng dữ liệu');
            }
        });
    }

    onDeleteTeacherFromCourse(item: TeacherTesterGroup): void {
        const deleteIds = item.testerRecords.map(r => r.id).filter(id => !!id) as number[];
        if (deleteIds.length === 0) return;

        this.notificationService.confirmDelete(`Bạn có chắc chắn muốn xóa toàn bộ phân công (${item.weeksText}) của giảng viên ${item.teacherName}?`).then((confirmed: boolean) => {
            if (!confirmed) return;

            this.isLoadingTesters = true;
            this.notificationService.isProcessing(true);

            from(deleteIds).pipe(
                concatMap(id => this.courseTesterDucService.deleteCourseTester(id)),
                toArray()
            ).subscribe({
                next: () => {
                    this.isLoadingTesters = false;
                    this.notificationService.isProcessing(false);
                    this.notificationService.toastSuccess('Xóa phân công thành công');
                    this.loadCourseTesters();
                },
                error: () => {
                    this.isLoadingTesters = false;
                    this.notificationService.isProcessing(false);
                    this.notificationService.toastError('Xóa phân công thất bại');
                }
            });
        });
    }

    exportExcel(): void {
        if (!this.selectedCourse) {
            this.notificationService.toastWarning('Vui lòng chọn môn học trước khi xuất file');
            return;
        }

        if (this.groupedTesters.length === 0) {
            this.notificationService.toastWarning('Không có dữ liệu cán bộ thi thử để xuất Excel');
            return;
        }

        this.isExporting = true;
        this.notificationService.isProcessing(true);

        const rows = this.groupedTesters.map((item, index) => [
            index + 1,
            item.teacherName,
            item.teacherCode,
            item.teacherEmail,
            this.selectedCourse?.title || '',
            this.selectedCourse?.maso || '',
            item.weeksText,
            item.totalLessons,
            item.questionProgressText,
            item.questionProgressSummary
        ]);

        const headers = [
            'STT',
            'Họ tên giảng viên',
            'Mã giảng viên',
            'Email',
            'Môn học',
            'Mã môn',
            'Bài thi thử',
            'Tổng số bài',
            'Tiến độ câu hỏi theo bài',
            'Tổng câu đã làm / tổng câu'
        ];
        const wsData = [headers, ...rows];

        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.aoa_to_sheet(wsData);
        XLSX.utils.book_append_sheet(wb, ws, 'CanBoKiemThu');

        const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([wbout], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8'
        });

        const courseMaso = this.selectedCourse.maso || 'monhoc';
        const fileName = `Can_bo_kiem_thu_${courseMaso}.xlsx`;
        saveAs(blob, fileName);

        this.isExporting = false;
        this.notificationService.isProcessing(false);
        this.notificationService.toastSuccess('Xuất file Excel thành công');
    }
}
