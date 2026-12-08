import { ChangeDetectorRef , Component , OnDestroy , OnInit } from '@angular/core';
import { ElnKhoaHoc , EXAMFORMAT } from '@shared/models/elng-khoa-hoc';
import { CoursePlanActivities } from '@shared/models/course-plan-activities';
import { ElnKhoaHocService } from '@shared/services/elearning-khoa-hoc.service';
import { UserService } from '@core/services/user.service';
import { AuthService } from '@core/services/auth.service';
import { Router } from '@angular/router';
import { NotificationService } from '@core/services/notification.service';
import { CoursePlanActivitiesService } from '@shared/services/course-plan-activities.service';
import { ConfigsService } from '@shared/services/configs.service';
import { ConditionOption } from '@shared/models/condition-option';
import { IctuPaginator , IctuQueryParams , OvicConditionParam , OvicQueryCondition } from '@core/models/dto';
import { EMPTY , catchError , finalize , forkJoin , from , mergeMap , Observable , of , Subject , Subscription , switchMap , takeUntil } from 'rxjs';
import { MatListModule , MatSelectionListChange } from '@angular/material/list';
import { CourseTesters } from '@shared/models/course-testers';
import { CourseTestersService } from '@shared/services/course-testers.service';
import { map } from 'rxjs/operators';
import { User } from '@core/models/user';
import { TimeForTest } from '@modules/kiem-thu-ngan-hang-cau-hoi/models/time-for-test';
import { CourseTesterSessionService } from '@shared/services/course-tester-session.service';
import { CourseTesterSession , CourseTesterSessionStructure , courseTesterSessionStructureCounter } from '@shared/models/course-tester-session';
import { Configs } from '@shared/models/configs';
import { CourseQuestions } from '@shared/models/course-questions';
import { CourseQuestionsService } from '@shared/services/course-questions.service';
import { CommonModule } from '@angular/common';
import { FormsModule , ReactiveFormsModule } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { ProgressBarModule } from 'primeng/progressbar';
import { ButtonModule } from 'primeng/button';
import { RippleModule } from 'primeng/ripple';
import { CourseTesterResultsService } from '@shared/services/course-tester-results.service';
import { CourseTesterResults } from '@shared/models/course-tester-results';
import { arrayShuffle } from '@modules/admin/features/cauhoi-tracnghiem/models/bank-questions';

interface CourseTestersExtend extends CourseTesters {
	coursePlanActivities : CoursePlanActivities;
}

interface TeacherTestInfo extends Pick<ElnKhoaHoc , 'id' | 'title' | 'maso' | 'av'> {
	courseTesters : CourseTestersExtend[];
	userCreatorPlan : User;
	subInfo : string;
	metadataMissing : boolean;
}

type BlockState = 'loading' | 'success' | 'empty' | 'error' | 'onwaiting';

interface SubjectSection {
	data : TeacherTestInfo[];
	selected : TeacherTestInfo;
	state : BlockState;
}

interface GridSection {
	data : GridSectionCell[];
	state : BlockState;
}

interface GridSectionCell {
	sessions : CourseTesterSession[];
	newSession : Partial<CourseTesterSession>;
	courseTester : CourseTestersExtend;
	passed : boolean;
	verify : boolean;
	canDo : boolean;
	pendingCdr : number;
	blockedReason : string;
	report : {
		know : number;
		understand : number;
		apply : number;
		analysis : number;
		totalQuestions : number;
		numberOfTestedQuestion : number;
		numberOfPendingQuestion : number;
		tried : number;
		bestResult : number;
		requirement : number;
	};
	listCdr : CoursePlanActivities[];
	questions : CourseQuestions[];
}

interface ReviewTestSession {
	displayModal : boolean;
	cell : GridSectionCell;
	session : CourseTesterSession;
}

interface LectureCheckTestDto {
	courseTesters : CourseTesters[];
	courses : ElnKhoaHoc[];
	coursePlanActivities : CoursePlanActivities[];
	users : User[];
}

interface SessionTestReport {
	totalQuestions : CourseQuestions[];
	answeredQuestions : CourseQuestions[];
	passedQuestions : CourseQuestions[];
	needTestQuestions : CourseQuestions[];
}

