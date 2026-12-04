import {Component, Input, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import {ClassesService} from "@shared/services/classes.service";
import {ElnKhoaHocService} from "@shared/services/elearning-khoa-hoc.service";
import {AuthService} from "@core/services/auth.service";
import {ConditionOption} from "@shared/models/condition-option";
import {OvicQueryCondition} from "@core/models/dto";
import {Classes} from "@shared/models/classes";
import {NotificationService} from "@core/services/notification.service";

@Component({
  selector: 'app-home-giang-vien-lop',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home-giang-vien-lop.component.html',
  styleUrls: ['./home-giang-vien-lop.component.css']
})
export class HomeGiangVienLopComponent implements OnInit {
    @Input() set objectParam(data: any) {
        this.objectFilter = data;
        this.page= 1;
        this.getData(this.page);
    }

    page:number = 1;
    objectFilter = {};
    userId: number = 0;

    isLoading:boolean = false;

    listData:Classes[] = [];
    constructor(
        private classesService: ClassesService,
        private elnKhoaHocService: ElnKhoaHocService,
        private auth: AuthService,
        private notifi: NotificationService

    ) {

        this.userId = this.auth.user.id;
    }

    ngOnInit(): void {
    }

    getData(page:number){
        this.isLoading = true;
        const condition: ConditionOption = {
            condition: [
                {conditionName: 'status', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and'},
                {
                    conditionName: 'hocky',
                    condition: OvicQueryCondition.equal,
                    value: this.objectFilter['hocky'],
                    orWhere: 'and'
                },
                {
                    conditionName: 'namhoc',
                    condition: OvicQueryCondition.equal,
                    value: this.objectFilter['namhoc'],
                    orWhere: 'and'
                },
                {
                    conditionName: 'manager_ids',
                    condition: OvicQueryCondition.like,
                    value: '%|'.concat(this.userId.toString(), '|%'),
                    orWhere: 'and'
                }
            ],
            set: [
                // {label: 'select', value: 'id,course_id,manager_ids,sotinchi'},

                {label: 'limit', value: '-1'}
            ],
            page: page.toString(),
        };


        this.classesService.getClassesByPageNew(condition).subscribe({
            next:(data)=>{
                this.listData = data.data.length > 0 ? data.data.map((m,index)=>{
                    m['_index'] = index +1 ;
                    return m;
                }) : [] ;
                this.isLoading =false;

            },error:()=>{
                this.isLoading =false;
                this.notifi.toastError('Load dữ liệu không thành công');
            }
        })
    }


}
