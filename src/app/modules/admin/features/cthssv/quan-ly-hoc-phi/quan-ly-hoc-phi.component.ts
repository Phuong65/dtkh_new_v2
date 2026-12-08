import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { BUTTON_NO, BUTTON_YES } from '@core/models/buttons';
import { OvicQueryCondition } from '@core/models/dto';
import { NotificationService } from '@core/services/notification.service';
import { ConditionOption } from '@modules/shared/models/condition-option';
import { CategoriesService, Category } from '@modules/shared/services/categories.service';
import { DonVi } from '@modules/shared/models/don-vi';
import { DonViService } from '@modules/shared/services/don-vi.service';
import { SharedModule } from '@shared/shared.module';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { PaginatorModule } from 'primeng/paginator';
import { RippleModule } from 'primeng/ripple';
import { TableModule } from 'primeng/table';
import { TabsModule } from 'primeng/tabs';
import { TooltipModule } from 'primeng/tooltip';
import { catchError, concatMap, finalize, forkJoin, from, map, Observable, of, Subject, switchMap, takeUntil, throwError, toArray } from 'rxjs';
import * as XLSX from 'xlsx';

import { docBangMonHocExcel, doiChieuLoaiMonDaChon, taoWorkbookMauImportMonHoc } from './hocphi-import.util';
import { danhSoThuTuMonHoc, taoDanhSachMonHocHienThi } from './hocphi-monhoc-sort.util';
import { HocPhiCalculatorService } from '@shared/services/hoc-phi/hocphi-calculator.service';
import { HocPhiCtdtInput, HocPhiCtdtService } from '@shared/services/hoc-phi/hocphi-ctdt.service';
import { HocPhiCtdtHesoService } from '@shared/services/hoc-phi/hocphi-ctdt-heso.service';
import { HocPhiCtdtMonhocService } from '@shared/services/hoc-phi/hocphi-ctdt-monhoc.service';
import { HocPhiExcelExportService } from '@shared/services/hoc-phi/hocphi-excel-export.service';
import { bangNhauCauHinhHocPhi, DANH_SACH_HESO_TCHP_MAC_DINH, docCauHinhHocPhi, docNhomMonTchp, HeSoTchpItem, HocPhiCtdtHeSo, layTenNhomMonTchp, LoaiMonHocPhi, NHOM_MON_TCHP_OPTIONS, taoCauHinhHocPhiMacDinh } from '@modules/shared/models/hoc-phi/hocphi-ctdt-heso.model';
import { DongImportHocphiCtdtMonhoc, HocphiCtdtMonhoc, HocphiCtdtMonhocImport, HocphiCtdtMonhocTinhPhi, laMonHocCoNhomTchp } from '@modules/shared/models/hoc-phi/hocphi-ctdt-monhoc.model';
import { HocPhiCtdt } from '@modules/shared/models/hoc-phi/hocphi-ctdt.model';
import { docKhoiKienThuc, KhoiKienThuc, layTenKhoiKienThuc, NHOM_HOC_PHAN } from '@modules/shared/models/hoc-phi/hocphi-khoi-kien-thuc.model';
import { ElngUserProfileService } from '@shared/services/elearning-user-profile.service';
import { HocPhiSvMonhocService } from '@shared/services/hoc-phi/hocphi-sv-monhoc.service';
import { HocPhiSvMonhoc } from '@shared/models/hoc-phi/hocphi-sv-monhoc.model';
import { ElngUserProfile } from '@shared/models/elng-user-profile';
import { HocPhiSvMonhocImportRow, docDanhSachSvMonhocExcel, doiChieuSinhVien, taoWorkbookDanhSachSvMonhocThatBai } from './hocphi-sv-monhoc-import.util';
import { HocphiSvMonhocComponent } from './hocphi-sv-monhoc/hocphi-sv-monhoc.component';

interface MonHocFormValue {
    ma_mon: string; ten_mon: string; hocky: number; sotinchi: number; sotinchi_thuchanh: number;
    donvi: string; loai_mon: LoaiMonHocPhi | null; khoikienthuc: KhoiKienThuc;
}
type DongImportPreview = DongImportHocphiCtdtMonhoc & { tinh_phi?: HocphiCtdtMonhocTinhPhi; da_luu?: boolean };

interface CtdtSaoChepOption extends HocPhiCtdt { _title: string; }

interface ObjectFilterSaoChep {
    ctdt_id: number;
    ctdt_select: HocPhiCtdt;
    ctdt_heso: HocPhiCtdtHeSo[];
    ctdt_monhoc: HocphiCtdtMonhoc[];
}

@Component({
    selector: 'app-quan-ly-hoc-phi', standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, SharedModule, ButtonModule, RippleModule, SelectModule, InputNumberModule, InputTextModule, TableModule, PaginatorModule, TooltipModule, TabsModule, CheckboxModule, DialogModule, HocphiSvMonhocComponent],
    templateUrl: './quan-ly-hoc-phi.component.html',
    styleUrls: ['./quan-ly-hoc-phi.component.css']
})
export class QuanLyHocPhiComponent implements OnInit, OnDestroy {
    @ViewChild('templateCtdt') templateCtdt: TemplateRef<any>;

    readonly khoiKienThucOptions = NHOM_HOC_PHAN.map(item => ({ ...item }));

    readonly loaiMonOptions: { label: string; value: LoaiMonHocPhi }[] = NHOM_MON_TCHP_OPTIONS.map(item => ({
        value: item.value,
        label: item.label
    }));

    closeLeft = false; dangTai = false; dangLuu = false; dangTaiHeSo = false; dangLuuHeSo = false; dangTaiMonHoc = false; dangLuuMon = false; dangLuuImport = false;
    tabActive = 0; tuKhoaTim = ''; loiCtdt = ''; loiCauHinh = ''; loiTinhHocPhi = ''; page = 1; soLuongMoiTrang = 20; tongSoBanGhi = 0;
    private contextVersion = 0; private readonly destroyed$ = new Subject<void>();
    danhSachCtdt: HocPhiCtdt[] = []; selectedCtdt: HocPhiCtdt | null = null; ctdtDangSua: HocPhiCtdt | null = null;
    cauHinhHeSo: HocPhiCtdtHeSo | null = null; danhSachChiSo: HeSoTchpItem[] = []; canCauHinh = false;
    danhSachMonHoc: HocphiCtdtMonhoc[] = [];
    danhSachMonHocHienThi: HocphiCtdtMonhoc[] = [];
    soThuTuMonHoc: number[] = [];
    danhSachMonHocTinhPhi: HocphiCtdtMonhocTinhPhi[] = [];
    monDangSua: HocphiCtdtMonhoc | null = null;
    tongHocPhiToanKhoa = 0;
    tongTinChiToanKhoa = 0;
    tongNtchpToanKhoa = 0;
    hienDialogMonHoc = false;
    hienDialogImport = false;
    tenFileImport = '';
    danhSachDongImport: DongImportPreview[] = [];
    listDonvi: DonVi[] = [];
    listNganh: Category[] = [];
    selectedMonHoc: HocphiCtdtMonhoc[] = [];
    dangXoaHangLoat = false;
    dangXuatExcel = false;
    dangXoa = false;

    // Sinh viên & Học phí
    studentTuitionRefresh = 0;
    get tenNganhSinhVien(): string {
        return this.listNganh.find(item => Number(item.id) === Number(this.selectedCtdt?.nganh_id))?.title?.trim() || '';
    }
    readonly svMonhocPageSize = 200;
    private readonly svMonhocProfilePageSize = 200;
    private readonly huyKiemTraSvMonhoc$ = new Subject<void>();
    private svMonhocVersion = 0;
    daKhoaDuLieu = false;
    hienDialogSvMonhoc = false;
    tenFileSvMonhoc = '';
    tenSheetSvMonhoc = '';
    danhSachSheetSvMonhoc: string[] = [];
    trangSvMonhoc = 0;
    tongSvMonhocDaLoc = 0;
    danhSachSvMonhoc: HocPhiSvMonhocImportRow[] = [];
    danhSachSvMonhocHienThi: HocPhiSvMonhocImportRow[] = [];
    dangTaiSvMonhoc = false;
    dangLuuSvMonhoc = false;
    loiSvMonhoc = '';
    tienDoSvMonhoc = 0;

