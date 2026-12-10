import {Component, Input, OnInit, TemplateRef, ViewChild} from '@angular/core';
import {CommonModule} from '@angular/common';
import {Smr_cn_kodat, SummaryDasboadGVCN} from "@shared/services/summary.service";
import {ClassesService} from "@shared/services/classes.service";
import {ConditionOption} from "@shared/models/condition-option";
import {OvicQueryCondition} from "@core/models/dto";
import {ElngUserProfile} from "@shared/models/elng-user-profile";
import {Classes} from "@shared/models/classes";
import {PaginatorModule} from "primeng/paginator";
import {SharedModule} from "primeng/api";
import {TableModule} from "primeng/table";
import {NotificationService} from "@core/services/notification.service";

@Component({
    selector: 'app-h-cn-chamtiendo',
    standalone: true,
    imports: [CommonModule, PaginatorModule, SharedModule, TableModule],
    templateUrl: './h-cn-chamtiendo.component.html',
    styleUrls: ['./h-cn-chamtiendo.component.css']
})
export class HCnChamtiendoComponent implements OnInit {
    @ViewChild('formViewStudent') formViewStudent: TemplateRef<any>;
    @Input() set objectParam(data: SummaryDasboadGVCN) {

        this.mapDataByDashboad(data)
    }

    isLoading: boolean = true;
    listStudents: ElngUserProfile[] = [];
    listClasses: Classes[]= [];
    studentSelect: ElngUserProfile = null;
    listClassView :any[] = [];

    constructor(
        private classesService: ClassesService,
        private notifi :NotificationService
    ) {
    }

    ngOnInit(): void {
    }

    mapDataByDashboad(dt: SummaryDasboadGVCN) {
        const khongdat = Array.from(dt.khongdat);

        const classIds = Array.from(new Set(dt.khongdat.map(m => m.class_id)));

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
                this.listStudents = this.mapStudentsChamtiendo(Array.from(dt.students),khongdat).map((m, index) => {
                    m['_index'] = index + 1;
                    return m;
                })
                this.isLoading =false;
            }, error: (err) => {
                console.log(err)
                this.isLoading =false;
            }
        })
    }

    private mapStudentsChamtiendo(students: ElngUserProfile[], data: Smr_cn_kodat[]): any[] {
        const groupedByStudent = data.reduce((acc, curr) => {
            const key = curr.student_id;
            if (!acc[key]) acc[key] = [];
            acc[key].push(curr);
            return acc;
        }, {} as Record<number, Smr_cn_kodat[]>);

        return students.map(student => {
            const records = groupedByStudent[student.id] || [];

            if (records.length === 0) {
                return {
                    ...student,
                    class_ids: [],
                    chamtiendo: []
                };
            }

            const groupedByClass = records.reduce((acc, curr) => {
                const classKey = curr.class_id;
                if (!acc[classKey]) acc[classKey] = new Set<number>();
                (acc[classKey] as Set<number>).add(curr['week']);
                return acc;
            }, {} as Record<number, Set<number>>);

            const chamtiendo = Object.entries(groupedByClass).map(([class_id, weeks]) => ({
                class_ids: +class_id,
                week: Array.from(weeks as Set<number>).sort((a, b) => a - b)
            }));

            return {
                ...student,
                class_ids: chamtiendo.map(c => c.class_ids),
                chamtiendo
            };
        });
    }


    replaceNameClass(arr:number[]){
        return arr.length>0 ? arr.map(m=> this.listClasses.find(f=>f.id == m ) ? this.listClasses.find(f=>f.id == m ).name:'').join(', '): '';
    }


    selectRow(row:ElngUserProfile){
        this.studentSelect = row;
        this.listClassView  = row['chamtiendo'].length>0 ?  row['chamtiendo'].map((m,index)=>{
            m['_index'] = index + 1;
            m['_title'] = this.listClasses.find(f=>f.id === m['class_ids']) ? this.listClasses.find(f=>f.id === m['class_ids']).name : '';
            m['_week'] = m['week'].join(', ');

            return m
        }) : [];

        this.notifi.openSideNavigationMenu({template:this.formViewStudent,size:600,offsetTop: '0px' });
    }

    closeForm(){
        this.notifi.closeSideNavigationMenu();
    }

}
