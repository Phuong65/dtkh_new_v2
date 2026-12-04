import { Component, OnInit } from '@angular/core';
import { OvicDateTimeService } from '@modules/shared/services/ovic-date-time.service';
import { CalendarService } from '@modules/shared/services/calendar.service';
import { NotificationService } from '@core/services/notification.service';
import { firstValueFrom, forkJoin, from, Observable, of } from 'rxjs';
import { concatMap, map, reduce } from 'rxjs/operators';
import { ConditionOption } from '@modules/shared/models/condition-option';
import { OvicQueryCondition } from '@core/models/dto';
import { AuthService } from '@core/services/auth.service';
import { Router } from '@angular/router';
import { ROLES } from '@modules/shared/utils/syscat';
import { CommonModule } from '@angular/common';
import { SharedModule } from '@modules/shared/shared.module';
import { ClassCalendar } from '@modules/shared/models/class-calendar';
import { Classes } from '@modules/shared/models/classes';
import { ClassesService } from '@modules/shared/services/classes.service';
import { ElnKhoaHocService } from '@modules/shared/services/elearning-khoa-hoc.service';
import { PrimeNG } from 'primeng/config';
import { DatePickerModule } from 'primeng/datepicker';
import { SelectModule } from 'primeng/select';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { CheckboxModule } from 'primeng/checkbox';

interface SemesterOption {
    label: string;
    value: string;
    hocky: string;
    namhoc: string;
}

interface KhoaOption {
    label: string;
    value: string;
}

@Component({
    standalone: true,
    imports: [
        CommonModule,
        SharedModule,
        DatePickerModule,
        SelectModule,
        FormsModule,
        ReactiveFormsModule,
        CheckboxModule
    ],
    selector: 'app-lich-giang-day',
    templateUrl: './lich-giang-day.component.html',
    styleUrls: ['./lich-giang-day.component.css']
})
export class LichGiangDayComponent implements OnInit {


    list_calendar: any[] = [];

    isManager = false;

    canFilterOwnClasses = false;

    filterOwnClasses = false;

    date_select: Date | null = null;

    vnConfig: any;

    list_class: Classes[] = [];

    all_classes_raw: Classes[] = [];

    list_hocky_namhoc: SemesterOption[] = [];

    selectedHockyNamhoc: string | null = null;

    list_khoa: KhoaOption[] = [];

    selectedKhoa: string | null = null;

    selectClassId: number | null = null;

    checkAll: boolean = false;

    selectedDates: ClassCalendar[] = [];

    emptyStateMessage = 'Vui lòng chọn tháng/năm, học kỳ – năm học hoặc lớp học';

    filtersReady = false;

    isInitializing = true;

    calendarLoading = false;

    isDeleting = false;

    private calendarRequestId = 0;

    constructor(
        private ovicDateTimeService: OvicDateTimeService,
        private calendarService: CalendarService,
        private noitifi: NotificationService,
        private auth: AuthService,
        private router: Router,
        private prconfig: PrimeNG,
        private classesService: ClassesService,
        private elnKhoaHocService: ElnKhoaHocService
    ) {
        this.canFilterOwnClasses = this.auth.userHasRole(ROLES.admin) || this.auth.userHasRole(ROLES.manager) || this.auth.userHasRole(ROLES.chuyenvien_pdt);
        this.filterOwnClasses = this.canFilterOwnClasses;
        this.isManager = this.canFilterOwnClasses && !this.filterOwnClasses;
        this.prconfig.setTranslation({
            monthNames: ["Tháng 01", "Tháng 02", "Tháng 03", "Tháng 04", "Tháng 05", "Tháng 06", "Tháng 07", "Tháng 08", "Tháng 09", "Tháng 10", "Tháng 11", "Tháng 12"],
            monthNamesShort: ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"],
            today: 'Hôm nay',
            clear: 'Xóa'
        });
    }

    ngOnInit(): void {
        this.initializeFilters();
    }

