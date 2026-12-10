import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
    HomeGiangvienSotiethocComponent
} from "@modules/admin/features/home/home-giangvien/home-giangvien-sotiethoc/home-giangvien-sotiethoc.component";
import {SharedModule} from "@shared/shared.module";
import {Configs} from "@shared/models/configs";
import {ArticlePosts, ArticlePostsService} from "@shared/services/article-posts.service";
import {APP_CONFIGS,} from "@env";
import {FormBuilder} from "@angular/forms";
import {ClassesService} from "@shared/services/classes.service";
import {NotificationService} from "@core/services/notification.service";
import {HttpParamsHeplerService} from "@core/services/http-params-hepler.service";
import {OvicDateTimeService} from "@shared/services/ovic-date-time.service";
import {SummaryDasboadGVCN, SummaryService} from "@shared/services/summary.service";
import {OvicQueryCondition} from "@core/models/dto";
import {ConditionOption} from "@shared/models/condition-option";
import {forkJoin} from "rxjs";
import {HCnMonComponent} from "@modules/admin/features/home/home-chunhiem/h-cn-mon/h-cn-mon.component";
import {
    HCnLopquanlyComponent
} from "@modules/admin/features/home/home-chunhiem/h-cn-lopquanly/h-cn-lopquanly.component";
import {HCnSinhvienComponent} from "@modules/admin/features/home/home-chunhiem/h-cn-sinhvien/h-cn-sinhvien.component";
import {
    HCnChamtiendoComponent
} from "@modules/admin/features/home/home-chunhiem/h-cn-chamtiendo/h-cn-chamtiendo.component";
import {HCnNghiComponent} from "@modules/admin/features/home/home-chunhiem/h-cn-nghi/h-cn-nghi.component";

@Component({
  selector: 'app-home-chunhiem',
  standalone: true,
    imports: [CommonModule, HomeGiangvienSotiethocComponent, SharedModule, HCnMonComponent, HCnLopquanlyComponent, HCnSinhvienComponent, HCnChamtiendoComponent, HCnNghiComponent],
  templateUrl: './home-chunhiem.component.html',
  styleUrls: ['./home-chunhiem.component.css']
})
export class HomeChunhiemComponent implements OnInit {


    table_type: string = 'loading'; //:'monphutrach' |'lophocphan' | 'sinhvien'| 'sinhvienvang' |'sinhvienchamtiendo'| 'nghiquasobuoi' | 'loadding' //tổng số tiết
    listHocky = [];
    listNamhoc = [];
    listClass: []
    objectFilter = {};

    dateTimeCurrent: Date;
    config_date: number = 7;
    config_leave: number = 0;
    label_parent_kehoach: string = 'Bài';
    config: Configs[];
    listArticlePosts: ArticlePosts[] = [];
    //----------------- total number of filter ------------------
    countCourse: number = 0;// môn quản lý
    countManagements: number = 0;// lớp quản lý
    countStudents: number = 0;// tổng số sinh viên tính trùng
    countChamtiendo: number = 0; // danh sách sinh viên chậm tiến độ
    countNghiquasobuoi: number = 0;// danh sách nghỉ quá số buổi
    constructor(
        public formBuilder: FormBuilder,
        private classesService: ClassesService,
        private noitifi: NotificationService,
        private httpHelper: HttpParamsHeplerService,
        private ovicDateTimeService: OvicDateTimeService,
        private baivietServices: ArticlePostsService,
        private summaryService: SummaryService
    ) {
        this.config = JSON.parse(localStorage.getItem('--app_configs-' + APP_CONFIGS.realm));
    }


    ngOnInit(): void {
        this.initData()
    }

    async initData() {
        this.listClass = [];

        this.noitifi.isProcessing(true);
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


    objectDataSumaryCn:SummaryDasboadGVCN;

    loadPageV2() {
        this.noitifi.isProcessing(true);
        this.summaryService.getDasboarhGvcn(this.objectFilter['namhoc'], this.objectFilter['hocky']).subscribe({
            next: (data) => {
                this.objectDataSumaryCn= data;
                this.countCourse = data['courses'];
                this.countManagements = data ? data['management_gvcn'].length : 0;
                this.countStudents = data ? data['students'].length : 0;
                this.countChamtiendo =data ?  Array.from(new Set(data['khongdat'].map(m=>m.student_id))).length : 0;
                this.countNghiquasobuoi =data ? Array.from(new Set(data['buoinghi'].map(m=>m.student_id))).length : 0;
                this.noitifi.isProcessing(false);
            },
            error: () => {
                this.noitifi.isProcessing(false);
                this.noitifi.toastError('Mất kết nối với máy chủ');
            }
        })
    }

    onChangeFilter(event, keyName: string) {
        if (event) {
            this.objectFilter[keyName] = event['value'];
        } else {
            delete this.objectFilter[keyName];
        }
        this.table_type = 'loading';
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
