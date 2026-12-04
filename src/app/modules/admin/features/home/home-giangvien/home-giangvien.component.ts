import {Component, OnInit} from '@angular/core';
import {ClassesService} from "@shared/services/classes.service";
import {AuthService} from "@core/services/auth.service";
import {NotificationService} from "@core/services/notification.service";
import {HttpParamsHeplerService} from "@core/services/http-params-hepler.service";
import {HelperService} from "@core/services/helper.service";
import {FormBuilder} from "@angular/forms";
import {RoleService} from "@core/services/role.service";
import {ClassStudentService} from "@shared/services/class-student.service";
import {OvicQueryCondition} from "@core/models/dto";
import {forkJoin, mergeMap, Observable, of, switchMap} from "rxjs";
import {Classes} from "@shared/models/classes";
import {ConditionOption} from "@shared/models/condition-option";
import {ROLES, ROUTERS} from "@shared/utils/syscat";
import {Router} from "@angular/router";
import {ElngUserProfile} from "@shared/models/elng-user-profile";
import {ClassStudent} from "@shared/models/class-student";
import {ClassStudentDiemdanhService} from "@shared/services/class-student-diemdanh.service";
import {ClassStudentDiemdanh} from "@shared/models/class-student-diemdanh";
import {OvicDateTimeService} from "@shared/services/ovic-date-time.service";
import {ClassPlansService} from "@shared/services/class-plans.service";
import {ClassPlanActivityStudentTestsService} from "@shared/services/class-plan-activity-student-tests.service";
import {OvicDropdownComponent} from "@shared/components/ovic-dropdown/ovic-dropdown.component";
import {NgClass, NgForOf, NgIf, NgSwitch, NgSwitchCase} from "@angular/common";
import {
    HomeGiangVienMonComponent
} from "@modules/admin/features/home/home-giangvien/home-giang-vien-mon/home-giang-vien-mon.component";
import {
    HomeGiangVienLopComponent
} from "@modules/admin/features/home/home-giangvien/home-giang-vien-lop/home-giang-vien-lop.component";
import {
    HomeGiangVienSinhvienComponent
} from "@modules/admin/features/home/home-giangvien/home-giang-vien-sinhvien/home-giang-vien-sinhvien.component";
import {
    HomeGiangVienSinhvienVangComponent
} from "@modules/admin/features/home/home-giangvien/home-giang-vien-sinhvien-vang/home-giang-vien-sinhvien-vang.component";
import {
    HomeGiangVienSinhvienChamtiendoComponent
} from "@modules/admin/features/home/home-giangvien/home-giang-vien-sinhvien-chamtiendo/home-giang-vien-sinhvien-chamtiendo.component";
import {
    HomeGiangVienNghiquasobuoiComponent
} from "@modules/admin/features/home/home-giangvien/home-giang-vien-nghiquasobuoi/home-giang-vien-nghiquasobuoi.component";
import {ElnKhoaHocService} from "@shared/services/elearning-khoa-hoc.service";
import {APP_CONFIGS, key_server} from "@env";
import {Configs} from "@shared/models/configs";
import {
    HomeGiangvienSotiethocComponent
} from "@modules/admin/features/home/home-giangvien/home-giangvien-sotiethoc/home-giangvien-sotiethoc.component";
import {ArticlePosts, ArticlePostsService} from "@shared/services/article-posts.service";
import {SummaryService} from "@shared/services/summary.service";

@Component({
    selector: 'app-home-giangvien',
    templateUrl: './home-giangvien.component.html',
    styleUrls: ['./home-giangvien.component.css'],
    standalone: true,
    imports: [
        OvicDropdownComponent,
        NgSwitch,
        NgClass,
        NgSwitchCase,
        HomeGiangVienMonComponent,
        HomeGiangVienLopComponent,
        HomeGiangVienSinhvienComponent,
        HomeGiangVienSinhvienVangComponent,
        HomeGiangVienSinhvienChamtiendoComponent,
        HomeGiangVienNghiquasobuoiComponent,
        HomeGiangvienSotiethocComponent,
        NgIf,
        NgForOf
    ]
})
export class HomeGiangvienComponent implements OnInit {

    table_type: string = 'loading'; //:'monphutrach' |'lophocphan' | 'sinhvien'| 'sinhvienvang' |'sinhvienchamtiendo'| 'nghiquasobuoi' | 'loadding' //tổng số tiết
    userId: number = 0;
    donviId: number = 0;
    isManager: boolean = false;
    isLanhDaoKhoa: boolean = false;