@Component( {
	standalone  : true ,
	imports     : [ CommonModule , ReactiveFormsModule , FormsModule , DialogModule , ProgressBarModule , MatListModule , ButtonModule , RippleModule ] ,
	selector    : 'app-giang-vien-test' ,
	templateUrl : './giang-vien-test.component.html' ,
	styleUrls   : [ './giang-vien-test.component.css' ]
} )
export class GiangVienTestComponent implements OnInit , OnDestroy {

	menu : SubjectSection = { data : [] , selected : null , state : 'loading' };

	grid : GridSection = { data : [] , state : 'onwaiting' };

	timeForTest : TimeForTest = { MONKHAC : {} , PASSED : 100 , TIENGANH : {} };

	loading : boolean = false;

	review : ReviewTestSession = { displayModal : false , cell : null , session : null };

	private readonly onDestroy$ : Subject<void> = new Subject<void>();

	private menuRequest : Subscription;

	private gridRequest : Subscription;

	constructor (
		private elnKhoaHocService : ElnKhoaHocService ,
		private userService : UserService ,
		private auth : AuthService ,
		private notificationService : NotificationService ,
		private router : Router ,
		private coursePlanActivitiesService : CoursePlanActivitiesService ,
		private configsService : ConfigsService ,
		private courseQuestionsService : CourseQuestionsService ,
		private courseTestersService : CourseTestersService ,
		private cdr : ChangeDetectorRef ,
		private courseTesterSessionService : CourseTesterSessionService ,
		private courseTesterResultsService : CourseTesterResultsService
	) {
	}

	ngOnInit () : void {
		this.loadMenu();
	}

	ngOnDestroy () : void {
		this.onDestroy$.next();
		this.onDestroy$.complete();
	}

	private loadMenu () : void {
		this.menuRequest?.unsubscribe();
		this.gridRequest?.unsubscribe();
		this.menu = { data : [] , selected : null , state : 'loading' };
		this.grid = { data : [] , state : 'onwaiting' };
		this.menuRequest = this.courseTestersService.receiveAssignedTest( this.auth.user.id ).pipe(
			mergeMap( ( courseTesters : CourseTesters[] ) => this.loadCourseFromCourseTester( courseTesters || [] ) ) ,
			mergeMap( ( response : LectureCheckTestDto ) => this.loadAssignedTeachersFromCourses( response ) ) ,
			map( ( { courseTesters , courses , coursePlanActivities , users } : LectureCheckTestDto ) : TeacherTestInfo[] => {
				const courseIds : number[] = [ ... new Set( courseTesters.map( tester => tester.course_id ).filter( id => Number.isInteger( id ) && id > 0 ) ) ];
				return courseIds.map( ( courseId : number ) : TeacherTestInfo => {
					const course : ElnKhoaHoc = courses.find( item => item.id === courseId );
					const userCreatorPlan : User = users.find( user => user.id === course?.creator_plan_id );
					let info : string = '';
					if ( course?.params ) {
						const exam : string = EXAMFORMAT.find( item => item.key === course.params.exam_format )?.label || 'Chưa có thông tin';
						info = ' - TC: ' + ( course.params.sotinchi || 0 ) + '-' + ( course.params.sotinchi_th || 0 ) + ' - ' + exam;
					}
					return {
						id : courseId ,
						title : course?.title || 'Môn học #' + courseId ,
						maso : course?.maso || 'Chưa có mã' ,
						av : course?.av || 0 ,
						metadataMissing : ! course ,
						courseTesters : courseTesters.filter( tester => tester.course_id === courseId ).map( tester => ( {
							... tester ,
							coursePlanActivities : coursePlanActivities.find( activity => activity.id === tester.course_plan_activity_id )
						} ) ) ,
						userCreatorPlan ,
						subInfo : course ? ( userCreatorPlan?.display_name || 'Chưa có giảng viên' ) + info : 'Thiếu thông tin môn học; vui lòng liên hệ quản trị viên'
					};
				} );
			} ) ,
			takeUntil( this.onDestroy$ )
		).subscribe( {
			next : ( courses : TeacherTestInfo[] ) : void => {
				this.menu.data = courses;
				this.menu.state = courses.length ? 'success' : 'empty';
				this.cdr.markForCheck();
			} ,
			error : () : void => {
				this.menu.state = 'error';
				this.cdr.markForCheck();
			}
		} );
	}

