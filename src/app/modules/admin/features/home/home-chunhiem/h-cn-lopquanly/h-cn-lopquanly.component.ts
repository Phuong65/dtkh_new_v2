import {Component, Input, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {SummaryDasboadGVCN} from "@shared/services/summary.service";
import {ClassManagementGvcn} from "@shared/services/class-management-gvcn.service";
import {SharedModule} from "@shared/shared.module";
import {MatMenuModule} from "@angular/material/menu";
import {TooltipModule} from "primeng/tooltip";

@Component({
    selector: 'app-h-cn-lopquanly',
    standalone: true,
    imports: [CommonModule,SharedModule, MatMenuModule, TooltipModule],
    templateUrl: './h-cn-lopquanly.component.html',
    styleUrls: ['./h-cn-lopquanly.component.css']
})
export class HCnLopquanlyComponent implements OnInit {

    @Input() set objectParam(data: SummaryDasboadGVCN) {

        this.mapDataByDashboad(data)
    }

    listData: ClassManagementGvcn[];
    isLoading: boolean = true;
    constructor() {
    }

    ngOnInit(): void {
    }

    mapDataByDashboad(data: SummaryDasboadGVCN) {
        this.isLoading = true;
        this.listData = data.management_gvcn.map((m, index) => {
            const arrClassManagements = Array.from(data.managements);
            m['_index'] = index + 1;
            const classManaagement =  arrClassManagements.find(f=>f.id == m.class_management_id);

            m['_title'] = classManaagement ? classManaagement.title:'';
            m['_khoa'] = classManaagement ? "K" + classManaagement.khoa:'';
            m['_title'] = classManaagement ? classManaagement.title:'';
            m['_time_use'] = this.strToTime(m.date_start) + ' - ' + (m.date_end ? this.strToTime(m.date_end):'');
            m['status'] = 1;
            return m;
        })
        this.isLoading = false;
    }

    strToTime(input: string): string {
        const date = input ? new Date(input) : null;
        let result = '';
        if (date) {
            result += [date.getDate().toString().padStart(2, '0'), (date.getMonth() + 1).toString().padStart(2, '0'), date.getFullYear().toString()].join('/');
            // result += ' ' + [date.getHours().toString().padStart(2, '0'), date.getMinutes().toString().padStart(2, '0')].join(':');
        }
        return result;
    }

}
