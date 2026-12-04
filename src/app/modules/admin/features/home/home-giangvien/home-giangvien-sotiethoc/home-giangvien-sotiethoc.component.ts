import {Component, Input, OnInit} from '@angular/core';
import { CommonModule } from '@angular/common';
import {ElnKhoaHoc} from "@shared/models/elng-khoa-hoc";
import {ClassesService} from "@shared/services/classes.service";
import {ElnKhoaHocService} from "@shared/services/elearning-khoa-hoc.service";
import {AuthService} from "@core/services/auth.service";
import {NotificationService} from "@core/services/notification.service";
import {CoursePlanActivitiesService} from "@shared/services/course-plan-activities.service";
import {CourseQuestionsService} from "@shared/services/course-questions.service";
import {ConditionOption} from "@shared/models/condition-option";
import {OvicQueryCondition} from "@core/models/dto";
import {forkJoin, Observable, of, switchMap} from "rxjs";
import {CoursePlanActivities} from "@shared/models/course-plan-activities";
import {CourseQuestions} from "@shared/models/course-questions";
import {map} from "rxjs/operators";
import {Classes} from "@shared/models/classes";

@Component({
  selector: 'app-home-giangvien-sotiethoc',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home-giangvien-sotiethoc.component.html',
  styleUrls: ['./home-giangvien-sotiethoc.component.css']
})
export class HomeGiangvienSotiethocComponent implements OnInit {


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
        private notifi: NotificationService,
        private coursePlanActivitiesService: CoursePlanActivitiesService,
        private courseQuestionsService: CourseQuestionsService,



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


        this.classesService.getClassesByPageNew(condition).pipe(switchMap(m => {
            const course_ids = Array.from(new Set(m.data.map(a => a.course_id)));
            const conditionCourse: ConditionOption = {
                condition: [
                    // {conditionName: 'creator_plan_id', condition: OvicQueryCondition.equal, value: this.auth.user.id.toString(), orWhere: 'and'},
                    {conditionName: 'status', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and'},
                    {conditionName: 'id',  condition: OvicQueryCondition.equal, value: course_ids.join(','), orWhere:'in'}
                ],
                set: [
                    // {label: 'select', value: 'id'},
                    {label: 'limit', value: '-1'}
                ],
                page: '1',
            };


            return forkJoin([of(m.data),this.elnKhoaHocService.getKhoaHocByPageNew_2(conditionCourse)])
        })).subscribe({
            next:([dataClass,{data,recordsFiltered}])=>{
                this.listData = dataClass.length > 0 ? dataClass.map((m,index)=>{
                    const course = data.find(f=>f.id === m.course_id)
                    m['_index'] = index + 1;
                    m['_sotinchi'] = course ? course.params.sotinchi : '-';
                    m['_totalTiet'] = course ? course.params.sotinchi *15 : '-';
                    m['_sotinchiLithuyet'] = course ? (course.params.sotinchi - course.params.sotinchi_th  )  : '-';
                    m['_totalTietLithuyet'] = course ? (course.params.sotinchi - course.params.sotinchi_th  ) *15 : '-';
                    m['_sotinchiThucthanh'] = course ? course.params.sotinchi_th : '-';
                    m['_totalTietThucthanh'] = course ? course.params.sotinchi_th *15 : '-';
                    return m;
                }) : [] ;
                this.isLoading =false;

            },error:()=>{
                this.isLoading =false;
                this.notifi.toastError('Load dữ liệu không thành công');

            }
        })
    }

    getTotalQuestion(arr:CourseQuestions[] ,isAccept:boolean,isAv:boolean){
        if(!isAv){
            return arr.length> 0 ? (isAccept ? arr.filter(f=> f.status == 1 && f.group_id == 0) : arr.filter(f=> f.group_id == 0)).length  : 0;
        }else{

            let index = 0
            if(isAccept){
                Array.from(arr.filter(f=>f.group_id == 0 && f.status==1)).forEach(m=>{
                    m['__child'] = arr.filter(f=>f.group_id === m.id);
                    index = index + arr.filter(f=>f.group_id === m.id).length;
                })
            }else{
                Array.from(arr.filter(f=>f.group_id == 0)).forEach(m=>{
                    m['__child'] = arr.filter(f=>f.group_id === m.id);
                    index = index + arr.filter(f=>f.group_id === m.id).length;
                })
            }

            return index;
        }
    }


}
