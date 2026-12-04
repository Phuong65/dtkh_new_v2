import { Injectable } from '@angular/core';
import { environment, getRoute } from 'src/environments/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Dto, OvicConditionParam, OvicQueryCondition } from '@core/models/dto';
import { QaQuestion } from '../models/qa-forum';
import { HelperService } from '@core/services/helper.service';
import { map } from 'rxjs/operators';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { ConditionOption } from '@shared/models/condition-option';

@Injectable({
    providedIn: 'root'
})
export class QaQuestionService {

    api = getRoute('qa-questions/');

    constructor(
        private http: HttpClient,
        private helperService: HelperService,
        private httphelper: HttpParamsHeplerService
    ) {
    }

    /**
     * Thêm mới câu hỏi
     */
    addQaQuestion(data: Partial<QaQuestion>): Observable<QaQuestion> {
        return this.http.post<Dto>(this.api, data).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật câu hỏi theo ID
     */
    updateQaQuestion(id: number | string, data: Partial<QaQuestion>): Observable<QaQuestion> {
        return this.http.put<Dto>(this.api.concat(id.toString()), data).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy chi tiết câu hỏi theo ID
     */
    getQaQuestionById(id: number | string): Observable<QaQuestion> {
        return this.http.get<Dto>(this.api.concat(id.toString())).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy tất cả câu hỏi (không phân trang)
     */
    getAllQaQuestions(): Observable<QaQuestion[]> {
        return this.http.get<Dto>(this.api).pipe(
            map(res => res.data)
        );
    }

    /**
     * Xóa mềm câu hỏi theo ID
     */
    deleteQaQuestion(id: number | string): Observable<any> {
        return this.http.delete<Dto>(this.api.concat(id.toString())).pipe(
            map(res => res.data)
        );
    }

    /**
     * Xóa câu hỏi theo cột tùy chỉnh
     */
    deleteQaQuestionByCol(item: string, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.delete<Dto>(this.api.concat(item.toString()), { params: by }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật câu hỏi theo cột tùy chỉnh
     */
    updateQaQuestionByCol(id: number | string, data: Partial<QaQuestion>, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.put<Dto>(this.api.concat(id.toString()), data, { params: by }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy danh sách câu hỏi có phân trang và điều kiện lọc
     * Hỗ trợ lọc theo: scope_type, field_id, course_id, class_id, student_id, status
     */
    getQaQuestionsByPage(option: ConditionOption): Observable<{ data: QaQuestion[], recordsFiltered: number }> {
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
     * Cập nhật trạng thái câu hỏi (OPEN, ANSWERED, RESOLVED, CLOSED)
     */
    updateQuestionStatus(id: number | string, status: QaQuestion['status']): Observable<QaQuestion> {
        return this.http.put<Dto>(this.api.concat(id.toString()), { status }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Đánh dấu câu trả lời giải quyết vấn đề
     */
    markQuestionResolved(id: number | string, resolvedAnswerId: number): Observable<QaQuestion> {
        return this.http.put<Dto>(this.api.concat(id.toString()), {
            resolved_answer_id: resolvedAnswerId,
            status: 'RESOLVED',
            resolved_at: new Date().toISOString()
        }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Tăng bộ đếm câu trả lời
     */
    incrementAnswersCount(id: number | string): Observable<QaQuestion> {
        return this.http.put<Dto>(this.api.concat(id.toString() + '/increment-answers'), {}).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật trường is_classified_edited (CBQL sửa lại lĩnh vực/môn/lớp)
     */
    markClassifiedEdited(id: number | string): Observable<QaQuestion> {
        return this.http.put<Dto>(this.api.concat(id.toString()), { is_classified_edited: 1 }).pipe(
            map(res => res.data)
        );
    }
}