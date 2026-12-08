import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Paginator, PaginatorModule } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { SharedModule } from '@shared/shared.module';
import { OvicTableComponent } from '@shared/components/ovic-table/ovic-table.component';
import { OvicTableStructure } from '@shared/models/ovic-models';
import { OvicButton } from '@core/models/buttons';
import { ConditionOption } from '@shared/models/condition-option';
import { OvicConditionParam, OvicQueryCondition } from '@core/models/dto';
import { NotificationService } from '@core/services/notification.service';
import { ThemeSettingsService } from '@core/services/theme-settings.service';
import { HelperService } from '@core/services/helper.service';
import { AuthService } from '@core/services/auth.service';
import { UnsubscribeAndCompleteObserversOnDestroy } from '@core/utils/decorator';
import { QaField } from '../models/qa-forum';
import { QaFieldService } from '../services/qa-field.service';
import { QaQuestionService } from '../services/qa-question.service';

@UnsubscribeAndCompleteObserversOnDestroy()
@Component({
    selector: 'app-quan-ly-linh-vuc',
    standalone: true,
    imports: [CommonModule, PaginatorModule, SelectModule, SharedModule, ReactiveFormsModule, OvicTableComponent],
    templateUrl: './quan-ly-linh-vuc.component.html',
    styleUrls: ['./quan-ly-linh-vuc.component.css']
})
export class QuanLyLinhVucComponent implements OnInit {
    @ViewChild('paginator', { static: true }) paginator: Paginator;
    @ViewChild('formUpdate') formUpdate: TemplateRef<any>;

    page: number = 1;
    rows: number = 0;
    recordsFiltered: number = 0;
    search: string = '';
    statusFilter: number = -1; // -1: Tat ca, 1: Hoat dong, 0: Khoa

    listData: (QaField & { __status?: string })[] = [];
    selectedField: QaField | null = null;
    formSave: FormGroup;
    formTitle: string = 'Thêm mới lĩnh vực';
    isUpdated: boolean = false;

    canAdd: boolean = true;
    canUpdate: boolean = true;
    canDelete: boolean = true;

    tblCols: OvicTableStructure[] = [
        {
            fieldType: 'normal',
            field: ['code'],
            rowClass: 'font-weight-bold text-center',
            header: 'Mã lĩnh vực',
            sortable: false,
            headClass: 'ovic-w-150px text-center'
        },
        {
            fieldType: 'normal',
            field: ['name'],
            rowClass: '',
            header: 'Tên lĩnh vực',
            sortable: false,
            headClass: ''
        },
        {
            fieldType: 'normal',
            field: ['description'],
            rowClass: '',
            header: 'Mô tả',
            sortable: false,
            headClass: ''
        },
        {
            fieldType: 'normal',
            field: ['__status'],
            innerData: true,
            rowClass: 'text-center',
            header: 'Trạng thái',
            sortable: false,
            headClass: 'ovic-w-150px text-center'
        }
    ];

    statusOptions = [
        { value: -1, label: 'Tất cả trạng thái' },
        { value: 1, label: 'Đang hoạt động' },
        { value: 0, label: 'Khóa' }
    ];

    statusFormList = [
        { value: 1, label: 'Hoạt động' },
        { value: 0, label: 'Khóa' }
    ];

    headButtons: OvicButton[] = [
        {
            label: 'Thêm mới',
            name: 'ADD_NEW_ROW',
            icon: 'pi-plus pi',
            class: 'p-button-rounded p-button-primary ml-3 mr-2',
            tooltip: 'Thêm lĩnh vực mới',
            tooltipPosition: 'left'
        }
    ];

    constructor(
        private notifi: NotificationService,
        private qaFieldService: QaFieldService,
        private qaQuestionService: QaQuestionService,
        private themeSettingsService: ThemeSettingsService,
        private helperService: HelperService,
        private authService: AuthService,
        private fb: FormBuilder
    ) {
        this.rows = this.themeSettingsService.settings.rows || 15;
        this.initColumns();
        this.initForm();
    }

