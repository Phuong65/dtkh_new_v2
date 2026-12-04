import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { OvicQueryCondition } from '@core/models/dto';
import { ConditionOption } from '@modules/shared/models/condition-option';
import { CalendarService } from '@modules/shared/services/calendar.service';
import { OvicDateTimeService } from '@modules/shared/services/ovic-date-time.service';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { finalize, forkJoin, map, switchMap } from 'rxjs';

interface TeachingCalendarRecord {
    class_id?: number | string;
    class_name?: string;
    diadiem?: string;
    ngay?: string;
    sotc?: number | string;
    thu?: number | string;
    tiet?: string;
}

interface TeachingCalendarRow extends TeachingCalendarRecord {
    dayLabel: string;
    displayDate: string;
    rowspan: number;
    showDay: boolean;
}

interface TeachingWeek {
    title: string;
    rows: TeachingCalendarRow[];
}

@Component({
    selector: 'app-lich-giang-day',
    standalone: true,
    imports: [CommonModule, RouterLink, ButtonModule, TableModule],
    templateUrl: './lich-giang-day.component.html',
    styleUrls: ['./lich-giang-day.component.css']
})
export class LichGiangDayComponent implements OnInit {
    readonly weeks = signal<TeachingWeek[]>([]);
    readonly isLoading = signal(false);
    readonly hasLoaded = signal(false);
    private readonly destroyRef = inject(DestroyRef);

    constructor(
        private readonly dateTimeService: OvicDateTimeService,
        private readonly calendarService: CalendarService,
        private readonly notificationService: NotificationService,
        private readonly authService: AuthService
    ) {}

    ngOnInit(): void {
        this.loadSchedule();
    }

    loadSchedule(): void {
        if (this.isLoading()) {
            return;
        }

        this.isLoading.set(true);
        this.notificationService.isProcessing(true);

        this.dateTimeService.getCurrentDateTime().pipe(
            switchMap(currentDate => {
                const thisWeekStart = this.getMonday(currentDate);
                const thisWeekEnd = this.addDays(thisWeekStart, 6);
                const nextWeekStart = this.addDays(thisWeekStart, 7);
                const nextWeekEnd = this.addDays(thisWeekStart, 13);

                return forkJoin([
                    this.calendarService.getCalendarByPageNew(this.createQuery(thisWeekStart, thisWeekEnd)),
                    this.calendarService.getCalendarByPageNew(this.createQuery(nextWeekStart, nextWeekEnd))
                ]).pipe(
                    map(([thisWeek, nextWeek]) => [
                        this.toWeek(thisWeek.data ?? [], thisWeekStart, thisWeekEnd),
                        this.toWeek(nextWeek.data ?? [], nextWeekStart, nextWeekEnd)
                    ])
                );
            }),
            finalize(() => {
                this.isLoading.set(false);
                this.hasLoaded.set(true);
                this.notificationService.isProcessing(false);
            }),
            takeUntilDestroyed(this.destroyRef)
        ).subscribe({
            next: weeks => {
                this.weeks.set(weeks);
            },
            error: () => {
                this.weeks.set([]);
                this.notificationService.toastError('Lỗi kết nối, vui lòng thử lại');
            }
        });
    }

    private createQuery(startDate: Date, endDate: Date): ConditionOption {
        return {
            condition: [
                {
                    conditionName: 'ngay',
                    condition: OvicQueryCondition.greaterThanToEqualsTo,
                    value: this.toSqlDate(startDate),
                    orWhere: 'and'
                },
                {
                    conditionName: 'ngay',
                    condition: OvicQueryCondition.lessThanOrEqualsTo,
                    value: this.toSqlDate(endDate),
                    orWhere: 'and'
                },
                {
                    conditionName: 'teacher_ids',
                    condition: OvicQueryCondition.like,
                    value: `%|${this.authService.user.id}|%`,
                    orWhere: 'and'
                }
            ],
            set: [
                { label: 'limit', value: '-1' },
                { label: 'order', value: 'ASC' },
                { label: 'orderby', value: 'ngay' }
            ],
            page: null
        };
    }

    private toWeek(data: TeachingCalendarRecord[], startDate: Date, endDate: Date): TeachingWeek {
        const sortedRows = [...data].sort((left, right) => {
            const dateComparison = (left.ngay ?? '').localeCompare(right.ngay ?? '');
            return dateComparison || this.firstPeriod(left.tiet) - this.firstPeriod(right.tiet);
        });

        const rows = sortedRows.map((record): TeachingCalendarRow => ({
            ...record,
            dayLabel: this.dayLabel(record.thu),
            displayDate: this.displayDate(record.ngay),
            rowspan: 1,
            showDay: true
        }));

        for (let index = 0; index < rows.length;) {
            const dayKey = `${rows[index].thu ?? ''}|${rows[index].ngay ?? ''}`;
            let groupEnd = index + 1;
            while (groupEnd < rows.length && `${rows[groupEnd].thu ?? ''}|${rows[groupEnd].ngay ?? ''}` === dayKey) {
                rows[groupEnd].showDay = false;
                groupEnd++;
            }
            rows[index].rowspan = groupEnd - index;
            index = groupEnd;
        }

        return {
            title: `${this.formatDate(startDate)} - ${this.formatDate(endDate)}`,
            rows
        };
    }

    private getMonday(value: Date): Date {
        const date = new Date(value);
        date.setHours(0, 0, 0, 0);
        const distanceFromMonday = (date.getDay() + 6) % 7;
        date.setDate(date.getDate() - distanceFromMonday);
        return date;
    }

    private addDays(value: Date, days: number): Date {
        const date = new Date(value);
        date.setDate(date.getDate() + days);
        return date;
    }

    private toSqlDate(value: Date): string {
        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    private formatDate(value: Date): string {
        return new Intl.DateTimeFormat('vi-VN').format(value);
    }

    private displayDate(value?: string): string {
        if (!value) {
            return '—';
        }
        const [datePart] = value.split(' ');
        const parts = datePart.split('-');
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value;
    }

    private dayLabel(value?: number | string): string {
        const day = String(value ?? '');
        return day === '8' || day.toUpperCase() === 'CN' ? 'CN' : day || '—';
    }

    private firstPeriod(value?: string): number {
        const period = Number(value?.split(',')[0]);
        return Number.isFinite(period) ? period : Number.MAX_SAFE_INTEGER;
    }
}