    readonly formCtdt: FormGroup;
    readonly formHeSo: FormGroup;
    readonly formMonHoc: FormGroup;

    constructor(
        private readonly fb: FormBuilder,

        private readonly notifi: NotificationService,
        private readonly hocPhiCtdtService: HocPhiCtdtService,
        private readonly hocPhiCtdtHesoService: HocPhiCtdtHesoService,
        private readonly hocPhiCtdtMonhocService: HocPhiCtdtMonhocService,
        private readonly hocPhiExcelExportService: HocPhiExcelExportService,
        private readonly calculatorService: HocPhiCalculatorService,
        private readonly donviService: DonViService,
        private readonly categoriesService: CategoriesService,
        private readonly elngUserProfileService: ElngUserProfileService,
        private readonly hocPhiSvMonhocService: HocPhiSvMonhocService
    ) {
        this.formCtdt = this.fb.group(
            {
                code: ['', Validators.required],
                title: ['', Validators.required],
                khoa: ['', Validators.required],
                he_daotao: ['', Validators.required],
                donvi_id: [null, [Validators.required, Validators.min(1)]],
                nganh_id: [null, [Validators.required, Validators.min(1)]],
                nam_hoc: ['', [Validators.required, Validators.pattern(/^\d{4}_\d{4}$/)]],
                desc: ['']
            });
        this.formHeSo = this.fb.group({
            dongia: [0, [Validators.required, Validators.min(0)]],
            heso_lhp: [1, [Validators.required, Validators.min(0)]],
            heso_truotgia: [1, [Validators.required, Validators.min(0)]]
        });
        this.formMonHoc = this.fb.group({
            ma_mon: ['', [Validators.required,
            Validators.pattern(/\S/)]],
            ten_mon: ['', [Validators.required, Validators.pattern(/\S/)]],
            hocky: [1, [Validators.required, Validators.min(1)]],
            sotinchi: [3, [Validators.required, Validators.min(0.001)]],
            sotinchi_thuchanh: [0, [Validators.required, Validators.min(0)]],
            donvi: ['', Validators.required],
            loai_mon: [null, Validators.required],
            khoikienthuc: [null, Validators.required]
        });
    }

    ngOnInit(): void {
        this.formHeSo.valueChanges.pipe(takeUntil(this.destroyed$)).subscribe(
            () => this.capNhatTinhHocPhi());
        this.loadInit();
    }
    ngOnDestroy(): void {
        this.huyKiemTraSvMonhoc$.next();
        this.huyKiemTraSvMonhoc$.complete();
        this.destroyed$.next();
        this.destroyed$.complete();
    }
    toggleLeftPanel(): void {
        this.closeLeft = !this.closeLeft;
    }
    get danhSachCtdtHienThi(): HocPhiCtdt[] {
        return this.danhSachCtdt;
    }
    get soDongHopLe(): number {
        return this.danhSachDongImport.filter(item => item.hop_le).length;
    }
    get soDongLoi(): number {
        return this.danhSachDongImport.filter(item => !item.hop_le).length;
    }
    get soDongTrungMa(): number {
        return this.danhSachDongImport.filter(item => item.trung_ma).length;
    }
    get cauHinhDuTinh(): HocPhiCtdtHeSo | null {
        const raw = this.formHeSo.getRawValue();
        return docCauHinhHocPhi({
            id: this.cauHinhHeSo?.id,
            dongia: raw.dongia,
            heso_lhp: raw.heso_lhp,
            heso_truotgia: raw.heso_truotgia,
            heso_tchp: this.danhSachChiSo.map(item => ({ ...item }))
        });
    }
    get coThayDoiCauHinh(): boolean {
        const draft = this.cauHinhDuTinh;
        return !!draft && (!this.cauHinhHeSo || !bangNhauCauHinhHocPhi(draft, this.cauHinhHeSo));
    }
    get coTheLuuCauHinh(): boolean {
        return this.canCauHinh && !!this.cauHinhDuTinh && this.coThayDoiCauHinh && !this.dangLuuHeSo;
    }

    locDanhSach(): void { this.page = 1; this.taiDanhSachCtdt(); }
    doiTrang(event: { page?: number }): void { this.page = (event.page ?? 0) + 1; this.taiDanhSachCtdt(); }

    private loadInit(): void {
        const donVi: ConditionOption = {
            condition: [
                { conditionName: 'status', condition: OvicQueryCondition.notEqual, value: '-1', orWhere: 'and' },
                { conditionName: 'parent_id', condition: OvicQueryCondition.equal, value: '1', orWhere: 'and' }
            ],
            page: '1',
            set: [{ label: 'limit', value: '-1' }]
        };
        const nganh: ConditionOption = {
            condition: [{ conditionName: 'type', condition: OvicQueryCondition.equal, value: 'nganh' }],
            page: '1',
            set: [{ label: 'limit', value: '-1' }]
        };
        this.notifi.isProcessing(true);
        forkJoin([
            this.donviService.getDonviByPageNew(donVi),
            this.categoriesService.getDataByPageNew(nganh)]).pipe(
                finalize(() => this.notifi.isProcessing(false))
            ).subscribe({
                next: ([d, n]) => {
                    this.listDonvi = d.data || []; this.listNganh = n.data || []; this.taiDanhSachCtdt();
                },
                error: () => this.notifi.toastError('Không thể tải dữ liệu khởi tạo.')
            });
    }

    taiDanhSachCtdt(chonId?: number): void {
        this.dangTai = true; this.loiCtdt = '';
        const condition: ConditionOption = {
            condition: this.tuKhoaTim.trim() ? [
                {
                    conditionName: 'code',
                    condition: OvicQueryCondition.like,
                    value: `%${this.tuKhoaTim.trim()}%`, orWhere: 'or'
                },
                {
                    conditionName: 'title',
                    condition: OvicQueryCondition.like,
                    value: `%${this.tuKhoaTim.trim()}%`, orWhere: 'or'
                }
            ]
                : [], page: String(this.page),
            set: [
                { label: 'limit', value: String(this.soLuongMoiTrang) },
                { label: 'orderBy', value: 'id' },
                { label: 'order', value: 'DESC' }]
        };
        this.notifi.isProcessing(true);

        this.hocPhiCtdtService.getDataByPageNew(condition).pipe(
            finalize(() => this.dangTai = false)).subscribe(
                {
                    next: ({ data, recordsFiltered }) => {
                        this.notifi.isProcessing(false);

                        this.danhSachCtdt = data;
                        this.tongSoBanGhi = recordsFiltered;
                        const target = chonId ? data.find(item => item.id === chonId) : data[0];
                        target ? this.chonCtdt(target) : this.resetContextCtdt();

                    },
                    error: () => {
                        this.notifi.isProcessing(false);

                        this.danhSachCtdt = [];
                        this.tongSoBanGhi = 0;
                        this.loiCtdt = 'Không thể tải danh sách CTĐT.';
                        this.notifi.toastError(this.loiCtdt);
                    }
                });
    }

    chonCtdt(ctdt: HocPhiCtdt): void {
        if (this.dangLuuSvMonhoc) { return; }
        const v = ++this.contextVersion;
        this.dongDialogImport();
        this.dongDialogSvMonhoc();
        this.hienDialogMonHoc = false;
        this.selectedMonHoc = [];
        this.selectedCtdt = { ...ctdt };
        this.cauHinhHeSo = null;
        this.danhSachChiSo = [];
        this.danhSachMonHoc = [];
        this.danhSachMonHocHienThi = [];
        this.soThuTuMonHoc = [];
        this.danhSachMonHocTinhPhi = [];
        this.canCauHinh = false;
        this.taiCauHinh(ctdt.id, v);
        this.taiMonHoc(ctdt.id, v);
    }
    private resetContextCtdt(): void {
        this.contextVersion++;
        this.selectedCtdt = null;
        this.cauHinhHeSo = null;
        this.danhSachChiSo = [];
        this.danhSachMonHoc = [];
        this.danhSachMonHocHienThi = [];
        this.soThuTuMonHoc = [];
        this.danhSachMonHocTinhPhi = [];
        this.selectedMonHoc = [];
        this.canCauHinh = false;
    }