    ngOnInit(): void {
        this.loadData(1);
    }

    private initColumns(): void {
        const actions: string[] = [];
        if (this.canUpdate) {
            actions.push('edit');
        }
        if (this.canDelete) {
            actions.push('delete');
        }
        if (actions.length) {
            this.tblCols.push({
                tooltip: '',
                fieldType: 'actions',
                field: actions,
                rowClass: 'text-center',
                header: 'Thao tác',
                sortable: false,
                headClass: 'ovic-w-120px text-center'
            });
        }
    }

    private initForm(): void {
        this.formSave = this.fb.group({
            name: ['', [Validators.required, Validators.maxLength(255)]],
            code: ['', [Validators.required, Validators.maxLength(100)]],
            description: [''],
            is_active: [1, Validators.required]
        });

        this.formSave.get('name')?.valueChanges.subscribe((nameVal: string) => {
            if (!this.isUpdated && nameVal) {
                const autoCode = this.generateCode(nameVal);
                this.formSave.get('code')?.setValue(autoCode, { emitEvent: false });
            }
        });
    }

    private generateCode(name: string): string {
        const slug = this.helperService.slugVietnamese(name);
        return slug ? slug.replace(/-/g, '_').toUpperCase() : '';
    }

    get f() {
        return this.formSave.controls;
    }

