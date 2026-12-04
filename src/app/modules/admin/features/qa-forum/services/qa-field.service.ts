import { Injectable } from '@angular/core';
import { environment, getRoute } from 'src/environments/environment';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Dto, OvicConditionParam, OvicQueryCondition } from '@core/models/dto';
import { QaField } from '../models/qa-forum';
export type { QaField } from '../models/qa-forum';
import { HelperService } from '@core/services/helper.service';
import { map } from 'rxjs/operators';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { ConditionOption } from '@shared/models/condition-option';

@Injectable({
    providedIn: 'root'
})
export class QaFieldService {

    api = getRoute('qa-fields/');

    constructor(
        private http: HttpClient,
        private helperService: HelperService,
        private httphelper: HttpParamsHeplerService
    ) {
    }

    /**
     * Thêm mới lĩnh vực
     */
    addQaField(data: Partial<QaField>): Observable<QaField> {
        return this.http.post<Dto>(this.api, data).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật lĩnh vực theo ID
     */
    updateQaField(id: number | string, data: Partial<QaField>): Observable<QaField> {
        return this.http.put<Dto>(this.api.concat(id.toString()), data).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy tất cả lĩnh vực (không phân trang)
     */
    getAllQaFields(): Observable<QaField[]> {
        return this.http.get<Dto>(this.api).pipe(
            map(res => res.data)
        );
    }

    /**
     * Xóa mềm lĩnh vực theo ID
     */
    deleteQaField(id: number | string): Observable<any> {
        return this.http.delete<Dto>(this.api.concat(id.toString())).pipe(
            map(res => res.data)
        );
    }

    /**
     * Xóa lĩnh vực theo cột tùy chỉnh (VD: xóa theo code)
     */
    deleteQaFieldByCol(item: string, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.delete<Dto>(this.api.concat(item.toString()), { params: by }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Cập nhật lĩnh vực theo cột tùy chỉnh
     */
    updateQaFieldByCol(id: number | string, data: Partial<QaField>, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.put<Dto>(this.api.concat(id.toString()), data, { params: by }).pipe(
            map(res => res.data)
        );
    }

    /**
     * Lấy danh sách lĩnh vực có phân trang và điều kiện lọc
     */
    getQaFieldsByPage(option: ConditionOption): Observable<{ data: QaField[], recordsFiltered: number }> {
        let filter = option.page ? this.httphelper.paramsConditionBuilder(option.condition).set("paged", option.page) : this.httphelper.paramsConditionBuilder(option.condition);
        if (option.set && option.set.length)
            option.set.forEach(f => {
                filter = filter.set(f.label, f.value);
            })
        return this.http.get<Dto>(this.api, { params: filter }).pipe(
            map(res => { return { data: res.data, recordsFiltered: res.recordsFiltered } })
        );
    }
}