    private taiCauHinh(ctdtId: number, version: number): void {
        this.dangTaiHeSo = true;
        this.notifi.isProcessing(true);

        this.hocPhiCtdtHesoService.getTheoCtdt(ctdtId).pipe(
            finalize(() => {
                if (this.contextVersion === version) { this.dangTaiHeSo = false; }
            }
            )).subscribe({
                next: config => {
                    if (this.contextVersion !== version) { return; }
                    this.nhanHeSo(config);
                    this.canCauHinh = true;
                    this.capNhatTinhHocPhi();
                    this.notifi.isProcessing(false);

                }, error: () => {
                    this.notifi.isProcessing(false);

                    if (this.contextVersion === version) { this.notifi.toastError('Không thể tải cấu hình học phí.'); }
                }
            });
    }
    private nhanHeSo(config: HocPhiCtdtHeSo | null): void {
        const value = config ? docCauHinhHocPhi(config) : taoCauHinhHocPhiMacDinh();
        if (!value) {
            this.cauHinhHeSo = null;
            this.danhSachChiSo = [];
            return;
        } this.cauHinhHeSo = config ? value : null;
        this.formHeSo.reset({ dongia: value.dongia, heso_lhp: value.heso_lhp, heso_truotgia: value.heso_truotgia }, { emitEvent: false }); this.danhSachChiSo = value.heso_tchp.map(item => ({ ...item }));
    }
    capNhatHeSo(ma: string, value: number | null): void {
        this.danhSachChiSo = this.danhSachChiSo.map(item => item.ma_heso === ma ? { ...item, gia_tri: value as number } : { ...item });
        this.capNhatTinhHocPhi();
    }
    khoiPhucHeSoMacDinh(): void {
        this.danhSachChiSo = DANH_SACH_HESO_TCHP_MAC_DINH.map(item => ({ ...item }));
        this.capNhatTinhHocPhi();
    }
    private taiMonHoc(ctdtId: number, version: number): void {
        this.dangTaiMonHoc = true;
        const condition: ConditionOption = {
            condition: [
                {
                    conditionName: 'ctdt_id',
                    condition: OvicQueryCondition.equal,
                    value: String(ctdtId)
                }
            ],
            page: '1',
            set: [{ label: 'limit', value: '-1' }]
        };
        this.hocPhiCtdtMonhocService.getDataByPageNew(condition).pipe(finalize(() => {
            if (this.contextVersion === version) { this.dangTaiMonHoc = false; }
        })).subscribe({
            next: result => {
                if (this.contextVersion !== version) { return; } this.danhSachMonHoc = (result.data || []).filter(item => item.ctdt_id === ctdtId);
                this.danhSachMonHocHienThi = taoDanhSachMonHocHienThi(this.danhSachMonHoc);
                this.soThuTuMonHoc = danhSoThuTuMonHoc(this.danhSachMonHocHienThi);
                this.capNhatTinhHocPhi();
            }, error: () => this.notifi.toastError('Không thể tải danh sách môn học.')
        });
    }

    luuCauHinhHeSo(): void {
        const ctdtId = this.selectedCtdt?.id;
        const draft = this.cauHinhDuTinh;
        if (!ctdtId || !draft || !this.canCauHinh || this.dangLuuHeSo) { return; }
        const version = this.contextVersion;
        this.dangLuuHeSo = true;
        const request$ = this.cauHinhHeSo?.id
            ? this.hocPhiCtdtHesoService.update(this.cauHinhHeSo.id, { ...draft, id: this.cauHinhHeSo.id })
            : this.hocPhiCtdtHesoService.create({ ...draft, ctdt_id: ctdtId });
        request$.pipe(
            finalize(() => { if (this.contextVersion === version) { this.dangLuuHeSo = false; } }),
            switchMap(() => this.hocPhiCtdtHesoService.getTheoCtdt(ctdtId))
        ).subscribe({
            next: saved => {
                if (this.contextVersion !== version || this.selectedCtdt?.id !== ctdtId) { return; }
                if (saved) { this.nhanHeSo(saved); }
                this.capNhatTinhHocPhi();
                this.notifi.toastSuccess('Lưu cấu hình học phí thành công.');
            },
            error: () => {
                if (this.contextVersion === version) {
                    this.notifi.toastError('Không thể lưu cấu hình học phí.');
                }
            }
        });
    }

    capNhatTinhHocPhi(): void {
        this.danhSachMonHocTinhPhi = [];
        this.tongHocPhiToanKhoa = 0;
        this.tongTinChiToanKhoa = 0;
        this.tongNtchpToanKhoa = 0;
        this.loiTinhHocPhi = '';
        const config = this.cauHinhDuTinh;
        if (!config || !this.selectedCtdt || !this.canCauHinh) { return; }
        try {
            const result = this.calculatorService.tinhTongHocPhi(this.danhSachMonHoc, config, this.selectedCtdt.linh_vuc_dao_tao);
            this.danhSachMonHocTinhPhi = result.danhSachMonTinh;
            this.tongTinChiToanKhoa = result.tongTinChi;
            this.tongNtchpToanKhoa = result.tongNchp;
            this.tongHocPhiToanKhoa = result.tongHocPhi;
        } catch (error) {
            this.loiTinhHocPhi = error instanceof Error ? error.message : 'Không thể tính học phí.';
        }
    }

    ketQuaCuaMon(mon: HocphiCtdtMonhoc): HocphiCtdtMonhocTinhPhi | undefined {
        return this.danhSachMonHocTinhPhi.find(item =>
            (typeof mon.id === 'number' && item.id === mon.id) || item.ma_mon === mon.ma_mon
        );
    }

    tenLoaiMon(loai: LoaiMonHocPhi): string { return layTenNhomMonTchp(loai); }
    tenKhoiKienThuc(khoi: string | null | undefined): string { 
        return layTenKhoiKienThuc(khoi); 
    }
    tongMonTheoKhoi(khoi: string | null | undefined): number {
        return this.danhSachMonHocHienThi.filter(mon => (mon.khoikienthuc ?? '') === (khoi ?? '')).length;
    }
    moTaHeSoCuaMon(mon: HocphiCtdtMonhoc): string {
        return this.moTaHeSoApDung(this.ketQuaCuaMon(mon));
    }
    moTaHeSoApDung(mon: HocphiCtdtMonhocTinhPhi | null | undefined): string {
        if (!mon) { return 'Chưa xác định hệ số'; }
        if (mon.loai_mon === LoaiMonHocPhi.MIEN_PHI) { return 'Không áp hệ số — miễn học phí'; }
        return this.moTaMaHeSo(mon.ma_heso_ap_dung, mon.loai_mon);
    }
    moTaMaHeSo(maHeso: readonly string[], loaiMon?: LoaiMonHocPhi): string {
        if (!maHeso.length) {
            return loaiMon === LoaiMonHocPhi.MIEN_PHI ? 'Không áp hệ số' : 'Chưa xác định hệ số';
        }
        return maHeso.map(ma => {
            const heSo = this.danhSachChiSo.find(item => item.ma_heso === ma);
            if (!heSo) { return ma; }
            return `${heSo.ten_heso} (${ma}) = ${heSo.gia_tri}`;
        }).join('; ');
    }

    moFormTaoCtdt(): void {
        this.ctdtDangSua = null;
        this.formCtdt.reset(
            {
                code: '',
                title: '',
                donvi_id: null,
                nganh_id: null,
                khoa: '',
                he_daotao: '',
                nam_hoc: '',
                desc: ''
            });

        this.notifi.openSideNavigationMenu({ template: this.templateCtdt, size: 600, offsetTop: '0px' });
    }
    moFormSuaCtdt(ctdt: HocPhiCtdt): void {
        this.ctdtDangSua = { ...ctdt };
        this.formCtdt.reset(ctdt);
        this.notifi.openSideNavigationMenu({ template: this.templateCtdt, size: 600, offsetTop: '0px' });
    }
    luuCtdt(): void {
        if (this.formCtdt.invalid) {
            this.formCtdt.markAllAsTouched(); return;
        }
        const value = this.formCtdt.getRawValue();
        const dto: HocPhiCtdtInput = { ...value, code: String(value.code).trim(), title: String(value.title).trim() };
        this.dangLuu = true;
        const request = this.ctdtDangSua ? this.hocPhiCtdtService.update(this.ctdtDangSua.id, dto) : this.hocPhiCtdtService.create(dto);
         request.pipe(finalize(() => this.dangLuu = false))
         .subscribe({ next: id => { 
            this.notifi.closeSideNavigationMenu(); 
            this.taiDanhSachCtdt(id || this.ctdtDangSua?.id); 
        }, error: () => this.notifi.toastError('Không thể lưu CTĐT.') 
    });
    }
    async xoaCtdt(ctdt: HocPhiCtdt): Promise<void> {
        if (this.dangXoa) { return; }
        const confirmed = await this.notifi.confirm('Xóa CTĐT đã chọn?', 'Xác nhận xóa', [BUTTON_YES, BUTTON_NO]);
        if (confirmed?.name !== BUTTON_YES.name) { return; }
        this.dangXoa = true;
        this.hocPhiCtdtService.delete(ctdt.id).pipe(
            takeUntil(this.destroyed$), finalize(() => this.dangXoa = false)
        ).subscribe({
            next: () => this.taiDanhSachCtdt(),
            error: () => this.notifi.toastError('Không thể xóa CTĐT.')
        });
    }