	reloadMenu () : void {
		this.loadMenu();
	}

	private loadCourseFromCourseTester ( courseTesters : CourseTesters[] ) : Observable<LectureCheckTestDto> {
		courseTesters = courseTesters.filter( tester => tester && tester.user_id === this.auth.user.id && Number.isInteger( tester.id ) && tester.id > 0 && Number.isInteger( tester.course_id ) && tester.course_id > 0 );
		if ( ! courseTesters.length ) {
			return of( { courseTesters : [] , courses : [] , coursePlanActivities : [] , users : [] } );
		}
		const queryParams : IctuQueryParams = {
			include : [ ... new Set( courseTesters.map( tester => tester.course_id ) ) ].join( ',' ) ,
			include_by : 'id' ,
			limit : -1 ,
			paged : 1
		};
		const activityIds : number[] = [ ... new Set( courseTesters.map( tester => tester.course_plan_activity_id ).filter( id => Number.isInteger( id ) && id > 0 ) ) ];
		const conditions : ConditionOption = {
			condition : [] ,
			set : [
				{ label : 'limit' , value : '-1' } ,
				{ label : 'include' , value : activityIds.join( ',' ) } ,
				{ label : 'include_by' , value : 'id' }
			] ,
			page : null
		};
		return forkJoin( {
			courseTesters : of( courseTesters ) ,
			courses : this.elnKhoaHocService.get<ElnKhoaHoc>( [] , queryParams ).pipe( map( ( response : IctuPaginator<ElnKhoaHoc> ) => response.data || [] ) ) ,
			coursePlanActivities : activityIds.length ? this.coursePlanActivitiesService.getCoursePlanActivitiesByPageNew( conditions ).pipe( map( response => response.data || [] ) ) : of( [] ) ,
			users : of( [] )
		} );
	}

	private loadAssignedTeachersFromCourses ( preLoadedData : LectureCheckTestDto ) : Observable<LectureCheckTestDto> {
		const teacherIds : number[] = [ ... new Set( preLoadedData.courses.map( course => course.creator_plan_id ).filter( id => Number.isInteger( id ) && id > 0 ) ) ];
		const conditions : ConditionOption = {
			condition : [] ,
			set : [
				{ label : 'limit' , value : '-1' } ,
				{ label : 'include' , value : teacherIds.join( ',' ) } ,
				{ label : 'include_by' , value : 'id' }
			] ,
			page : null
		};
		return teacherIds.length ? this.userService.getUserByPageNew( conditions ).pipe(
			map( response => ( { ... preLoadedData , users : response.data || [] } ) ) ,
			catchError( () => {
				this.notificationService.toastWarning( 'Không tải được thông tin giảng viên; danh sách phân công vẫn được hiển thị' );
				return of( { ... preLoadedData , users : [] } );
			} )
		) : of( preLoadedData );
	}

	onSelectCourse ( event : MatSelectionListChange ) : void {
		this.menu.selected = event.options[ 0 ]?.value || null;
		this.collectTestReports();
	}

	private getCorrectResults ( courseTesters : CourseTestersExtend[] ) : Observable<CourseTesterResults[]> {
		if ( ! courseTesters.length ) {
			return of( [] );
		}
		const conditions : OvicConditionParam[] = [ { conditionName : 'result' , condition : OvicQueryCondition.equal , value : '1' } ];
		const queryParams : IctuQueryParams = {
			limit : -1 ,
			paged : 1 ,
			select : 'id,result,course_tester_id,question_id' ,
			include_by : 'course_tester_id' ,
			include : courseTesters.map( tester => tester.id ).join( ',' ) ,
			groupby : 'question_id'
		};
		return this.courseTesterResultsService.query<CourseTesterResults>( conditions , queryParams );
	}