    loadData(page: number): void {
        this.page = page;
        const condition: OvicConditionParam[] = [
            { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' }
        ];

        if (this.search) {
            condition.push({
                conditionName: 'name',
                condition: OvicQueryCondition.like,
                value: `%${this.search}%`
            });
        }

        if (this.statusFilter !== -1) {
            condition.push({
                conditionName: 'is_active',
                condition: OvicQueryCondition.equal,
                value: this.statusFilter.toString()
            });
        }

        const conditionOption: ConditionOption = {
            condition,
            set: [
                { label: 'limit', value: this.rows.toString() },
                { label: 'orderby', value: 'id' }
            ],
            page: this.page.toString()
        };

        this.qaFieldService.getQaFieldsByPage(conditionOption).subscribe({
            next: ({ data, recordsFiltered }) => {
                this.recordsFiltered = recordsFiltered;
                this.listData = (data && data.length > 0)
                    ? data.map(item => {
                        const isAct = item.is_active === 1;
                        return {
                            ...item,
                            __status: isAct
                                ? '<span class="badge badge--size-normal badge-success w-100">Hoạt động</span>'
                                : '<span class="badge badge--size-normal badge-danger w-100">Khóa</span>'
                        };
                    })
                    : [];
            },
            error: () => {
                this.notifi.toastError('Không thể tải danh sách lĩnh vực');
            }
        });
    }

    onPageChange(event: any): void {
        this.page = event['page'] + 1;
        this.loadData(this.page);
    }

    onSearch(event: string): void {
        this.search = event ? event.trim() : '';
        this.loadData(1);
    }

    onFilterStatusChange(status: number): void {
        this.statusFilter = status;
        this.loadData(1);
    }

    userActions(btn: OvicButton): void {
        switch (btn.name) {
            case 'ADD_NEW_ROW':
                this.openForm(false);
                break;
            case 'EDIT':
                this.openForm(true, btn.data);
                break;
            case 'DELETE':
                this.deleteField(btn.data);
                break;
            default:
                break;
        }
    }

    openForm(isUpdate: boolean, id?: number): void {
        this.isUpdated = isUpdate;
        if (!this.isUpdated) {
            this.formTitle = 'Thêm mới lĩnh vực';
            this.selectedField = null;
            this.resetForm();
        } else {
            this.formTitle = 'Cập nhật lĩnh vực';
            this.selectedField = this.listData.find(f => f.id === id) || null;
            if (this.selectedField) {
                this.formSave.reset({
                    name: this.selectedField.name,
                    code: this.selectedField.code,
                    description: this.selectedField.description || '',
                    is_active: this.selectedField.is_active
                });
            }
        }
        this.notifi.openSideNavigationMenu({
            template: this.formUpdate,
            size: 550,
            offsetTop: '0px'
        });
    }

    resetForm(): void {
        if (!this.isUpdated) {
            this.formSave.reset({
                name: '',
                code: '',
                description: '',
                is_active: 1
            });
        } else if (this.selectedField) {
            this.formSave.reset({
                name: this.selectedField.name,
                code: this.selectedField.code,
                description: this.selectedField.description || '',
                is_active: this.selectedField.is_active
            });
        }
    }

    closeForm(): void {
        this.notifi.closeSideNavigationMenu();
    }

    save(): void {
        if (this.formSave.invalid) {
            this.formSave.markAllAsTouched();
            this.notifi.toastWarning('Vui lòng nhập đầy đủ và chính xác các thông tin bắt buộc');
            return;
        }

        const formData = this.formSave.value;
        const currentUserId = this.authService.user ? this.authService.user.id : 0;

        if (!this.isUpdated) {
            const newField: Partial<QaField> = {
                name: formData.name.trim(),
                code: formData.code.trim().toUpperCase(),
                description: formData.description ? formData.description.trim() : '',
                is_active: Number(formData.is_active),
                created_by: currentUserId
            };

            this.notifi.isProcessing(true);
            this.qaFieldService.addQaField(newField).subscribe({
                next: () => {
                    this.notifi.isProcessing(false);
                    this.notifi.toastSuccess('Thêm mới lĩnh vực thành công');
                    this.closeForm();
                    this.loadData(this.page);
                },
                error: () => {
                    this.notifi.isProcessing(false);
                    this.notifi.toastError('Thêm mới thất bại. Vui lòng thử lại!');
                }
            });
        } else {
            if (!this.selectedField || !this.selectedField.id) {
                return;
            }

            const updatedField: Partial<QaField> = {
                name: formData.name.trim(),
                code: formData.code.trim().toUpperCase(),
                description: formData.description ? formData.description.trim() : '',
                is_active: Number(formData.is_active),
                updated_by: currentUserId
            };

            this.notifi.isProcessing(true);
            this.qaFieldService.updateQaField(this.selectedField.id, updatedField).subscribe({
                next: () => {
                    this.notifi.isProcessing(false);
                    this.notifi.toastSuccess('Cập nhật lĩnh vực thành công');
                    this.closeForm();
                    this.loadData(this.page);
                },
                error: () => {
                    this.notifi.isProcessing(false);
                    this.notifi.toastError('Cập nhật thất bại. Vui lòng thử lại!');
                }
            });
        }
    }

    deleteField(id: number): void {
        const checkOption: ConditionOption = {
            condition: [
                { conditionName: 'field_id', condition: OvicQueryCondition.equal, value: id.toString() },
                { conditionName: 'is_deleted', condition: OvicQueryCondition.equal, value: '0' }
            ],
            set: [{ label: 'limit', value: '1' }],
            page: '1'
        };

        this.notifi.isProcessing(true);
        this.qaQuestionService.getQaQuestionsByPage(checkOption).subscribe({
            next: ({ data }) => {
                this.notifi.isProcessing(false);
                if (data && data.length > 0) {
                    this.notifi.toastWarning('Lĩnh vực này đã được dùng, không thể xóa.');
                    return;
                }

                this.notifi.confirmDelete().then((confirm: boolean) => {
                    if (confirm) {
                        this.notifi.isProcessing(true);
                        this.qaFieldService.deleteQaField(id).subscribe({
                            next: () => {
                                this.notifi.isProcessing(false);
                                this.notifi.toastSuccess('Xóa lĩnh vực thành công');
                                this.loadData(this.page);
                            },
                            error: () => {
                                this.notifi.isProcessing(false);
                                this.notifi.toastError('Xóa thất bại. Vui lòng thử lại!');
                            }
                        });
                    }
                });
            },
            error: () => {
                this.notifi.isProcessing(false);
                this.notifi.toastError('Lỗi kiểm tra dữ liệu liên quan');
            }
        });
    }
}
