import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Dto } from '@core/models/dto';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { getRoute } from '@env';
import { ConditionOption } from '@shared/models/condition-option';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { HocphiCtdtMonhoc } from '@shared/models/hoc-phi/hocphi-ctdt-monhoc.model';

@Injectable({ providedIn: 'root' })
export class HocPhiCtdtMonhocService {
    readonly api = getRoute('hocphi-ctdt-monhoc/');

    constructor(
        private readonly http: HttpClient,
        private readonly httpHelper: HttpParamsHeplerService
    ) { }

    create(data: HocphiCtdtMonhoc): Observable<number> {
        return this.http.post<Dto>(this.api, data).pipe(map(res => res.data as number));
    }

    update(id: number, data: HocphiCtdtMonhoc): Observable<number> {
        return this.http.put<Dto>(`${this.api}${id}`, data).pipe(map(res => res.data as number));
    }

    delete(id: number): Observable<number> {
        return this.http.delete<Dto>(`${this.api}${id}`).pipe(map(res => res.data as number));
    }

    getDataByPageNew(option: ConditionOption): Observable<{ data: HocphiCtdtMonhoc[]; recordsFiltered: number }> {
        let filter = option.page
            ? this.httpHelper.paramsConditionBuilder(option.condition || []).set('paged', option.page)
            : this.httpHelper.paramsConditionBuilder(option.condition || []);

        if (option.set && option.set.length) {
            option.set.forEach(f => {
                filter = filter.set(f.label, f.value);
            });
        }

        return this.http.get<Dto>(this.api, { params: filter }).pipe(
            map(res => ({
                data: (res.data || []) as HocphiCtdtMonhoc[],
                recordsFiltered: res.recordsFiltered || 0
            }))
        );
    }

    deleteByKey(id: number, key: string): Observable<any> {
        return this.http.delete(''.concat(this.api, id.toString(10), '?by=', key));
    }
}