    listHocky = [];
    listNamhoc = [];
    listClass: []
    pageIndex: number = 1;
    objectFilter = {};
    routerAdmin: boolean = false;

    routerDaotao: boolean = false;

    routerGiangvien: boolean = false;

    routerLanhdaokhoa: boolean = false;

    routerLanhdaobomon: boolean = false;
    canAdd: boolean = false;

    canUpdate: boolean = false;

    canDelete: boolean = false;

    isUpdated: boolean = false;

    objectRoles = {};

    user_profile: ElngUserProfile;


    dateTimeCurrent: Date;

    config_date: number = 7;
    config_leave: number = 0;
    label_parent_kehoach: string = 'Bài';
    config: Configs[];

    listArticlePosts: ArticlePosts[] = [];
    //----------------- total number of filter ------------------
    countClass: number = 0;
    countCourse: number = 0;
    countStudent: number = 0;
    countdiemdanhnghi: number = 0;
    countChamtiendo: number = 0;
    countNghiquasobuoi: number = 0;
    countTongsotiet: number = 0;

    key_Server = key_server;

    constructor(
        private helperService: HelperService,
        public formBuilder: FormBuilder,
        private auth: AuthService,
        private classesService: ClassesService,
        private classStudentService: ClassStudentService,
        private noitifi: NotificationService,
        private httpHelper: HttpParamsHeplerService,
        private roleService: RoleService,
        private router: Router,
        private classStudentDiemdanhService: ClassStudentDiemdanhService,
        private ovicDateTimeService: OvicDateTimeService,
        private classPlansService: ClassPlansService,
        private classPlanActivityStudentTestsService: ClassPlanActivityStudentTestsService,
        private elnKhoaHocService: ElnKhoaHocService,
        private baivietServices: ArticlePostsService,
        private summaryService: SummaryService
    ) {
        const url = this.router.url.substring(7).split('?')[0];

        this.routerAdmin = this.auth.hasRouter(ROUTERS.admin);

        this.routerDaotao = this.auth.hasRouter(ROUTERS.daotao);

        this.routerLanhdaokhoa = this.auth.hasRouter(ROUTERS.lanhdao_khoa);

        this.routerGiangvien = this.auth.hasRouter(ROUTERS.giangvien);

        this.routerLanhdaobomon = this.auth.hasRouter(ROUTERS.lanhdao_bomon);

        this.canAdd = this.auth.userCanAdd(url);

        this.canDelete = this.auth.userCanDelete(url);

        this.canUpdate = this.auth.userCanEdit(url);

        this.userId = this.auth.user.id;

        this.donviId = this.auth.user.donvi_id;

        try {
            const config = JSON.parse(localStorage.getItem('--app_configs-' + APP_CONFIGS.realm) ?? '[]');
            this.config = Array.isArray(config) ? config : [];
        } catch {
            this.config = [];
        }
    }


    ngOnInit(): void {
        this.initData()
    }

