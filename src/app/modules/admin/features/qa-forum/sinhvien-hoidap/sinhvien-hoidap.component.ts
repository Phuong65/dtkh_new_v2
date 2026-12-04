import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ClassesService } from '@shared/services/classes.service';
import { Courses, CoursesService } from '@shared/services/courses.service';
import { QaField } from '../models/qa-forum';
import { QaFieldService } from '../services/qa-field.service';
import { QaQuestionService } from '../services/qa-question.service';
import { NotificationService } from '@core/services/notification.service';
import { AuthService } from '@core/services/auth.service';
import { ElngUserProfileService } from '@shared/services/elearning-user-profile.service';
import { OvicConditionParam, OvicQueryCondition, OrWhereCondition } from '@core/models/dto';
import { ConditionOption } from '@shared/models/condition-option';
import { forkJoin, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ChiTietCauHoiComponent } from '../chi-tiet-cau-hoi/chi-tiet-cau-hoi.component';
import { QuanLyCauHoiComponent } from '../quan-ly-cau-hoi/quan-ly-cau-hoi.component';
import { QuanLyFeedbackComponent } from '../quan-ly-feedback/quan-ly-feedback.component';
import { SelectModule } from 'primeng/select';
import { ROLES, ROUTERS } from '@shared/utils/syscat';

type QaForumView = 'forum' | 'detail' | 'feedback';

interface QaForumStats {
    overdueCount: number;
    pendingFeedbackCount: number;
}

@Component({
    selector: 'app-sinhvien-hoidap',
    standalone: true,
    imports: [CommonModule, FormsModule, SelectModule, QuanLyCauHoiComponent, ChiTietCauHoiComponent, QuanLyFeedbackComponent],
    templateUrl: './sinhvien-hoidap.component.html',
    styleUrls: ['./sinhvien-hoidap.component.css']
})
export class SinhvienHoidapComponent implements OnInit, OnDestroy {
    activeView: QaForumView = 'forum';
    selectedQuestionId: number = null;
    selectedAnswerId: number = null;
    overdueCount: number = 0;
    pendingFeedbackCount: number = 0;

    drawerQuestionId: number = null;
    drawerQuestionTitle: string = '';
    drawerScopeType: 'FIELD' | 'COURSE' | 'CLASS' = 'FIELD';
    drawerFieldId: number = null;
    drawerCourseId: number = null;
    drawerClassId: number = null;
    drawerFields: QaField[] = [];
    drawerCourses: Courses[] = [];
    drawerClasses: any[] = [];

    scopeOptions = [
        { label: 'Lĩnh vực chung (FIELD)', value: 'FIELD' },
        { label: 'Theo Môn học (COURSE)', value: 'COURSE' },
        { label: 'Theo Lớp học phần (CLASS)', value: 'CLASS' }
    ];

    // Role/Router detection
    routerDaotao: boolean = false;
    routerLanhdaokhoa: boolean = false;
    routerGiangvien: boolean = false;

    // User profile
    userProfile: any = null;
    userId: number = 0;

    // Extra conditions for role-based filtering
    extraConditions: OvicConditionParam[] = [];
    isLoadingPermissions: boolean = true;

    private destroy$ = new Subject<void>();

    constructor(
        private classesService: ClassesService,
        private coursesService: CoursesService,
        private notificationService: NotificationService,
        private qaFieldService: QaFieldService,
        private qaQuestionService: QaQuestionService,
        private auth: AuthService,
        private router: Router,
        private elngUserProfileService: ElngUserProfileService
    ) {
        this.detectRouter();
        this.userId = this.auth.user?.id || 0;
    }

