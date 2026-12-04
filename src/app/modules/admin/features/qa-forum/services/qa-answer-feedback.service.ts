import { Injectable } from '@angular/core';
import { environment, getRoute } from 'src/environments/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Dto, OvicConditionParam, OvicQueryCondition } from '@core/models/dto';
import { QaAnswerFeedback } from '../models/qa-forum';
import { HelperService } from '@core/services/helper.service';
import { map } from 'rxjs/operators';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { ConditionOption } from '@shared/models/condition-option';

@Injectable({
    providedIn: 'root'
})
export class QaAnswerFeedbackService {

    api = getRoute('qa-answer-feedbacks/');

    constructor(
        private http: HttpClient,
        private helperService: HelperService,
        private httphelper: HttpParamsHeplerService
    ) {
    }

    /**
     * Thêm mới đánh giá (Hài lòng / Không hài lòng)
     * is_satisfied = 1: Hài lòng (+1 điểm)
     * is_satisfied = 0: Không hài lòng (bắt buộc kèm reason)
     */
    addQaAnswerFeedback(data: Partial<QaAnswerFeedback>): Observable<QaAnswerFeedback> {
        return this.http.post<Dto>(this.api, data).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật đánh giá theo ID
     */
    updateQaAnswerFeedback(id: number | string, data: Partial<QaAnswerFeedback>): Observable<QaAnswerFeedback> {
        return this.http.put<Dto>(this.api.concat(id.toString()), data).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy tất cả đánh giá (không phân trang)
     */
    getAllQaAnswerFeedbacks(): Observable<QaAnswerFeedback[]> {
        return this.http.get<Dto>(this.api).pipe(
            map(res => res.data)
        );
    }

    /**
     * Xóa mềm đánh giá theo ID
     */
    deleteQaAnswerFeedback(id: number | string): Observable<any> {
        return this.http.delete<Dto>(this.api.concat(id.toString())).pipe(
            map(res => res.data)
        );
    }

    /**
     * Xóa đánh giá theo cột tùy chỉnh
     */
    deleteQaAnswerFeedbackByCol(item: string, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.delete<Dto>(this.api.concat(item.toString()), { params: by }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật đánh giá theo cột tùy chỉnh
     */
    updateQaAnswerFeedbackByCol(id: number | string, data: Partial<QaAnswerFeedback>, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.put<Dto>(this.api.concat(id.toString()), data, { params: by }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy danh sách đánh giá có phân trang và điều kiện lọc
     * Hỗ trợ lọc theo: answer_id, user_id, is_satisfied
     */
    getQaAnswerFeedbacksByPage(option: ConditionOption): Observable<{ data: QaAnswerFeedback[], recordsFiltered: number }> {
        let filter = option.page ? this.httphelper.paramsConditionBuilder(option.condition).set("paged", option.page) : this.httphelper.paramsConditionBuilder(option.condition);
        if (option.set && option.set.length)
            option.set.forEach(f => {
                filter = filter.set(f.label, f.value);
            })
        return this.http.get<Dto>(this.api, { params: filter }).pipe(
            map(res => { return { data: res.data, recordsFiltered: res.recordsFiltered } })
        );
    }

    /**
     * Kiểm tra người dùng đã đánh giá câu trả lời này chưa
     */
    getUserFeedbackForAnswer(answerId: number | string, userId: number | string): Observable<QaAnswerFeedback> {
        const condition: OvicConditionParam[] = [
            { conditionName: 'answer_id', condition: OvicQueryCondition.equal, value: answerId.toString() },
            { conditionName: 'user_id', condition: OvicQueryCondition.equal, value: userId.toString() },
            { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' }
        ];
        const params = this.httphelper.paramsConditionBuilder(condition);
        return this.http.get<Dto>(this.api, { params }).pipe(
            map(res => res.data && res.data.length > 0 ? res.data[0] : null)
        );
    }
}