import {Component, Input, OnInit} from '@angular/core';
import {CommonModule} from '@angular/common';
import {ElnKhoaHoc} from "@shared/models/elng-khoa-hoc";
import {ClassesService} from "@shared/services/classes.service";
import {ElnKhoaHocService} from "@shared/services/elearning-khoa-hoc.service";
import {AuthService} from "@core/services/auth.service";
import {NotificationService} from "@core/services/notification.service";
import {ConditionOption} from "@shared/models/condition-option";
import {OvicQueryCondition} from "@core/models/dto";
import {forkJoin, Observable, of, switchMap} from "rxjs";
import {Classes} from "@shared/models/classes";
import {ClassStudentDiemdanh} from "@shared/models/class-student-diemdanh";
import {ClassStudentDiemdanhService} from "@shared/services/class-student-diemdanh.service";
import {ClassStudentService} from "@shared/services/class-student.service";
import {ConfigsService} from "@shared/services/configs.service";
import {OvicDateTimeService} from "@shared/services/ovic-date-time.service";
import {HelperService} from "@core/services/helper.service";
import {data} from "autoprefixer";
import {CalendarService} from "@shared/services/calendar.service";
import {map} from "rxjs/operators";

@Component({
    selector: 'app-home-giang-vien-sinhvien-vang',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './home-giang-vien-sinhvien-vang.component.html',
    styleUrls: ['./home-giang-vien-sinhvien-vang.component.css']
})
export class HomeGiangVienSinhvienVangComponent implements OnInit {

    @Input() set objectParam(data: any) {
        this.objectFilter = data;
        this.page = 1;
        this.getData(this.page);
    }

    page: number = 1;
    recordTotal: number = 1;
    objectFilter = {};
    userId: number = 0;

    isLoading: boolean = false;

    listData: ClassStudentDiemdanh[] = [];

    constructor(
        private classesService: ClassesService,
        private auth: AuthService,
        private notifi: NotificationService,
        private classStudentDiemdanhService: ClassStudentDiemdanhService,
        private classStudentService: ClassStudentService,
        private helperService: HelperService,
        private calendarService: CalendarService,
        private configsService: ConfigsService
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

        const condition_config: ConditionOption = {
            condition: [
                {conditionName: 'config_key', condition: OvicQueryCondition.equal, value: 'PERCENT_OF_LEAVE_ALLOWED'},
            ],

            set: [
                {label: 'limit', value: '1'},
            ],

            page: null
        }


        this.classesService.getClassesByPageNew(condition).pipe(switchMap(m => {

            const condition_clalenda: ConditionOption = {
                condition: [{
                    conditionName: 'class_id',
                    condition: OvicQueryCondition.equal,
                    value: m.data.map(a => a.id).toString(), orWhere: 'in'
                },],
                set: [
                    {label: 'limit', value: '-1'},
                ],

                page: null
            }

            const condition_sutudentDiemdanh: ConditionOption = {
                condition: [{
                    conditionName: 'class_id',
                    condition: OvicQueryCondition.equal,
                    value: m.data.map(a => a.id).toString(), orWhere: 'in'
                },],
                set: [
                    {label: 'limit', value: '-1'},
                ],

                page: null
            }

            const condition_sutudent: ConditionOption = {
                condition: [{
                    conditionName: 'class_id',
                    condition: OvicQueryCondition.equal,
                    value: m.data.map(a => a.id).toString(), orWhere: 'in'
                },],
                set: [
                    {label: 'limit', value: '-1'},
                ],

                page: null
            }


            return forkJoin([
                of(m.data),
                this.calendarService.getCalendarByPageNew(condition_clalenda).pipe(map(m=>m.data)),
                this.classStudentDiemdanhService.getClassStudentDiemdanhByPageNew(condition_sutudentDiemdanh).pipe(map(m=>m.data)),
                this.classStudentService.getClassStudentByPageNew(condition_sutudent).pipe(map(m=>m.data)),
                this.configsService.getConfigsByPageNew(condition_config).pipe(map(m=>m.data))
            ])
        })).subscribe({
            next: ([dataClass, datacalendar,dataDiemdanh,dataStudent,percent]) => {
                console.log(dataClass);
                const arrMap = [];
                dataClass.forEach(cl=>{
                    const studentByClass= Array.from(dataStudent).filter(f=>f.class_id === cl.id);
                    const calendarByClass= Array.from(datacalendar).filter(f=>f.class_id === cl.id);
                    const studentdiemdanhByClass= Array.from(dataDiemdanh).filter(f=>f.class_id === cl.id);

                    const sobuoinghi      = Math.round((percent['value'] ? percent['value'].value: 0) * calendarByClass.length / 100)

                    studentByClass.forEach(st=>{
                        const tong_buoinghi = studentdiemdanhByClass.filter(f=>f.student_id === st.student_id);

                        if (tong_buoinghi.length > sobuoinghi ) {
                            st['sobuoinghi'] = tong_buoinghi.length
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
                    m['_class'] = dataClass.find(f=>f.id == m['class_id']) ? dataClass.find(f=>f.id == m['class_id']).name :'';
                    return m
                }) : [] ;
                this.isLoading = false;

            }, error: () => {
                this.isLoading = false;
                this.notifi.toastError('Load dữ liệu không thành công');

            }
        })
    }

}
