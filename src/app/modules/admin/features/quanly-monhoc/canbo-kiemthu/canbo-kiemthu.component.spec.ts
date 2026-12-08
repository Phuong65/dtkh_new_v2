import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CanboKiemthuComponent } from './canbo-kiemthu.component';
import { NotificationService } from '@core/services/notification.service';
import { AuthService } from '@core/services/auth.service';
import { ElnKhoaHocService } from '@modules/shared/services/elearning-khoa-hoc.service';
import { CoursePlanActivitiesService } from '@modules/shared/services/course-plan-activities.service';
import { ElngUserProfileService } from '@modules/shared/services/elearning-user-profile.service';
import { CourseTesterDucService } from '@modules/shared/services/course-tester-duc.service';
import { CourseQuestionsService } from '@modules/shared/services/course-questions.service';
import { CourseTesterSessionService } from '@modules/shared/services/course-tester-session.service';
import { CourseTesterResultsService } from '@modules/shared/services/course-tester-results.service';
import { DonViService } from '@modules/shared/services/don-vi.service';
import { ElnChuyenMucService } from '@modules/shared/services/elearning-chuyen-muc.service';
import { HttpParamsHeplerService } from '@core/services/http-params-hepler.service';
import { HelperService } from '@core/services/helper.service';
import { UserService } from '@core/services/user.service';
import { FileService } from '@core/services/file.service';
import { of } from 'rxjs';

