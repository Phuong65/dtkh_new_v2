import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { forkJoin, Subject } from 'rxjs';
import { map, takeUntil } from 'rxjs/operators';
import { NotificationService } from '@core/services/notification.service';
import { OvicConditionParam, OvicQueryCondition } from '@core/models/dto';
import { ConditionOption } from '@shared/models/condition-option';
import { QaAnswerFeedback } from '../models/qa-forum';
import { QaAnswerFeedbackService } from '../services/qa-answer-feedback.service';
import { QaAnswerService } from '../services/qa-answer.service';
import { QaQuestionService } from '../services/qa-question.service';

export interface FeedbackNavigationEvent {
    questionId: number;
    answerId?: number;
}

interface QaFeedbackView extends QaAnswerFeedback {
    question?: any;
    answer?: any;
    user?: any;
    questionTitle: string;
    answerContent: string;
    reasonLabel: string;
    reasonText: string;
    reviewerName: string;
    reviewerId: string;
    createdAtLabel: string;
    questionId: number;
}

@Component({
    selector: 'app-quan-ly-feedback',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './quan-ly-feedback.component.html',
    styleUrls: ['./quan-ly-feedback.component.css']
})
export class QuanLyFeedbackComponent implements OnInit, OnDestroy {
    @Input() pendingFeedbackCount: number = 0;
    @Input() extraConditions: OvicConditionParam[] = [];
    @Output() onBackToForum = new EventEmitter<void>();
    @Output() onNavigateToDetail = new EventEmitter<FeedbackNavigationEvent>();
    @Output() onCountChanged = new EventEmitter<number>();

    feedbacks: QaFeedbackView[] = [];
    loading: boolean = false;
    totalNegativeFeedbacks: number = 0;
    totalSatisfactionRate: number = 0;

    private destroy$ = new Subject<void>();

    constructor(
        private notificationService: NotificationService,
        private qaAnswerFeedbackService: QaAnswerFeedbackService,
        private qaAnswerService: QaAnswerService
    ) {
    }

    ngOnInit(): void {
        this.loadFeedbacks();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    backToForum(): void {
        this.onBackToForum.emit();
    }

    navigateToQuestion(feedback: QaFeedbackView): void {
        if (feedback.questionId) {
            this.onNavigateToDetail.emit({ questionId: feedback.questionId, answerId: feedback.answer_id });
        }
    }

    deleteReportedAnswer(feedback: QaFeedbackView): void {
        const answerId = feedback.answer?.id || feedback.answer_id;
        if (!answerId) {
            this.notificationService.toastWarning('Không tìm thấy câu trả lời bị phản ánh');
            return;
        }
        this.notificationService.confirmDelete().then(confirmed => {
            if (!confirmed) {
                return;
            }
            this.notificationService.isProcessing(true);
            this.qaAnswerService.deleteQaAnswer(answerId).subscribe({
                next: () => {
                    this.notificationService.isProcessing(false);
                    this.notificationService.toastSuccess('Đã xóa câu trả lời bị phản ánh');
                    this.loadFeedbacks();
                },
                error: () => {
                    this.notificationService.isProcessing(false);
                    this.notificationService.toastError('Không thể xóa câu trả lời bị phản ánh');
                }
            });
        });
    }

    private loadFeedbacks(): void {
        this.loading = true;
        const baseCondition: OvicConditionParam[] = [
            { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' }
        ];
        const negativeCondition: OvicConditionParam[] = [
            ...baseCondition,
            { conditionName: 'is_satisfied', condition: OvicQueryCondition.equal, value: '0' }
        ];
        const negativeOption = this.createFeedbackOption(negativeCondition);
        const allOption = this.createFeedbackOption(baseCondition);

        forkJoin({
            negative: this.qaAnswerFeedbackService.getQaAnswerFeedbacksByPage(negativeOption),
            all: this.qaAnswerFeedbackService.getQaAnswerFeedbacksByPage(allOption)
        }).pipe(
            map(({ negative, all }) => ({
                negative: negative.data || [],
                all: all.data || []
            })),
            takeUntil(this.destroy$)
        ).subscribe({
            next: ({ negative, all }) => {
                this.loading = false;
                this.feedbacks = negative.map(feedback => this.toFeedbackView(feedback));
                this.totalNegativeFeedbacks = this.feedbacks.length;
                this.totalSatisfactionRate = all.length
                    ? Number(((all.filter(item => Number(item.is_satisfied) === 1).length / all.length) * 100).toFixed(1))
                    : 0;
                this.onCountChanged.emit(this.totalNegativeFeedbacks);
            },
            error: () => {
                this.loading = false;
                this.notificationService.toastError('Không thể tải danh sách phản hồi không hài lòng');
            }
        });
    }

    private createFeedbackOption(condition: OvicConditionParam[]): ConditionOption {
        return {
            condition,
            set: [
                { label: 'limit', value: '-1' },
                { label: 'orderby', value: 'created_at' },
                { label: 'order', value: 'DESC' },
                { label: 'with', value: 'user,answer,answer.question' }
            ],
            page: null
        };
    }

    private toFeedbackView(feedback: QaAnswerFeedback): QaFeedbackView {
        const item: any = feedback;
        const questionId = item.question?.id || item.answer?.question_id || 0;
        return {
            ...feedback,
            question: item.question,
            answer: item.answer,
            user: item.user,
            questionTitle: item.question?.title || `Câu hỏi #${questionId || '--'}`,
            answerContent: item.answer?.content || 'Nội dung câu trả lời không khả dụng',
            reasonLabel: feedback.reason ? 'Lý do' : 'Chưa ghi',
            reasonText: feedback.reason || 'Người học đánh giá không hài lòng nhưng chưa gửi lý do.',
            reviewerName: item.user?.display_name || item.user?.name || `User #${feedback.user_id}`,
            reviewerId: (item.user?.username || item.user?.code || feedback.user_id || '--').toString(),
            createdAtLabel: this.formatDateValue(feedback.created_at),
            questionId
        };
    }

    private formatDateValue(value: string): string {
        if (!value) {
            return '--';
        }
        const date = new Date(value);
        return isNaN(date.getTime()) ? value : date.toISOString().slice(0, 16).replace('T', ' ');
    }
}
