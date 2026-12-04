import { Injectable } from '@angular/core';
import { environment, getRoute } from 'src/environments/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Dto, OvicConditionParam, OvicQueryCondition } from '@core/models/dto';
import { QaAnswer } from '../models/qa-forum';
import { HelperService } from '@core/services/helper.service';
import { map } from 'rxjs/operators';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { ConditionOption } from '@shared/models/condition-option';

@Injectable({
    providedIn: 'root'
})
export class QaAnswerService {

    api = getRoute('qa-answers/');

    constructor(
        private http: HttpClient,
        private helperService: HelperService,
        private httphelper: HttpParamsHeplerService
    ) {
    }

    /**
     * Thêm mới câu trả lời
     */
    addQaAnswer(data: Partial<QaAnswer>): Observable<QaAnswer> {
        return this.http.post<Dto>(this.api, data).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật câu trả lời theo ID
     */
    updateQaAnswer(id: number | string, data: Partial<QaAnswer>): Observable<QaAnswer> {
        return this.http.put<Dto>(this.api.concat(id.toString()), data).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy tất cả câu trả lời (không phân trang)
     */
    getAllQaAnswers(): Observable<QaAnswer[]> {
        return this.http.get<Dto>(this.api).pipe(
            map(res => res.data)
        );
    }

    /**
     * Xóa mềm câu trả lời theo ID
     */
    deleteQaAnswer(id: number | string): Observable<any> {
        return this.http.delete<Dto>(this.api.concat(id.toString())).pipe(
            map(res => res.data)
        );
    }

    /**
     * Xóa câu trả lời theo cột tùy chỉnh
     */
    deleteQaAnswerByCol(item: string, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.delete<Dto>(this.api.concat(item.toString()), { params: by }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật câu trả lời theo cột tùy chỉnh
     */
    updateQaAnswerByCol(id: number | string, data: Partial<QaAnswer>, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.put<Dto>(this.api.concat(id.toString()), data, { params: by }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy danh sách câu trả lời theo trang và điều kiện lọc
     * Hỗ trợ lọc theo: question_id, parent_id, user_id, user_role, is_solution
     */
    getQaAnswersByPage(option: ConditionOption): Observable<{ data: QaAnswer[], recordsFiltered: number }> {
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
     * Lấy tất cả câu trả lời của một câu hỏi (theo question_id)
     */
    getAnswersByQuestionId(questionId: number | string): Observable<QaAnswer[]> {
        const params = new HttpParams().set('question_id', questionId.toString());
        return this.http.get<Dto>(this.api, { params }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Đánh dấu câu trả lời này là giải pháp chuẩn (solution)
     */
    setBestSolution(id: number | string, isSolution: 1 | 0): Observable<QaAnswer> {
        return this.http.put<Dto>(this.api.concat(id.toString()), { is_solution: isSolution }).pipe(
            map(res => res.data)
        );
    }
}