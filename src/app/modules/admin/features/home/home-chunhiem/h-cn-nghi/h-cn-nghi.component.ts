import {Component, Input, OnInit, TemplateRef, ViewChild} from '@angular/core';
import { CommonModule } from '@angular/common';
import {SharedModule} from "primeng/api";
import {TableModule} from "primeng/table";
import {SummaryDasboadGVCN} from "@shared/services/summary.service";
import {ElngUserProfile} from "@shared/models/elng-user-profile";
import {Classes} from "@shared/models/classes";
import {ClassesService} from "@shared/services/classes.service";
import {NotificationService} from "@core/services/notification.service";
import {ConditionOption} from "@shared/models/condition-option";
import {OvicQueryCondition} from "@core/models/dto";

@Component({
  selector: 'app-h-cn-nghi',
  standalone: true,
    imports: [CommonModule, SharedModule, TableModule],
  templateUrl: './h-cn-nghi.component.html',
  styleUrls: ['./h-cn-nghi.component.css']
})
export class HCnNghiComponent implements OnInit {
    @ViewChild('formViewStudent') formViewStudent: TemplateRef<any>;
    @Input() set objectParam(data: SummaryDasboadGVCN) {

        this.mapDataByDashboad(data)
    }

    isLoading: boolean = true;
    listStudents: ElngUserProfile[] = [];
    listClasses: Classes[] = [];
    studentSelect: ElngUserProfile = null;
    constructor(
        private classesService: ClassesService,
        private notifi :NotificationService
    ) {
    }

    ngOnInit(): void {
    }

    mapDataByDashboad(dt: SummaryDasboadGVCN) {
        const buoinghi = Array.from(dt.buoinghi );
        const classIds = Array.from(new Set(dt.buoinghi.map(m => m.class_id)));
        const conditon: ConditionOption = {
            condition: [
                {
                    condition: OvicQueryCondition.equal,
                    conditionName: 'id',
                    value: classIds.toString(),
                    orWhere: 'in'
                }
            ],
            page: '1',
            set: [{
                label: 'limit', value: '-1',

            }]
        }

        this.classesService.getClassesByPageNew(conditon).subscribe({
            next: ({data}) => {
                this.listClasses= data;
                this.listStudents = Array.from(dt.students).map((m, index) => {
                    m['_index'] = index + 1;
                    const nghi = buoinghi.filter(f=>f.student_id === m.id);
                    m['_class_ids'] = nghi.length>0 ? nghi.map(m=>parseInt(String(m.class_id))): [];
                    m['_nghi'] =nghi;
                    return m;
                }).filter(f=> f['_class_ids'].length > 0);
                this.isLoading =false;
            }, error: (err) => {
                console.log(err)
                this.isLoading =false;
            }
        })
    }

    replaceNameClass(arr:number[]){
        return arr.length>0 ? arr.map(m=> this.listClasses.find(f=>f.id == m ) ? this.listClasses.find(f=>f.id == m ).name:'').join(', '): '';
    }


    listClassView :any[];
    selectRow(row:ElngUserProfile){
        this.studentSelect = row;
        this.listClassView  = row['_nghi'].length>0 ?  row['_nghi'].map((m,index)=>{
            m['_index'] = index + 1;
            m['_title'] = this.listClasses.find(f=>f.id === m['class_id']) ? this.listClasses.find(f=>f.id === m['class_id']).name : '';
            m['_total'] = m['tong'];
            return m
        }) : [];
        this.notifi.openSideNavigationMenu({template:this.formViewStudent,size:600,offsetTop: '0px' });
    }

    closeForm(){
        this.notifi.closeSideNavigationMenu();
    }

}