    ngOnInit(): void {
        this.loadUserProfileAndPermissions();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private detectRouter(): void {
        const url = this.router.url;
        this.routerDaotao = url.includes('/dao-tao') || this.auth.hasRouter(ROUTERS.daotao);
        this.routerLanhdaokhoa = url.includes('/lanhdao-khoa') || this.auth.hasRouter(ROUTERS.lanhdao_khoa);
        this.routerGiangvien = url.includes('/giang-vien') || this.auth.hasRouter(ROUTERS.giangvien);
    }

    private loadUserProfileAndPermissions(): void {
        this.isLoadingPermissions = true;
        this.extraConditions = [];

        if (this.routerDaotao) {
            // Đào tạo: tải được hết
            this.isLoadingPermissions = false;
            return;
        }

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

        this.elngUserProfileService.getUserProfileByPageNewV2(condition_profile).pipe(
            takeUntil(this.destroy$)
        ).subscribe({
            next: (res) => {
                if (res.recordsFiltered && res.data.length) {
                    this.userProfile = res.data[0];
                }
                if (this.routerLanhdaokhoa) {
                    this.loadFacultyCourses();
                } else if (this.routerGiangvien) {
                    this.loadTeacherManagedClasses();
                } else {
                    this.isLoadingPermissions = false;
                }
            },
            error: () => {
                this.notificationService.toastError('Không thể tải hồ sơ người dùng');
                this.isLoadingPermissions = false;
            }
        });
    }

    private loadFacultyCourses(): void {
        const donviChuyenMonId = this.userProfile?.donvi_chuyenmon_id;
        if (!donviChuyenMonId) {
            this.extraConditions = [
                { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: '-1', orWhere: 'and' }
            ];
            this.isLoadingPermissions = false;
            return;
        }

        this.coursesService.getCourseOfCat([donviChuyenMonId]).pipe(
            takeUntil(this.destroy$)
        ).subscribe({
            next: (courses) => {
                const courseIds = (courses || []).map(c => c.id).filter(id => id != null);
                if (courseIds.length > 0) {
                    this.extraConditions = [
                        { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: courseIds.join(','), orWhere: 'in' }
                    ];
                } else {
                    this.extraConditions = [
                        { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: '-1', orWhere: 'and' }
                    ];
                }
                this.isLoadingPermissions = false;
            },
            error: () => {
                this.notificationService.toastError('Không thể tải danh sách môn học của khoa');
                this.extraConditions = [
                    { conditionName: 'course_id', condition: OvicQueryCondition.equal, value: '-1', orWhere: 'and' }
                ];
                this.isLoadingPermissions = false;
            }
        });
    }

    private loadTeacherManagedClasses(): void {
        const condition: ConditionOption = {
            condition: [
                { conditionName: 'status', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and' },
                {
                    conditionName: 'manager_ids',
                    condition: OvicQueryCondition.like,
                    value: '%|' + this.userId.toString() + '|%',
                    orWhere: 'and'
                }
            ],
            set: [
                { label: 'select', value: 'id' },
                { label: 'limit', value: '-1' }
            ],
            page: null,
        };

        this.classesService.getClassesByPageNew(condition).pipe(
            takeUntil(this.destroy$)
        ).subscribe({
            next: (res) => {
                const classIds = (res.data || []).map(c => c.id).filter(id => id != null);
                if (classIds.length > 0) {
                    this.extraConditions = [
                        { conditionName: 'class_id', condition: OvicQueryCondition.equal, value: classIds.join(','), orWhere: 'in' }
                    ];
                } else {
                    this.extraConditions = [
                        { conditionName: 'class_id', condition: OvicQueryCondition.equal, value: '-1', orWhere: 'and' }
                    ];
                }
                this.isLoadingPermissions = false;
            },
            error: () => {
                this.notificationService.toastError('Không thể tải danh sách lớp quản lý');
                this.extraConditions = [
                    { conditionName: 'class_id', condition: OvicQueryCondition.equal, value: '-1', orWhere: 'and' }
                ];
                this.isLoadingPermissions = false;
            }
        });
    }

    setView(view: QaForumView): void {
        this.activeView = view;
        if (view !== 'detail') {
            this.selectedAnswerId = null;
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    openQuestion(questionId: number, answerId: number = null): void {
        this.selectedQuestionId = questionId;
        this.selectedAnswerId = answerId;
        this.activeView = 'detail';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    updateStats(stats: QaForumStats): void {
        this.overdueCount = stats.overdueCount;
        this.pendingFeedbackCount = stats.pendingFeedbackCount;
    }

    openClassificationDrawer(question: any): void {
        this.drawerQuestionId = question.id;
        this.drawerQuestionTitle = question.title;
        this.drawerScopeType = question.scope_type;
        this.drawerFieldId = question.field_id || null;
        this.drawerCourseId = question.course_id || null;
        this.drawerClassId = question.class_id || null;
        this.notificationService.isProcessing(true);
        forkJoin({
            fields: this.qaFieldService.getQaFieldsByPage(this.createActiveFieldCondition()),
            courses: this.coursesService.getAllCourses(),
            classes: this.classesService.getAllDataClasses()
        }).subscribe({
            next: ({ fields, courses, classes }) => {
                this.notificationService.isProcessing(false);
                this.drawerFields = fields.data || [];
                this.drawerCourses = courses || [];
                this.drawerClasses = (classes || []).map(cl => ({
                    ...cl,
                    displayName: cl.name || (cl as any).TenHP || `Lớp #${cl.id}`
                }));
                document.getElementById('drawerBackdrop')?.classList.add('show');
                document.getElementById('drawerPanel')?.classList.add('open');
            },
            error: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Không thể tải dữ liệu phân loại câu hỏi');
            }
        });
    }

    closeDrawer(): void {
        document.getElementById('drawerBackdrop')?.classList.remove('show');
        document.getElementById('drawerPanel')?.classList.remove('open');
    }

    saveClassification(): void {
        if (!this.drawerQuestionId) {
            return;
        }
        const data = {
            scope_type: this.drawerScopeType,
            field_id: this.drawerFieldId,
            course_id: this.drawerCourseId,
            class_id: this.drawerClassId,
            is_classified_edited: 1
        };
        this.notificationService.isProcessing(true);
        this.qaQuestionService.updateQaQuestion(this.drawerQuestionId, data).subscribe({
            next: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastSuccess('Đã cập nhật phân loại câu hỏi thành công');
                this.closeDrawer();
            },
            error: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Cập nhật phân loại câu hỏi thất bại');
            }
        });
    }

    private createActiveFieldCondition(): ConditionOption {
        const condition: OvicConditionParam[] = [
            { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' },
            { conditionName: 'is_active', condition: OvicQueryCondition.equal, value: '1' }
        ];
        return {
            condition,
            set: [{ label: 'limit', value: '-1' }, { label: 'orderby', value: 'name' }],
            page: null
        };
    }
}