	private getCourseQuestionsByCourseID ( courseID : number ) : Observable<CourseQuestions[]> {
		const conditions : OvicConditionParam[] = [
			{ conditionName : 'course_id' , condition : OvicQueryCondition.equal , value : courseID.toString() } ,
			{ conditionName : 'reference' , condition : OvicQueryCondition.equal , value : 'course_plan_activities' , orWhere : 'and' } ,
			{ conditionName : 'status' , condition : OvicQueryCondition.notEqual , value : '-3' , orWhere : 'and' }
		];
		return this.courseQuestionsService.query<CourseQuestions>( conditions , {
			limit : -1 , paged : 1 , select : 'id,cdr,group_id,question_type,reference_id,status,old_status'
		} );
	}

	private getPlanActivitiesByIDs ( courseTesters : CourseTestersExtend[] ) : Observable<CoursePlanActivities[]> {
		const parentIds : number[] = [ ... new Set( courseTesters.map( tester => tester.coursePlanActivities?.id ).filter( id => Number.isInteger( id ) && id > 0 ) ) ];
		if ( ! parentIds.length ) {
			return of( [] );
		}
		const conditions : OvicConditionParam[] = [
			{ conditionName : 'type' , condition : OvicQueryCondition.equal , value : 'ACTIVITY_CDR' } ,
			{ conditionName : 'status' , condition : OvicQueryCondition.notEqual , value : '-3' , orWhere : 'and' }
		];
		return this.coursePlanActivitiesService.query<CoursePlanActivities>( conditions , {
			limit : -1 , paged : 1 , include : parentIds.join( ',' ) , include_by : 'parent_id' ,
			select : 'id,week,parent_id,course_id,kyhieu,ma_cdr,type,cdr_cauhoi'
		} );
	}

	private getCourseTesterSessions ( userID : number , courseID : number ) : Observable<CourseTesterSession[]> {
		const conditions : OvicConditionParam[] = [
			{ conditionName : 'user_id' , condition : OvicQueryCondition.equal , value : userID.toString() } ,
			{ conditionName : 'course_id' , condition : OvicQueryCondition.equal , value : courseID.toString() , orWhere : 'and' }
		];
		return this.courseTesterSessionService.query<CourseTesterSession>( conditions , { limit : -1 , paged : 1 } );
	}

	private getTimeForTestConfig () : Observable<Configs> {
		const conditions : OvicConditionParam[] = [ { conditionName : 'config_key' , value : 'TIME_FOR_TEST' , condition : OvicQueryCondition.equal } ];
		return this.configsService.query<Configs>( conditions , { limit : 1 , paged : 1 } ).pipe(
			map( ( response : Configs[] ) : Configs => response?.[ 0 ] || null )
		);
	}

	private isAnswerableQuestion ( question : CourseQuestions , av : number ) : boolean {
		return question.group_id !== 0 || ( av !== 1 && av !== 4 && ! [ 'group-input' , 'group-radio' , 'grouping' , 'drag_drop' ].includes( question.question_type ) );
	}

	private isQuestionApproved ( question : CourseQuestions , questionsById : Map<number , CourseQuestions> ) : boolean {
		const parent : CourseQuestions = questionsById.get( question.group_id );
		return question.status === 1 || question.old_status === 1 || parent?.status === 1 || parent?.old_status === 1;
	}

	private buildSessionTestReport ( questions : CourseQuestions[] , sessions : CourseTesterSession[] , correctIds : Set<number> , av : number ) : SessionTestReport {
		const questionsById : Map<number , CourseQuestions> = new Map( questions.map( question => [ question.id , question ] ) );
		const testedIds : Set<number> = new Set();
		sessions.filter( session => session.status === 1 ).forEach( session => {
			( session.structure?.map || [] ).forEach( id => testedIds.add( id ) );
		} );
		const report : SessionTestReport = { totalQuestions : [] , answeredQuestions : [] , passedQuestions : [] , needTestQuestions : [] };
		questions.forEach( question => {
			if ( ! this.isAnswerableQuestion( question , av ) ) {
				return;
			}
			report.totalQuestions.push( question );
			if ( correctIds.has( question.id ) || this.isQuestionApproved( question , questionsById ) ) {
				report.passedQuestions.push( question );
				report.answeredQuestions.push( question );
			}
			else {
				if ( testedIds.has( question.id ) ) {
					report.answeredQuestions.push( question );
				}
				report.needTestQuestions.push( question );
			}
		} );
		return report;
	}

