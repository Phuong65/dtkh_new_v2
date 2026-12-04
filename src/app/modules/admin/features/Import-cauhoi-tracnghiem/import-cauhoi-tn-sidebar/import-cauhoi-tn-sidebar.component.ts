import { MathRenderService } from './../../../../shared/services/math-render.service';
import { CourseQuestionsService } from '@modules/shared/services/course-questions.service';
import { CoursesService } from '@shared/services/courses.service';
import { NotificationService } from '@core/services/notification.service';
import { APP_CONFIGS } from '@env';
import { FileService } from './../../../../../core/services/file.service';
import { CHUAN_DAU_RA } from '@shared/utils/syscat';
import { Component, OnInit, Input, ElementRef, ViewChild, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SharedModule } from '@modules/shared/shared.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ElnKhoaHoc } from '@modules/shared/models/elng-khoa-hoc';
import { HelperService } from '@core/services/helper.service';
import * as mammoth from 'mammoth';
import * as mammothPlus from 'mammoth-plus';
import { CoursePlanActivities } from '@modules/shared/models/course-plan-activities';
import { CourseQuestions } from '@modules/shared/models/course-questions';
import { LoadMediaOnTextDirective } from '@modules/shared/directives/load-media-on-text.directive';
import { MatMenuModule } from '@angular/material/menu';
import { Observable, mergeMap, of } from 'rxjs';
import { DialogModule } from 'primeng/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { saveAs } from 'file-saver';
import { OvicGroupsRadioV2Component } from '@modules/shared/components/ovic-groups-radio-v2/ovic-groups-radio-v2.component';
import { OvicGroupsCheckboxV2Component } from '@modules/shared/components/ovic-groups-checkbox-v2/ovic-groups-checkbox-v2.component';

export interface IMAGEIMPORT {
    id?: number;
    blob: string;
    file: File;
}

@Component({
    selector: 'app-import-cauhoi-tn-sidebar',
    standalone: true,
    imports: [
        CommonModule,
        SharedModule,
        FormsModule,
        ReactiveFormsModule,
        LoadMediaOnTextDirective,
        MatMenuModule,
        DialogModule,
        MatProgressBarModule,
        OvicGroupsRadioV2Component,
        OvicGroupsCheckboxV2Component
    ],
    templateUrl: './import-cauhoi-tn-sidebar.component.html',
    styleUrls: ['./import-cauhoi-tn-sidebar.component.css']
})

export class ImportCauhoiTnSidebarComponent implements OnInit, OnChanges {

    @Input() courseSelected: ElnKhoaHoc;

    @Input() plan_activity: CoursePlanActivities[];

    @ViewChild('inputImport') inputImport: ElementRef;

    imageArray: IMAGEIMPORT[] = [];

    list_plan: CoursePlanActivities[] = [];

    selectedCourse: ElnKhoaHoc;

    list_question_import: CourseQuestions[] = [];

    chuandaura = CHUAN_DAU_RA;

    plan_child: CoursePlanActivities[] = [];

    progressValue: number = 0;

    displayModal: boolean = false;

    waitting_title: string;


