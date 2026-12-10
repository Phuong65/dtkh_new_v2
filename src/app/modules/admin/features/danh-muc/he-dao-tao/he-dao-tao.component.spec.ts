import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { By } from '@angular/platform-browser';
import { IctuPaginatorComponent } from '@core-new/components/ictu-paginator/ictu-paginator.component';
import { of, throwError } from 'rxjs';
import { AuthService } from '@core/services/auth.service';
import { NotificationService } from '@core/services/notification.service';
import { CtdtService } from '@modules/shared/services/ctdt.service';
import { HeDtService } from '@modules/shared/services/he-dt.service';
import { HeDaoTaoComponent } from './he-dao-tao.component';

describe('HeDaoTaoComponent', () => {
    let fixture: ComponentFixture<HeDaoTaoComponent>;
    let component: HeDaoTaoComponent;
    let service: jasmine.SpyObj<HeDtService>;
    let ctdt: jasmine.SpyObj<CtdtService>;
    let notification: jasmine.SpyObj<NotificationService>;

    beforeEach(() => {
        service = jasmine.createSpyObj('HeDtService', ['getAllHeDt', 'addHeDt', 'updateHeDt', 'deleteHeDt']);
        service.getAllHeDt.and.returnValue(of([{ id: 1, kyhieu: 'CQ', title: 'Chính quy' }]));
        service.addHeDt.and.returnValue(of({})); service.updateHeDt.and.returnValue(of({})); service.deleteHeDt.and.returnValue(of({}));
        ctdt = jasmine.createSpyObj('CtdtService', ['getCtdtByPageNew']);
        ctdt.getCtdtByPageNew.and.returnValue(of({ data: [], recordsFiltered: 0 }));
        notification = jasmine.createSpyObj('NotificationService', ['toastSuccess', 'toastError', 'toastWarning', 'confirmDelete']);
        notification.confirmDelete.and.resolveTo(true);
        TestBed.configureTestingModule({ imports: [HeDaoTaoComponent], providers: [
            provideNoopAnimations(),
            { provide: AuthService, useValue: { userCanAdd: () => true, userCanEdit: () => true, userCanDelete: () => true } },
            { provide: Router, useValue: { url: '/admin/dao-tao/he-dao-tao' } },
            { provide: HeDtService, useValue: service }, { provide: CtdtService, useValue: ctdt },
            { provide: NotificationService, useValue: notification }
        ]});
        fixture = TestBed.createComponent(HeDaoTaoComponent); component = fixture.componentInstance; fixture.detectChanges();
    });

    it('renders ID, code, name and actions', () => {
        expect(fixture.nativeElement.querySelector('tbody').innerText).toContain('CQ');
        expect(fixture.nativeElement.querySelector('tbody').innerText).toContain('Chính quy');
        expect(fixture.nativeElement.querySelectorAll('tbody button').length).toBe(2);
    });

    it('uses the core-new table, form drawer and paginator', () => {
        expect(fixture.nativeElement.querySelector('.admin-wrap-table .admin-table')).not.toBeNull();
        const paginator = fixture.debugElement.query(By.directive(IctuPaginatorComponent));
        expect(paginator).not.toBeNull();
        service.getAllHeDt.and.returnValue(of(Array.from({ length: 12 }, (_, i) => ({ id: i + 1, kyhieu: `H${i}`, title: `Hệ ${i}` }))));
        component.load(); fixture.detectChanges();
        expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(10);
        paginator.componentInstance.onChangePage.emit(2); fixture.detectChanges();
        expect(component.paginator.paged()).toBe(2);
        expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
        component.openCreate(); fixture.detectChanges();
        expect(document.querySelector('.he-dao-tao-drawer .ictu-form')).not.toBeNull();
    });

    it('matches core-new button sizes without a system count', () => {
        const root: HTMLElement = fixture.nativeElement;
        const add = root.querySelector('.he-toolbar-button') as HTMLElement;
        expect(add.getBoundingClientRect().width).toBe(35);
        expect(add.getBoundingClientRect().height).toBe(35);
        root.querySelectorAll<HTMLElement>('.ictu-admin-table-actions button').forEach(button => {
            expect(button.getBoundingClientRect().width).toBe(32);
            expect(button.getBoundingClientRect().height).toBe(32);
        });
        expect(root.querySelector('.admin-wrap-table__foot')?.textContent).not.toContain('hệ đào tạo');
        component.openCreate(); fixture.detectChanges();
        document.querySelectorAll<HTMLElement>('.he-dao-tao-drawer .ictu-admin-footer-button').forEach(button => {
            expect(button.getBoundingClientRect().height).toBe(38);
        });
    });

    it('adds after checking duplicate codes', () => {
        component.openCreate(); component.form.setValue({ kyhieu: 'CLC', title: 'Chất lượng cao' }); component.save();
        expect(service.addHeDt).toHaveBeenCalledWith({ kyhieu: 'CLC', title: 'Chất lượng cao' });
    });

    it('rejects duplicate codes case-insensitively', () => {
        component.openCreate(); component.form.setValue({ kyhieu: 'cq', title: 'Khác' }); component.save();
        expect(service.addHeDt).not.toHaveBeenCalled(); expect(notification.toastWarning).toHaveBeenCalled();
    });

    it('blocks deleting a system used by a curriculum', async () => {
        ctdt.getCtdtByPageNew.and.returnValue(of({ data: [{ id: 5 } as any], recordsFiltered: 1 }));
        await component.remove({ id: 1, kyhieu: 'CQ', title: 'Chính quy' });
        expect(service.deleteHeDt).not.toHaveBeenCalled(); expect(notification.toastWarning).toHaveBeenCalled();
    });

    it('does not delete when reference validation fails', async () => {
        ctdt.getCtdtByPageNew.and.returnValue(throwError(() => new Error('network')));
        await component.remove({ id: 1, kyhieu: 'CQ', title: 'Chính quy' });
        expect(service.deleteHeDt).not.toHaveBeenCalled(); expect(notification.toastError).toHaveBeenCalled();
    });
});