	private expandSessionQuestions ( questions : CourseQuestions[] , needTestQuestions : CourseQuestions[] ) : CourseQuestions[] {
		const questionsById : Map<number , CourseQuestions> = new Map( questions.map( question => [ question.id , question ] ) );
		const ids : Set<number> = new Set();
		// Màn hình làm bài yêu cầu trả lời mọi câu con trong map, kể cả grouping/drag_drop.
		// Chỉ giữ các câu con cần test; câu cha cung cấp nội dung và phương án chung.
		needTestQuestions.forEach( question => {
			if ( question.group_id && questionsById.has( question.group_id ) ) {
				ids.add( question.group_id );
			}
			ids.add( question.id );
		} );
		return [ ... ids ].map( id => questionsById.get( id ) );
	}

	private buildNextSession ( courseTester : CourseTestersExtend , sessions : CourseTesterSession[] , questions : CourseQuestions[] , needTestQuestions : CourseQuestions[] , av : number , userID : number ) : Partial<CourseTesterSession> {
		const structure : CourseTesterSessionStructure = courseTesterSessionStructureCounter( needTestQuestions , av );
		structure.map = arrayShuffle<number>( this.expandSessionQuestions( questions , needTestQuestions ).map( question => question.id ) );
		return {
			av , user_id : userID , course_tester_id : courseTester.id ,
			course_plan_activity_id : courseTester.course_plan_activity_id , course_id : courseTester.course_id ,
			total_questions : needTestQuestions.length , week : courseTester.week ,
			round : sessions.reduce( ( maxRound , session ) => Math.max( maxRound , session.round || 0 ) , 0 ) + 1 ,
			passing_score : 100 , passed : 0 , score : 0 , status : 0 , structure
		};
	}

	private isCourseTesterActive ( tester : CourseTesters , courseID : number , userID : number ) : boolean {
		return !! tester && Number.isInteger( tester.id ) && tester.id > 0 && tester.status === 1 &&
			tester.user_id === userID && tester.course_id === courseID &&
			Number.isInteger( tester.course_plan_activity_id ) && tester.course_plan_activity_id > 0;
	}

	private buildGridCell ( courseTester : CourseTestersExtend , course : TeacherTestInfo , userID : number , allSessions : CourseTesterSession[] , allQuestions : CourseQuestions[] , activities : CoursePlanActivities[] , correctIds : Set<number> ) : GridSectionCell {
		const sessions : CourseTesterSession[] = allSessions.filter( session => session.course_tester_id === courseTester.id && session.user_id === userID && session.course_id === course.id );
		const listCdr : CoursePlanActivities[] = activities.filter( activity => activity.parent_id === courseTester.coursePlanActivities?.id && activity.type === 'ACTIVITY_CDR' );
		const cdrIds : Set<number> = new Set( listCdr.map( activity => activity.id ) );
		const questions : CourseQuestions[] = [ ... new Map( allQuestions.filter( question => cdrIds.has( question.reference_id ) ).map( question => [ question.id , question ] ) ).values() ];
		const questionIds : Set<number> = new Set( questions.map( question => question.id ) );
		const invalidQuestions : boolean = questions.some( question => ! Number.isInteger( question.id ) || question.id <= 0 || ( question.group_id !== 0 && ! questionIds.has( question.group_id ) ) );
		const report : SessionTestReport = this.buildSessionTestReport( questions , sessions , correctIds , course.av );
		const newSession : Partial<CourseTesterSession> = this.buildNextSession( courseTester , sessions , questions , report.needTestQuestions , course.av , userID );
		const structure : CourseTesterSessionStructure = courseTesterSessionStructureCounter( report.totalQuestions , course.av );
		const pendingCdr : number = listCdr.filter( cdr => cdr.cdr_cauhoi?.[ 'status' ] !== 1 ).length;
		const verify : boolean = !! courseTester.coursePlanActivities && listCdr.length > 0 && pendingCdr === 0;
		let blockedReason : string = '';
		if ( course.metadataMissing ) {
			blockedReason = 'Thiếu thông tin môn học';
		}
		else if ( ! courseTester.coursePlanActivities ) {
			blockedReason = 'Thiếu kế hoạch bài học của phân công';
		}
		else if ( ! this.isCourseTesterActive( courseTester , course.id , userID ) ) {
			blockedReason = courseTester.status === 2 ? 'Phân công kiểm thử đã đóng' : 'Phân công chưa mở hoặc không hợp lệ';
		}
		else if ( ! listCdr.length ) {
			blockedReason = 'Chưa có chuẩn đầu ra cho bài học';
		}
		else if ( ! verify ) {
			blockedReason = 'Có ' + pendingCdr + ' CĐR chưa đạt';
		}
		else if ( invalidQuestions ) {
			blockedReason = 'Dữ liệu câu hỏi không hợp lệ hoặc thiếu câu cha';
		}
		else if ( ! report.totalQuestions.length ) {
			blockedReason = 'Chưa có câu hỏi cần kiểm thử';
		}
		const passed : boolean = ! course.metadataMissing && ! invalidQuestions && report.totalQuestions.length > 0 && report.needTestQuestions.length === 0;
		return {
			questions , sessions , newSession , courseTester , listCdr , verify , passed , pendingCdr , blockedReason ,
			canDo : ! blockedReason && ! passed && report.needTestQuestions.length > 0 && newSession.structure.map.length > 0 ,
			report : {
				bestResult : sessions.length ? Math.max( ... sessions.map( session => session.score || 0 ) ) : 0 ,
				requirement : 100 , tried : sessions.filter( session => session.status > 0 ).length ,
				totalQuestions : report.totalQuestions.length , numberOfTestedQuestion : report.answeredQuestions.length ,
				numberOfPendingQuestion : report.needTestQuestions.length ,
				analysis : structure.analysis , apply : structure.apply , understand : structure.understand , know : structure.know
			}
		};
	}

