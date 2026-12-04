import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification.service';
import { OvicConditionParam, OvicQueryCondition } from '@core/models/dto';
import { ConditionOption } from '@shared/models/condition-option';
import { QaField, QaQuestion, QaQuestionStatus, QaScopeType } from '../models/qa-forum';
import { QaQuestionService } from '../services/qa-question.service';
import { QaFieldService } from '../services/qa-field.service';
import { QaAnswerService } from '../services/qa-answer.service';

export interface QaQuestionView extends QaQuestion {
    student?: any;
    field?: QaField;
    course?: any;
    class?: any;
    lastAnswer?: any;
    statusIcon: string;
    statusIconClass: string;
    scopeLabel: string;
    scopeClass: string;
    createdDateLabel: string;
    lastTimeLabel: string;
    isOverdue: boolean;
    studentName: string;
    courseTitle: string;
    lastResponderName: string;
}

export interface QuestionNavigationEvent {
    questionId: number;
    answerId?: number;
}

export interface QaForumStats {
    overdueCount: number;
    pendingFeedbackCount: number;
}

export interface QaTopContributor {
    name: string;
    pts: number;
}

@Component({
    selector: 'app-quan-ly-cau-hoi',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './quan-ly-cau-hoi.component.html',
    styleUrls: ['./quan-ly-cau-hoi.component.css']
})
export class QuanLyCauHoiComponent implements OnInit, OnChanges, OnDestroy {
    @Input() overdueCount: number = 0;
    @Input() pendingFeedbackCount: number = 0;
    @Input() extraConditions: OvicConditionParam[] = [];
    @Output() onViewDetail = new EventEmitter<QuestionNavigationEvent>();
    @Output() onViewFeedback = new EventEmitter<void>();
    @Output() onStatsChanged = new EventEmitter<QaForumStats>();
    @Output() onOpenClassification = new EventEmitter<QaQuestionView>();

    questions: QaQuestionView[] = [];
    fields: QaField[] = [];
    loading: boolean = false;
    activeScope: QaScopeType | 'ALL' = 'ALL';
    activeStatus: QaQuestionStatus | 'ALL' = 'ALL';
    search: string = '';
    page: number = 1;
    rows: number = 20;
    recordsFiltered: number = 0;

    totalQuestionsLabel: string = '00';
    overdueQuestionsLabel: string = '00';
    answeredQuestionsLabel: string = '00';
    resolvedQuestionsLabel: string = '00';

    totalQuestions: number = 0;
    answeredQuestions: number = 0;
    resolvedQuestions: number = 0;
    overdueQuestions: number = 0;
    selectedScopeId: number = null;

    classScopeCount: number = 0;
    courseScopeCount: number = 0;
    fieldScopeCount: number = 0;

    topContributors: QaTopContributor[] = [];

    private searchSubject = new Subject<string>();
    private destroy$ = new Subject<void>();

    constructor(
        private notificationService: NotificationService,
        private qaFieldService: QaFieldService,
        private qaQuestionService: QaQuestionService,
        private qaAnswerService: QaAnswerService
    ) {
    }

