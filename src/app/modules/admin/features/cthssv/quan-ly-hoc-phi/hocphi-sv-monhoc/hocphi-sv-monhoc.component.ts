import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, TemplateRef, ViewChild } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { PaginatorModule } from 'primeng/paginator';
import { OvicQueryCondition } from '@core/models/dto';
import { ConditionOption } from '@shared/models/condition-option';
import { ElngUserProfile } from '@shared/models/elng-user-profile';
import { HocPhiCtdt } from '@shared/models/hoc-phi/hocphi-ctdt.model';
import { HocPhiCtdtHeSo } from '@shared/models/hoc-phi/hocphi-ctdt-heso.model';
import { HocphiCtdtMonhoc, HocphiCtdtMonhocTinhPhi } from '@shared/models/hoc-phi/hocphi-ctdt-monhoc.model';
import { HocPhiSvMonhoc } from '@shared/models/hoc-phi/hocphi-sv-monhoc.model';
import { ElngUserProfileService } from '@shared/services/elearning-user-profile.service';
import { HocPhiCalculatorService } from '@shared/services/hoc-phi/hocphi-calculator.service';
import { HocPhiCtdtHesoService } from '@shared/services/hoc-phi/hocphi-ctdt-heso.service';
import { HocPhiCtdtMonhocService } from '@shared/services/hoc-phi/hocphi-ctdt-monhoc.service';
import { HocPhiSvMonhocService } from '@shared/services/hoc-phi/hocphi-sv-monhoc.service';
import { NotificationService } from '@core/services/notification.service';
import { defer, forkJoin, Observable, of, Subject } from 'rxjs';
import { catchError, filter, finalize, map, shareReplay, switchMap, takeUntil } from 'rxjs/operators';

interface MonHocDangKyChiTiet {
    dangKy: HocPhiSvMonhoc;
    monHoc?: HocphiCtdtMonhoc;
    tinhPhi?: HocphiCtdtMonhocTinhPhi;
    loi?: string;
}

export interface MonHocTheoHocKy {
    hocKy: number | null;
    monHoc: MonHocDangKyChiTiet[];
    tongTinChi: number | null;
    tongTien: number | null;
}

export interface SinhVienHocPhi {
    sinhVien: ElngUserProfile;
    monHoc: MonHocDangKyChiTiet[];
    monHocTheoHocKy: MonHocTheoHocKy[];
    soMon: number;
    tongTinChi: number | null;
    tongTien: number | null;
    loi?: string;
}

@Component({
    selector: 'app-hocphi-sv-monhoc',
    standalone: true,
    imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, TooltipModule, TableModule, PaginatorModule],
    templateUrl: './hocphi-sv-monhoc.component.html',
    styleUrls: ['./hocphi-sv-monhoc.component.css']
})
export class HocphiSvMonhocComponent implements OnChanges, OnDestroy {
    @ViewChild('templateChiTietSinhVien') templateChiTietSinhVien?: TemplateRef<unknown>;
    @Input() ctdt: HocPhiCtdt | null = null;
    @Input() tenNganh = '';
    @Input() refreshVersion = 0;
    @Output() importExcel = new EventEmitter<void>();

    readonly soHoSoMoiTrang = 20;
    tuKhoa = '';
    trang = 1;
    tongSinhVien = 0;
    danhSach: SinhVienHocPhi[] = [];
    sinhVienChiTiet: SinhVienHocPhi | null = null;
    monHocCanXoa: MonHocDangKyChiTiet | null = null;
    hienChiTiet = false;
    dangTai = false;
    dangXoa = false;
    loi = '';

    private readonly destroyed$ = new Subject<void>();
    private readonly huyTai$ = new Subject<void>();
    private requestVersion = 0;
    private contextKey = '';
    private lastRefreshVersion = 0;
    private cacheCtdtId: number | null = null;
    private duLieuCtdt$: Observable<{ monHoc: HocphiCtdtMonhoc[]; cauHinh: HocPhiCtdtHeSo | null }> | null = null;

