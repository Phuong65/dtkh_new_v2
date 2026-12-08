import { HttpClient } from '@angular/common/http';
import { Inject, Injectable, InjectionToken } from '@angular/core';
import { Dto, OvicQueryCondition } from '@core/models/dto';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { getRoute } from '@env';

import { HocPhiCtdt } from '@modules/shared/models/hoc-phi/hocphi-ctdt.model';
import { ConditionOption } from '@shared/models/condition-option';
import { Observable, defer, forkJoin, of, throwError } from 'rxjs';
import { map, mergeMap } from 'rxjs/operators';
import { HocPhiCalculatorService } from './hocphi-calculator.service';
import { HocPhiCtdtHesoService } from './hocphi-ctdt-heso.service';
import { HocPhiCtdtMonhocService } from './hocphi-ctdt-monhoc.service';
import { HocphiCtdtMonhoc } from '@shared/models/hoc-phi/hocphi-ctdt-monhoc.model';
import { HocPhiCtdtHeSo, docCauHinhHocPhi } from '@shared/models/hoc-phi/hocphi-ctdt-heso.model';

export type HocPhiCtdtInput = Omit<HocPhiCtdt, 'id' | 'status'> & { status?: number };
export type HocPhiCtdtUpdate = Partial<HocPhiCtdtInput & Pick<HocPhiCtdt, 'status'>>;





@Injectable({ providedIn: 'root' })
export class HocPhiCtdtService {
    readonly api = getRoute('hocphi-ctdt/');


    constructor(
        private readonly http: HttpClient,
        private readonly httpHelper: HttpParamsHeplerService,
        private readonly hocPhiCtdtHesoService: HocPhiCtdtHesoService,
        private readonly hocPhiCtdtMonhocService: HocPhiCtdtMonhocService,
        private readonly calculatorService: HocPhiCalculatorService,
    ) {}


    create(data: HocPhiCtdtInput): Observable<number> {
        return this.http.post<Dto>(this.api, data).pipe(map(res => res.data as number));
    }

    update(id: number, data: HocPhiCtdtUpdate): Observable<number> {
        return this.http.put<Dto>(`${this.api}${id}`, data).pipe(map(res => res.data as number));
    }

    delete(id: number): Observable<number> {
        return this.http.delete<Dto>(`${this.api}${id}`).pipe(map(res => res.data as number));
    }

    getDataByPageNew(option: ConditionOption): Observable<{ data: HocPhiCtdt[]; recordsFiltered: number }> {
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
                data: (res.data || []) as HocPhiCtdt[],
                recordsFiltered: res.recordsFiltered || 0
            }))
        );
    }

    
}