describe('CanboKiemthuComponent', () => {
    let component: CanboKiemthuComponent;
    let fixture: ComponentFixture<CanboKiemthuComponent>;

    const mockNotificationService = {
        isProcessing: jasmine.createSpy('isProcessing'),
        toastSuccess: jasmine.createSpy('toastSuccess'),
        toastError: jasmine.createSpy('toastError'),
        toastWarning: jasmine.createSpy('toastWarning'),
        confirmDelete: jasmine.createSpy('confirmDelete').and.returnValue(Promise.resolve(true)),
        openSideNavigationMenu: jasmine.createSpy('openSideNavigationMenu'),
        closeSideNavigationMenu: jasmine.createSpy('closeSideNavigationMenu')
    };

    const mockAuthService = {
        user: { id: 1 },
        userHasRole: jasmine.createSpy('userHasRole').and.returnValue(true),
        hasRouter: jasmine.createSpy('hasRouter').and.returnValue(false)
    };

    const mockElnKhoaHocService = {
        getKhoaHocByPageNew_2: jasmine.createSpy('getKhoaHocByPageNew_2').and.returnValue(of({ data: [], recordsFiltered: 0 }))
    };

    const mockCoursePlanActivitiesService = {
        getCoursePlanActivitiesByPageNew: jasmine.createSpy('getCoursePlanActivitiesByPageNew').and.returnValue(of({ data: [], recordsFiltered: 0 })),
        query: jasmine.createSpy('query').and.returnValue(of([]))
    };

    const mockElngUserProfileService = {
        getUserProfileByPageNewV2: jasmine.createSpy('getUserProfileByPageNewV2').and.returnValue(of({ data: [], recordsFiltered: 0 }))
    };

    const mockCourseTesterDucService = {
        getCourseTesterByPageNew: jasmine.createSpy('getCourseTesterByPageNew').and.returnValue(of({ data: [], recordsFiltered: 0 })),
        addCourseTester: jasmine.createSpy('addCourseTester').and.returnValue(of({})),
        deleteCourseTester: jasmine.createSpy('deleteCourseTester').and.returnValue(of({}))
    };

    const mockCourseQuestionsService = {
        query: jasmine.createSpy('query').and.returnValue(of([]))
    };

    const mockCourseTesterSessionService = {
        query: jasmine.createSpy('query').and.returnValue(of([]))
    };

    const mockCourseTesterResultsService = {
        query: jasmine.createSpy('query').and.returnValue(of([]))
    };

    const mockDonViService = {
        getDonViByCols: jasmine.createSpy('getDonViByCols').and.returnValue(of([]))
    };

    const mockElnChuyenMucService = {
        getElnChuyenMucByCols: jasmine.createSpy('getElnChuyenMucByCols').and.returnValue(of([]))
    };

    const mockHttpParamsHeplerService = {
        paramsConditionBuilder: jasmine.createSpy('paramsConditionBuilder').and.returnValue({
            set: jasmine.createSpy('set').and.returnValue({
                set: jasmine.createSpy('set').and.returnValue({
                    set: jasmine.createSpy('set').and.returnValue({})
                })
            })
        })
    };

    const mockHelperService = {};
    const mockUserService = {};
    const mockFileService = {};

    beforeEach(async () => {
        mockCourseTesterDucService.getCourseTesterByPageNew.calls.reset();
        mockCourseTesterDucService.getCourseTesterByPageNew.and.returnValue(of({ data: [], recordsFiltered: 0 }));
        mockCourseQuestionsService.query.calls.reset();
        mockCourseQuestionsService.query.and.returnValue(of([]));
        mockCoursePlanActivitiesService.query.calls.reset();
        mockCoursePlanActivitiesService.query.and.returnValue(of([]));
        mockCourseTesterSessionService.query.calls.reset();
        mockCourseTesterSessionService.query.and.returnValue(of([]));
        mockCourseTesterResultsService.query.calls.reset();
        mockCourseTesterResultsService.query.and.returnValue(of([]));

        await TestBed.configureTestingModule({
            imports: [CanboKiemthuComponent],
            providers: [
                { provide: NotificationService, useValue: mockNotificationService },
                { provide: AuthService, useValue: mockAuthService },
                { provide: ElnKhoaHocService, useValue: mockElnKhoaHocService },
                { provide: CoursePlanActivitiesService, useValue: mockCoursePlanActivitiesService },
                { provide: ElngUserProfileService, useValue: mockElngUserProfileService },
                { provide: CourseTesterDucService, useValue: mockCourseTesterDucService },
                { provide: CourseQuestionsService, useValue: mockCourseQuestionsService },
                { provide: CourseTesterSessionService, useValue: mockCourseTesterSessionService },
                { provide: CourseTesterResultsService, useValue: mockCourseTesterResultsService },
                { provide: DonViService, useValue: mockDonViService },
                { provide: ElnChuyenMucService, useValue: mockElnChuyenMucService },
                { provide: HttpParamsHeplerService, useValue: mockHttpParamsHeplerService },
                { provide: HelperService, useValue: mockHelperService },
                { provide: UserService, useValue: mockUserService },
                { provide: FileService, useValue: mockFileService }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(CanboKiemthuComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should load unique tester counts for the current course page using include', () => {
        const courseTesterService = TestBed.inject(CourseTesterDucService) as jasmine.SpyObj<CourseTesterDucService>;
        const records = [
            { course_id: 1, user_id: 10 },
            { course_id: 1, user_id: 10 },
            { course_id: 1, user_id: 11 },
            { course_id: 2, user_id: 12 }
        ];
        courseTesterService.getCourseTesterByPageNew = jasmine.createSpy('getCourseTesterByPageNew')
            .and.returnValue(of({ data: records, recordsFiltered: records.length }));

        component.loadCourseTesterCounts([1, 2]);

        const condition = courseTesterService.getCourseTesterByPageNew.calls.mostRecent().args[0] as any;
        expect(condition.set).toEqual([
            { label: 'include', value: '1,2' },
            { label: 'include_by', value: 'course_id' },
            { label: 'limit', value: '-1' },
            { label: 'select', value: 'course_id,user_id' }
        ]);
        expect(component.courseTesterCountByCourseId[1]).toBe(2);
        expect(component.courseTesterCountByCourseId[2]).toBe(1);
    });

    it('should skip tester count request when the current course page is empty', () => {
        const courseTesterService = TestBed.inject(CourseTesterDucService) as jasmine.SpyObj<CourseTesterDucService>;

        component.loadCourseTesterCounts([]);

        expect(courseTesterService.getCourseTesterByPageNew).not.toHaveBeenCalled();
    });

    it('should build passed and failed lesson chips from batched course data', () => {
        const testers = [
            { id: 101, user_id: 10, course_id: 1, course_plan_activity_id: 11, week: 1, status: 1 },
            { id: 102, user_id: 10, course_id: 1, course_plan_activity_id: 12, week: 2, status: 1 }
        ];
        const questions = [
            { id: 1001, course_id: 1, group_id: 0, question_type: 'radio', reference_id: 111, status: 0, old_status: 0 },
            { id: 1002, course_id: 1, group_id: 0, question_type: 'radio', reference_id: 111, status: 0, old_status: 0 },
            { id: 2001, course_id: 1, group_id: 0, question_type: 'radio', reference_id: 112, status: 0, old_status: 0 },
            { id: 2002, course_id: 1, group_id: 0, question_type: 'radio', reference_id: 112, status: 0, old_status: 0 }
        ];
        const cdr = [
            { id: 111, parent_id: 11, type: 'ACTIVITY_CDR', cdr_cauhoi: { status: 1 } },
            { id: 112, parent_id: 12, type: 'ACTIVITY_CDR', cdr_cauhoi: { status: 1 } }
        ];
        const sessions = [
            { course_tester_id: 101, status: 1, structure: { map: [1001, 1002] } },
            { course_tester_id: 102, status: 1, structure: { map: [2001] } }
        ];
        const results = [
            { course_tester_id: 101, question_id: 1001, result: 1 },
            { course_tester_id: 101, question_id: 1002, result: 1 }
        ];

        component.selectedCourse = { id: 1, av: 0 } as any;
        component.selectedCourseId = 1;
        component.listPlans = [
            { id: 11, course_id: 1, week: 1 },
            { id: 12, course_id: 1, week: 2 }
        ] as any;
        mockCourseTesterDucService.getCourseTesterByPageNew.and.returnValue(of({ data: testers, recordsFiltered: 2 }));
        mockCourseQuestionsService.query.and.returnValue(of(questions));
        mockCoursePlanActivitiesService.query.and.returnValue(of(cdr));
        mockCourseTesterSessionService.query.and.returnValue(of(sessions));
        mockCourseTesterResultsService.query.and.returnValue(of(results));

        component.loadCourseTesters();

        const progress = component.groupedTesters[0].lessonProgress;
        expect(progress[0].displayLabel).toBe('Bài 1: 2/2');
        expect(progress[0].isPassed).toBeTrue();
        expect(progress[0].chipClass).toBe('week-chip--passed');
        expect(progress[1].displayLabel).toBe('Bài 2: 1/2');
        expect(progress[1].isPassed).toBeFalse();
        expect(progress[1].chipClass).toBe('week-chip--failed');
        expect(component.groupedTesters[0].questionProgressText).toBe('Bài 1: 2/2; Bài 2: 1/2');
        expect(component.groupedTesters[0].questionProgressSummary).toBe('3/4');
    });

    it('should keep results isolated by course tester id', () => {
        const testers = [
            { id: 101, user_id: 10, course_id: 1, course_plan_activity_id: 11, week: 1, status: 1 },
            { id: 201, user_id: 20, course_id: 1, course_plan_activity_id: 11, week: 1, status: 1 }
        ];
        const questions = [
            { id: 1001, course_id: 1, group_id: 0, question_type: 'radio', reference_id: 111, status: 0, old_status: 0 }
        ];

        component.selectedCourse = { id: 1, av: 0 } as any;
        component.selectedCourseId = 1;
        component.listPlans = [{ id: 11, course_id: 1, week: 1 }] as any;
        mockCourseTesterDucService.getCourseTesterByPageNew.and.returnValue(of({ data: testers, recordsFiltered: 2 }));
        mockCourseQuestionsService.query.and.returnValue(of(questions));
        mockCoursePlanActivitiesService.query.and.returnValue(of([
            { id: 111, parent_id: 11, type: 'ACTIVITY_CDR', cdr_cauhoi: { status: 1 } }
        ]));
        mockCourseTesterSessionService.query.and.returnValue(of([]));
        mockCourseTesterResultsService.query.and.returnValue(of([
            { course_tester_id: 101, question_id: 1001, result: 1 }
        ]));

        component.loadCourseTesters();

        const testerTen = component.groupedTesters.find(group => group.user_id === 10)!;
        const testerTwenty = component.groupedTesters.find(group => group.user_id === 20)!;
        expect(testerTen.lessonProgress[0].isPassed).toBeTrue();
        expect(testerTwenty.lessonProgress[0].isPassed).toBeFalse();
    });
});
