import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { getRoute } from '@env';
import { Dto } from '@core/models/dto';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { ConditionOption } from '@shared/models/condition-option';

export interface CourseDsFormTx {
    id?: number;
    course_id: number;
    title: string;
    time: number; // tính theo phút
    limit_question: number;
    created_at?: string;
}

@Injectable({
    providedIn: 'root'
})
export class CourseDsFormTxService {
    api = getRoute('course-ds-form-tx/');

    constructor(
        private http: HttpClient,
        private httpHelper: HttpParamsHeplerService
    ) {
    }

    add(data: CourseDsFormTx): Observable<CourseDsFormTx> {
        return this.http.post<Dto>(this.api, data).pipe(
            map(res => res.data)
        );
    }

    update(id: number, data: CourseDsFormTx): Observable<CourseDsFormTx> {
        return this.http.put<Dto>(this.api.concat(id.toString()), data).pipe(
            map(res => res.data)
        );
    }

    getAll(): Observable<CourseDsFormTx[]> {
        return this.http.get<Dto>(this.api).pipe(
            map(res => res.data)
        );
    }

    delete(id: number): Observable<any> {
        return this.http.delete<Dto>(this.api.concat(id.toString())).pipe(
            map(res => res.data)
        );
    }

    deleteByCol(item: string, col: string): Observable<any> {
        const by = new HttpParams().set('by', col);
        return this.http.delete<Dto>(this.api.concat(item.toString()), { params: by }).pipe(
            map(res => res.data)
        );
    }

    getByPage(option: ConditionOption): Observable<{ data: CourseDsFormTx[], recordsFiltered: number }> {
        let filter = option.page
            ? this.httpHelper.paramsConditionBuilder(option.condition).set('paged', option.page)
            : this.httpHelper.paramsConditionBuilder(option.condition);

        if (option.set && option.set.length) {
            option.set.forEach(item => {
                filter = filter.set(item.label, item.value);
            });
        }

        return this.http.get<Dto>(this.api, { params: filter }).pipe(
            map(res => ({ data: res.data, recordsFiltered: res.recordsFiltered }))
        );
    }
}