    moFormThemMon(): void {
        this.monDangSua = null;
        this.formMonHoc.reset(
            { ma_mon: '', ten_mon: '', hocky: 1, sotinchi: 3, sotinchi_thuchanh: 0, donvi: '', loai_mon: null, khoikienthuc: null });
             this.hienDialogMonHoc = true;
    }
    moFormSuaMon(mon: HocphiCtdtMonhoc): void {
        this.monDangSua = { ...mon };
        this.formMonHoc.reset({ ...mon, loai_mon: docNhomMonTchp(mon.loai_mon) });
        this.hienDialogMonHoc = true;
    }
    private monTuForm(): HocphiCtdtMonhocImport | null {
        const ctdt = this.selectedCtdt;
        if (!ctdt || this.formMonHoc.invalid) { return null; }
        const value = this.formMonHoc.getRawValue() as MonHocFormValue;
        return { id: this.monDangSua?.id, ctdt_id: ctdt.id, nganh_id: ctdt.nganh_id, ...value };
    }
    get monHocDuTinh(): HocphiCtdtMonhocTinhPhi | null { 
        const mon = this.monTuForm(); 
        const config = this.cauHinhDuTinh; 
        if (!mon || !config || !this.selectedCtdt || !laMonHocCoNhomTchp(mon)) 
            { return null; } 
        try { return this.calculatorService.tinhHocPhiMon(mon, config, this.selectedCtdt.linh_vuc_dao_tao); }
        catch { return null; } 
    }
    
    luuMonHoc(): void {
        if (this.formMonHoc.invalid) {
            this.formMonHoc.markAllAsTouched();
            return;
        }
        const mon = this.monTuForm();
        if (!mon || !this.selectedCtdt) {
            this.notifi.toastError('Vui lòng nhập đủ thông tin môn học.');
            return;
        }
        if (!laMonHocCoNhomTchp(mon)) {
            this.notifi.toastError('Vui lòng chọn loại môn hợp lệ.');
            return;
        }
        const cauHinh = this.cauHinhDuTinh;
        if (!this.canCauHinh || !cauHinh) {
            this.notifi.toastError('Chưa có cấu hình học phí hợp lệ.');
            return;
        }
        try {
            this.calculatorService.tinhHocPhiMon(mon, cauHinh, this.selectedCtdt.linh_vuc_dao_tao);
        } catch (error) {
            this.notifi.toastError(error instanceof Error ? error.message : 'Môn học không hợp lệ.');
            return;
        }
        const request = mon.id
            ? this.hocPhiCtdtMonhocService.update(mon.id, mon)
            : this.hocPhiCtdtMonhocService.create(mon);
        this.dangLuuMon = true;
        request.pipe(finalize(() => this.dangLuuMon = false)).subscribe({
            next: () => {
                this.hienDialogMonHoc = false;
                if (this.selectedCtdt) { this.taiMonHoc(this.selectedCtdt.id, this.contextVersion); }
            },
            error: () => this.notifi.toastError('Không thể lưu môn học.')
        });
    }
    async xoaMonHoc(mon: HocphiCtdtMonhoc): Promise<void> {
        if (!mon.id || this.dangXoa) { return; }
        const version = this.contextVersion;
        const confirmed = await this.notifi.confirm('Xóa môn học đã chọn?', 'Xác nhận xóa', [BUTTON_YES, BUTTON_NO]);
        if (confirmed?.name !== BUTTON_YES.name || version !== this.contextVersion) { return; }
        this.dangXoa = true;
        this.hocPhiCtdtMonhocService.delete(mon.id).pipe(
            takeUntil(this.destroyed$), finalize(() => this.dangXoa = false)
        ).subscribe({
            next: () => {
                if (version !== this.contextVersion) { return; }
                this.selectedMonHoc = this.selectedMonHoc.filter(m => m.id !== mon.id);
                if (this.selectedCtdt) { this.taiMonHoc(this.selectedCtdt.id, version); }
            },
            error: () => this.notifi.toastError('Không thể xóa môn học.')
        });
    }

    async xoaMonHocDaChon(): Promise<void> {
        const ctdtId = this.selectedCtdt?.id;
        const version = this.contextVersion;
        const targets = this.selectedMonHoc.filter(m => typeof m.id === 'number');
        if (!ctdtId || !targets.length || this.dangXoaHangLoat) { return; }

        const confirmed = await this.notifi.confirm(
            `Xóa ${targets.length} môn học đã chọn và dữ liệu liên quan?`,
            'Xác nhận xóa hàng loạt',
            [BUTTON_YES, BUTTON_NO]
        );
        if (confirmed?.name !== BUTTON_YES.name || this.contextVersion !== version || this.selectedCtdt?.id !== ctdtId) { return; }

        this.dangXoaHangLoat = true;
        this.notifi.loadingAnimationV2({ process: { percent: 0 } });

        from(targets).pipe(
            takeUntil(this.destroyed$),
            concatMap((mon, index) => this.hocPhiCtdtMonhocService.delete(mon.id!).pipe(
                map(() => {
                    this.notifi.loadingAnimationV2({ process: { percent: Math.round(((index + 1) / targets.length) * 100) } });
                    return { mon, success: true };
                }),
                catchError(() => {
                    this.notifi.loadingAnimationV2({ process: { percent: Math.round(((index + 1) / targets.length) * 100) } });
                    return of({ mon, success: false });
                })
            )),
            toArray(),
            finalize(() => {
                if (this.contextVersion === version) { this.dangXoaHangLoat = false; }
                this.notifi.disableLoadingAnimationV2();
            })
        ).subscribe(results => {
            if (this.contextVersion !== version || this.selectedCtdt?.id !== ctdtId) { return; }
            const successCount = results.filter(r => r.success).length;
            const failedCount = results.length - successCount;
            this.selectedMonHoc = [];
            if (successCount > 0) {
                this.taiMonHoc(ctdtId, version);
            }
            if (failedCount === 0) {
                this.notifi.toastSuccess(`Đã xóa thành công ${successCount} môn học.`);
            } else {
                this.notifi.toastError(`Đã xóa ${successCount} môn; còn ${failedCount} môn xóa thất bại.`);
            }
        });
    }

    moDialogImport(): void { this.danhSachDongImport = []; this.hienDialogImport = true; }
    dongDialogImport(): void { this.hienDialogImport = false; this.danhSachDongImport = []; }
    taiFileMauExcel(): void {
        const workbook = taoWorkbookMauImportMonHoc();
        XLSX.writeFile(workbook, 'Mau_Import_MonHoc_CTDT_15HeSo.xlsx');
    }

    onChonFileExcel(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        input.value = '';
        if (!file || !this.selectedCtdt) { return; }
        this.danhSachDongImport = [];
        const ctdt = this.selectedCtdt;
        const version = this.contextVersion;
        this.tenFileImport = file.name;
        const reader = new FileReader();
        reader.onload = eventResult => {
            if (version !== this.contextVersion || this.selectedCtdt?.id !== ctdt.id) { return; }
            try {
                const workbook = XLSX.read(eventResult.target?.result, { type: 'array' });
                const sheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
                const config = this.cauHinhDuTinh;
                this.danhSachDongImport = docBangMonHocExcel(rows, {
                    ctdt_id: ctdt.id,
                    nganh_id: ctdt.nganh_id,
                    linh_vuc: ctdt.linh_vuc_dao_tao,
                    danhSachMaDaCo: this.danhSachMonHoc.map(m => m.ma_mon),
                    tinhPhi: mon => {
                        if (!config) { throw new Error('Chưa có cấu hình học phí'); }
                        return this.calculatorService.tinhHocPhiMon(mon, config, ctdt.linh_vuc_dao_tao);
                    }
                }) as DongImportPreview[];
            } catch (error) {
                const message = error instanceof Error ? error.message : 'Không thể đọc file Excel.';
                this.notifi.toastError(message);
            }
        };
        reader.onerror = () => this.notifi.toastError('Không thể đọc file Excel.');
        reader.readAsArrayBuffer(file);
    }