    private async initializeFilters(): Promise<void> {
        this.noitifi.isProcessing(true);
        try {
            const [today, classes] = await firstValueFrom(forkJoin([
                this.ovicDateTimeService.getCurrentDateTime(),
                this.classesService.getClassesByPageNew(this.createClassCondition(null, null, true))
            ]));

            if (!(today instanceof Date) || Number.isNaN(today.getTime())) {
                throw new Error('Thời gian máy chủ không hợp lệ');
            }

            this.date_select = today;
            this.all_classes_raw = this.mapClasses(classes.data);

            const semesters = new Map<string, SemesterOption>();
            this.all_classes_raw.forEach(f => {
                const namhoc = String(f.namhoc ?? '').trim();
                const hocky = String(f.hocky ?? '').trim();
                if (!namhoc || !hocky) {
                    return;
                }
                const value = JSON.stringify([namhoc, hocky]);
                semesters.set(value, {
                    label: `HK ${hocky} - ${namhoc}`,
                    value,
                    hocky,
                    namhoc
                });
            });
            this.list_hocky_namhoc = Array.from(semesters.values()).sort((a, b) =>
                String(b.namhoc).localeCompare(String(a.namhoc), 'vi', { numeric: true }) ||
                String(b.hocky).localeCompare(String(a.hocky), 'vi', { numeric: true })
            );
            const khoaValues = new Set(
                this.all_classes_raw.map(f => String(f.khoa ?? '').trim()).filter(Boolean)
            );
            this.list_khoa = Array.from(khoaValues)
                .sort((a, b) => b.localeCompare(a, 'vi', { numeric: true }))
                .map(value => ({ label: `Khóa ${value}`, value }));
            this.filtersReady = true;
        } catch (error) {
            this.emptyStateMessage = 'Không tải được bộ lọc. Vui lòng tải lại trang';
            this.noitifi.toastError(this.emptyStateMessage);
        } finally {
            this.isInitializing = false;
            if (!this.filtersReady) {
                this.noitifi.isProcessing(false);
            }
        }

        if (this.filtersReady) {
            await this.loadCalendar();
        }
    }

    private getSelectedSemester(): SemesterOption | null {
        return this.list_hocky_namhoc.find(f => f.value === this.selectedHockyNamhoc) || null;
    }

    private createClassCondition(semester: SemesterOption | null, khoa: string | null, forceAll: boolean = false): ConditionOption {
        const condition: ConditionOption = {
            condition: [],
            set: [
                { label: 'limit', value: '-1' },
                { label: 'select', value: 'id,name,kyhieu,course_id,hocky,namhoc,khoa' }
            ],
            page: null
        };

        if ((!forceAll || !this.canFilterOwnClasses) && !this.isManager) {
            condition.condition.push({ conditionName: 'manager_ids', condition: OvicQueryCondition.like, value: '%|' + this.auth.user.id + '|%', orWhere: 'and' });
        }
        if (semester) {
            condition.condition.push(
                { conditionName: 'namhoc', condition: OvicQueryCondition.equal, value: semester.namhoc, orWhere: 'and' },
                { conditionName: 'hocky', condition: OvicQueryCondition.equal, value: semester.hocky, orWhere: 'and' }
            );
        }
        if (khoa !== null) {
            condition.condition.push({ conditionName: 'khoa', condition: OvicQueryCondition.equal, value: khoa, orWhere: 'and' });
        }
        return condition;
    }

    private mapClasses(classes: Classes[]): Classes[] {
        return classes.map(f => ({
            ...f,
            show_name: `${f.name || ''} [${f.kyhieu || ''}]`
        }));
    }

    private updateClassOptions(classes: Classes[]): void {
        const year = this.date_select instanceof Date && !Number.isNaN(this.date_select.getTime())
            ? this.date_select.getFullYear().toString() : null;

        this.list_class = this.selectedHockyNamhoc === null
            ? classes.filter(f => year === null || String(f.namhoc || '').includes(year))
            : classes;

        if (this.selectClassId !== null && !this.list_class.some(f => f.id === this.selectClassId)) {
            this.selectClassId = null;
        }
    }