    ngOnInit(): void {
        this.searchSubject.pipe(
            debounceTime(350),
            distinctUntilChanged(),
            takeUntil(this.destroy$)
        ).subscribe(value => {
            this.search = value.trim();
            this.loadQuestions(1);
        });
        this.loadFields();
        this.loadScopeCounters();
        this.loadTopContributors();
        this.loadQuestions(1);
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['extraConditions'] && !changes['extraConditions'].firstChange) {
            this.loadScopeCounters();
            this.loadQuestions(1);
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    setScopeFilter(scope: QaScopeType | 'ALL'): void {
        this.activeScope = scope;
        this.selectedScopeId = null;
        this.loadQuestions(1);
    }

    setStatusFilter(status: QaQuestionStatus | 'ALL'): void {
        this.activeStatus = status;
        this.loadQuestions(1);
    }

    onSearch(value: string): void {
        this.searchSubject.next(value || '');
    }

    openDetail(question: QaQuestionView): void {
        if (question && question.id) {
            this.onViewDetail.emit({ questionId: question.id });
        }
    }

    openFeedback(): void {
        this.onViewFeedback.emit();
    }

    openClassification(question?: QaQuestionView): void {
        this.onOpenClassification.emit(question || ({} as QaQuestionView));
    }

    private loadFields(): void {
        const option: ConditionOption = {
            condition: [
                { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' },
                { conditionName: 'is_active', condition: OvicQueryCondition.equal, value: '1' }
            ],
            set: [{ label: 'limit', value: '-1' }, { label: 'orderby', value: 'name' }],
            page: null
        };
        this.qaFieldService.getQaFieldsByPage(option).subscribe({
            next: response => this.fields = response.data || [],
            error: () => this.notificationService.toastError('Không thể tải danh sách lĩnh vực')
        });
    }

    private loadScopeCounters(): void {
        const buildOption = (scope: QaScopeType): ConditionOption => ({
            condition: [
                { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' },
                ...this.extraConditions,
                { conditionName: 'scope_type', condition: OvicQueryCondition.equal, value: scope }
            ],
            set: [{ label: 'limit', value: '1' }],
            page: null
        });

        forkJoin({
            classScope: this.qaQuestionService.getQaQuestionsByPage(buildOption('CLASS')),
            courseScope: this.qaQuestionService.getQaQuestionsByPage(buildOption('COURSE')),
            fieldScope: this.qaQuestionService.getQaQuestionsByPage(buildOption('FIELD'))
        }).pipe(takeUntil(this.destroy$)).subscribe({
            next: ({ classScope, courseScope, fieldScope }) => {
                this.classScopeCount = classScope.recordsFiltered || 0;
                this.courseScopeCount = courseScope.recordsFiltered || 0;
                this.fieldScopeCount = fieldScope.recordsFiltered || 0;
            },
            error: () => {
                this.classScopeCount = 0;
                this.courseScopeCount = 0;
                this.fieldScopeCount = 0;
            }
        });
    }

    private loadTopContributors(): void {
        const option: ConditionOption = {
            condition: [
                { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' }
            ],
            set: [
                { label: 'limit', value: '-1' },
                { label: 'with', value: 'user' }
            ],
            page: null
        };
        this.qaAnswerService.getQaAnswersByPage(option).subscribe({
            next: res => {
                const answers = res.data || [];
                const userScoreMap: { [userId: number]: { name: string; pts: number } } = {};
                answers.forEach(a => {
                    if (a.user_id) {
                        const userItem = a['user'];
                        const name = userItem?.display_name || userItem?.name || `Thành viên #${a.user_id}`;
                        if (!userScoreMap[a.user_id]) {
                            userScoreMap[a.user_id] = { name, pts: 0 };
                        }
                        userScoreMap[a.user_id].pts += Number(a.satisfied_count || 0);
                    }
                });
                const sorted = Object.values(userScoreMap).sort((a, b) => b.pts - a.pts);
                this.topContributors = sorted.slice(0, 3);
            },
            error: () => {
                this.topContributors = [];
            }
        });
    }

    private loadQuestions(page: number): void {
        this.loading = true;
        this.page = page;
        const condition: OvicConditionParam[] = [
            { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' },
            ...this.extraConditions
        ];
        if (this.activeScope !== 'ALL') {
            condition.push({ conditionName: 'scope_type', condition: OvicQueryCondition.equal, value: this.activeScope });
        }
        if (this.activeStatus !== 'ALL') {
            condition.push({ conditionName: 'status', condition: OvicQueryCondition.equal, value: this.activeStatus, orWhere: 'and' });
        }
        if (this.selectedScopeId && this.activeScope === 'FIELD') {
            condition.push({ conditionName: 'field_id', condition: OvicQueryCondition.equal, value: this.selectedScopeId.toString(), orWhere: 'and' });
        }
        if (this.search) {
            condition.push({ conditionName: 'title', condition: OvicQueryCondition.like, value: `%${this.search}%`, orWhere: 'and' });
        }
        const option: ConditionOption = {
            condition,
            set: [
                { label: 'limit', value: this.rows.toString() },
                { label: 'orderby', value: 'created_at' },
                { label: 'order', value: 'DESC' },
                { label: 'with', value: 'user,field,course,class' }
            ],
            page: page.toString()
        };
        this.qaQuestionService.getQaQuestionsByPage(option).subscribe({
            next: response => {
                this.loading = false;
                this.recordsFiltered = response.recordsFiltered || 0;
                const rawQuestions = response.data || [];
                this.questions = rawQuestions.map(q => this.transformQuestionView(q));
                this.updateStats();
            },
            error: () => {
                this.loading = false;
                this.notificationService.toastError('Không thể tải danh sách câu hỏi');
            }
        });
    }

    private transformQuestionView(raw: any): QaQuestionView {
        const isOverdue = raw.status === 'OPEN' && Number(raw.answers_count || 0) === 0 && this.hoursSince(raw.created_at) > 24;
        let statusIcon = '•';
        if (isOverdue) {
            statusIcon = '⏱';
        } else if (raw.status === 'RESOLVED' || raw.status === 'ANSWERED') {
            statusIcon = '✓';
        }
        const statusIconClass = `${raw.status === 'OPEN' ? 'open' : 'resolved'}${isOverdue ? ' overdue' : ''}`;

        let scopeLabel = `Lĩnh vực: ${raw.field?.name || raw.field_id || '--'}`;
        if (raw.scope_type === 'CLASS') {
            scopeLabel = `Lớp: ${raw.class?.name || raw.class?.TenHP || raw.class_id || '--'}`;
        } else if (raw.scope_type === 'COURSE') {
            scopeLabel = 'Môn học';
        }

        const scopeClass = `scope-${(raw.scope_type || 'FIELD').toLowerCase()}`;
        const studentName = raw.student?.display_name || raw.student?.name || raw.student?.username || ('SV-' + raw.student_id);
        const courseTitle = raw.course?.title || '';
        const lastResponderName = raw.lastAnswer?.user?.display_name || '--';

        return {
            ...raw,
            isOverdue,
            statusIcon,
            statusIconClass,
            scopeLabel,
            scopeClass,
            studentName,
            courseTitle,
            lastResponderName,
            createdDateLabel: this.formatDate(raw.created_at),
            lastTimeLabel: this.formatTimeAgo(raw.updated_at || raw.created_at)
        };
    }

    private updateStats(): void {
        const overdueCount = this.questions.filter(q => q.isOverdue).length;
        const answeredCount = this.questions.filter(q => q.status === 'ANSWERED').length;
        const resolvedCount = this.questions.filter(q => q.status === 'RESOLVED').length;
        this.totalQuestions = this.recordsFiltered;
        this.answeredQuestions = answeredCount;
        this.resolvedQuestions = resolvedCount;
        this.overdueQuestions = overdueCount;

        this.totalQuestionsLabel = this.formatNumber(this.totalQuestions);
        this.overdueQuestionsLabel = this.formatNumber(this.overdueQuestions);
        this.answeredQuestionsLabel = this.formatNumber(this.answeredQuestions);
        this.resolvedQuestionsLabel = this.formatNumber(this.resolvedQuestions);

        this.onStatsChanged.emit({
            overdueCount,
            pendingFeedbackCount: this.pendingFeedbackCount
        });
    }

    private hoursSince(value: string): number {
        if (!value) {
            return 0;
        }
        return Math.max(0, (Date.now() - new Date(value).getTime()) / 3600000);
    }

    private formatDate(dateStr: string): string {
        if (!dateStr) {
            return '--';
        }
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) {
            return dateStr;
        }
        const day = d.getDate().toString().padStart(2, '0');
        const month = (d.getMonth() + 1).toString().padStart(2, '0');
        const year = d.getFullYear();
        return `${day}/${month}/${year}`;
    }

    private formatTimeAgo(dateStr: string): string {
        if (!dateStr) {
            return '--';
        }
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) {
            return dateStr;
        }
        const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
        if (seconds < 60) {
            return 'Vừa xong';
        }
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) {
            return `${minutes} phút trước`;
        }
        const hours = Math.floor(minutes / 60);
        if (hours < 24) {
            return `${hours} giờ trước`;
        }
        const days = Math.floor(hours / 24);
        if (days < 30) {
            return `${days} ngày trước`;
        }
        const months = Math.floor(days / 30);
        return `${months} tháng trước`;
    }

    private formatNumber(num: number): string {
        if (num === null || num === undefined) {
            return '00';
        }
        return num < 10 && num >= 0 ? `0${num}` : num.toString();
    }
}
