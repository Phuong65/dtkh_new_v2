import { Injectable } from '@angular/core';
import { HocPhiCtdtHeSo, layDanhSachNhomMonTchp, layTenNhomMonTchp } from '@modules/shared/models/hoc-phi/hocphi-ctdt-heso.model';
import { HocphiCtdtMonhoc, HocphiCtdtMonhocTinhPhi } from '@modules/shared/models/hoc-phi/hocphi-ctdt-monhoc.model';
import { HocPhiCtdt } from '@modules/shared/models/hoc-phi/hocphi-ctdt.model';
import { layTenKhoiKienThuc } from '@modules/shared/models/hoc-phi/hocphi-khoi-kien-thuc.model';
import { Workbook } from 'exceljs';
import * as FileSaver from 'file-saver';


@Injectable({ providedIn: 'root' })
export class HocPhiExcelExportService {

    taoWorkbookHocPhi(
        ctdt: HocPhiCtdt,
        cauHinh: HocPhiCtdtHeSo,
        danhSachMon: HocphiCtdtMonhoc[],
        danhSachTinhPhi: HocphiCtdtMonhocTinhPhi[]
    ): Workbook {
        const workbook = new Workbook();
        workbook.creator = 'LCMS';
        workbook.created = new Date();

        this.taoSheetTinhHocPhi(workbook, ctdt, cauHinh, danhSachMon, danhSachTinhPhi);
        this.taoSheetHeSoTchp(workbook, ctdt, cauHinh);
        this.taoSheetHuongDan(workbook, ctdt, cauHinh);

        return workbook;
    }