    private loadInBatches<T>(ids: number[], load: (include: string) => Observable<{ data: T[] }>): Observable<T[]> {
        const CHUNK_SIZE = 100;
        const MAX_INCLUDE_LENGTH = 1200;
        const chunks: string[] = [];
        let chunk: string[] = [];
        let length = 0;

        [...new Set(ids)].forEach(id => {
            const value = id.toString();
            const encodedLength = encodeURIComponent(value).length + (chunk.length ? 3 : 0);
            if (chunk.length && (chunk.length >= CHUNK_SIZE || length + encodedLength > MAX_INCLUDE_LENGTH)) {
                chunks.push(chunk.join(','));
                chunk = [];
                length = 0;
            }
            length += encodeURIComponent(value).length + (chunk.length ? 3 : 0);
            chunk.push(value);
        });
        if (chunk.length) {
            chunks.push(chunk.join(','));
        }

        if (!chunks.length) {
            return of([] as T[]);
        }
        return from(chunks).pipe(
            concatMap(include => load(include)),
            reduce((data: T[], response) => data.concat(response.data), [] as T[])
        );
    }

    private compareTiet(firstTiet: string, secondTiet: string): number {
        const firstPeriods = String(firstTiet ?? '').match(/\d+/g)?.map(Number) ?? [];
        const secondPeriods = String(secondTiet ?? '').match(/\d+/g)?.map(Number) ?? [];
        const length = Math.min(firstPeriods.length, secondPeriods.length);

        for (let index = 0; index < length; index++) {
            const difference = firstPeriods[index] - secondPeriods[index];
            if (difference !== 0) {
                return difference;
            }
        }
        return firstPeriods.length - secondPeriods.length || String(firstTiet ?? '').localeCompare(String(secondTiet ?? ''), 'vi', { numeric: true });
    }

    private compareCalendar(first: ClassCalendar, second: ClassCalendar): number {
        return first.ngay.localeCompare(second.ngay)
            || first.thu - second.thu
            || this.compareTiet(first.tiet, second.tiet);
    }

    async loadCalendar(): Promise<void> {
        if (!this.filtersReady || this.isDeleting) {
            return;
        }
        const requestId = ++this.calendarRequestId;
        this.selectedDates = [];
        this.checkAll = false;
        this.list_calendar = [];
        this.calendarLoading = true;
        this.emptyStateMessage = 'Không có lịch giảng dạy phù hợp';
        this.noitifi.isProcessing(true);

        try {
            if (this.date_select !== null && (!(this.date_select instanceof Date) || Number.isNaN(this.date_select.getTime()))) {
                throw new Error('Tháng/năm không hợp lệ');
            }
            const date = this.date_select ? new Date(this.date_select.getTime()) : null;
            const semester = this.getSelectedSemester();
            const khoa = this.selectedKhoa;
            let filteredClasses = this.all_classes_raw;
            if (!this.isManager || this.selectedHockyNamhoc !== null || khoa !== null) {
                if (this.selectedHockyNamhoc !== null && !semester) {
                    this.list_class = [];
                    this.selectClassId = null;
                    this.emptyStateMessage = 'Học kỳ – năm học không hợp lệ. Vui lòng chọn lại';
                    return;
                }
                const classesResponse = await firstValueFrom(
                    this.classesService.getClassesByPageNew(this.createClassCondition(semester, khoa))
                );
                if (requestId !== this.calendarRequestId) {
                    return;
                }
                filteredClasses = this.mapClasses(classesResponse.data);
            }
            this.updateClassOptions(filteredClasses);
            const classId = this.selectClassId;
            const classes = this.list_class.filter(f => classId === null || f.id === classId);
            const class_ids = classes.map(f => f.id).filter(id => id != null);
            const course_ids = classes.map(f => f.course_id).filter(id => !!id);
            const restrictClasses = !this.isManager || semester !== null || khoa !== null;

            if (!date && semester === null && khoa === null && classId === null) {
                this.emptyStateMessage = 'Vui lòng chọn tháng/năm, học kỳ – năm học, khóa học hoặc lớp học';
                return;
            }
            if (restrictClasses && !class_ids.length) {
                return;
            }

            const condition_calendar: ConditionOption = {
                condition: [],
                set: [
                    { label: 'limit', value: '-1' },
                    { label: 'order', value: 'ASC' },
                    { label: 'orderby', value: 'ngay' }
                ],
                page: null
            };
            if (date) {
                const month = (date.getMonth() + 1).toString().padStart(2, '0');
                condition_calendar.condition.push({ conditionName: 'ngay', condition: OvicQueryCondition.like, value: `${date.getFullYear()}-${month}-%`, orWhere: 'and' });
            }
            if (classId !== null) {
                condition_calendar.condition.push({ conditionName: 'class_id', condition: OvicQueryCondition.equal, value: classId.toString(), orWhere: 'and' });
            }
            const calendar$ = restrictClasses
                ? this.loadInBatches(class_ids, include => this.calendarService.getCalendarByPageNew({
                    ...condition_calendar,
                    set: condition_calendar.set.concat([
                        { label: 'include', value: include },
                        { label: 'include_by', value: 'class_id' }
                    ])
                }))
                : this.calendarService.getCalendarByPageNew(condition_calendar).pipe(map(response => response.data));
            const courses$ = this.loadInBatches(course_ids, include => this.elnKhoaHocService.getKhoaHocByPageNew_2({
                condition: [],
                set: [
                    { label: 'limit', value: '-1' },
                    { label: 'include', value: include },
                    { label: 'include_by', value: 'id' },
                    { label: 'select', value: 'id,title' }
                ],
                page: null
            }));

            const [calendar, courses] = await firstValueFrom(forkJoin([calendar$, courses$]));
            if (requestId !== this.calendarRequestId) {
                return;
            }

            const courseNames = new Map(courses.map(f => [f.id, f.title]));
            const classCourses = new Map(classes.map(f => [f.id, courseNames.get(f.course_id)]));
            const groups = new Map<string, ClassCalendar[]>();
            calendar.sort((a, b) => this.compareCalendar(a, b)).forEach(f => {
                f['course_name'] = classCourses.get(f.class_id);
                f['new_thu'] = f.thu === 8 ? 'CN' : String(f.thu ?? '');
                if (!groups.has(f.ngay)) {
                    groups.set(f.ngay, []);
                }
                groups.get(f.ngay).push(f);
            });

            let groupIndex = 0;
            groups.forEach(rows => {
                rows.forEach((row, index) => {
                    row['rowspan'] = index === 0 ? rows.length : 0;
                    row['groupIndex'] = groupIndex % 2 === 0 ? 2 : 1;
                });
                groupIndex++;
            });
            this.list_calendar = calendar;
        } catch (error) {
            if (requestId === this.calendarRequestId) {
                this.emptyStateMessage = 'Không tải được lịch giảng dạy. Vui lòng thử lại';
                this.noitifi.toastError(this.emptyStateMessage);
            }
        } finally {
            if (requestId === this.calendarRequestId) {
                this.calendarLoading = false;
                this.noitifi.isProcessing(false);
            }
        }
    }

