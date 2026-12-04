import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, forkJoin, of } from 'rxjs';
import { catchError, switchMap, takeUntil } from 'rxjs/operators';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { QaAnswer, QaQuestion, QaUserRole } from '../models/qa-forum';
import { QaAnswerService } from '../services/qa-answer.service';
import { QaQuestionService } from '../services/qa-question.service';
import { OpenFileManagerService } from '@shared/services/open-file-manager.service';
import { OvicFile } from '@core/models/file';

export interface QaAnswerView extends QaAnswer {
    user?: any;
    children?: QaAnswerView[];
    initials: string;
    roleLabel: string;
    createdDateLabel: string;
}

export interface QaQuestionDetailView extends QaQuestion {
    student?: any;
    field?: any;
    course?: any;
    class?: any;
    createdDateLabel: string;
    scopeLabel: string;
    studentName: string;
    studentEmail: string;
    studentMssv: string;
}

@Component({
    selector: 'app-chi-tiet-cau-hoi',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './chi-tiet-cau-hoi.component.html',
    styleUrls: ['./chi-tiet-cau-hoi.component.css']
})
export class ChiTietCauHoiComponent implements OnInit, OnChanges, OnDestroy {
    @Input() questionId: number = null;
    @Input() answerId: number = null;
    @Output() onBackToForum = new EventEmitter<void>();
    @Output() onNavigateToFeedback = new EventEmitter<void>();

    question: QaQuestionDetailView = null;
    answers: QaAnswerView[] = [];
    solutionAnswers: QaAnswerView[] = [];
    loading: boolean = false;
    submitting: boolean = false;
    canReply: boolean = false;
    answerContent: string = '';
    replyTo: QaAnswerView = null;
    attachments: OvicFile[] = [];

    private destroy$ = new Subject<void>();

    constructor(
        private authService: AuthService,
        private notificationService: NotificationService,
        private openFileManagerService: OpenFileManagerService,
        private qaAnswerService: QaAnswerService,
        private qaQuestionService: QaQuestionService
    ) {
    }

    ngOnInit(): void {
        if (this.questionId) {
            this.loadDetail();
        }
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['questionId'] && this.questionId && !changes['questionId'].firstChange) {
            this.loadDetail();
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    backToForum(): void {
        this.onBackToForum.emit();
    }

    closeDiscussion(): void {
        if (!this.question?.id) {
            return;
        }
        this.notificationService.isProcessing(true);
        this.qaQuestionService.updateQuestionStatus(this.question.id, 'CLOSED').subscribe({
            next: question => {
                this.notificationService.isProcessing(false);
                this.question = this.transformQuestion({ ...this.question, ...question });
                this.canReply = false;
                this.notificationService.toastSuccess('Đã đóng thảo luận');
            },
            error: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Không thể đóng thảo luận');
            }
        });
    }

