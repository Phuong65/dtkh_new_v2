import {Component, Input, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {HelperService} from "@core/services/helper.service";
import {FormBuilder} from "@angular/forms";
import {AuthService} from "@core/services/auth.service";
import {ClassesService} from "@shared/services/classes.service";
import {UserService} from "@core/services/user.service";
import {ClassStudentService} from "@shared/services/class-student.service";
import {NotificationService} from "@core/services/notification.service";
import {HttpParamsHeplerService} from "@core/services/http-params-hepler.service";
import {DonViService} from "@shared/services/don-vi.service";
import {RoleService} from "@core/services/role.service";
import {CoursesService} from "@shared/services/courses.service";
import {Router} from "@angular/router";
import {ClassStudentDiemdanhService} from "@shared/services/class-student-diemdanh.service";
import {OvicDateTimeService} from "@shared/services/ovic-date-time.service";
import {ConfigsService} from "@shared/services/configs.service";
import {ClassPlansService} from "@shared/services/class-plans.service";
import {ClassPlanActivityStudentTestsService} from "@shared/services/class-plan-activity-student-tests.service";
import {ElnKhoaHocService} from "@shared/services/elearning-khoa-hoc.service";
import {Classes} from "@shared/models/classes";
import {forkJoin, mergeMap, Observable, of, switchMap} from "rxjs";
import {ConditionOption} from "@shared/models/condition-option";
import {OvicQueryCondition} from "@core/models/dto";
import {ClassStudent} from "@shared/models/class-student";
import {key_server} from "@env";
import {ClassPlans} from "@shared/models/class-plans";
import {map} from "rxjs/operators";

@Component({
    selector: 'app-home-giang-vien-sinhvien-chamtiendo',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './home-giang-vien-sinhvien-chamtiendo.component.html',
    styleUrls: ['./home-giang-vien-sinhvien-chamtiendo.component.css']
})
export class HomeGiangVienSinhvienChamtiendoComponent implements OnInit {
    @Input() set objectParam(data: any) {
        this.objectFilter = data;
        this.page = 1;
        this.getData(this.page);
    }

    label_parent_kehoach: string = 'Bài';


    page: number = 1;
    recordTotal: number = 1;
    objectFilter = {};
    userId: number = 0;
    config_date: number = 7;

    isLoading: boolean = false;
    listData : ClassStudent[] = [];

    key_Server= key_server;
    constructor(
        private helperService: HelperService,
        public formBuilder: FormBuilder,
        private auth: AuthService,
        private classesService: ClassesService,
        private classStudentService: ClassStudentService,
        private notifi: NotificationService,
        private ovicDateTimeService: OvicDateTimeService,
        private configsService: ConfigsService,
        private classPlansService: ClassPlansService,
        private classPlanActivityStudentTestsService: ClassPlanActivityStudentTestsService,
    ) {

        this.userId = this.auth.user.id;
    }

    ngOnInit(): void {
    }

    getData(page: number) {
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
            page: page.toString(),
        };

        forkJoin([
            this.ovicDateTimeService.getCurrentDateTime(),
            this.classesService.getClassesByPageNew(condition)
        ]).pipe(switchMap(([dateService, m])=>{
            const d_server = new Date(dateService);

            d_server.setDate(d_server.getDate() - this.config_date);

            const conditionClassStudent: ConditionOption = {
                condition: [
                    {conditionName: 'status', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and'},
                    {
                        conditionName: 'class_id',
                        condition: OvicQueryCondition.equal,
                        value: m.data.map(m => m.id).toString(),
                        orWhere: 'in'
                    }
                ],
                set: [
                    {label: 'select', value: 'id,class_id,student_id,user_info,namhoc,hocky'},

                    {label: 'limit', value: '-1'}
                ],
                page: '1',
            };
            const condition_plan: ConditionOption = {
                condition: [
                    {
                        conditionName: 'class_id',
                        condition: OvicQueryCondition.equal,
                        value: m.data.map(m => m.id).toString(),
                        orWhere:'in'
                    },
                    {
                        conditionName: 'teaching_day',
                        condition: OvicQueryCondition.lessThan,
                        value: this.helperService.stringToDateSql(d_server.toString()),
                        orWhere: 'and'
                    },
                    {
                        conditionName: 'week',
                        condition: OvicQueryCondition.notEqual,
                        value: '1000',
                        orWhere: 'and'
                    },
                    {
                        conditionName: 'week',
                        condition: OvicQueryCondition.notEqual,
                        value: '0',
                        orWhere: 'and'
                    },
                ],

                set: [
                    {label: 'limit', value: '-1'}
                ],

                page: null
            }


            const condition_student_tests: ConditionOption = {
                condition: [
                    {
                        conditionName: 'class_id',
                        condition: OvicQueryCondition.equal,
                        value:m.data.map(m => m.id).toString(),
                        orWhere:"in",
                    },
                    {
                        conditionName: 'passed',
                        condition: OvicQueryCondition.equal,
                        value: '1',
                        orWhere: 'and'
                    },
                    {conditionName: 'type',
                        condition: OvicQueryCondition.equal,
                        value:this.key_Server =='hvu' ? 'KT_TUAN,KT_DAUGIO': 'KT_TUAN',
                        orWhere:this.key_Server =='hvu'? 'in': 'and'
                    }
                ],
                set: [
                    {label: 'limit', value: '-1'},
                    // {label: 'include_by', value: 'week'},
                    // {label: 'select', value: 'week, student_id, id, created_by, updated_by'}
                ],
                page: null
            }

            return forkJoin([
                of(m.data),
                this.classStudentService.getClassStudentByPageNew(conditionClassStudent).pipe(map(m=>m.data)),
                this.classPlansService.getClassPlansByPageNew(condition_plan).pipe(map(m=>m.data)),
                this.classPlanActivityStudentTestsService.getClassPlanActivityStudentTestsByPageNew(condition_student_tests).pipe(map(m=>m.data)),
            ])
        })).subscribe({
            next:([classes, classStudent,classPlane,classStudentTest])=>{
                console.log(classes)
                console.log(classStudent)
                console.log(classPlane)
                console.log(classStudentTest)
                this.isLoading = false;
                const arrMap = [];
                classes.forEach(cl=>{
                    const studentByClass= Array.from(classStudent).filter(f=>f.class_id === cl.id);
                    const planByClass= Array.from(classPlane).filter(f=>f.class_id === cl.id);
                    const studentTestByClass= Array.from(classStudentTest).filter(f=>f.class_id === cl.id);

                    studentByClass.forEach(st=>{

                        const weekNotDat = [];
                        planByClass.forEach(plan=>{
                            const tong_khongdat = studentTestByClass.filter(f => f.week === plan.week && f.student_id === st.student_id);

                            if (tong_khongdat.length == 0 ) {
                                weekNotDat.push(plan);
                            }
                        })
                        st['weekUse'] =weekNotDat.length> 0 ?  weekNotDat.map(a=>a.week).toString() :'';
                        if(st['weekUse']){
                            arrMap.push(st);
                        }
                    })
                })

                this.listData = [...arrMap].length > 0  ? [...arrMap].map((m,index)=>{
                    m['_index'] == index+1;


                    m['bai'] = m['weekUse']

                    m['_name'] = m.user_info['name'];
                    m['_full_name'] = m.user_info['full_name'];
                    m['_first_name'] = m.user_info['full_name'] ? m.user_info['full_name'].split(' ').splice(0, m.user_info['full_name'].split(' ').length - 1).join(' ') : '-';
                    m['_birthday'] = m.user_info['birthday'] ? m.user_info['birthday'] : 'Không có';
                    m['_email'] = m.user_info['email'];
                    m['_student_code'] = m.user_info['student_code'];

                    m['_class'] = classes.find(f=>f.id == m['class_id']) ? classes.find(f=>f.id == m['class_id']).name :'';


                    return m
                }) : [] ;

                console.log(arrMap);



            },error:()=>{
                        this.isLoading = false;

                this.notifi.toastError('Mất kết nối với máy chủ ');
            }
        })






        //     return forkJoin([
        //         of(m.data),
        //         this.configsService.getConfigsByPageNew(condition_config_leave).pipe(switchMap(configTime => {
        //             this.config_date = configTime.data.length > 0 ? configTime.data[0].value : 7;
        //             return of(configTime)
        //         })),
        //         this.loopGetChamtiendo(m.data, []),
        //         this.classStudentService.getClassStudentByPageNew(conditionClassStudent)
        //     ])
        // })).subscribe({
        //     next: ([dataClass, config_date_curent, dataMap, {data, recordsFiltered}]) => {
        //         console.log(dataMap);
        //         console.log(data);
        //         const datview = this.convenrListChamTiendo(dataMap, data);
        //         this.listData = datview.length >0 ? datview.map((m,index)=>{
        //             m['_index'] = index+1;
        //             return m;
        //         }): [];
        //
        //         this.isLoading = false;
        //
        //     }, error: () => {
        //         this.isLoading = false;
        //         this.notifi.toastError('Load dữ liệu không thành công');
        //
        //     }
        // })
    }

    // replaceListView()


    loopGetChamtiendo(classes: Classes[], data: any[]): Observable<any> {
        const index = classes.findIndex(i => !i['_haveCheckChamTienDO']);
        if (index !== -1) {
            return this.loopGetChamtiendoByClassId(classes[index].id).pipe(switchMap(m => {
                classes[index]['_haveCheckChamTienDO'] = true;
                // data = data.concat(m)
                classes[index]['dataChamTiendo'] = m.data
                data = m.data
                return this.loopGetChamtiendo(classes, data);
            }))
        } else {
            return of(classes);
            // return of(data);

        }
    }

    loopGetChamtiendoByClassId(class_id: number ): Observable<{  data: ClassPlans[], recordsFiltered: number }> {
        const condition_plan_activity: ConditionOption = {
            condition: [
                {
                    conditionName: 'class_id',
                    condition: OvicQueryCondition.equal,
                    value: class_id.toString(),
                },
            ],

            set: [
                {label: 'limit', value: '-1'}
            ],

            page: null
        }

        return this.ovicDateTimeService.getCurrentDateTime().pipe(mergeMap(_date_time => {

            const d_server = new Date(_date_time);

            d_server.setDate(d_server.getDate() - this.config_date);

            condition_plan_activity.condition.push(
                {
                    conditionName: 'teaching_day',
                    condition: OvicQueryCondition.lessThan,
                    value: this.helperService.stringToDateSql(d_server.toString()),
                    orWhere: 'and'
                },
                {
                    conditionName: 'week',
                    condition: OvicQueryCondition.notEqual,
                    value: '1000',
                    orWhere: 'and'
                },
                {
                    conditionName: 'week',
                    condition: OvicQueryCondition.notEqual,
                    value: '0',
                    orWhere: 'and'
                },
            )

            return forkJoin([
                this.classPlansService.getClassPlansByPageNew(condition_plan_activity),

            ]).pipe(mergeMap(([_class_plan]) => {


                const for_student_test_week = [];

                _class_plan.data.forEach(f => {
                    for_student_test_week.push(f.week);
                })

                const condition_student_test: ConditionOption = {
                    condition: [
                        {
                            conditionName: 'class_id',
                            condition: OvicQueryCondition.equal,
                            value: class_id.toString(),
                        },
                        {
                            conditionName: 'passed',
                            condition: OvicQueryCondition.equal,
                            value: '1',
                            orWhere: 'and'
                        },
                        {conditionName: 'type', condition: OvicQueryCondition.equal, value:this.key_Server =='hvu' ? 'KT_TUAN,KT_DAUGIO': 'KT_TUAN', orWhere:this.key_Server =='hvu'? 'in': 'and'}
                    ],
                    set: [
                        {label: 'limit', value: '-1'},
                        {label: 'include', value: for_student_test_week.toString()},
                        {label: 'include_by', value: 'week'},
                        // {label: 'select', value: 'week, student_id, id, created_by, updated_by'}
                    ],
                    page: null
                }

                return this.classPlanActivityStudentTestsService.getClassPlanActivityStudentTestsByPageNew(condition_student_test).pipe(mergeMap((_student_test) => {
                    _class_plan.data.forEach(f => {
                        f['progress_student_tests'] = _student_test.data.filter(m => m['week'] === f.week);
                    })
                    return of(_class_plan)
                }))
            }))
        }));
        // this.classGroupPlanService.getClassGroupPlanByPageNew(condition_group_plan)
    }


    convenrListChamTiendo(classes: Classes[], classStudent: ClassStudent[]):ClassStudent[] {
        if (classes.length > 0) {
            const arrMap:ClassStudent[] = [];
            classes.forEach(e => {
                const list_class_plan = e['dataChamTiendo']
                const tmp = [];
                let i = 0;
                const studentByClass = Array.from(classStudent).filter(f => f.class_id === e.id)
                studentByClass.forEach(st => {
                    const plans = [];
                    const tracnghiem = [];
                    st['_name'] = st.user_info['name'];
                    st['_full_name'] = st.user_info['full_name'];
                    st['_first_name'] = st.user_info['full_name'] ? st.user_info['full_name'].split(' ').splice(0, st.user_info['full_name'].split(' ').length - 1).join(' ') : '-';
                    st['_birthday'] = st.user_info['birthday'] ? st.user_info['birthday'] : 'Không có';
                    st['_email'] = st.user_info['email'];
                    st['_student_code'] = st.user_info['student_code'];
                    st['_class'] = e.name
                    list_class_plan.forEach(p => {
                        if (p.week !== 0 && p.week !== 1000) {
                            const index_tn = p['progress_student_tests'].findIndex(m => m['student_id'] === st.student_id && m['created_by'] === m['updated_by']);
                            if (index_tn === -1) {
                                plans.push(p.week);
                                tracnghiem.push(p);
                                p['week_label'] = this.label_parent_kehoach.concat(' ', p.week.toString());
                            }
                        }
                    })

                    st['bai'] = plans.join('; ');

                    st['tracnghiem_test'] = tracnghiem;

                    if (plans.length) {
                        i++;
                        st['index_'] = i;
                        tmp.push(st);
                        arrMap.push(st);
                    }
                })
                // arrMap.push(tmp);
            })
            return arrMap
        }
        return [];
    }
}