    constructor(
        private helperService: HelperService,
        private fileService: FileService,
        private notificationService: NotificationService,
        private courseQuestionsService: CourseQuestionsService,
        private mathRenderService: MathRenderService
    ) {

    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['courseSelected']) {
            this.selectedCourse = this.courseSelected;
            this.list_plan = this.plan_activity;
            this.plan_child = [];
            this.list_plan.forEach(f => {
                this.plan_child = this.plan_child.concat(f.children);
            })
        }
    }

    ngOnInit(): void {

    }



    changeInputImport(event) {
        if (event.target.files[0]) {
            const file = event.target.files[0];
            if (this.helperService.checkTypeFile(['application/vnd.openxmlformats-officedocument.wordprocessingml.document'], file.type)) {
                const reader = new FileReader();
                reader.readAsArrayBuffer(file);
                reader.onloadend = (event) => {
                    const localUrl = reader.result;
                    if (localUrl instanceof ArrayBuffer) {
                        const currentThis = this;
                        currentThis.imageArray = [];
                        var options = {
                            convertImage: mammothPlus.images.imgElement(function (image) {
                                return image.read("base64").then(async function (imageBuffer) {
                                    const base64 = "data:" + image.contentType + ";base64," + imageBuffer;
                                    const file: File = currentThis.helperService.convertFileFromBase64(base64, '(copy_from_word)', true);
                                    const blob = URL.createObjectURL(file);
                                    currentThis.imageArray.push({ id: null, file: file, blob: blob });
                                    return {
                                        src: blob
                                    };
                                });
                            })
                        };
                        mammothPlus.convertToHtml({ arrayBuffer: localUrl }, options).then(function (result) {
                            console.log(result.value);

                            const rawHtml = result.value.replace(/\#\#[0-9]+\#\#/gi, '').replace(/\<p\>\s*\<\/p\>/gi, '').replace(/alt="(.*?)"/gi, '');

                            const mathml = rawHtml.replace(/\<math\sdisplay\=\"inline\"\>(.*?)\<\/math\>/gi, _res_math => {
                                const svgString = currentThis.mathRenderService.renderMathML(_res_math);

                                const blob = new Blob([svgString], { type: 'image/svg+xml' });

                                const file = new File([blob], 'pasted_from_html.svg', { type: 'image/svg+xml' });

                                const url_blob = URL.createObjectURL(file);

                                currentThis.imageArray.push({ id: null, file: file, blob: url_blob });

                                return '<img src="' + url_blob + '">';
                            })

                            switch (currentThis.courseSelected.av) {
                                case 1:
                                    break;
                                default:
                                    currentThis.monThuong(mathml);
                                    break;
                            }
                        }).catch(function (error) {
                            console.error(error);
                        });
                    }
                }

            }
        }
    }

    onClickInputImport() {
        this.inputImport.nativeElement.value = null;
        this.inputImport.nativeElement.click();
    }

    monThuong(rawHtml) {
        const temp_rawHtml = rawHtml.replace(/<p>\s*\#\#\[(PU|PR)\-B[0-9]+\-C[0-9]+\-[0-9]+\]\s*<\/p>/gi, _res => {
            const result = _res.replace(/\s*|<p>|<\/p>/gi, '');
            return '[#_Q_#]'.concat(result);
        })

        const questionArray = temp_rawHtml.split('[#_Q_#]').filter(m => m && m !== '');

        const course_questions: CourseQuestions[] = [];

        questionArray.forEach(f => {
            const _question: CourseQuestions = {
                week: null,
                group_id: 0,
                course_id: this.selectedCourse.id,
                reference: 'course_plan_activities',
                reference_id: 0,
                answer_correct: null,
                question_direction: null,
                question_type: null,
                cdr: 0,
                answer_option: null,
                config: { "cols": 2, "invertedAnswer": false },
                private: 0,
            }

            const get_first_key = f.replace(/\#\#\[(PU|PR)\-B[0-9]+\-C[0-9]+\-[0-9]+\]/gi, _res => {
                _question.private = _res.indexOf('PU') !== -1 ? 0 : 1;

                const _array_res = _res.split("-").filter(m => m && m !== '');

                _question.week = parseFloat(_array_res[1].replace(/\D/gi, ''));

                const index_week = this.list_plan.findIndex(m => m.week === _question.week);

                if (index_week !== -1 && this.list_plan[index_week].children.length) {
                    if (_question.week !== 100) {
                        if (this.list_plan[index_week].children[parseFloat(_array_res[2].replace(/\D/gi, '')) - 1])
                            _question.reference_id = this.list_plan[index_week].children[parseFloat(_array_res[2].replace(/\D/gi, '')) - 1].id
                    } else {
                        _question.reference_id = this.list_plan[index_week].children[0].id
                    }
                }

                _question.cdr = parseFloat(_array_res[3].replace(/\D/gi, ''));

                return '';
            })

            const child_question = get_first_key.replace(/\>[a-z]\)\s/gi, '>[#_C_#]').split('[#_C_#]');

            if (child_question.length > 1) {

            } else {
                const _ans_key_set = get_first_key.replace(/\>[A-Z]\.\s/gi, '>[#_A_#]').split('[#_A_#]');

                _question.question_direction = _ans_key_set.splice(0, 1)[0].replace(/[0-9]+\.\s/, '');

                const correct_ans = [];

                const answer_option = [];

                _ans_key_set.forEach((ans, key) => {
                    const index_ans = ans.indexOf('##');
                    if (index_ans !== -1) {
                        correct_ans.push(key + 1);
                        ans = ans.replace('##', '');
                    }
                    answer_option.push({ id: (key + 1).toString(), value: ans.replace(/<p>|<\/p>/gi, '').trim() });
                })

                if (correct_ans.length > 1) {
                    _question.question_type = 'checkbox';
                } else if (correct_ans.length === 1) {
                    _question.question_type = 'radio';
                }

                _question.answer_option = answer_option;

                _question.answer_correct = "|" + correct_ans.join(",").concat("|");

                course_questions.push(_question);
            }
        })

        this.list_question_import = course_questions;
    }

    childQuestion() {

    }

    changePrivate(parent: CourseQuestions) {
        parent.private = parent.private === 1 ? 0 : 1;
    }

    saveQuestion() {

        const request_file: Observable<any>[] = [];

        this.imageArray.forEach(f => {
            request_file.push(this.fileService.uploadFileAws(f.file, 'image_question').pipe(mergeMap(_img => {
                f.id = _img.id;
                return of(null)
            })))
        })

        this.displayModal = true;

        this.progressValue = 0;

        if (request_file.length) {
            this.waitting_title = "Đang đồng bộ dữ liệu, vui lòng chờ (1/2)";
            this.loopAddForm(request_file, 0).subscribe({
                next: () => {
                    const request_question: Observable<any>[] = [];
                    this.list_question_import.forEach(f => {
                        if (f.reference_id && f.reference_id !== 0) {
                            f.private = f.week === 100 ? 1 : f.private;
                            const tmp_direction = f.question_direction.replace(/src="(.*?)"/gi, _res => {
                                const blob = _res.replace(/src="|"/gi, "");
                                const index_blob = this.imageArray.findIndex(m => m.blob === blob);
                                if (index_blob !== -1) {
                                    return 'src="' + this.imageArray[index_blob].id + '" alt="' + this.imageArray[index_blob].id + '|' + APP_CONFIGS.file_server + '" data-org="' + APP_CONFIGS.file_server + '"'
                                }
                                return _res;
                            })

                            f.question_direction = tmp_direction;

                            if (Array.isArray(f.answer_option)) {
                                f.answer_option.forEach(ans => {
                                    const tmp_ans = ans.value.replace(/src="(.*?)"/gi, _res => {
                                        const blob = _res.replace(/src="|"/gi, "");
                                        const index_blob = this.imageArray.findIndex(m => m.blob === blob);
                                        if (index_blob !== -1) {
                                            return 'src="' + this.imageArray[index_blob].id + '" alt="' + this.imageArray[index_blob].id + '|' + APP_CONFIGS.file_server + '" data-org="' + APP_CONFIGS.file_server + '"'
                                        }
                                        return _res;
                                    })
                                    ans.value = tmp_ans;
                                })
                            }
                            request_question.push(this.courseQuestionsService.addCourseQuestions(f))
                        }
                    })

                    this.progressValue = 0;

                    this.waitting_title = "Đang đồng bộ dữ liệu, vui lòng chờ (2/2)";

                    if (request_question.length) {
                        this.loopAddForm(request_question, 0).subscribe({
                            next: () => {
                                this.notificationService.toastSuccess("Import thành công");
                                this.displayModal = false;
                                this.list_question_import = null;
                            },
                            error: () => {
                                this.notificationService.toastError("Import thất bại, vui lòng thử lại");
                            }
                        })
                    } else {
                        this.displayModal = false;
                    }
                },
                error: () => {
                    this.notificationService.toastError("Import thất bại, vui lòng thử lại");
                }
            })
        } else {

            this.waitting_title = "Đang đồng bộ dữ liệu, vui lòng chờ";

            const request_question: Observable<any>[] = [];

            this.list_question_import.forEach(f => {
                if (f.reference_id && f.reference_id !== 0) {
                    f.private = f.week === 100 ? 1 : f.private;
                    request_question.push(this.courseQuestionsService.addCourseQuestions(f))
                }
            })

            this.loopAddForm(request_question, 0).subscribe({
                next: () => {
                    this.notificationService.toastSuccess("Import thành công");
                    this.displayModal = false;
                    this.list_question_import = null;
                },
                error: () => {
                    this.notificationService.toastError("Import thất bại, vui lòng thử lại");
                }
            })
        }

    }

    loopAddForm(request: Observable<any>[], key: number): Observable<any> {
        return request[key].pipe(mergeMap(a => {
            this.progressValue = (key + 1) / request.length * 100;
            if (request[key + 1]) {
                return this.loopAddForm(request, key + 1);
            } else {
                return of(null);
            }
        }))
    }

    changeRadio(event, parent: CourseQuestions) {
        parent.answer_correct = '|'.concat(event, '|');
    }

    changeCheckBox(event, parent: CourseQuestions) {
        parent.answer_correct = '|'.concat(event.join(","), '|');
    }

    downLoadExfile() {
        this.fileService.getFileContent('..\\assets\\files\\mau_file_import_hvu\\Mau_03-03_Import_cau_hoi_trac_nghiem.docx').subscribe(res => {
            saveAs(res, 'Mau_03-03_Import_cau_hoi_trac_nghiem.docx');
        });
    }
}
