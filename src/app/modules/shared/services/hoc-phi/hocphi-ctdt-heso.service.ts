import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Dto, OvicQueryCondition } from '@core/models/dto';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { getRoute } from '@env';
import { HocPhiCtdtHeSo, LuuHocPhiCtdtHeSoDto } from '@modules/shared/models/hoc-phi/hocphi-ctdt-heso.model';
import { ConditionOption } from '@shared/models/condition-option';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';



@Injectable({ providedIn: 'root' })
export class HocPhiCtdtHesoService {
    readonly api = getRoute('hocphi-ctdt-heso/');

    constructor(
        private readonly http: HttpClient,
        private readonly httpHelper: HttpParamsHeplerService
    ) {}

    create(data: any): Observable<number> {
        return this.http.post<Dto>(this.api, data).pipe(map(res => res.data as number));
    }

    update(id: number, data: HocPhiCtdtHeSo): Observable<number> {
        return this.http.put<Dto>(`${this.api}${id}`, data).pipe(map(res => res.data as number));
    }

    delete(id: number): Observable<number> {
        return this.http.delete<Dto>(`${this.api}${id}`).pipe(map(res => res.data as number));
    }

    getDataByPageNew(option: ConditionOption): Observable<{ data: HocPhiCtdtHeSo[]; recordsFiltered: number }> {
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
                data: (res.data || []) as HocPhiCtdtHeSo[],
                recordsFiltered: res.recordsFiltered || 0
            }))
        );
    }

    getTheoCtdt(ctdtId: number): Observable<HocPhiCtdtHeSo | null> {
        const condition: ConditionOption = {
            condition: [
                { conditionName: 'ctdt_id', condition: OvicQueryCondition.equal, value: ctdtId.toString() }
            ],
            page: '1',
            set: [{ label: 'limit', value: '-1' }]
        };

        return this.getDataByPageNew(condition).pipe(
            map(res => {
                const list = res.data || [];
                if (!list.length) {
                    return null;
                }
                if (list.length > 1) {
                    throw new Error('CTĐT có nhiều hơn 1 bản ghi cấu hình hệ số');
                }
                return list[0];
            })
        );
    }
}