    constructor(
        private readonly elngUserProfileService: ElngUserProfileService,
        private readonly hocPhiSvMonhocService: HocPhiSvMonhocService,
        private readonly hocPhiCtdtMonhocService: HocPhiCtdtMonhocService,
        private readonly hocPhiCtdtHesoService: HocPhiCtdtHesoService,
        private readonly calculator: HocPhiCalculatorService,
        private readonly notificationService: NotificationService
    ) {
        this.notificationService.onSideNavigationMenuClosed().pipe(
            filter(name => name === 'hocphi-student-detail' || name === 'close'),
            takeUntil(this.destroyed$)
        ).subscribe(() => {
            this.hienChiTiet = false;
            this.sinhVienChiTiet = null;
            this.monHocCanXoa = null;
        });
    }

    ngOnChanges(): void {
        const key = JSON.stringify([this.ctdt?.id, this.ctdt?.khoa, this.tenNganh]);
        const contextChanged = key !== this.contextKey;
        if (contextChanged || this.refreshVersion !== this.lastRefreshVersion) {
            this.contextKey = key;
            this.lastRefreshVersion = this.refreshVersion;
            this.cacheCtdtId = null;
            this.duLieuCtdt$ = null;
            if (contextChanged) { this.trang = 1; this.dongChiTiet(); }
        }
        this.taiDanhSach();
    }

    ngOnDestroy(): void {
        this.requestVersion++;
        this.dongChiTiet();
        this.huyTai$.next();
        this.huyTai$.complete();
        this.destroyed$.next();
        this.destroyed$.complete();
    }

    taiDanhSach(): void {
        this.taiTrang(this.trang);
    }

    timKiem(): void {
        this.trang = 1;
        this.taiTrang(1);
    }

    doiTrang(event: { page?: number }): void {
        if (event.page == null || this.dangXoa || !Number.isInteger(event.page) || event.page < 0) { return; }
        this.dongChiTiet();
        this.taiTrang(event.page + 1);
    }

    private taiTrang(page: number): void {
        const ctdt = this.ctdt;
        const khoa = this.chuanHoaKhoa(ctdt?.khoa);
        const tenNganh = this.tenNganh.trim();
        const version = ++this.requestVersion;
        this.huyTai$.next();
        this.trang = page;
        this.danhSach = [];
        this.monHocCanXoa = null;
        this.loi = '';
        if (!ctdt || !khoa || !tenNganh) {
            this.dangTai = false;
            this.tongSinhVien = 0;
            this.dongChiTiet();
            this.loi = ctdt ? 'Chưa xác định khóa đào tạo hoặc tên ngành.' : '';
            return;
        }
        this.dangTai = true;

        this.notificationService.isProcessing(true);
        this.layDuLieuCtdt(ctdt.id).pipe(
            switchMap(duLieuCtdt => this.taiSinhVienTrang(khoa, tenNganh, page).pipe(
                switchMap(result => {
                    this.tongSinhVien = result.recordsFiltered;
                    return this.taiDangKyTheoTrang(ctdt.id, result.data).pipe(map(dangKy => ({
                        sinhVien: result.data, dangKy, ...duLieuCtdt
                    })));
                })
            )),
            takeUntil(this.destroyed$), takeUntil(this.huyTai$),
            finalize(() => { if (version === this.requestVersion) { this.dangTai = false; } })
        ).subscribe({
            next: data => {
                if (version !== this.requestVersion || this.ctdt?.id !== ctdt.id) { return; }
                this.danhSach = this.taoDanhSachSinhVien(data.sinhVien, data.dangKy, data.monHoc, data.cauHinh);
                this.dongBoSinhVienChiTiet();
        this.notificationService.isProcessing(false);

            },
            error: () => {
                if (version !== this.requestVersion) { return; }
                this.dongChiTiet();
                this.loi = 'Không thể tải đầy đủ sinh viên và học phí. Vui lòng tải lại.';
        this.notificationService.isProcessing(false);

            }
        });
    }

    moChiTiet(item: SinhVienHocPhi): void {
        if (this.dangTai || this.dangXoa) { return; }
        this.sinhVienChiTiet = {...item};
        this.monHocCanXoa = null;
        this.hienChiTiet = true;
        if (!this.templateChiTietSinhVien) { return; }
        this.notificationService.openSideNavigationMenu({
            name: 'hocphi-student-detail',
            template: this.templateChiTietSinhVien,
            size: Math.min(window.innerWidth, 1000),
            offsetTop: '0px'
        });
    }