    thayDoiKhoiKienThucPreview(row: DongImportPreview, value: KhoiKienThuc | null): void {
        const updated = {
            ...row,
            du_lieu: { ...row.du_lieu, khoikienthuc: docKhoiKienThuc(value) }
        };
        this.capNhatDongImport(row, this.tinhLaiPreview(updated));
    }

    thayDoiLoaiMonPreview(row: DongImportPreview, loaiMon: LoaiMonHocPhi): void {
        if (!loaiMon) { return; }
        const updated = {
            ...row,
            du_lieu: { ...row.du_lieu, loai_mon: loaiMon },
            doi_chieu: doiChieuLoaiMonDaChon(loaiMon)
        };
        this.capNhatDongImport(row, this.tinhLaiPreview(updated));
    }

    private capNhatDongImport(current: DongImportPreview, updated: DongImportPreview): void {
        this.danhSachDongImport = this.danhSachDongImport.map(row => row === current ? updated : row);
    }

    private tinhLaiPreview(row: DongImportPreview): DongImportPreview {
        const errors = [...(row.loi_du_lieu || [])];
        if (!row.du_lieu.khoikienthuc) {
            errors.push('Khối kiến thức không hợp lệ: ');
        }
        if (row.doi_chieu.can_xac_nhan) {
            errors.push(row.doi_chieu.ly_do);
        }
        let tinhPhi: HocphiCtdtMonhocTinhPhi | undefined;
        if (!errors.length && this.selectedCtdt && this.cauHinhDuTinh && laMonHocCoNhomTchp(row.du_lieu)) {
            try {
                tinhPhi = this.calculatorService.tinhHocPhiMon(row.du_lieu, this.cauHinhDuTinh, this.selectedCtdt.linh_vuc_dao_tao);
            } catch (error) {
                errors.push(error instanceof Error ? error.message : 'Không thể tính học phí');
            }
        }
        return {
            ...row,
            tinh_phi: tinhPhi,
            danh_sach_loi: errors,
            hop_le: errors.length === 0 && !!tinhPhi
        };
    }

    xacNhanImport(): void {
        const ctdtId = this.selectedCtdt?.id;
        const rows = this.danhSachDongImport.filter(
            (row): row is DongImportPreview & { du_lieu: HocphiCtdtMonhoc } =>
                row.hop_le && !row.da_luu && laMonHocCoNhomTchp(row.du_lieu)
        );
        if (!ctdtId || !rows.length || this.dangLuuImport) { return; }
        const version = this.contextVersion;
        this.dangLuuImport = true;
        this.notifi.loadingAnimationV2({ process: { percent: 0 } });
        from(rows).pipe(
            takeUntil(this.destroyed$),
            concatMap((row, index) => this.hocPhiCtdtMonhocService.create(row.du_lieu).pipe(
                map(() => {
                    this.notifi.loadingAnimationV2({ process: { percent: Math.round(((index + 1) / rows.length) * 100) } });
                    return { ...row, da_luu: true };
                }),
                catchError(() => {
                    this.notifi.loadingAnimationV2({ process: { percent: Math.round(((index + 1) / rows.length) * 100) } });
                    return of({ ...row, hop_le: false, danh_sach_loi: [...row.danh_sach_loi, 'Lưu thất bại'] });
                })
            )),
            toArray(),
            finalize(() => {
                if (this.contextVersion === version) { this.dangLuuImport = false; }
                this.notifi.disableLoadingAnimationV2();
            })
        ).subscribe(result => {
            if (this.contextVersion !== version || this.selectedCtdt?.id !== ctdtId) { return; }
            this.danhSachDongImport = this.danhSachDongImport.map(row => result.find(r => r.so_dong === row.so_dong) || row);
            const savedCount = result.filter(r => r.da_luu).length;
            const failedCount = result.length - savedCount;
            if (savedCount > 0) {
                this.taiMonHoc(ctdtId, version);
            }
            if (failedCount === 0) {
                this.notifi.toastSuccess(`Đã lưu thành công ${savedCount} môn học.`);
                this.dongDialogImport();
            } else {
                this.notifi.toastError(`Đã lưu ${savedCount} môn; còn ${failedCount} môn lỗi.`);
            }
        });
    }
    async xuatExcelHocPhi(): Promise<void> {
        const ctdt = this.selectedCtdt;
        const cauHinh = this.cauHinhHeSo;
        if (!ctdt || !cauHinh || !this.danhSachMonHoc.length) {
            this.notifi.toastError('Chưa có đủ dữ liệu học phí để xuất Excel.');
            return;
        }
        if (this.coThayDoiCauHinh) {
            this.notifi.toastError('Vui lòng lưu cấu hình học phí trước khi xuất Excel.');
            return;
        }
        if (this.loiTinhHocPhi || this.danhSachMonHocTinhPhi.length !== this.danhSachMonHoc.length) {
            this.notifi.toastError(this.loiTinhHocPhi || 'Một số môn học chưa tính được học phí; không thể xuất Excel.');
            return;
        }
        if (this.dangXuatExcel) { return; }

        this.dangXuatExcel = true;
        this.notifi.loadingAnimationV2({ process: { percent: 0 } });
        try {
            await this.hocPhiExcelExportService.xuatExcelBangHocPhi(
                ctdt,
                cauHinh,
                this.danhSachMonHoc,
                this.danhSachMonHocTinhPhi
            );
            this.notifi.toastSuccess('Xuất file Excel học phí thành công.');
        } catch (error) {
            this.notifi.toastError(error instanceof Error ? error.message : 'Không thể xuất file Excel học phí.');
        } finally {
            this.dangXuatExcel = false;
            this.notifi.disableLoadingAnimationV2();
        }
    }
    closeForm(): void { this.notifi.closeSideNavigationMenu(); }

    replaceNganh(id: number) {
        const nganh = this.listNganh.find(item => item.id === id);
        return nganh ? nganh.title : '';
    }


    // -------------------sao chep-----------------------//
    visibleViewFormSaochep = false;
    ctdtSaochep: HocPhiCtdt | null = null;
    listYearBySaochep: HocPhiCtdt[] = [];
    listctdtBySaochep: CtdtSaoChepOption[] = [];
    buocSaoChep: 1 | 2 = 1;
    daXacNhanSaoChep = false;
    dangTaiNguonSaoChep = false;
    dangTaiNamHocSaoChep = false;
    namHocSaoChep: string | null = null;
    ctdtNguonId: number | null = null;
    loiSaoChep = '';

    objectFilter: ObjectFilterSaoChep | null = null;

    private saoChepRequestVersion = 0;

    get canXacNhanSaoChep(): boolean {
        return this.kiemTraNguonSaoChep() === '';
    }

    get lyDoKhongTheXacNhanSaoChep(): string {
        return this.kiemTraNguonSaoChep();
    }

    private kiemTraNguonSaoChep(): string {
        if (this.dangTaiNguonSaoChep || this.dangTaiNamHocSaoChep) { return 'Đang tải dữ liệu nguồn.'; }
        if (this.loiSaoChep) { return this.loiSaoChep; }
        if (!this.ctdtSaochep || !this.visibleViewFormSaochep) { return 'Chưa xác định CTĐT nhận dữ liệu.'; }
        if (!this.namHocSaoChep) { return 'Vui lòng chọn năm học.'; }
        if (this.ctdtNguonId === null) { return 'Vui lòng chọn chương trình đào tạo nguồn.'; }
        if (!this.listctdtBySaochep.some(item => item.id === this.ctdtNguonId && item.nam_hoc === this.namHocSaoChep)) {
            return 'Chương trình nguồn không thuộc năm học đã chọn.';
        }
        if (!this.objectFilter || this.objectFilter.ctdt_id !== this.ctdtNguonId
            || this.objectFilter.ctdt_select?.id !== this.ctdtNguonId
            || this.objectFilter.ctdt_select.nam_hoc !== this.namHocSaoChep) {
            return 'Dữ liệu nguồn chưa tải xong hoặc không khớp chương trình đã chọn.';
        }
        if (this.ctdtSaochep && this.ctdtSaochep.id === this.ctdtNguonId) {
            return 'Chương trình nguồn phải khác chương trình nhận dữ liệu.';
        }
        if (!this.objectFilter.ctdt_heso.length) { return 'Chương trình nguồn chưa có cấu hình hệ số.'; }
        if (!this.objectFilter.ctdt_monhoc.length) { return 'Chương trình nguồn chưa có môn học.'; }
        return '';
    }