    reopenDiscussion(): void {
        if (!this.question?.id) {
            return;
        }
        const status = this.answers.length ? 'ANSWERED' : 'OPEN';
        this.notificationService.isProcessing(true);
        this.qaQuestionService.updateQuestionStatus(this.question.id, status).subscribe({
            next: question => {
                this.notificationService.isProcessing(false);
                this.question = this.transformQuestion({ ...this.question, ...question });
                this.canReply = true;
                this.notificationService.toastSuccess('Đã mở lại thảo luận');
            },
            error: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Không thể mở lại thảo luận');
            }
        });
    }

    selectReply(answer: QaAnswerView): void {
        this.replyTo = answer;
    }

    cancelReply(): void {
        this.replyTo = null;
    }

    async attachFiles(): Promise<void> {
        try {
            this.attachments = await this.openFileManagerService.openFileManagerNew({
                isMultipleMode: true,
                ext: 'jpeg,png,jpg,pdf,doc,docx',
                tag: 'qa-answer'
            });
        } catch (error) {
            // User cancelled file selection.
        }
    }

    sendAnswer(): void {
        if (!this.question?.id || !this.answerContent.trim() || this.question.status === 'CLOSED' || this.submitting) {
            return;
        }
        const userId = this.authService.user?.id;
        if (!userId) {
            this.notificationService.toastWarning('Không xác định được người dùng hiện tại');
            return;
        }
        const data: Partial<QaAnswer> = {
            question_id: this.question.id,
            parent_id: this.replyTo?.id || null,
            user_id: userId,
            user_role: 'CAN_BO',
            content: this.answerContent.trim(),
            attachments: this.attachments
        };
        this.submitting = true;
        this.notificationService.isProcessing(true);
        this.qaAnswerService.addQaAnswer(data).subscribe({
            next: () => {
                this.submitting = false;
                this.notificationService.isProcessing(false);
                this.answerContent = '';
                this.replyTo = null;
                this.attachments = [];
                this.notificationService.toastSuccess('Đã gửi câu trả lời hỗ trợ');
                this.loadDetail();
            },
            error: () => {
                this.submitting = false;
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Gửi câu trả lời thất bại');
            }
        });
    }

    setAsSolution(answer: QaAnswerView): void {
        if (!answer.id || !this.question?.id) {
            return;
        }
        this.notificationService.isProcessing(true);
        this.qaAnswerService.setBestSolution(answer.id, 1).pipe(
            catchError(error => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Không thể chọn câu trả lời chuẩn');
                return of(null);
            }),
            switchMap(result => {
                if (!result) {
                    return of(null);
                }
                return this.qaQuestionService.markQuestionResolved(this.question.id, answer.id);
            }),
            takeUntil(this.destroy$)
        ).subscribe(question => {
            if (question) {
                this.notificationService.isProcessing(false);
                this.question = this.transformQuestion({ ...this.question, ...question });
                this.notificationService.toastSuccess('Đã chọn câu trả lời chuẩn');
                this.loadDetail();
            }
        });
    }

    unsetSolution(answer: QaAnswerView): void {
        if (!answer.id) {
            return;
        }
        this.notificationService.isProcessing(true);
        this.qaAnswerService.setBestSolution(answer.id, 0).subscribe({
            next: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastSuccess('Đã gỡ câu trả lời chuẩn');
                this.loadDetail();
            },
            error: () => {
                this.notificationService.isProcessing(false);
                this.notificationService.toastError('Không thể gỡ câu trả lời chuẩn');
            }
        });
    }

    deleteAnswer(answer: QaAnswerView): void {
        if (!answer.id) {
            return;
        }
        this.notificationService.confirmDelete().then(confirmed => {
            if (!confirmed) {
                return;
            }
            this.notificationService.isProcessing(true);
            this.qaAnswerService.deleteQaAnswer(answer.id).subscribe({
                next: () => {
                    this.notificationService.isProcessing(false);
                    this.notificationService.toastSuccess('Đã xóa câu trả lời');
                    this.loadDetail();
                },
                error: () => {
                    this.notificationService.isProcessing(false);
                    this.notificationService.toastError('Không thể xóa câu trả lời');
                }
            });
        });
    }

    trackAnswer(_: number, answer: QaAnswerView): number {
        return answer.id || _;
    }

    private loadDetail(): void {
        if (!this.questionId) {
            return;
        }
        this.loading = true;
        forkJoin({
            question: this.qaQuestionService.getQaQuestionById(this.questionId),
            answers: this.qaAnswerService.getAnswersByQuestionId(this.questionId)
        }).pipe(takeUntil(this.destroy$)).subscribe({
            next: ({ question, answers }) => {
                this.loading = false;
                this.question = this.transformQuestion(question as any);
                this.canReply = !!this.question && this.question.status !== 'CLOSED';
                const activeAnswers = (answers || []).filter(answer => Number(answer.is_deleted || 0) === 0);
                this.answers = this.buildTree(activeAnswers);
                this.solutionAnswers = this.flattenAnswers(this.answers).filter(answer => answer.is_solution === 1);
            },
            error: () => {
                this.loading = false;
                this.notificationService.toastError('Không thể tải chi tiết câu hỏi');
            }
        });
    }

    private transformQuestion(raw: any): QaQuestionDetailView {
        const student = raw.student || {};
        const studentName = student.display_name || student.name || ('SV-' + raw.student_id);
        const studentEmail = student.email || '--';
        const studentMssv = student.username || student.code || raw.student_id;
        const scopeLabel = `${raw.scope_type}: ${raw.class?.name || raw.class?.TenHP || raw.course?.title || raw.field?.name || raw.class_id || raw.course_id || raw.field_id || '--'}`;

        return {
            ...raw,
            studentName,
            studentEmail,
            studentMssv,
            scopeLabel,
            createdDateLabel: this.formatDate(raw.created_at)
        };
    }

    private buildTree(flatAnswers: QaAnswer[]): QaAnswerView[] {
        const byId: { [key: number]: QaAnswerView } = {};
        const roots: QaAnswerView[] = [];
        flatAnswers.forEach(answer => {
            byId[answer.id] = this.transformAnswer(answer);
        });
        flatAnswers.forEach(answer => {
            const current = byId[answer.id];
            if (answer.parent_id && byId[answer.parent_id]) {
                byId[answer.parent_id].children.push(current);
            } else {
                roots.push(current);
            }
        });
        return roots;
    }

    private transformAnswer(raw: any): QaAnswerView {
        const displayName = raw.user?.display_name || raw.user?.name || raw.user_role;
        const initials = this.initials(displayName);
        const roleLabel = this.getRoleLabel(raw.user_role);
        const createdDateLabel = this.formatDate(raw.created_at);

        return {
            ...raw,
            children: [],
            initials,
            roleLabel,
            createdDateLabel
        };
    }

    private flattenAnswers(answers: QaAnswerView[]): QaAnswerView[] {
        return answers.reduce((result: QaAnswerView[], answer: QaAnswerView) => {
            result.push(answer);
            result.push(...this.flattenAnswers(answer.children || []));
            return result;
        }, []);
    }

    private initials(value: string): string {
        return (value || '--').split(/\s+/).filter(Boolean).slice(-2).map(part => part.charAt(0).toUpperCase()).join('');
    }

    private getRoleLabel(role: QaUserRole): string {
        return role === 'GIANG_VIEN' ? 'Giảng viên' : role === 'CAN_BO' ? 'Cán bộ quản lý' : 'Sinh viên';
    }

    private formatDate(value: string): string {
        if (!value) {
            return '--';
        }
        const date = new Date(value);
        return isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN');
    }
}