    dongChiTiet(): void {
        if (this.hienChiTiet) { this.notificationService.closeSideNavigationMenu('hocphi-student-detail'); }
        this.hienChiTiet = false;
        this.sinhVienChiTiet = null;
        this.monHocCanXoa = null;
    }

    async yeuCauXoa(monHoc: MonHocDangKyChiTiet): Promise<void> {
        if (this.dangTai || this.dangXoa || !this.sinhVienChiTiet?.monHoc.includes(monHoc)
            || !Number.isInteger(monHoc.dangKy.id) || monHoc.dangKy.id! <= 0) { return; }
        this.monHocCanXoa = monHoc;
        let confirmed = false;
        try {
            confirmed = await this.notificationService.confirmDelete(
                `Xóa đăng ký ${monHoc.dangKy.ten_hp} — ${monHoc.dangKy.ten_lop_hp}?`,
                'Xác nhận xóa môn học'
            );
        } catch {
            confirmed = false;
        }
        if (!confirmed) {
            if (this.monHocCanXoa === monHoc) { this.monHocCanXoa = null; }
            return;
        }
        if (this.dangTai || this.dangXoa || this.monHocCanXoa !== monHoc
            || monHoc.dangKy.ctdt_id !== this.ctdt?.id || !this.sinhVienChiTiet?.monHoc.includes(monHoc)) { return; }
        this.monHocCanXoa = null;
        this.xoaDangKy(monHoc);
    }

    private xoaDangKy(monHoc: MonHocDangKyChiTiet): void {
        const id = monHoc.dangKy.id!;
        const snapshot = this.danhSach;
        const version = this.requestVersion;
        this.dangXoa = true;
        this.loi = '';
        this.monHocCanXoa = null;
        this.danhSach = this.danhSach.map(item => this.taoTongSinhVien(item.sinhVien,
            item.monHoc.filter(mon => mon.dangKy.id !== id), item.loi));
        this.dongBoSinhVienChiTiet();
        this.hocPhiSvMonhocService.delete(id).pipe(
            takeUntil(this.destroyed$),
            finalize(() => this.dangXoa = false)
        ).subscribe({
            next: () => {
                if (version !== this.requestVersion) { return; }
                this.dangXoa = false;
                this.taiDanhSach();
            },
            error: () => {
                if (version !== this.requestVersion) { return; }
                this.danhSach = snapshot;
                this.dongBoSinhVienChiTiet();
                this.loi = 'Không thể xóa môn học đã đăng ký. Dữ liệu hiển thị đã được khôi phục; kiểm tra lại trước khi thử lại.';
            }
        });
    }

    private taiSinhVienTrang(khoa: string, categoryName: string, page: number): Observable<{ data: ElngUserProfile[]; recordsFiltered: number }> {
        return this.elngUserProfileService.getUserProfileByPageNewV2({
            condition: [
                { conditionName: 'khoadaotao', condition: OvicQueryCondition.equal, value: khoa, orWhere: 'and' },
                { conditionName: 'category_name', condition: OvicQueryCondition.equal, value: categoryName, orWhere: 'and' },
                ...(this.tuKhoa.trim() ? [{ conditionName: 'full_name', condition: OvicQueryCondition.like,
                    value: `%${this.tuKhoa.trim()}%`, orWhere: 'and' }] : [])
            ],
            page: String(page),
            set: [{ label: 'limit', value: String(this.soHoSoMoiTrang) }, { label: 'orderby', value: 'id' }, { label: 'order', value: 'ASC' }]
        }).pipe(map(result => {
            const total = Number(result.recordsFiltered);
            if (!Array.isArray(result.data) || !Number.isSafeInteger(total) || total < 0) {
                throw new Error('Phản hồi trang sinh viên không hợp lệ.');
            }
            return { data: result.data, recordsFiltered: total };
        }));
    }

    private dieuKienCtdt(ctdtId: number): ConditionOption {
        return { condition: [{ conditionName: 'ctdt_id', condition: OvicQueryCondition.equal, value: String(ctdtId) }],
            page: null, set: [{ label: 'limit', value: '-1' }] };
    }