    private datLaiSaoChep(): void {
        this.buocSaoChep = 1;
        this.daXacNhanSaoChep = false;
        this.namHocSaoChep = null;
        this.ctdtNguonId = null;
        this.objectFilter = null;
        this.listctdtBySaochep = [];
        this.loiSaoChep = '';
        this.dangTaiNguonSaoChep = false;
        this.dangTaiNamHocSaoChep = false;
    }

    btnOpenSaochep(item: HocPhiCtdt): void {
        this.ctdtSaochep = { ...item };
        this.datLaiSaoChep();
        this.visibleViewFormSaochep = true;
        const version = ++this.saoChepRequestVersion;
        const conditon: ConditionOption = {
            condition: [],
            page: '1',
            set: [
                { label: 'limit', value: '-1' },
                { label: 'groupby', value: 'nam_hoc' },
                { label: 'orderby', value: 'nam_hoc' },
                { label: 'order', value: 'DESC' }
            ]
        };
        this.hocPhiCtdtService.getDataByPageNew(conditon).pipe(takeUntil(this.destroyed$)).subscribe({
            next: ({ data }) => {
                if (version !== this.saoChepRequestVersion) { return; }
                this.listYearBySaochep = data || [];
                this.notifi.isProcessing(false);
            },
            error: () => {
                if (version !== this.saoChepRequestVersion) { return; }
                this.loiSaoChep = 'Không tải được danh sách năm học.';
                this.notifi.toastError('Tải dữ liệu năm học không thành công');
                this.notifi.isProcessing(false);
            }
        });
    }

    onchangeDrpNamhoc(event: { value: string }): void {
        const namHoc = typeof event?.value === 'string' ? event.value.trim() : '';
        this.saoChepRequestVersion++;
        this.dangTaiNamHocSaoChep = false;
        this.dangTaiNguonSaoChep = false;
        this.namHocSaoChep = namHoc || null;
        this.ctdtNguonId = null;
        this.objectFilter = null;
        this.daXacNhanSaoChep = false;
        this.listctdtBySaochep = [];
        this.loiSaoChep = '';
        if (!namHoc) { this.dangTaiNguonSaoChep = false; return; }
        if (this.listYearBySaochep.length && !this.listYearBySaochep.some(item => item.nam_hoc === namHoc)) {
            this.loiSaoChep = 'Năm học không có trong danh sách.';
            this.dangTaiNguonSaoChep = false;
            return;
        }
        const version = ++this.saoChepRequestVersion;
        this.dangTaiNamHocSaoChep = true;
        const conditon: ConditionOption = {
            condition: [
                { conditionName: 'nam_hoc', condition: OvicQueryCondition.equal, value: namHoc },
                ...(this.ctdtSaochep ? [{ conditionName: 'id', condition: OvicQueryCondition.notEqual, value: this.ctdtSaochep.id.toString() }] : [])
            ],
            page: '1',
            set: [
                { label: 'limit', value: '-1' },
                { label: 'orderby', value: 'nam_hoc' },
                { label: 'order', value: 'DESC' }
            ]
        };
        this.dangTaiNguonSaoChep = true;
        this.hocPhiCtdtService.getDataByPageNew(conditon).pipe(takeUntil(this.destroyed$)).subscribe({
            next: ({ data }) => {
                if (version !== this.saoChepRequestVersion) { return; }
                this.listctdtBySaochep = (data || [])
                    .filter(item => item.nam_hoc === namHoc && (!this.ctdtSaochep || item.id !== this.ctdtSaochep.id))
                    .map(item => ({ ...item, _title: `${item.title} (${item.nam_hoc})` }));
                this.dangTaiNamHocSaoChep = false;
                this.dangTaiNguonSaoChep = false;
                this.notifi.isProcessing(false);
            },
            error: () => {
                if (version !== this.saoChepRequestVersion) { return; }
                this.listctdtBySaochep = [];
                this.dangTaiNamHocSaoChep = false;
                this.dangTaiNguonSaoChep = false;
                this.loiSaoChep = 'Không tải được danh sách chương trình đào tạo nguồn.';
                this.notifi.toastError('Tải dữ liệu ctdt không thành công');
                this.notifi.isProcessing(false);
            }
        });
    }

    onchangeDrpCTDt(event: { value: number }): void {
        const ctdtId = Number(event?.value);
        this.saoChepRequestVersion++;
        this.dangTaiNguonSaoChep = false;
        this.ctdtNguonId = Number.isInteger(ctdtId) && ctdtId > 0 ? ctdtId : null;
        this.objectFilter = null;
        this.daXacNhanSaoChep = false;
        this.loiSaoChep = '';
        const nguon = this.listctdtBySaochep.find(item => item.id === this.ctdtNguonId);
        if (this.ctdtNguonId === null || !nguon) {
            this.dangTaiNguonSaoChep = false;
            this.loiSaoChep = 'Chương trình nguồn không hợp lệ.';
            return;
        }
        if (this.ctdtSaochep && this.ctdtSaochep.id === this.ctdtNguonId) {
            this.ctdtNguonId = null;
            this.dangTaiNguonSaoChep = false;
            this.loiSaoChep = 'Chương trình nguồn phải khác chương trình nhận dữ liệu.';
            return;
        }

        const version = ++this.saoChepRequestVersion;
        const conditon: ConditionOption = {
            condition: [{ conditionName: 'ctdt_id', condition: OvicQueryCondition.equal, value: this.ctdtNguonId.toString() }],
            page: '1',
            set: [{ label: 'limit', value: '-1' }]
        };
        this.dangTaiNguonSaoChep = true;
        this.hocPhiCtdtHesoService.getDataByPageNew(conditon).pipe(
            takeUntil(this.destroyed$),
            switchMap(heso => forkJoin([
                of(heso.data || []),
                this.hocPhiCtdtMonhocService.getDataByPageNew(conditon).pipe(map(monhoc => monhoc.data || []))
            ]))
        ).subscribe({
            next: ([ctdt_heso, ctdt_monhoc]) => {
                if (version !== this.saoChepRequestVersion || this.ctdtNguonId === null) { return; }
                this.objectFilter = { ctdt_id: this.ctdtNguonId, ctdt_select: nguon, ctdt_heso, ctdt_monhoc };
                this.dangTaiNguonSaoChep = false;
                this.loiSaoChep = '';
            },
            error: () => {
                if (version !== this.saoChepRequestVersion) { return; }
                this.objectFilter = null;
                this.dangTaiNguonSaoChep = false;
                this.loiSaoChep = 'Không tải được dữ liệu hệ số và môn học của chương trình nguồn.';
                this.notifi.toastError('Tải dữ liệu không thành công');
            }
        });
    }

    moBuocXacNhanSaochep(): void {
        const loi = this.kiemTraNguonSaoChep();
        this.loiSaoChep = loi;
        if (loi) { return; }
        this.buocSaoChep = 2;
        this.daXacNhanSaoChep = false;
    }

    quayLaiBuocSaochep(): void {
        this.buocSaoChep = 1;
        this.daXacNhanSaoChep = false;
        this.loiSaoChep = '';
    }

    dongDialogSaochep(): void {
        this.saoChepRequestVersion++;
        this.visibleViewFormSaochep = false;
        this.ctdtSaochep = null;
        this.datLaiSaoChep();
        this.listYearBySaochep = [];
    }

