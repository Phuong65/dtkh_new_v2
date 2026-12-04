import {Component, Input, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ClassesService} from "@shared/services/classes.service";
import {ConditionOption} from "@shared/models/condition-option";
import {OvicQueryCondition} from "@core/models/dto";
import {forkJoin, Observable, of, switchMap} from "rxjs";
import {AuthService} from "@core/services/auth.service";
import {ElnKhoaHocService} from "@shared/services/elearning-khoa-hoc.service";
import {ElnKhoaHoc} from "@shared/models/elng-khoa-hoc";
import {NotificationService} from "@core/services/notification.service";
import {CoursePlanActivitiesService} from "@shared/services/course-plan-activities.service";
import {CourseQuestionsService} from "@shared/services/course-questions.service";
import {map} from "rxjs/operators";
import {CoursePlanActivities} from "@shared/models/course-plan-activities";
import {CourseQuestions} from "@shared/models/course-questions";

@Component({
    selector: 'app-home-giang-vien-mon',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './home-giang-vien-mon.component.html',
    styleUrls: ['./home-giang-vien-mon.component.css']
})
export class HomeGiangVienMonComponent implements OnInit {

    @Input() set objectParam(data: any) {
        this.objectFilter = data;
        this.page= 1;
        this.getData(this.page);
    }

    page:number = 1;
    objectFilter = {};
    userId: number = 0;

    isLoading:boolean = false;

    listData:ElnKhoaHoc[] = [];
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
                {label: 'select', value: 'id,course_id,manager_ids,sotinchi'},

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
                    {conditionName: 'id',  condition: OvicQueryCondition.equal, value: course_ids.join(','), orWhere:'in'},
                    {conditionName: 'creator_plan_id',  condition: OvicQueryCondition.equal, value: this.auth.user.id.toString(), orWhere:'and'}
                ],
                set: [
                    // {label: 'select', value: 'id'},
                    {label: 'limit', value: '-1'}
                ],
                page: '1',
            };

            return this.elnKhoaHocService.getKhoaHocByPageNew_2(conditionCourse).pipe(switchMap(m=>{
                return this.loopGetQuestionAndPlanActivity(m.data);
            }))
        })).subscribe({
            next:(data)=>{
                this.listData = data.length > 0 ? data.map((m,index)=>{
                    m['_index'] = index +1 ;
                    m['_sotinchi'] = m.params['sotinchi'] ;
                    const courseplane: CoursePlanActivities[] = Array.from(m['planActivitis']) ;
                    // const coursePlanActivciWeek0: CoursePlanActivities[] = Array.from(m['planActivitisweek0']) ;
                    const courseQuestions: CourseQuestions[] = Array.from(m['questions']);
                    const courseplaneParent = courseplane.filter(f=>f.parent_id == 0).map(a=>{
                        const child  = courseplane.filter(f=>f.parent_id === a.id && f.type=='ACTIVITY_CDR');
                        a['_child'] = child
                        a['__status']= child.every(item => item.status);
                        return a;
                    })

                    m['_celo_duyet'] = courseplaneParent.filter(f=>f['__status'] == true).length;
                    // m['_celo_file_duyet'] = courseplaneParent.filter(f=>f['__statusFile'] == true).length;
                    m['_celo_total'] = courseplaneParent.length;

                    m['_question_duyet'] = this.getTotalQuestion(courseQuestions,true,(m.av == 1 || m.av == 4))
                    m['_question_total'] =  this.getTotalQuestion(courseQuestions,false,(m.av == 1 || m.av == 4))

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

    private loopGetQuestionAndPlanActivity(data:ElnKhoaHoc[]) : Observable<ElnKhoaHoc[]>{
        const index = data.findIndex(f=>!f['haveGetData'])
        if(index !== -1){

            const item:ElnKhoaHoc  = data[index];
            const conditionClassPlansActivitis: ConditionOption = {
                condition: [

                    // {conditionName: 'type',  condition: OvicQueryCondition.equal,value : 'ACTIVITY_CDR', orWhere:'and'},
                    {conditionName: 'course_id',  condition: OvicQueryCondition.equal,value : item.id.toString(), orWhere:'and'},
                    {conditionName: 'week',  condition: OvicQueryCondition.greaterThan,value : '0', orWhere:'and'},
                    {conditionName: 'week',  condition: OvicQueryCondition.lessThan,value : '100', orWhere:'and'},
                ],
                set: [
                    {label: 'select', value: 'id,course_id,status,parent_id,week,files,slides,type'},
                    {label: 'limit', value: '-1'}
                ],
                page: '1',
            };
            const conditionCourseQuestion: ConditionOption = {
                condition: [
                    {conditionName: 'course_id',  condition: OvicQueryCondition.equal,value : item.id.toString(), orWhere:'and'},
                    {conditionName: 'week',  condition: OvicQueryCondition.greaterThan,value : '0', orWhere:'and'},
                    {conditionName: 'status',  condition: OvicQueryCondition.notEqual,value : '-3', orWhere:'and'},
                ],
                set: [
                    {label: 'select', value: 'id,course_id,status,group_id,week '},
                    {label: 'limit', value: '-1'}
                ],
                page: '1',
            };

            return forkJoin([
                this.coursePlanActivitiesService.getCoursePlanActivitiesByPageNew(conditionClassPlansActivitis).pipe(map(m=>m.data)),
                // this.coursePlanActivitiesService.getCoursePlanActivitiesByPageNew(conditionClassPlansActivitisWeek0).pipe(map(m=>m.data)),
                this.courseQuestionsService.getCourseQuestionsByPageNew(conditionCourseQuestion).pipe(map (m=>m.data)),
            ]).pipe(switchMap(([planAvtictivi,questions])=>{
                data[index]['haveGetData'] = true;
                data[index]['planActivitis'] = planAvtictivi;
                // data[index]['planActivitisweek0'] = planAvtictiviweek0;
                data[index]['questions'] = questions;
                return this.loopGetQuestionAndPlanActivity(data)
            }))
        }else{
            return of(data)
        }
    }


}