    private layDuLieuCtdt(ctdtId: number): Observable<{ monHoc: HocphiCtdtMonhoc[]; cauHinh: HocPhiCtdtHeSo | null }> {
        if (this.cacheCtdtId !== ctdtId || !this.duLieuCtdt$) {
            this.cacheCtdtId = ctdtId;
            this.duLieuCtdt$ = defer(() => forkJoin({
                monHoc: this.taiMonHocTheoCtdt(ctdtId),
                cauHinh: this.hocPhiCtdtHesoService.getTheoCtdt(ctdtId)
            })).pipe(
                catchError(error => {
                    this.duLieuCtdt$ = null;
                    this.cacheCtdtId = null;
                    throw error;
                }),
                shareReplay({ bufferSize: 1, refCount: true })
            );
        }
        return this.duLieuCtdt$;
    }

    private taiDangKyTheoTrang(ctdtId: number, sinhVien: ElngUserProfile[]): Observable<HocPhiSvMonhoc[]> {
        const codes = [...new Set(sinhVien.map(item => this.chuanHoaMa(item.student_code).toUpperCase()).filter(Boolean))];
        if (!codes.length) { return of([]); }
        const option: ConditionOption = {
            condition: [{ conditionName: 'ctdt_id', condition: OvicQueryCondition.equal, value: String(ctdtId), orWhere: 'and' }],
            page: null,
            set: [
                { label: 'include', value: codes.join(',') },
                { label: 'include_by', value: 'masv' },
                { label: 'limit', value: '-1' }
            ]
        };
        return this.hocPhiSvMonhocService.getDataByPageNew(option).pipe(map(result => {
            if (!Array.isArray(result.data) || result.data.length !== Number(result.recordsFiltered)) {
                throw new Error('Danh sách đăng ký theo trang chưa tải đủ.');
            }
            return result.data;
        }));
    }

    private taiMonHocTheoCtdt(ctdtId: number): Observable<HocphiCtdtMonhoc[]> {
        return this.hocPhiCtdtMonhocService.getDataByPageNew(this.dieuKienCtdt(ctdtId)).pipe(map(result => {
            if (!Array.isArray(result.data) || result.data.length !== Number(result.recordsFiltered)) {
                throw new Error('Danh sách môn CTĐT chưa tải đủ.');
            }
            return result.data;
        }));
    }

    private taoDanhSachSinhVien(sinhVien: ElngUserProfile[], dangKy: HocPhiSvMonhoc[], monHoc: HocphiCtdtMonhoc[], cauHinh: HocPhiCtdtHeSo | null): SinhVienHocPhi[] {
        const monHocByCode = new Map<string, HocphiCtdtMonhoc[]>();
        monHoc.filter(item => Number(item.ctdt_id) === this.ctdt?.id).forEach(item => {
            const code = this.chuanHoaMa(item.ma_mon);
            monHocByCode.set(code, [...(monHocByCode.get(code) || []), item]);
        });
        const dangKyByStudent = new Map<string, HocPhiSvMonhoc[]>();
        dangKy.filter(item => Number(item.ctdt_id) === this.ctdt?.id).forEach(item => {
            const code = this.chuanHoaMa(item.masv);
            dangKyByStudent.set(code, [...(dangKyByStudent.get(code) || []), item]);
        });
        const studentCount = new Map<string, number>();
        sinhVien.forEach(item => {
            const code = this.chuanHoaMa(item.student_code);
            studentCount.set(code, (studentCount.get(code) || 0) + 1);
        });
        return sinhVien.map(item => {
            const code = this.chuanHoaMa(item.student_code);
            if (!code || studentCount.get(code)! > 1) {
                return this.taoTongSinhVien(item, [], 'Mã sinh viên thiếu hoặc trùng hồ sơ trong trang.');
            }
            const chiTiet = (dangKyByStudent.get(code) || []).map(dangKyItem => {
                const matches = monHocByCode.get(this.chuanHoaMa(dangKyItem.ma_hp)) || [];
                return matches.length > 1 ? { dangKy: dangKyItem, loi: 'Mã môn trùng trong CTĐT.' }
                    : this.taoChiTietMon(dangKyItem, matches[0], cauHinh);
            });
            return this.taoTongSinhVien(item, chiTiet);
        });
    }