    btnLuuSaoChep(): void {
        if (!this.daXacNhanSaoChep || this.kiemTraNguonSaoChep()) {
            this.loiSaoChep = this.kiemTraNguonSaoChep() || 'Vui lòng xác nhận trước khi lưu.';
            return;
        }

        if (!this.objectFilter || !this.objectFilter.ctdt_heso[0] && this.objectFilter.ctdt_monhoc.length <= 0) {
            this.notifi.toastWarning('Vui lòng kiểm tra ctdt sao chép(Hệ số hoặc học phần chưa được cấu hình)');
            return;
        }
        if (this.objectFilter.ctdt_monhoc.some(mon => !docNhomMonTchp(mon.loai_mon))) {
            this.notifi.toastError('Chương trình nguồn còn loại môn cũ; vui lòng cập nhật loại môn trước khi sao chép.');
            return;
        }

        const objectHeso: HocPhiCtdtHeSo = {

            ctdt_id: this.ctdtSaochep.id,
            dongia: this.objectFilter.ctdt_heso[0].dongia,
            heso_lhp: this.objectFilter.ctdt_heso[0].heso_lhp,
            heso_tchp: this.objectFilter.ctdt_heso[0].heso_tchp,
            heso_truotgia: this.objectFilter.ctdt_heso[0].heso_truotgia,

        }
        this.notifi.loadingAnimationV2({ process: { percent: 0 } });
        this.hocPhiCtdtHesoService.create(objectHeso).pipe(
            switchMap(m => {
                this.notifi.loadingAnimationV2({ process: { percent: 30 } });
                return this.hocPhiCtdtMonhocService.deleteByKey(this.ctdtSaochep.id, 'ctdt_id')
            }),
            switchMap(a => {
                this.notifi.loadingAnimationV2({ process: { percent: 60 } });

                return this.loopAddMonhoc(this.ctdtSaochep.id, this.objectFilter.ctdt_monhoc)
            }
            )).subscribe({
                next: () => {
                    this.notifi.toastSuccess('Thao tác thành công');
                    this.notifi.disableLoadingAnimationV2();
                    this.dongDialogSaochep();
                    this.loadInit()
                }, error: () => {
                    this.notifi.disableLoadingAnimationV2();
                    this.notifi.isProcessing(false);
                    this.notifi.toastError('Thao tác không thành công');
                }
            })

    }

    loopAddMonhoc(id: number, arr: HocphiCtdtMonhoc[]): Observable<unknown[]> {
        const monHocCanSaoChep = arr.map(mon => {
            const loaiMon = docNhomMonTchp(mon.loai_mon);
            return loaiMon ? {
                ctdt_id: id,
                nganh_id: mon.nganh_id,
                ma_mon: mon.ma_mon,
                ten_mon: mon.ten_mon,
                hocky: mon.hocky,
                sotinchi: mon.sotinchi,
                sotinchi_thuchanh: mon.sotinchi_thuchanh,
                donvi: mon.donvi,
                loai_mon: loaiMon,
                khoikienthuc: mon.khoikienthuc
            } : null;
        });
        if (monHocCanSaoChep.some(mon => mon === null)) {
            return throwError(() => new Error('Danh sách sao chép còn loại môn cũ; vui lòng cập nhật loại môn trước khi sao chép.'));
        }
        return from(monHocCanSaoChep as HocphiCtdtMonhoc[]).pipe(
            concatMap(mon => this.hocPhiCtdtMonhocService.create(mon)),
            toArray()
        );
    }


    btnLockData(): void {
        this.daKhoaDuLieu = !this.daKhoaDuLieu;
        this.notifi.toastInfo(
            this.daKhoaDuLieu
                ? 'Đã khóa dữ liệu môn học. Không thể thêm/sửa/xóa.'
                : 'Đã mở khóa dữ liệu môn học.'
        );
    }

    btnGetSv(): void {
        if (!this.selectedCtdt) {
            this.notifi.toastError('Vui lòng chọn CTĐT trước.');
            return;
        }
        this.moDialogSvMonhoc();
    }

    moDialogSvMonhoc(): void {
        if (this.dangLuuSvMonhoc) { return; }
        this.dangTaiSvMonhoc = false;
        this.tienDoSvMonhoc = 0;
        this.svMonhocVersion++;
        this.huyKiemTraSvMonhoc$.next();
        this.danhSachSvMonhoc = [];
        this.danhSachSvMonhocHienThi = [];
        this.danhSachSheetSvMonhoc = [];
        this.tenSheetSvMonhoc = '';
        this.tenFileSvMonhoc = '';
        this.loiSvMonhoc = '';
        this.trangSvMonhoc = 0;
        this.tongSvMonhocDaLoc = 0;
        this.hienDialogSvMonhoc = true;
    }

    dongDialogSvMonhoc(): void {
        if (this.dangLuuSvMonhoc) { return; }
        this.svMonhocVersion++;
        this.huyKiemTraSvMonhoc$.next();
        this.hienDialogSvMonhoc = false;
        this.danhSachSvMonhoc = [];
        this.danhSachSvMonhocHienThi = [];
        this.danhSachSheetSvMonhoc = [];
        this.tenSheetSvMonhoc = '';
        this.tongSvMonhocDaLoc = 0;
        this.dangTaiSvMonhoc = false;
        this.tienDoSvMonhoc = 0;
    }

    private taiDanhSachSinhVien(rows: HocPhiSvMonhocImportRow[], version: number): void {
        const ctdt = this.selectedCtdt;
        const khoa = this.chuanHoaKhoa(ctdt?.khoa);
        const nganhId = Number(ctdt?.nganh_id);
        const categoryName = this.listNganh.find(category => category.id === nganhId)?.title?.trim();
        if (!khoa || !Number.isInteger(nganhId) || nganhId <= 0 || !categoryName) {
            this.dangTaiSvMonhoc = false;
            this.danhSachSvMonhoc = rows.map(row => ({
                ...row,
                hop_le: false,
                danh_sach_loi: [...row.danh_sach_loi, 'CTĐT chưa có khóa hoặc tên ngành hợp lệ để đối chiếu sinh viên']
            }));
            this.apDungLocSvMonhoc();
            return;
        }

        this.dangTaiSvMonhoc = true;
        this.tienDoSvMonhoc = 0;
        this.taiTrangSinhVienTheoKhoaNganh(khoa, categoryName).pipe(
            takeUntil(this.destroyed$),
            takeUntil(this.huyKiemTraSvMonhoc$),
            finalize(() => {
                if (version === this.svMonhocVersion) {
                    this.dangTaiSvMonhoc = false;
                }
            })
        ).subscribe({
            next: profiles => {
                if (version !== this.svMonhocVersion) { return; }
                this.tienDoSvMonhoc = 100;
                this.danhSachSvMonhoc = doiChieuSinhVien(rows, profiles);
                this.apDungLocSvMonhoc();
            },
            error: () => {
                if (version !== this.svMonhocVersion) { return; }
                this.danhSachSvMonhoc = rows.map(row => ({
                    ...row,
                    hop_le: false,
                    danh_sach_loi: [...row.danh_sach_loi, 'Không thể tải danh sách sinh viên theo khóa và ngành']
                }));
                this.apDungLocSvMonhoc();
                this.notifi.toastError('Không thể tải danh sách sinh viên theo khóa và ngành.');
            }
        });
    }

    private chuanHoaKhoa(value: unknown): string | null {
        const match = /^K?\s*(\d+)$/i.exec(String(value ?? '').trim());
        const khoa = match ? Number(match[1]) : 0;
        return Number.isSafeInteger(khoa) && khoa > 0 ? String(khoa) : null;
    }

    private taiTrangSinhVienTheoKhoaNganh(khoa: string, categoryName: string): Observable<ElngUserProfile[]> {
        const fetchPage = (page: number) => this.elngUserProfileService.getUserProfileByPageNewV2({
            condition: [
                { conditionName: 'khoadaotao', condition: OvicQueryCondition.equal, value: khoa, orWhere: 'and' },
                { conditionName: 'category_name', condition: OvicQueryCondition.equal, value: categoryName, orWhere: 'and' }
            ],
            page: String(page),
            set: [
                { label: 'limit', value: String(this.svMonhocProfilePageSize) },
                { label: 'orderby', value: 'id' },
                { label: 'order', value: 'ASC' }
            ]
        });
        return fetchPage(1).pipe(
            switchMap(first => {
                const total = Number(first.recordsFiltered);
                if (!Array.isArray(first.data) || !Number.isSafeInteger(total) || total < 0) {
                    throw new Error('Phản hồi danh sách sinh viên không hợp lệ');
                }
                const totalPages = Math.max(1, Math.ceil(total / this.svMonhocProfilePageSize));
                this.tienDoSvMonhoc = Math.round(100 / totalPages);
                return from(Array.from({ length: totalPages - 1 }, (_, i) => i + 2)).pipe(
                    concatMap(page => fetchPage(page).pipe(map(result => {
                        if (!Array.isArray(result.data)) { throw new Error('Trang sinh viên không hợp lệ'); }
                        this.tienDoSvMonhoc = Math.round(page / totalPages * 100);
                        return result.data;
                    }))),
                    toArray(),
                    map(pages => {
                        const profiles = pages.reduce((all, items) => all.concat(items), first.data);
                        if (profiles.length !== total) { throw new Error('Danh sách sinh viên chưa tải đủ'); }
                        return profiles;
                    })
                );
            })
        );
    }