	collectTestReports () : void {
		this.gridRequest?.unsubscribe();
		this.grid.data = [];
		const course : TeacherTestInfo = this.menu.selected;
		if ( ! course ) {
			this.grid.state = 'onwaiting';
			return;
		}
		const courseTesters : CourseTestersExtend[] = course.courseTesters || [];
		if ( ! courseTesters.length ) {
			this.grid.state = 'empty';
			return;
		}
		const userID : number = this.auth.user.id;
		this.grid.state = 'loading';
		this.gridRequest = forkJoin( {
			config : this.getTimeForTestConfig() ,
			courseTesterSessions : this.getCourseTesterSessions( userID , course.id ) ,
			courseQuestions : this.getCourseQuestionsByCourseID( course.id ) ,
			coursePlanActivities : this.getPlanActivitiesByIDs( courseTesters ) ,
			courseTesterResults : this.getCorrectResults( courseTesters )
		} ).pipe(
			map( ( { config , courseTesterSessions , courseQuestions , coursePlanActivities , courseTesterResults } ) : GridSectionCell[] => {
				this.timeForTest = {
					MONKHAC : config?.params?.[ 'MONKHAC' ] || {} ,
					TIENGANH : config?.params?.[ 'TIENGANH' ] || {} ,
					PASSED : 100
				};
				const correctIds : Set<number> = new Set( ( courseTesterResults || [] ).map( result => result.question_id ) );
				return courseTesters.map( tester => this.buildGridCell( tester , course , userID , courseTesterSessions || [] , courseQuestions || [] , coursePlanActivities || [] , correctIds ) );
			} ) ,
			takeUntil( this.onDestroy$ )
		).subscribe( {
			next : ( cells : GridSectionCell[] ) : void => {
				this.grid.data = cells;
				this.grid.state = cells.length ? 'success' : 'empty';
				this.cdr.markForCheck();
			} ,
			error : () : void => {
				this.grid.data = [];
				this.grid.state = 'error';
				this.cdr.markForCheck();
			}
		} );
	}

	reCollectData () : void {
		this.collectTestReports();
	}

	private getLatestOpenSession ( sessions : CourseTesterSession[] , tester : CourseTesters , userID : number ) : CourseTesterSession {
		return sessions.filter( session => session.status === 0 && session.course_tester_id === tester.id && session.user_id === userID && session.course_id === tester.course_id && Number.isInteger( session.id ) && session.id > 0 )
			.sort( ( first , second ) => ( second.round || 0 ) - ( first.round || 0 ) || second.id - first.id )[ 0 ] || null;
	}