    private taoChiTietMon(dangKy: HocPhiSvMonhoc, monHoc: HocphiCtdtMonhoc | undefined, cauHinh: HocPhiCtdtHeSo | null): MonHocDangKyChiTiet {
        if (!monHoc) { return { dangKy, loi: `Không tìm thấy môn ${dangKy.ma_hp} trong CTĐT.` }; }
        if (!cauHinh) { return { dangKy, monHoc, loi: 'CTĐT chưa có cấu hình học phí đã lưu.' }; }
        try { return { dangKy, monHoc, tinhPhi: this.calculator.tinhHocPhiMon(monHoc, cauHinh, this.ctdt?.linh_vuc_dao_tao) }; }
        catch (error) { return { dangKy, monHoc, loi: error instanceof Error ? error.message : 'Không thể tính học phí môn học.' }; }
    }

    private taoTongSinhVien(sinhVien: ElngUserProfile, monHoc: MonHocDangKyChiTiet[], loi?: string): SinhVienHocPhi {
        const invalidCredits = monHoc.some(item => !item.monHoc || !Number.isFinite(item.monHoc.sotinchi) || item.monHoc.sotinchi <= 0);
        const invalidFees = monHoc.some(item => !item.tinhPhi);
        return {
            sinhVien,
            monHoc,
            monHocTheoHocKy: this.taoMonHocTheoHocKy(monHoc),
            soMon: monHoc.length,
            loi,
            tongTinChi: loi || invalidCredits ? null : Number(monHoc.reduce((sum, item) => sum + item.monHoc!.sotinchi, 0).toFixed(2)),
            tongTien: loi || invalidFees ? null : monHoc.reduce((sum, item) => sum + item.tinhPhi!.thanh_tien, 0)
        };
    }

    private taoMonHocTheoHocKy(monHoc: MonHocDangKyChiTiet[]): MonHocTheoHocKy[] {
        const groups = new Map<number | null, MonHocDangKyChiTiet[]>();
        monHoc.forEach(item => {
            const rawHocKy = item.monHoc?.hocky;
            const hocKy = Number.isInteger(rawHocKy) && rawHocKy! > 0 ? rawHocKy! : null;
            groups.set(hocKy, [...(groups.get(hocKy) || []), item]);
        });
        return [...groups.entries()]
            .sort(([left], [right]) => {
                if (left === null) { return 1; }
                if (right === null) { return -1; }
                return left - right;
            })
            .map(([hocKy, items]) => {
                const invalidCredits = items.some(item => !item.monHoc || !Number.isFinite(item.monHoc.sotinchi)
                    || item.monHoc.sotinchi <= 0);
                const invalidFees = items.some(item => !item.tinhPhi);
                return {
                    hocKy,
                    monHoc: items,
                    tongTinChi: invalidCredits ? null : Number(items.reduce((sum, item) => sum + item.monHoc!.sotinchi, 0).toFixed(2)),
                    tongTien: invalidFees ? null : items.reduce((sum, item) => sum + item.tinhPhi!.thanh_tien, 0)
                };
            });
    }

    private dongBoSinhVienChiTiet(): void {
        if (!this.sinhVienChiTiet) { return; }
        const profile = this.sinhVienChiTiet.sinhVien;
        this.sinhVienChiTiet = this.danhSach.find(item => item.sinhVien.id === profile.id && item.sinhVien.student_code === profile.student_code) || null;
        this.hienChiTiet = !!this.sinhVienChiTiet;
    }

    laTinChiHopLe(value: unknown): value is number {
        return typeof value === 'number' && Number.isFinite(value) && value > 0;
    }

    private chuanHoaKhoa(value: unknown): string | null {
        const match = /^K?\s*(\d+)$/i.exec(String(value ?? '').trim());
        const khoa = match ? Number(match[1]) : 0;
        return Number.isSafeInteger(khoa) && khoa > 0 ? String(khoa) : null;
    }

    private chuanHoaMa(value: unknown): string { return String(value ?? '').trim().toUpperCase(); }
}