    taiFileMauSvMonhoc(): void {
        const rows = [
            ['Mã SV', 'Họ đệm', 'Tên', 'Mã học phần', 'Tên học phần', 'Lớp học phần'],
            ['SV001', 'Nguyễn Văn', 'An', 'MAT140', 'Toán cao cấp', 'Toán cao cấp - K25'],
            ['SV002', 'Trần Thị', 'Bình', 'MAT140', 'Toán cao cấp', 'Toán cao cấp - K25']
        ];
        const workbook = XLSX.utils.book_new();
        const sheet = XLSX.utils.aoa_to_sheet(rows);
        sheet['!cols'] = [
            { wch: 12 }, { wch: 20 }, { wch: 12 },
            { wch: 16 }, { wch: 30 }, { wch: 24 }
        ];
        XLSX.utils.book_append_sheet(workbook, sheet, 'Mau_Sv_MonHoc');
        XLSX.writeFile(workbook, 'Mau_Import_SinhVien_MonHoc.xlsx');
    }

    onChonFileSvMonhoc(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        input.value = '';
        if (!file || !this.selectedCtdt || this.dangLuuSvMonhoc) { return; }
        if (!/\.(xlsx|xls)$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
            this.notifi.toastError('Chọn file .xlsx hoặc .xls không quá 10 MB.');
            return;
        }
        this.danhSachSvMonhoc = [];
        this.danhSachSvMonhocHienThi = [];
        this.danhSachSheetSvMonhoc = [];
        this.tenSheetSvMonhoc = '';
        this.trangSvMonhoc = 0;
        this.tongSvMonhocDaLoc = 0;
        this.tenFileSvMonhoc = file.name;
        this.loiSvMonhoc = '';
        this.dangTaiSvMonhoc = true;
        const ctdtId = this.selectedCtdt.id;
        const version = ++this.svMonhocVersion;
        this.huyKiemTraSvMonhoc$.next();
        const reader = new FileReader();
        reader.onload = eventResult => {
            if (version !== this.svMonhocVersion || this.selectedCtdt?.id !== ctdtId) { return; }
            try {
                const workbook = XLSX.read(eventResult.target?.result, { type: 'array' });
                const result = docDanhSachSvMonhocExcel(workbook, { ctdt_id: ctdtId });
                this.danhSachSheetSvMonhoc = result.sheetNames;
                this.danhSachSvMonhoc = result.rows;
                this.taiDanhSachSinhVien(result.rows, version);
            } catch (error) {
                this.dangTaiSvMonhoc = false;
                this.loiSvMonhoc = error instanceof Error ? error.message : 'Không thể đọc file Excel.';
                this.notifi.toastError(this.loiSvMonhoc);
            }
        };
        reader.onerror = () => {
            this.dangTaiSvMonhoc = false;
            this.loiSvMonhoc = 'Không thể đọc file Excel.';
            this.notifi.toastError(this.loiSvMonhoc);
        };
        reader.readAsArrayBuffer(file);
    }

    locSheetSvMonhoc(): void {
        this.trangSvMonhoc = 0;
        this.apDungLocSvMonhoc();
    }

    refreshStudentTuition(): void {
        this.studentTuitionRefresh++;
    }

    doiTrangSvMonhoc(event: { page?: number }): void {
        this.trangSvMonhoc = event.page ?? 0;
        this.apDungLocSvMonhoc();
    }

    private apDungLocSvMonhoc(): void {
        const filtered = this.tenSheetSvMonhoc
            ? this.danhSachSvMonhoc.filter(row => row.sheet_name === this.tenSheetSvMonhoc)
            : [...this.danhSachSvMonhoc];
        this.tongSvMonhocDaLoc = filtered.length;
        const start = this.trangSvMonhoc * this.svMonhocPageSize;
        this.danhSachSvMonhocHienThi = filtered.slice(start, start + this.svMonhocPageSize);
    }

    get soDongSvMonhocDaLuu(): number {
        return this.danhSachSvMonhoc.filter(row => row.da_luu).length;
    }

    get soDongSvMonhocHopLe(): number {
        return this.danhSachSvMonhoc.filter(row => row.hop_le && row.student_found && !row.da_luu).length;
    }

    get soDongSvMonhocLoi(): number {
        return this.danhSachSvMonhoc.filter(row => !row.hop_le).length;
    }

    xacNhanLuuSvMonhoc(): void {
        const ctdtId = this.selectedCtdt?.id;
        const version = this.svMonhocVersion;
        const rows = this.danhSachSvMonhoc.filter(row => row.hop_le && row.student_found && !row.da_luu);
        if (!ctdtId || !rows.length || this.dangTaiSvMonhoc || this.dangLuuSvMonhoc
            || !this.hienDialogSvMonhoc || this.selectedCtdt?.id !== ctdtId) {
            return;
        }
        this.dangLuuSvMonhoc = true;
        this.luuDanhSachSvMonhoc(rows, version);
    }

    private luuDanhSachSvMonhoc(rows: HocPhiSvMonhocImportRow[], version: number): void {
        this.tienDoSvMonhoc = 0;
        from(rows).pipe(
            concatMap(row => this.luuDongSvMonhoc(row)),
            takeUntil(this.destroyed$),
            finalize(() => this.dangLuuSvMonhoc = false)
        ).subscribe({
            next: saved => {
                if (version !== this.svMonhocVersion) { return; }
                this.danhSachSvMonhoc = this.danhSachSvMonhoc.map(row =>
                    row.sheet_name === saved.sheet_name && row.so_dong === saved.so_dong ? saved : row);
                this.tienDoSvMonhoc += 100 / rows.length;
                this.apDungLocSvMonhoc();
            },
            error: () => {
                this.loiSvMonhoc = 'Import bị gián đoạn. Hãy kiểm tra dữ liệu đã lưu trước khi thử lại.';
                this.notifi.toastError(this.loiSvMonhoc);
            },
            complete: () => {
                if (version !== this.svMonhocVersion) { return; }
                this.tienDoSvMonhoc = 100;
                this.notifi.toastInfo(`Đã lưu ${this.soDongSvMonhocDaLuu}; ${this.soDongSvMonhocLoi} dòng lỗi.`);
                this.refreshStudentTuition();
            }
        });
    }

    private luuDongSvMonhoc(row: HocPhiSvMonhocImportRow): Observable<HocPhiSvMonhocImportRow> {
        const payload: HocPhiSvMonhoc = {
            ctdt_id: row.ctdt_id, masv: row.masv, ma_hp: row.ma_hp,
            ten_hp: row.ten_hp, ten_lop_hp: row.ten_lop_hp
        };
        return this.hocPhiSvMonhocService.create(payload).pipe(
            map(id => {
                if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
                    throw new Error('Không nhận được ID bản ghi đã lưu');
                }
                return { ...row, da_luu: true };
            }),
            catchError(() => of({
                ...row, hop_le: false,
                danh_sach_loi: [...row.danh_sach_loi, 'Lưu thất bại hoặc chưa xác định kết quả. Kiểm tra hệ thống trước khi import lại.']
            }))
        );
    }

    xuatExcelSvMonhocThatBai(): void {
        const rowsThatBai = this.danhSachSvMonhoc.filter(r => !r.hop_le);
        if (!rowsThatBai.length) {
            this.notifi.toastInfo('Không có dòng lỗi nào để xuất.');
            return;
        }
        const workbook = taoWorkbookDanhSachSvMonhocThatBai(rowsThatBai);
        XLSX.writeFile(workbook, 'DanhSachSvMonhoc_ThatBai.xlsx');
    }

}