	doTest ( cell : GridSectionCell ) : void {
		if ( this.loading ) {
			return;
		}
		const userID : number = this.auth.user.id;
		const courseID : number = this.menu.selected?.id;
		const structureMap : number[] = cell?.newSession?.structure?.map || [];
		if ( ! cell || ! this.isCourseTesterActive( cell.courseTester , courseID , userID ) ) {
			this.notificationService.toastWarning( 'Phân công kiểm thử chưa mở hoặc không hợp lệ' );
			return;
		}
		if ( cell.passed || ! cell.report.numberOfPendingQuestion || ! cell.newSession?.total_questions ) {
			this.notificationService.toastWarning( 'Không còn câu hỏi cần kiểm thử' );
			return;
		}
		if ( ! cell.verify || ! cell.canDo || ! structureMap.length || structureMap.some( id => ! Number.isInteger( id ) || id <= 0 ) ) {
			this.notificationService.toastWarning( cell.blockedReason || 'Dữ liệu kiểm thử chưa sẵn sàng' );
			return;
		}
		const conditions : OvicConditionParam[] = [
			{ conditionName : 'user_id' , condition : OvicQueryCondition.equal , value : userID.toString() } ,
			{ conditionName : 'course_tester_id' , condition : OvicQueryCondition.equal , value : cell.courseTester.id.toString() , orWhere : 'and' }
		];
		this.loading = true;
		forkJoin( {
			tester : this.courseTestersService.get( cell.courseTester.id ) ,
			sessions : this.courseTesterSessionService.query<CourseTesterSession>( conditions , { limit : -1 , paged : 1 } )
		} ).pipe(
			switchMap( ( { tester , sessions } ) : Observable<number> => {
				if ( ! this.isCourseTesterActive( tester , courseID , userID ) || tester.id !== cell.courseTester.id || tester.course_plan_activity_id !== cell.courseTester.course_plan_activity_id || tester.week !== cell.courseTester.week ) {
					cell.canDo = false;
					cell.blockedReason = 'Phân công đã thay đổi hoặc đã đóng; vui lòng tải lại';
					this.notificationService.toastWarning( cell.blockedReason );
					return EMPTY;
				}
				cell.sessions = ( sessions || [] ).filter( session => session.course_tester_id === tester.id && session.user_id === userID && session.course_id === courseID );
				const openSession : CourseTesterSession = this.getLatestOpenSession( cell.sessions , tester , userID );
				if ( openSession ) {
					return of( openSession.id );
				}
				const nextSession : Partial<CourseTesterSession> = {
					... cell.newSession ,
					round : cell.sessions.reduce( ( maxRound , session ) => Math.max( maxRound , session.round || 0 ) , 0 ) + 1
				};
				return this.courseTesterSessionService.create( nextSession );
			} ) ,
			switchMap( ( id : number ) => {
				if ( ! Number.isInteger( id ) || id <= 0 ) {
					throw new Error( 'ID phiên kiểm thử không hợp lệ' );
				}
				return from( this.router.navigate( [ '/kiem-thu-ngan-hang-cau-hoi' , id ] ) );
			} ) ,
			takeUntil( this.onDestroy$ ) ,
			finalize( () => { this.loading = false; } )
		).subscribe( {
			next : ( navigated : boolean ) : void => {
				if ( ! navigated ) {
					this.notificationService.toastWarning( 'Chưa mở được phiên kiểm thử; vui lòng thử lại' );
				}
			} ,
			error : () : void => {
				this.notificationService.toastError( 'Không thể mở phiên kiểm thử. Vui lòng thử lại' );
			}
		} );
	}

	btnReviewTest ( cell : GridSectionCell ) : void {
		this.review.session = null;
		this.review.cell = cell;
		this.review.displayModal = true;
	}

	btnReviewTestChooser ( session : CourseTesterSession ) : void {
		this.review.displayModal = false;
		if ( session ) {
			this.review.session = session;
			void this.router.navigate( [ '/kiem-thu-ngan-hang-cau-hoi' , session.id ] , { queryParams : { mode : 'preview' } } );
		}
	}
}
