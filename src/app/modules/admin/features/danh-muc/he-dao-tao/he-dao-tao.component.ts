import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { Router } from '@angular/router';
import { Drawer } from 'primeng/drawer';
import { InputText } from 'primeng/inputtext';
import { Tooltip } from 'primeng/tooltip';
import { IctuPaginatorControl } from '@core-new/components/ictu-paginator/ictu-paginator-control';
import { finalize, take } from 'rxjs';
import { IctuPaginatorComponent } from '@core-new/components/ictu-paginator/ictu-paginator.component';
import { LoadingProgressComponent } from '@core-new/components/loading-progress/loading-progress.component';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { OvicQueryCondition } from '@core/models/dto';
import { HeDt } from '@modules/shared/models/he-dt';
import { ConditionOption } from '@modules/shared/models/condition-option';
import { CtdtService } from '@modules/shared/services/ctdt.service';
import { HeDtService } from '@modules/shared/services/he-dt.service';

@Component({
    selector: 'app-he-dao-tao',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, Drawer, InputText, MatButton, Tooltip, IctuPaginatorComponent, LoadingProgressComponent],
    templateUrl: './he-dao-tao.component.html',
    styleUrl: './he-dao-tao.component.css'
})
export class HeDaoTaoComponent implements OnInit {
    private readonly auth = inject(AuthService);
    private readonly router = inject(Router);
    private readonly heDtService = inject(HeDtService);
    private readonly ctdtService = inject(CtdtService);
    private readonly notification = inject(NotificationService);
    private readonly fb = inject(FormBuilder);

    readonly items = signal<HeDt[]>([]);
    readonly loading = signal(false);
    readonly busy = signal(false);
    readonly loadError = signal(false);
    readonly editing = signal<HeDt | null>(null);
    readonly formOpen = signal(false);
    readonly search = signal('');
    readonly paginator = new IctuPaginatorControl({ rows: 10, pageLinkSize: 5, showFirstLastIcon: true });
    readonly form = this.fb.nonNullable.group({
        kyhieu: ['', [Validators.required, Validators.maxLength(50)]],
        title: ['', [Validators.required, Validators.maxLength(255)]]
    });

    canAdd = false;
    canEdit = false;
    canDelete = false;

    get filteredItems(): HeDt[] {
        const query = this.search().trim().toLocaleLowerCase('vi');
        return query ? this.items().filter(item =>
            `${item.kyhieu || ''} ${item.title || ''}`.toLocaleLowerCase('vi').includes(query)
        ) : this.items();
    }

    get visibleItems(): HeDt[] {
        const start = (this.paginator.paged() - 1) * this.paginator.rows();
        return this.filteredItems.slice(start, start + this.paginator.rows());
    }

    searchChanged(value: string): void {
        this.search.set(value);
        this.paginator.reset(this.filteredItems.length);
    }

    ngOnInit(): void {
        const path = this.router.url.split('?')[0].replace(/^\/admin\//, '');
        this.canAdd = this.auth.userCanAdd(path);
        this.canEdit = this.auth.userCanEdit(path);
        this.canDelete = this.auth.userCanDelete(path);
        this.load();
    }

    load(): void {
        this.loading.set(true);
        this.loadError.set(false);
        this.heDtService.getAllHeDt().pipe(take(1), finalize(() => this.loading.set(false))).subscribe({
            next: rows => {
                this.items.set(Array.isArray(rows) ? rows : []);
                this.paginator.reset(this.filteredItems.length);
            },
            error: () => {
                this.loadError.set(true);
                this.notification.toastError('Không tải được danh sách hệ đào tạo');
            }
        });
    }

    openCreate(): void {
        if (!this.canAdd || this.busy()) return;
        this.editing.set(null);
        this.form.reset({ kyhieu: '', title: '' });
        this.formOpen.set(true);
    }

    openEdit(item: HeDt): void {
        if (!this.canEdit || this.busy()) return;
        this.editing.set(item);
        this.form.reset({ kyhieu: item.kyhieu || '', title: item.title || '' });
        this.formOpen.set(true);
    }

    closeForm(): void {
        if (this.busy()) return;
        this.formOpen.set(false);
    }

    save(): void {
        if (this.busy()) return;
        this.form.markAllAsTouched();
        if (this.form.invalid) return;
        const kyhieu = this.form.controls.kyhieu.value.trim();
        const title = this.form.controls.title.value.trim();
        if (!kyhieu || !title) return;
        const editing = this.editing();
        this.busy.set(true);
        // Re-read before validation: the list may have changed in another session.
        this.heDtService.getAllHeDt().pipe(take(1)).subscribe({
            next: rows => {
                if ((rows || []).some(item => item.kyhieu?.toLocaleLowerCase('vi') === kyhieu.toLocaleLowerCase('vi') && item.id !== editing?.id)) {
                    this.busy.set(false);
                    this.notification.toastWarning('Mã hệ đào tạo đã tồn tại');
                    return;
                }
                if (editing?.id && editing.kyhieu !== kyhieu) {
                    this.ensureUnused(editing.kyhieu, () => this.persist(editing.id, { kyhieu, title }));
                } else {
                    this.persist(editing?.id, { kyhieu, title });
                }
            },
            error: () => this.fail('Không kiểm tra được mã hệ đào tạo')
        });
    }

    async remove(item: HeDt): Promise<void> {
        if (!this.canDelete || this.busy() || !item.id) return;
        let confirmed = false;
        try {
            confirmed = await this.notification.confirmDelete('Xóa hệ đào tạo này?');
        } catch {
            return;
        }
        if (!confirmed) return;
        this.busy.set(true);
        this.ensureUnused(item.kyhieu, () => {
            this.heDtService.deleteHeDt(item.id).pipe(take(1), finalize(() => this.busy.set(false))).subscribe({
                next: () => {
                    this.notification.toastSuccess('Đã xóa hệ đào tạo');
                    this.load();
                },
                error: () => this.notification.toastError('Không thể xóa hệ đào tạo. Có thể hệ đang được sử dụng.')
            });
        });
    }

    private ensureUnused(code: string, proceed: () => void): void {
        const condition: ConditionOption = {
            condition: [{ conditionName: 'he_dt', condition: OvicQueryCondition.equal, value: code }],
            set: [{ label: 'limit', value: '1' }, { label: 'select', value: 'id' }],
            page: null
        };
        this.ctdtService.getCtdtByPageNew(condition).pipe(take(1)).subscribe({
            next: result => {
                if (result.recordsFiltered > 0 || result.data?.length) {
                    this.busy.set(false);
                    this.notification.toastWarning('Hệ đào tạo đang được chương trình đào tạo sử dụng; không thể đổi mã hoặc xóa.');
                    return;
                }
                proceed();
            },
            error: () => this.fail('Không kiểm tra được chương trình đào tạo đang sử dụng hệ này')
        });
    }

    private persist(id: number | undefined, data: Pick<HeDt, 'kyhieu' | 'title'>): void {
        const request = id ? this.heDtService.updateHeDt(id, data) : this.heDtService.addHeDt(data);
        request.pipe(take(1), finalize(() => this.busy.set(false))).subscribe({
            next: () => {
                this.formOpen.set(false);
                this.notification.toastSuccess(id ? 'Đã sửa hệ đào tạo' : 'Đã thêm hệ đào tạo');
                this.load();
            },
            error: () => this.notification.toastError('Lưu hệ đào tạo thất bại. Vui lòng kiểm tra mã hệ và thử lại.')
        });
    }

    private fail(message: string): void {
        this.busy.set(false);
        this.notification.toastError(message);
    }
}