    async xuatExcelBangHocPhi(
        ctdt: HocPhiCtdt,
        cauHinh: HocPhiCtdtHeSo,
        danhSachMon: HocphiCtdtMonhoc[],
        danhSachTinhPhi: HocphiCtdtMonhocTinhPhi[],
        tenFile?: string
    ): Promise<void> {
        const workbook = this.taoWorkbookHocPhi(ctdt, cauHinh, danhSachMon, danhSachTinhPhi);
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        });
        const namHocClean = (ctdt.nam_hoc || '2026_2027').replace(/_/g, '-');
        const fileName = tenFile || `TinhHocPhi_${ctdt.code || 'CTDT'}_${namHocClean}.xlsx`;
        FileSaver.saveAs(blob, fileName);
    }

    private taoSheetTinhHocPhi(
        workbook: Workbook,
        ctdt: HocPhiCtdt,
        cauHinh: HocPhiCtdtHeSo,
        danhSachMon: HocphiCtdtMonhoc[],
        danhSachTinhPhi: HocphiCtdtMonhocTinhPhi[]
    ): void {
        const ws = workbook.addWorksheet('Tinh_Hoc_Phi', {
            views: [{ state: 'frozen', ySplit: 5 }]
        });

        const fontDefault = { name: 'Times New Roman', size: 11 };
        const fontHeader = { name: 'Times New Roman', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        const borderThin = {
            top: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            left: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            bottom: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            right: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } }
        };

        const danhSachMonSapXep = danhSachMon
            .map((mon, index) => ({ mon, index, hocKy: Number(mon.hocky) }))
            .sort((left, right) => {
                const leftHocKy = Number.isFinite(left.hocKy) && left.hocKy >= 1 ? left.hocKy : Number.POSITIVE_INFINITY;
                const rightHocKy = Number.isFinite(right.hocKy) && right.hocKy >= 1 ? right.hocKy : Number.POSITIVE_INFINITY;
                return leftHocKy - rightHocKy || left.index - right.index;
            })
            .map(item => item.mon);
        const tongTinChi = danhSachMon.reduce((sum, m) => sum + (m.sotinchi || 0), 0);
        const tongHocPhi = danhSachTinhPhi.reduce((sum, m) => sum + (m.thanh_tien || 0), 0);
        const tongNtchp = danhSachTinhPhi.reduce((sum, m) => sum + (m.n_tchp || 0), 0);

        // Dòng 1: Tiêu đề lớn merge A1:R1
        ws.mergeCells('A1:R1');
        const cellA1 = ws.getCell('A1');
        cellA1.value = `BẢNG TÍNH HỌC PHÍ THEO HỌC PHẦN – NĂM HỌC ${(ctdt.nam_hoc || '2026-2027').replace('_', '-')}`;
        cellA1.font = { name: 'Times New Roman', size: 15, bold: true, color: { argb: 'FF1B365D' } };
        cellA1.alignment = { vertical: 'middle', horizontal: 'left' };
        ws.getRow(1).height = 32;

        // Dòng 2: Mô tả quy chế merge A2:R2
        ws.mergeCells('A2:R2');
        const cellA2 = ws.getCell('A2');
        cellA2.value = 'Cột B–N: dữ liệu CTĐT và môn học; cột O–R: kết quả tính từ cấu hình. Học phí = N_TCHP × H_LHP × đơn giá × hệ số trượt giá (môn miễn phí: 0 đồng).';
        cellA2.font = { name: 'Times New Roman', size: 10, italic: true, color: { argb: 'FF555555' } };
        cellA2.alignment = { vertical: 'middle', horizontal: 'left' };
        ws.getRow(2).height = 22;

        // Dòng 3: Tổng kết nhanh
        const row3 = ws.getRow(3);
        row3.height = 24;
        row3.getCell('M').value = 'Tổng TC:';
        row3.getCell('M').font = { ...fontDefault, bold: true };
        row3.getCell('M').alignment = { vertical: 'middle', horizontal: 'right' };

        row3.getCell('N').value = Number(tongTinChi.toFixed(1));
        row3.getCell('N').font = { ...fontDefault, bold: true };
        row3.getCell('N').numFmt = '#,##0.0';
        row3.getCell('N').alignment = { vertical: 'middle', horizontal: 'center' };

        row3.getCell('O').value = 'TỔNG HỌC PHÍ:';
        row3.getCell('O').font = { ...fontDefault, bold: true, color: { argb: 'FF1B365D' } };
        row3.getCell('O').alignment = { vertical: 'middle', horizontal: 'right' };

        ws.mergeCells('Q3:R3');
        const cellTongTien = ws.getCell('Q3');
        cellTongTien.value = tongHocPhi;
        cellTongTien.font = { ...fontDefault, bold: true, color: { argb: 'FFB22222' }, size: 12 };
        cellTongTien.numFmt = '#,##0 "đ"';
        cellTongTien.alignment = { vertical: 'middle', horizontal: 'right' };

        // Dòng 4: Header phân nhóm kết quả tự tính (O4:R4)
        ws.mergeCells('O4:R4');
        const cellO4 = ws.getCell('O4');
        cellO4.value = 'KẾT QUẢ TỰ TÍNH';
        cellO4.font = fontHeader;
        cellO4.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F497D' } };
        cellO4.alignment = { vertical: 'middle', horizontal: 'center' };
        ws.getRow(4).height = 24;

        // Dòng 5: 18 cột tiêu đề chính
        const headers = [
            'STT',
            'Ngành',
            'Khối kiến thức',
            'Học kỳ',
            'Mã HP',
            'Tên học phần',
            'Loại môn',
            'Số TC lý thuyết (LT, tiểu luận, BTL, TT trải nghiệm)',
            'Số TC thực hành, thí nghiệm',
            'H_LHP (để trống = 1,0)',
            'Tổng số TC',
            'Khối ngành',
            'Mã loại môn',
            'Hệ số loại HP',
            'N_TCHP (TC học phí)',
            'H_LHP áp dụng',
            'Đơn giá (đ/TC)',
            'HỌC PHÍ (đồng)'
        ];

        const row5 = ws.getRow(5);
        row5.height = 48;
        const colMaxLengths: number[] = headers.map(header => this.tinhDoDaiKyTu(header));
        headers.forEach((h, idx) => {
            const cell = row5.getCell(idx + 1);
            cell.value = h;
            cell.font = fontHeader;
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F497D' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
            cell.border = borderThin;
        });

        // Dòng 6..n: Dữ liệu môn học
        const startRow = 6;
        danhSachMonSapXep.forEach((mon, idx) => {
            const rIdx = startRow + idx;
            const row = ws.getRow(rIdx);
            const kq = this.timKetQuaMon(mon, danhSachTinhPhi);

            const tcLt = Math.max(0, (mon.sotinchi || 0) - (mon.sotinchi_thuchanh || 0));
            const tcTh = mon.sotinchi_thuchanh || 0;
            const hLhpMon = cauHinh?.heso_lhp && cauHinh.heso_lhp !== 1 ? cauHinh.heso_lhp : null;
            const heSoLoai = this.layHeSoLoaiMonHienThi(kq, cauHinh, mon);

            const values = [
                idx + 1,                                        // A: STT
                ctdt.title || '',                               // B: Ngành (chỉ dùng dữ liệu CTĐT có sẵn)
                layTenKhoiKienThuc(mon.khoikienthuc),             // C: Khối kiến thức
                Number.isFinite(Number(mon.hocky)) && Number(mon.hocky) >= 1
                    ? Number(mon.hocky) : String(mon.hocky ?? ''), // D: Học kỳ
                mon.ma_mon || '',                               // E: Mã HP
                mon.ten_mon || '',                              // F: Tên học phần
                layTenNhomMonTchp(mon.loai_mon),                 // G: Tên loại môn
                tcLt,                                           // H: TC LT
                tcTh,                                           // I: TC TH
                hLhpMon,                                        // J: H_LHP
                mon.sotinchi || 0,                              // K: Tổng số TC
                ctdt.khoa || '',                                // L: Khối/Khóa
                mon.loai_mon || '',                              // M: Mã loại môn
                heSoLoai,                                       // N: Hệ số loại HP
                kq?.n_tchp ?? mon.sotinchi ?? 0,                // O: N_TCHP
                kq?.heso_lhp_ap_dung ?? cauHinh.heso_lhp ?? 1.0,// P: H_LHP áp dụng
                kq?.dongia_ap_dung ?? cauHinh.dongia ?? 0,      // Q: Đơn giá
                kq?.thanh_tien ?? 0                             // R: Học phí
            ];

            row.values = values;
            row.font = fontDefault;

            // Định dạng màu nền và border cho từng ô: B->N nền vàng (#FFF2CC), O->R nền xám (#F2F2F2)
            for (let c = 1; c <= headers.length; c++) {
                const cell = row.getCell(c);
                cell.border = borderThin;
                cell.alignment = {
                    vertical: 'middle',
                    wrapText: true,
                    horizontal: c === 1 || c === 4 || c === 5 || c === 10 || c === 12 || c === 14 || c === 15 || c === 16 ? 'center'
                        : c === 8 || c === 9 || c === 11 || c === 17 || c === 18 ? 'right' : 'left'
                };

                if (c >= 2 && c <= 14) {
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF2CC' } };
                } else if (c >= 15 && c <= headers.length) {
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
                }

                // Format số
                if (c === 4) {
                    cell.numFmt = '0';
                } else if (c === 8 || c === 9 || c === 11) {
                    cell.numFmt = '#,##0.0';
                } else if (c === 10 || c === 14 || c === 15 || c === 16) {
                    cell.numFmt = '#,##0.0#';
                } else if (c === 17 || c === 18) {
                    cell.numFmt = '#,##0';
                }
                colMaxLengths[c - 1] = Math.max(colMaxLengths[c - 1], this.tinhDoDaiKyTu(values[c - 1]));
            }

            // Tự tính chiều cao dòng theo độ dài nội dung
            const maxLen = Math.max(
                String(values[1] || '').length / 20,
                String(values[5] || '').length / 30,
                String(values[6] || '').length / 25,
                1
            );
            row.height = Math.max(26, Math.ceil(maxLen) * 18);
        });

        // Dòng Footer tổng kết
        const footerRowIdx = startRow + danhSachMonSapXep.length;
        const footerRow = ws.getRow(footerRowIdx);
        footerRow.height = 28;
        ws.mergeCells(`A${footerRowIdx}:J${footerRowIdx}`);
        const cellFooterTitle = ws.getCell(`A${footerRowIdx}`);
        cellFooterTitle.value = 'TỔNG CỘNG TOÀN KHÓA:';
        cellFooterTitle.font = { ...fontDefault, bold: true };
        cellFooterTitle.alignment = { vertical: 'middle', horizontal: 'right' };

        footerRow.getCell(11).value = Number(tongTinChi.toFixed(1));
        footerRow.getCell(11).font = { ...fontDefault, bold: true };
        footerRow.getCell(11).numFmt = '#,##0.0';
        footerRow.getCell(11).alignment = { vertical: 'middle', horizontal: 'right' };

        footerRow.getCell(15).value = Number(tongNtchp.toFixed(2));
        footerRow.getCell(15).font = { ...fontDefault, bold: true, color: { argb: 'FF1B365D' } };
        footerRow.getCell(15).numFmt = '#,##0.00';
        footerRow.getCell(15).alignment = { vertical: 'middle', horizontal: 'center' };

        footerRow.getCell(18).value = tongHocPhi;
        footerRow.getCell(18).font = { ...fontDefault, bold: true, color: { argb: 'FFB22222' } };
        footerRow.getCell(18).numFmt = '#,##0';
        footerRow.getCell(18).alignment = { vertical: 'middle', horizontal: 'right' };

        for (let c = 1; c <= headers.length; c++) {
            const cell = footerRow.getCell(c);
            cell.border = borderThin;
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8EEF5' } };
        }

        // Căn chỉnh độ rộng 18 cột tự động
        const minColWidths = [6, 20, 34, 10, 12, 28, 22, 18, 16, 14, 13, 14, 18, 14, 15, 15, 16, 18];
        const maxColWidths = [8, 36, 52, 12, 18, 48, 36, 24, 22, 18, 16, 18, 26, 18, 18, 18, 20, 24];

        for (let c = 1; c <= headers.length; c++) {
            const desired = (colMaxLengths[c - 1] || 0) + 3;
            const finalWidth = Math.min(maxColWidths[c - 1], Math.max(minColWidths[c - 1], desired));
            ws.getColumn(c).width = finalWidth;
        }
    }

    private taoSheetHeSoTchp(workbook: Workbook, ctdt: HocPhiCtdt, cauHinh: HocPhiCtdtHeSo): void {
        const ws = workbook.addWorksheet('He_So_TCHP');
        const fontTitle = { name: 'Times New Roman', size: 13, bold: true, color: { argb: 'FF1B365D' } };
        const fontDefault = { name: 'Times New Roman', size: 11 };
        const fontHeader = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
        const borderThin = {
            top: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            left: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            bottom: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            right: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } }
        };

        ws.mergeCells('A1:D1');
        const cellA1 = ws.getCell('A1');
        cellA1.value = `CẤU HÌNH HỆ SỐ HỌC PHÍ THEO CHƯƠNG TRÌNH ĐÀO TẠO [${ctdt.code || ''}]`;
        cellA1.font = fontTitle;
        ws.getRow(1).height = 28;

        const info = [
            ['Tên CTĐT:', ctdt.title || ''],
            ['Mã CTĐT:', ctdt.code || ''],
            ['Khóa áp dụng:', ctdt.khoa || ''],
            ['Hệ đào tạo:', ctdt.he_daotao || ''],
            ['Năm học:', (ctdt.nam_hoc || '').replace(/_/g, ' - ')],
            ['Đơn giá 1 TC (dongia, VNĐ):', cauHinh.dongia || 0],
            ['Hệ số lớp học phần (heso_lhp):', cauHinh.heso_lhp ?? 1.0],
            ['Hệ số trượt giá (heso_truotgia):', cauHinh.heso_truotgia ?? 1.0]
        ];

        info.forEach((item, idx) => {
            const rIdx = idx + 3;
            const r = ws.getRow(rIdx);
            r.height = 24;

            ws.mergeCells(`A${rIdx}:B${rIdx}`);
            const cellLabel = ws.getCell(`A${rIdx}`);
            cellLabel.value = item[0];
            cellLabel.font = { ...fontDefault, bold: true };
            cellLabel.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };

            ws.mergeCells(`C${rIdx}:D${rIdx}`);
            const cellVal = ws.getCell(`C${rIdx}`);
            cellVal.value = item[1];
            cellVal.font = fontDefault;
            cellVal.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
            if (idx === 5) {
                cellVal.numFmt = '#,##0 "đ"';
            }
        });

        const startHeSoRow = 13;
        const headerRow = ws.getRow(startHeSoRow);
        headerRow.height = 28;
        const headers = ['STT', 'Mã hệ số', 'Tên nhóm học phần áp dụng', 'Giá trị hệ số'];
        headers.forEach((h, idx) => {
            const cell = headerRow.getCell(idx + 1);
            cell.value = h;
            cell.font = fontHeader;
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F497D' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
            cell.border = borderThin;
        });

        (cauHinh.heso_tchp || []).forEach((item, idx) => {
            const r = ws.getRow(startHeSoRow + 1 + idx);
            r.height = 24;
            r.getCell(1).value = idx + 1;
            r.getCell(2).value = item.ma_heso || '';
            r.getCell(3).value = item.ten_heso || '';
            r.getCell(4).value = Number(item.gia_tri);

            r.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
            r.getCell(2).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
            r.getCell(3).alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
            r.getCell(4).alignment = { vertical: 'middle', horizontal: 'center' };
            r.getCell(4).font = { ...fontDefault, bold: true, color: { argb: 'FF1B365D' } };
            r.getCell(4).numFmt = '#,##0.0#';

            for (let c = 1; c <= 4; c++) {
                r.getCell(c).border = borderThin;
            }
        });

        ws.getColumn(1).width = 8;
        ws.getColumn(2).width = 34;
        ws.getColumn(3).width = 54;
        ws.getColumn(4).width = 18;
    }

    private taoSheetHuongDan(workbook: Workbook, ctdt: HocPhiCtdt, cauHinh: HocPhiCtdtHeSo): void {
        const ws = workbook.addWorksheet('Huong_Dan');
        const fontTitle = { name: 'Times New Roman', size: 13, bold: true, color: { argb: 'FF1B365D' } };
        const fontDefault = { name: 'Times New Roman', size: 11 };
        const fontHeader = { name: 'Times New Roman', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
        const borderThin = {
            top: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            left: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            bottom: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } },
            right: { style: 'thin' as const, color: { argb: 'FFD3D3D3' } }
        };

        ws.mergeCells('A1:D1');
        const cellA1 = ws.getCell('A1');
        cellA1.value = 'TRA CỨU LOẠI MÔN VÀ HỆ SỐ ÁP DỤNG';
        cellA1.font = fontTitle;
        ws.getRow(1).height = 28;

        const headerRow = ws.getRow(3);
        headerRow.height = 28;
        const headers = ['Mã loại môn', 'Tên loại môn', 'Hệ số hiện hành', 'Quy tắc / Ghi chú'];
        headers.forEach((h, idx) => {
            const cell = headerRow.getCell(idx + 1);
            cell.value = h;
            cell.font = fontHeader;
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F497D' } };
            cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
            cell.border = borderThin;
        });

        const rows = layDanhSachNhomMonTchp().map(item => {
            const value = cauHinh.heso_tchp.find(h => h.ma_heso === item.value);
            const heSo = value ? `${item.label} (${item.value}) = ${value.gia_tri}` : `${item.value}: chưa có cấu hình`;
            return [item.value, item.label, heSo, `N_TCHP = TC × ${item.value}`];
        });

        rows.forEach((r, idx) => {
            const row = ws.getRow(idx + 4);
            row.height = 24;
            row.values = r;
            row.font = fontDefault;
            for (let c = 1; c <= 4; c++) {
                const cell = row.getCell(c);
                cell.border = borderThin;
                cell.alignment = { vertical: 'middle', wrapText: true, horizontal: c === 1 || c === 2 ? 'left' : c === 3 ? 'center' : 'left' };
            }
        });

        ws.getColumn(1).width = 38;
        ws.getColumn(2).width = 36;
        ws.getColumn(3).width = 38;
        ws.getColumn(4).width = 54;
    }

    private timKetQuaMon(mon: HocphiCtdtMonhoc, danhSachTinhPhi: HocphiCtdtMonhocTinhPhi[]): HocphiCtdtMonhocTinhPhi | undefined {
        if (!mon || !danhSachTinhPhi) { return undefined; }
        if (mon.ma_mon) {
            const timTheoMa = danhSachTinhPhi.find(k => k.ma_mon === mon.ma_mon);
            if (timTheoMa) { return timTheoMa; }
        }
        if (typeof mon.id === 'number') {
            return danhSachTinhPhi.find(k => k.id === mon.id);
        }
        return undefined;
    }

    private layHeSoLoaiMonHienThi(
        kq: HocphiCtdtMonhocTinhPhi | undefined,
        cauHinh: HocPhiCtdtHeSo,
        mon: HocphiCtdtMonhoc
    ): number | string {
        if (!kq) { return ''; }
        if (!kq.ma_heso_ap_dung.length && kq.thanh_tien === 0) { return 0; }
        if (kq.ma_heso_ap_dung && kq.ma_heso_ap_dung.length === 1) {
            const ma = kq.ma_heso_ap_dung[0];
            const item = (cauHinh.heso_tchp || []).find(h => h.ma_heso === ma);
            if (item && typeof item.gia_tri === 'number') {
                return item.gia_tri;
            }
        }
        if (mon.sotinchi && typeof kq.n_tchp === 'number') {
            return Number((kq.n_tchp / mon.sotinchi).toFixed(2));
        }
        return 1.0;
    }

    private tinhDoDaiKyTu(val: any): number {
        if (val === null || val === undefined) { return 0; }
        return String(val).length;
    }
}

