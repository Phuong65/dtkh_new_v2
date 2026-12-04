import {Component, Input, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import {ClassesService} from "@shared/services/classes.service";
import {ElnKhoaHocService} from "@shared/services/elearning-khoa-hoc.service";
import {AuthService} from "@core/services/auth.service";
import {ConditionOption} from "@shared/models/condition-option";
import {OvicQueryCondition} from "@core/models/dto";
import {NotificationService} from "@core/services/notification.service";
import {Classes} from "@shared/models/classes";
import {ClassStudentService} from "@shared/services/class-student.service";
import {ClassStudent} from "@shared/models/class-student";
import {OvicDropdownComponent} from "@shared/components/ovic-dropdown/ovic-dropdown.component";
import {FormsModule} from "@angular/forms";
import {PaginatorModule, PaginatorState} from "primeng/paginator";

@Component({
  selector: 'app-home-giang-vien-sinhvien',
  standalone: true,
    imports: [CommonModule, OvicDropdownComponent, FormsModule, PaginatorModule],
  templateUrl: './home-giang-vien-sinhvien.component.html',
  styleUrls: ['./home-giang-vien-sinhvien.component.css']
})
export class HomeGiangVienSinhvienComponent implements OnInit {
    first = 0;

    @Input() set objectParam(data: any) {
        this.objectFilter = data;
        this.page= 1;
        this.getData(this.page);
    }

    page:number = 1;

    objectFilter = {};
    userId: number = 0;

    isLoading:boolean = false;

    listClass:Classes[] = [];
    recordsFiltered:number =  0;
    listData : ClassStudent[] = [];
    classes_select : Classes;
    classes_id_select : number = null;
    rows :number = 20;
    constructor(
        private classesService: ClassesService,
        private elnKhoaHocService: ElnKhoaHocService,
        private auth: AuthService,
        private notifi: NotificationService,
        private classStudentService: ClassStudentService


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
                {label: 'select', value: 'id,name,course_id,manager_ids,sotinchi'},

                {label: 'limit', value: '-1'}
            ],
            page: '1',
        };
        this.classesService.getClassesByPageNew(condition).subscribe({
            next:(data)=>{

                this.listClass = data.data.length > 0 ? data.data.map((m,index)=>{
                    m['_index'] = index +1 ;
                    return m;
                }) : [] ;
                if(this.listClass.length>0){
                    this.classes_id_select = this.listClass[0].id;
                    this.btchageClass( this.listClass[0]);
                } else {
                    this.listData = [];
                    this.recordsFiltered = 0;
                    this.classes_id_select = null;
                    this.classes_select = null;
                    this.isLoading = false;
                }
            },error:()=>{
                this.isLoading =false;
                this.notifi.toastError('Load dữ liệu không thành công');
            }
        })
    }
    btchageClass(event){
        this.classes_id_select = event['id'];
        this.classes_select = this.listClass.find(f=>f.id == event['id']);
        this.page = 1;
        this.first = 0;
        this.btnGetStudentByClass(this.page);
    }
    changePage_student(pani: PaginatorState){
        this.page = (pani.page ?? 0) + 1;
        this.rows = pani.rows ?? this.rows;
        this.first = pani.first ?? (this.page - 1) * this.rows;
        this.btnGetStudentByClass(this.page);
    }

    btnGetStudentByClass(page:number){
        const condition: ConditionOption = {
            condition: [
                {conditionName: 'status', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and'},
                {
                    conditionName: 'class_id',
                    condition: OvicQueryCondition.equal,
                    value: this.classes_id_select.toString(),
                    orWhere: 'and'
                }
            ],
            set: [
                {label: 'select', value: 'id,class_id,student_id,user_info,namhoc,hocky'},

                {label: 'limit', value: this.rows.toString()}
            ],
            page: page.toString(),
        };
        this.isLoading = true;

        this.classStudentService.getClassStudentByPageNew(condition).subscribe({
            next:({data,recordsFiltered})=>{
                this.recordsFiltered = recordsFiltered;
                this.listData = data.length> 0 ? data.map((m,index)=>{
                    m['_index'] = (page - 1)* this.rows + (index +1);
                    m['_fullName'] = m.user_info.full_name;
                    m['_birthday'] = m.user_info.birthday;
                    m['_studentCode'] = m.user_info.student_code;
                    return m;
                }): [];
                this.isLoading = false;

            },
            error:()=>{
                this.isLoading = false;
                this.notifi.toastError('load dữ liệu không thành công');
            }
        })
    }






}