    openClass(object: { class_id?: number }): void {
        if (!object?.class_id) {
            return;
        }
        this.router.navigate(['admin/lop-hoc-phan'], { queryParams: { class_id: object.class_id } });
        setTimeout(() => this.noitifi.closeLeftMenu(), 300);
    }

    onChangeHockyNamhoc(): void {
        this.loadCalendar();
    }

    onChangeKhoa(): void {
        this.loadCalendar();
    }

    onChangeMonth(date: Date | null): void {
        this.date_select = date;
        this.loadCalendar();
    }

    onChangeClass(): void {
        this.loadCalendar();
    }

    onChangeFilterOwnClasses(): void {
        this.isManager = !this.filterOwnClasses;
        this.loadCalendar();
    }

    onChangeAllSelect() {
        this.selectedDates = this.checkAll ? [...this.list_calendar] : [];
    }

    async onDeleteByDateSelect(): Promise<void> {
        if (this.isDeleting) {
            return;
        }
        const ids = this.selectedDates.map(m => m.id).filter(id => id != null);
        if (!ids.length) {
            this.noitifi.toastWarning('Vui lòng chọn lịch trước khi xóa');
            return;
        }

        this.isDeleting = true;
        try {
            if (!await this.noitifi.confirmDelete()) {
                return;
            }
            this.noitifi.isProcessing(true);
            try {
                await firstValueFrom(this.calendarService.deleteCalendar(ids.toString()));
                this.noitifi.toastSuccess('Xóa thành công');
            } catch (error) {
                this.noitifi.toastError('Xóa thất bại');
            } finally {
                this.noitifi.isProcessing(false);
            }
        } finally {
            this.isDeleting = false;
        }
        await this.loadCalendar();
    }
}
