import {Component, Input, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import {SummaryDasboadGiangvien, SummaryDasboadGVCN} from "@shared/services/summary.service";
import {ClassManagementGvcn} from "@shared/services/class-management-gvcn.service";
import {ClassManagement} from "@shared/services/class-management.service";
import {TnStudent} from "@shared/models/tn-student";
import {SharedModule} from "@shared/shared.module";
import {ElngUserProfile} from "@shared/models/elng-user-profile";

@Component({
  selector: 'app-h-cn-sinhvien',
  standalone: true,
    imports: [CommonModule, SharedModule],
  templateUrl: './h-cn-sinhvien.component.html',
  styleUrls: ['./h-cn-sinhvien.component.css']
})
export class HCnSinhvienComponent implements OnInit {

    @Input() set objectParam(data: SummaryDasboadGVCN) {


        this.loadFist(data)
        // this.mapDataByDashboad(data)
    }

    listData: ClassManagementGvcn[];
    isLoading: boolean = true;

    classes_id_select:number ;
    listClassManagement: ClassManagement[];
    classManagement_select: ClassManagement;
    listStudents:ElngUserProfile[];
    listStudentsFilter:ElngUserProfile[];
    constructor() {
    }

    ngOnInit(): void {
    }


    loadFist(data: SummaryDasboadGVCN){
        this.isLoading = true;
        this.listClassManagement = data.managements;
        this.listStudents =data.students;
        if(this.listClassManagement[0]){
            this.selectDpd(this.listClassManagement[0]);
            this.classes_id_select =this.listClassManagement[0].id

        }
        this.isLoading =false;
    }

    selectDpd(event: ClassManagement){
        this.classManagement_select = event;
        this.classes_id_select =event.id;
        this.listStudentsFilter = Array.from(this.listStudents.filter(f=>f['class_management_id'] == event.id)).map((m,index)=>{
            m['_index'] = index + 1;
            return m
        });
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