    async initData() {
        this.listClass = [];
        this.pageIndex = 0;
        this.noitifi.isProcessing(true);
        const t = await this.getRolesPromise();
        const condition_group_namhoc = this.httpHelper.paramsConditionBuilder([
            {conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and'},
        ]).set('order', 'DESC').set('orderby', 'namhoc').set('groupby', 'namhoc').set('limit', -1);

        const condition_group_hocky = this.httpHelper.paramsConditionBuilder([
            {conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and'},
        ]).set('order', 'DESC').set('orderby', 'hocky').set('groupby', 'hocky').set('limit', -1);
        const condition_baiviet: ConditionOption = {
            condition: [
                {conditionName: 'status', condition: OvicQueryCondition.equal, value: '1'},
                {conditionName: 'type', condition: OvicQueryCondition.equal, value: '1'},
            ],
            set: [
                {label: 'limit', value: '-1'},
            ],
            page: '1'
        }

        forkJoin([
            this.classesService.getClassesByCols(condition_group_namhoc),
            this.classesService.getClassesByCols(condition_group_hocky),
            this.ovicDateTimeService.getCurrentDateTime(),
            this.baivietServices.getDataByPageNew(condition_baiviet)
        ]).subscribe({
            next: ([_resNamhoc, _resHocky, datetimeService, baiviet]) => {
                this.listArticlePosts = baiviet.data.length > 0 ? baiviet.data.map(m => {
                    m['__created_at'] = this.formatSQLDate(new Date(m['created_at']));
                    return m;
                }) : [];
                this.dateTimeCurrent = datetimeService;
                this.config_date = this.config.find(f => f.config_key === 'NUMOF_EXTDATE_FORTEST') ? this.config.find(f => f.config_key === 'NUMOF_EXTDATE_FORTEST').value : 7;
                this.config_leave = this.config.find(f => f.config_key === 'PERCENT_OF_LEAVE_ALLOWED') ? this.config.find(f => f.config_key === 'PERCENT_OF_LEAVE_ALLOWED').value : 20;
                const tmpNamHoc = [];

                const tmpHocky = [];

                _resNamhoc.forEach((f) => {
                    if (f['namhoc']) {
                        tmpNamHoc.push({
                            value: f['namhoc'],
                            label: 'Năm học '.concat(f['namhoc']),
                        });
                    }
                });

                _resHocky.forEach((f) => {
                    if (f['hocky']) {
                        tmpHocky.push({
                            value: f['hocky'],
                            label: 'HK '.concat(f['hocky']),
                        });
                    }
                });

                this.listNamhoc = tmpNamHoc;

                this.listHocky = tmpHocky;


                if (this.listNamhoc && this.listNamhoc[0] && this.listNamhoc[0]['value']) {
                    const condition_group_hocky_end = this.httpHelper.paramsConditionBuilder([
                        {conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1'},
                        {
                            conditionName: 'namhoc',
                            condition: OvicQueryCondition.equal,
                            value: this.listNamhoc[0]['value'],
                            orWhere: 'and'
                        },
                    ]).set('order', 'DESC').set('orderby', 'hocky').set('groupby', 'hocky');

                    this.classesService.getClassesByCols(condition_group_hocky_end).subscribe({
                        next: (_res) => {

                            const hocky_first = this.listHocky && this.listHocky[0] && this.listHocky[0]['value'] ? this.listHocky[0]['value'] : null;

                            this.objectFilter['namhoc'] = this.listNamhoc && this.listNamhoc[0] && this.listNamhoc[0]['value'] ? this.listNamhoc[0]['value'] : null;

                            this.objectFilter['hocky'] = _res.length && _res[0] && _res[0]['hocky'] ? _res[0]['hocky'] : hocky_first;

                            // this.loadPageClass(1);
                            this.loadPageV2()
                        },
                        error: () => {
                            this.noitifi.toastError('Lỗi kết nối');
                            this.noitifi.isProcessing(false);
                        }
                    });
                } else {
                    this.noitifi.isProcessing(false);
                }
            },
            error: () => {
                this.noitifi.toastError('Lỗi kết nối');
                this.noitifi.isProcessing(false);
            },
        });
    }

    loadPageClass(page: number) {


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
                    {
                        conditionName: 'id',
                        condition: OvicQueryCondition.equal,
                        value: course_ids.join(','),
                        orWhere: 'in'
                    }
                ],
                set: [
                    // {label: 'select', value: 'id'},
                    {label: 'limit', value: '-1'}
                ],
                page: '1',
            };

            return forkJoin(
                [
                    of(m.data),
                    this.elnKhoaHocService.getKhoaHocByPageNew_2(conditionCourse).pipe(switchMap(m => {
                        return of(m.data);
                    })),
                    this.logGetStudentByClasses(m.data, []),
                    this.loopGetClassStudentDiemdanh(m.data, []),
                    this.loopGetChamtiendo(m.data, []),
                ],
            )
        })).subscribe({
            next: ([dataclass, dataCourse, dataStudent, dataDiemDanh, dataChamTiendo]) => {
                this.noitifi.isProcessing(false);
                const countClass = dataclass.length > 0 ? dataclass.length : 0;
                const countCourse = dataCourse.filter(f => f.creator_plan_id == this.userId).length > 0 ? dataCourse.filter(f => f.creator_plan_id == this.userId).length : 0;

                const countStudent = dataStudent.length


                const countdiemdanhnghi = dataDiemDanh.length > 0 ?
                    dataDiemDanh.filter(f => this.helperService.formatSQLDate(new Date(f['created_at'])) ==
                        this.helperService.formatSQLDate(this.dateTimeCurrent)).length : 0;

                const countChamtiendo = this.convenrListChamTiendo(dataChamTiendo, dataStudent).length;
                const countNghiquasobuoi = this.convenrtSinhvienNghiquaSobuoi(dataclass, dataStudent, dataDiemDanh).length;

                const countTongsotiet = dataclass.reduce((total, item) => {
                    const course = Array.from(dataCourse).find(f => f.id === item.course_id)
                    return total + (course ? course.params.sotinchi * 15 : 0);
                }, 0);


                this.countClass = countClass;
                this.countCourse = countCourse;
                this.countStudent = countStudent;
                this.countdiemdanhnghi = countdiemdanhnghi;
                this.countChamtiendo = countChamtiendo;
                this.countNghiquasobuoi = countNghiquasobuoi;
                this.countTongsotiet = countTongsotiet;


            }, error: () => {
                this.noitifi.toastError('Load dữ liệu không thành công');
                this.noitifi.isProcessing(false);
            }
        })

    }


    loadPageV2() {
        this.noitifi.isProcessing(true);
        this.summaryService.getDasboarhGiangvien(this.objectFilter['namhoc'], this.objectFilter['hocky']).subscribe({
            next: (data) => {
                this.noitifi.isProcessing(false);
                this.countClass = data.lop_hoc_phan;
                this.countCourse = data.tong_so_mon;
                this.countStudent = data.tong_so_sv;
                this.countChamtiendo = data.cham_tien_do;
                this.countNghiquasobuoi = data.qua_so_buoi;
                this.countTongsotiet = data.tong_so_tiet;
            },
            error: (data) => {
                this.noitifi.isProcessing(false);
                this.noitifi.toastError('Mất kết nối với máy chủ');
            }
        })
    }

    getRolesPromise(): Promise<any> {
        return new Promise((resolve, reject) => {
            this.objectRoles = {};

            const condition: ConditionOption = {
                condition: [],
                set: [
                    {label: 'limit', value: '-1'},
                    {label: 'include', value: ROLES.giangvien},
                    {label: 'include_by', value: 'name'},
                ],
                page: null,
            };

            this.roleService.getRolesByPageNew(condition).subscribe({
                next: (_role) => {

                    _role.data.forEach((f) => {
                        this.objectRoles[f.name] = f;
                    });

                    resolve(this.objectRoles);
                },
                error: () => {
                    this.noitifi.isProcessing(false);
                    this.noitifi.toastError('Lỗi kết nối, vui lòng thử lại, hoặc liên hệ với kỹ thuật viên nếu thử lại không thành công');
                    resolve(null);
                },
            });
        });
    }

    logGetStudentByClasses(classes: Classes[], data: ClassStudent[]): Observable<ClassStudent[]> {
        const index = classes.findIndex(i => !i['_have']);
        if (index !== -1) {
            return this.logGetOrderByKehoachId(1, 150, classes[index].id, [], 1,).pipe(switchMap(m => {
                classes[index]['_have'] = true;
                data = data.concat(m)
                return this.logGetStudentByClasses(classes, data);
            }))
        } else {
            return of(data);
        }
    }

    logGetOrderByKehoachId(page: number, limit: number, class_id: number, data: ClassStudent[], recordsFiltered: number): Observable<ClassStudent[]> {
        if (data.length < recordsFiltered) {
            const condition: ConditionOption = {
                condition: [
                    {
                        conditionName: 'class_id',
                        condition: OvicQueryCondition.equal,
                        value: class_id.toString(),
                        orWhere: 'and'
                    },

                ],
                set: [
                    {label: 'select', value: 'id,class_id,user_id,user_info,student_id'},

                    {label: 'limit', value: '-1'}
                ],
                page: page.toString(),
            };

            return this.classStudentService.getClassStudentByPageNew(condition).pipe(
                switchMap(m => {

                    return this.logGetOrderByKehoachId(page + 1, limit, class_id, data.concat(m['data']), m['recordsFiltered'])
                })
            )
        } else {
            return of(data);
        }
    }

    loopGetClassStudentDiemdanh(classes: Classes[], data: ClassStudentDiemdanh[]): Observable<ClassStudentDiemdanh[]> {
        const index = classes.findIndex(i => !i['_have']);
        if (index !== -1) {
            return this.loopGetClassStudentDiemdanhByClassId(1, 150, classes[index].id, [], 1).pipe(switchMap(m => {
                classes[index]['_have'] = true;
                data = data.concat(m)
                return this.loopGetClassStudentDiemdanh(classes, data);
            }))
        } else {
            return of(data);
        }
    }

    loopGetClassStudentDiemdanhByClassId(page: number, limit: number, class_id: number, data: ClassStudentDiemdanh[],
                                         recordsFiltered: number): Observable<ClassStudentDiemdanh[]> {
        if (data.length < recordsFiltered) {
            const condition: ConditionOption = {
                condition: [
                    {
                        conditionName: 'class_id',
                        condition: OvicQueryCondition.equal,
                        value: class_id.toString(),
                        orWhere: 'and'
                    },

                ],
                set: [
                    {label: 'select', value: 'id,class_id,student_id,ngay,created_at'},

                    {label: 'limit', value: '-1'}
                ],
                page: page.toString(),
            };

            return this.classStudentDiemdanhService.getClassStudentDiemdanhByPageNew(condition).pipe(
                switchMap(m => {

                    return this.loopGetClassStudentDiemdanhByClassId(page + 1, limit, class_id, data.concat(m['data']), m['recordsFiltered'])
                })
            )
        } else {
            return of(data);
        }

    }

    loopGetChamtiendo(classes: Classes[], data: any[]): Observable<any> {
        const index = classes.findIndex(i => !i['_haveCheckChamTienDO']);
        if (index !== -1) {
            return this.loopGetChamtiendoByClassId(classes[index].id, []).pipe(switchMap(m => {
                classes[index]['_haveCheckChamTienDO'] = true;
                // data = data.concat(m)
                classes[index]['dataChamTiendo'] = m['data']

                data = m['data']
                return this.loopGetChamtiendo(classes, data);
            }))
        } else {
            // return of(classes);
            return of(classes);

        }
    }

    loopGetChamtiendoByClassId(class_id: number, data: any[]): Observable<any> {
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

        return of([]).pipe(mergeMap(() => {
            // return  this.ovicDateTimeService.getCurrentDateTime().pipe(mergeMap(_date_time => {

            // const d_server = new Date(_date_time);
            const d_server = new Date(this.dateTimeCurrent);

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
                        {
                            conditionName: 'type',
                            condition: OvicQueryCondition.equal,
                            value: this.key_Server == 'hvu' ? 'KT_TUAN,KT_DAUGIO' : 'KT_TUAN',
                            orWhere: this.key_Server == 'hvu' ? 'in' : 'and'
                        }
                    ],
                    set: [
                        {label: 'limit', value: '-1'},
                        {label: 'include', value: for_student_test_week.toString()},
                        {label: 'include_by', value: 'week'},
                        {label: 'select', value: 'week, student_id, id, created_by, updated_by'}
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


    convenrListChamTiendo(classes: Classes[], classStudent: ClassStudent[]) {
        if (classes.length > 0) {
            const arrMap = [];
            classes.forEach(e => {
                const list_class_plan = e['dataChamTiendo']
                const tmp = [];
                let i = 0;
                const studentByClass = classStudent.filter(f => f.class_id === e.id)
                studentByClass.forEach(st => {
                    const plans = [];
                    const tracnghiem = [];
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

    convenrtSinhvienNghiquaSobuoi(classes: Classes[], classStudent: ClassStudent[], classStudentDiemdanh: ClassStudentDiemdanh[]) {
        if (classes.length > 0 && classStudent.length > 0) {
            const arrMap = [];
            classes.forEach(e => {
                const sobuoinghi = Math.round(this.config_leave * (parseInt(e.sotinchi) * 3) / 100)
                const studentByClass = classStudent.filter(f => f.class_id === e.id)
                studentByClass.forEach(st => {
                    const diemdanh = classStudentDiemdanh.filter(f => f.class_id === st.class_id && f.student_id === st.student_id);
                    if (diemdanh.length > sobuoinghi) {
                        arrMap.push(st);
                    }
                })
                // arrMap.push(tmp);
            })
            return arrMap
        }
        return [];
    }

    onChangeFilter(event, keyName: string) {
        if (event) {
            this.objectFilter[keyName] = event['value'];
        } else {
            delete this.objectFilter[keyName];
        }
        this.table_type = 'loading';
        // this.loadPageClass(1);
        this.loadPageV2()
    }


    objectParam = {};

    btnSelectTableView(type: string) {
        this.table_type = type;

        this.objectParam = {
            ...
                this.objectFilter,
        };
    }

    formatSQLDate(date: Date): string {
        const y = date.getFullYear().toString(10);
        const m = (date.getMonth() + 1).toString().padStart(2, '0');
        const d = date.getDate().toString().padStart(2, '0');
        //'YYYY-MM-DD' type of sql DATETIME format
        return `${d}/${m}/${y}`;
    }
}
