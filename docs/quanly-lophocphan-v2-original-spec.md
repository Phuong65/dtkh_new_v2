# Đặc tả gốc `quanly-lophocphan-v2`

## 1. Mục tiêu và nguồn sự thật

Tài liệu này mô tả hành vi thực tế của feature trong project gốc Angular 14 tại:

- `E:/New folder (3)/dtkh_v2.x/src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/`
- Git revision gốc đã đọc: `78d20612fdbcb19c2d9cf66eb730d591483a164e`
- So sánh normalized LF xác nhận ba file source trong working tree gốc trùng revision này; khác byte thô chỉ do CRLF/LF. Fingerprint SHA-256 ở dưới dùng byte của working tree gốc.
- Trạng thái route cha: `AdminRoutingModule` dùng `canActivateChild: [AdminGuard]`; `AdminGuard` kiểm tra `userCanAccess(currentRoute)` và điều hướng `/admin/content-none` nếu không được phép trước khi component lazy-load.
- TS: 1.046 dòng, SHA-256 `001d7a61790c4d4d627cf175818a14f8ec38ab49e0f831eee49e44eb88382afd`
- HTML: 361 dòng, SHA-256 `61a03ae46fca4e9d98d85f8352eb4478d3e6656f5bf1f172e4cd60f0f3b9f4fc`
- CSS: 449 dòng, SHA-256 `b3c28795fe95419842c28c837a5fb2f522a8438735f8ca68079320a723fb60ef`

Đây là **behavioral baseline** cho bản làm mới Angular 21. Tài liệu mô tả cả hành vi tốt, quirk và code thử nghiệm. Những điểm được ghi là “quirk/bug gốc” không được tự sửa trong lần rebuild nếu không có yêu cầu riêng.

> **Yêu cầu giao diện bổ sung của người dùng — ưu tiên khi rebuild:** dùng `admin-wrap-table`, `ictu-form`, các biến thể `ictu-button-*` và stylesheet của `core-new` theo mục 21. `admin-warp-table` là tên gõ nhầm; class tồn tại trong source là `admin-wrap-table`. Phần mô tả CSS/class/kích thước của bản gốc bên dưới là tài liệu đối chiếu, không bắt buộc sao chép nguyên xi giao diện cũ. Giữ nghiệp vụ, quyền, nội dung, thứ tự trường/cột và thao tác; cho phép đổi wrapper, class, màu, font, khoảng cách theo `core-new`. Mục 21 thay thế các yêu cầu cũ về giữ toàn bộ CSS/class hoặc giao diện giống từng pixel.

## 2. Vai trò của màn hình và routes

Component standalone `app-quanly-lophocphan-v2` là màn hình danh sách/quản lý lớp học phần. Cùng component được lazy-load ở path `lop-hoc-phan` của bốn module:

| Ngữ cảnh | Route parent | Hành vi quyền chính |
|---|---|---|
| Phòng đào tạo | `dao-tao` | xem, lọc khoa/GV, thêm; sửa/xóa còn phụ thuộc `canUpdate/canDelete` |
| Giảng viên | `giang-vien` | chỉ lớp có `manager_ids` chứa user hiện tại |
| Lãnh đạo khoa | `lanhdao-khoa` | lớp thuộc `donvi_chuyenmon_id`; thiếu phân khoa thì dừng |
| Lãnh đạo bộ môn | `lanhdao-bomon` | lớp thuộc `bomon_id`; thiếu phân bộ môn thì dừng |

Component cũng kiểm tra `routerAdmin = ROUTERS.admin` dù route gốc được tìm thấy trực tiếp ở bốn module trên. Link mỗi lớp đi tương đối tới `class-details?code=<class.id>`.

## 3. Contract framework gốc và map Angular 21

### 3.1 Gốc Angular/PrimeNG

Imports chính: `CommonModule`, `SharedModule`, forms, paginator, table, Material menu/icon/button, router, checkbox, `TabViewModule`, `OverlayPanelModule`. `ProgressBarModule` và `CheckboxModule` có trong metadata nhưng template hiện tại không dùng trực tiếp.

Template gốc dùng:

- `*ngIf`, `*ngFor`.
- `p-tabView` + hai `p-tabPanel`, header chỉ là marker; CSS global ẩn tab nav.
- `p-overlayPanel appendTo="body"` chứa template filter.
- `p-table`, `p-paginator`, `mat-menu`, `ngbTooltip`, `pInputText`.
- `ovic-dropdown` và `resizing-image` của project.

### 3.2 Bắt buộc khi làm mới Angular 21

| Gốc | Angular/PrimeNG 21 |
|---|---|
| `*ngIf` | `@if` với cùng biểu thức và DOM con |
| `*ngFor` | `@for`; cột track bằng `col.key`, lớp track bằng `class.id` |
| `primeng/tabview`, `p-tabView` | `primeng/tabs`, `p-tabs`, `p-tablist`, `p-tab`, `p-tabpanels`, `p-tabpanel` |
| `primeng/overlaypanel`, `p-overlayPanel` | `primeng/popover`, `p-popover` |
| CSS `.p-tabview-*` dùng chung | adapter cục bộ trong CSS feature cho host `p-tabs/p-tabpanels/p-tabpanel` |

`activeIndex_class` là source of truth. Hai nút ngoài tabs gọi `chooseStyleClass(1|0)`. Tab list của PrimeNG 21 phải ẩn, panel không active phải thực sự `display:none`, panel active giữ chiều cao 100%.

### 3.3 Widget trực tiếp và CSS dùng chung

- `ovic-dropdown` nhận `options`, `defaultValue`, `optionId`, `optionLabel`, `formField`, `placeholder`, `filter`, `showClear`, `filterBy`, `disabled`, `styleClass`, `scrollHeight`; khi chọn, nếu có `formField` thì set control rồi emit giá trị option qua `onChange`. Bản current Angular21 dùng `p-select` và truyền `[overlayOptions]="{baseZIndex:1000000}"`; không thay widget bằng native select. `ngOnChanges` so sánh option id bằng `===`, trong khi `ngOnInit` so sánh `.toString()`, nên giữ behavior lifecycle này.
- `resizing-image` nhận `default`, `formField`, `aspectRatio=2`; khi có default gọi file service lấy Blob, khi chọn file mở `AvataMakerComponent`, sau khi modal trả về set `formField` và tải lại ảnh. Đây không phải ControlValueAccessor. **Ràng buộc Angular21 hiện tại:** component standalone này đang import `BrowserModule` thay vì `CommonModule`; app root cũng import BrowserModule. Rebuild phải dùng widget thật trong kiểm thử runtime/integration hoặc ghi nhận lỗi provider duplicate nếu xuất hiện; không che bằng stub rồi kết luận production đã đúng. UI form mới dùng style core-new nhưng giữ widget và binding này.
- `NotificationService.openSideNavigationMenu` nhận `{template, size, offsetTop, name?}` và tự mặc định `name='default-menu'`; `closeSideNavigationMenu()` phát event `'close'`. Dashboard nhận settings qua observable, dùng `settings.size` để tính panel width/offset và `settings.template` để render template. `confirmDelete()` trả `Promise<boolean>` từ modal.
- CSS global bản gốc: `.layout_component_container` cao `calc(100vh - 60px)`, `.page-layout-set`, `.table-none-header`, `.table-reBorder`, `.table-scroll-able`, `.focus-row-table`, `.class-layout-bottom-headertabview .p-tabview-*`, `.ovic-over-right-section__body`. Đây là mốc đối chiếu; bản mới thay class trình bày theo mục 14, giữ các class cần cho side navigation hoặc hành vi hiện có. Không chỉnh CSS toàn cục.

## 4. State và giá trị khởi tạo

### 4.1 Quyền và identity

Constructor lấy route permission key bằng `router.url.substring(7).split('?')[0]`, sau đó:

- `hasRouter(ROUTERS.admin|daotao|lanhdao_khoa|giangvien|lanhdao_bomon)` tạo 5 flags.
- `userCanAdd`, `userCanDelete`, `userCanEdit` tạo `canAdd/canDelete/canUpdate`.
- `userId = auth.user.id`; `donviId = auth.user.donvi_id`.

`canAdd` được tính nhưng template gốc **không dùng**; nút thêm chỉ phụ thuộc `routerDaotao`. Năm flag cụ thể là `routerAdmin`, `routerDaotao`, `routerGiangvien`, `routerLanhdaokhoa`, `routerLanhdaobomon`. `AuthService.hasRouter()` dùng parent use-case của route hiện tại; `userCanAdd/Edit/Delete()` tra `_mapPms` với permission key đã cắt từ URL. Component không tự chứng thực user; route admin parent áp `AdminGuard` trước khi lazy-load màn hình.

### 4.2 Form `formClass`

| Control | Required | Ý nghĩa |
|---|---:|---|
| `category_id` | có | khoa quản lý |
| `course_id` | có | môn học |
| `name` | có | tên lớp |
| `slug` | không | sinh từ tên khi lưu |
| `course_info` | không | `{title}` của môn được chọn |
| `manager_ids` | có | giảng viên chính ở form; serialize pipe khi gửi |
| `manager_info` | không | tên GV chính có suffix ` *` |
| `user_id` | không | user hiện tại khi reset |
| `status` | không | reset thành `1` |
| `image` | không | metadata file ảnh |
| `kyhieu` | có | ký hiệu lớp |
| `sotinchi` | có | số tín chỉ |
| `namhoc` | có | dạng `YYYY_YYYY` |
| `hocky` | có | số học kỳ |
| `khoa`, `dothoc`, `nganh_bomon_id` | không | khóa mở, đợt, bộ môn |

`arrayYear` luôn gồm năm học `currentYear-1_currentYear` và `currentYear_currentYear+1`.

Các state còn lại cần giữ đúng kiểu/khởi tạo: `listClass`, `listTeacher`, `list_donvi_chuyenmon`, `listCategory`, `listCourse`, `selectedClass`, `user_profile`, `formTitle`, `emptyList` ban đầu `undefined`; `objectRoles/objectTeacher/objectFilter` ban đầu `{}`; `listNamhoc/listHocky/arrayYear/cols_class` là array; `countClass=0`; `kyhieuIsValid=slugIsValid=true`; hai `ViewChild` là paginator và template createClass.

### 4.3 Cột bảng

Thứ tự cố định: TT 50; Tên lớp 400; Môn học 300; Số tín chỉ 100; Giảng viên 250; Số ĐTGV 150; Năm học 100; Học kỳ 100. `limitList = 20`, `pageIndex = 0`, view mặc định list (`activeIndex_class = 0`).

## 5. Khởi tạo dữ liệu

`ngOnInit()` chỉ gọi `initData()`. `ngOnDestroy()` rỗng.

### 5.1 `getRolesPromise()`

- Reset `objectRoles = {}`.
- GET roles với `limit=-1`, `include=teacher`, `include_by=name`.
- Map từng role theo `objectRoles[role.name]`.
- Lỗi: tắt loading, toast lỗi kết nối dài, resolve `null` thay vì reject.

### 5.2 `initData()` — thứ tự chính xác

1. `listClass=[]`, `pageIndex=0`, bật loading.
2. `await getRolesPromise()`; giá trị trả về gán biến `t` nhưng không dùng.
3. Dựng ba query:
   - năm học: `status <> -1`, order `namhoc DESC`, group `namhoc`, `limit=-1`;
   - học kỳ: tương tự, group/order `hocky DESC`;
   - khoa: `status > 0`, `parent_id = auth.user.donvi_id`, order `title ASC`, `limit=-1`.
4. Xác định role teacher: ưu tiên `auth.roles`; nếu không có, dùng `objectRoles.teacher.id`.
5. `forkJoin` năm, học kỳ, users có `role_ids=teacherId`, đơn vị, profile của user.
6. Chỉ giữ năm/học kỳ truthy; label lần lượt `Năm học <value>`, `HK <value>`.
7. `user_profile = response[0]`.
8. Chỉ giữ user có `status !== -1`; mutate thêm `show_name = display_name + ' (' + email + ')'`; tạo map `objectTeacher[id]`.
9. Gán `list_donvi_chuyenmon`.
10. Nếu có năm mới nhất: GET lại học kỳ theo đúng năm đó, group/order DESC; đặt filter năm đầu tiên, học kỳ theo response mới nhất hoặc fallback danh sách học kỳ chung; gọi `loadPageClass(1)`.
11. Nếu không có năm: chỉ tắt loading.
12. Lỗi forkJoin hoặc lookup học kỳ cuối: toast `Lỗi kết nối`, tắt loading.

## 6. Tải danh sách và dựng query

### 6.1 Chặn theo profile

`loadPageClass(page)` bật loading trước. Nếu lãnh đạo khoa thiếu `donvi_chuyenmon_id`/bằng 0: tắt loading, toast “Thầy/Cô chưa được phân khoa...”, return. Nếu lãnh đạo bộ môn thiếu `bomon_id`: tương tự.

### 6.2 Query lớp

Base: `status = 1`, `limit=20`, `page=<page>`. Sau đó:

- Lãnh đạo khoa: `category_id = profile.donvi_chuyenmon_id`.
- Lãnh đạo bộ môn: `nganh_bomon_id = profile.bomon_id`.
- Mỗi `objectFilter`:
  - `name`: `LIKE %value%`;
  - `manager_ids`: `LIKE %|value|%`;
  - còn lại: `= value`.
- Giảng viên: thêm `manager_ids LIKE %|userId|%`.

### 6.3 Enrichment

Sau GET page lớp:

- Gom `course_id` từ seed `[0]`.
- Gom `manager_ids` bằng split pipe; implementation gốc push cả array vào mảng, rồi `Set` + `.toString()`; phải giữ kết quả observable này.
- Nếu `recordsFiltered > 0`, gọi song song courses theo IDs và user profiles theo `user_id`; map `show_mon = '[maso] - title'` hoặc `''`; tìm Google Meet bằng so sánh `profile.user_id.toString() === teacher_id.toString()`.
- Nếu 0 records, không gọi lookup phụ.

### 6.4 Chuẩn hóa từng lớp

- `index_ = (page-1)*20 + rowIndex + 1`.
- Nếu có `image.id`: `blob = bypassSecurityTrustUrl(getLinkDownload_aws(id) + '?token=' + accessToken)`; không có thì ảnh mặc định `..\assets\images\class_avatar.jpg`.
- `manager_ids` từ pipe string thành array các segment không rỗng hoặc `null`. Giá trị này là mutation trực tiếp vào item trả về, không tạo copy; về sau `selectedClass` có thể trỏ vào cùng object.
- `mainTeacher`: bỏ mọi `*`, thay `,` bằng `, `.
- `sdt_teacher`: phone của manager đầu tiên trong `objectTeacher`; không có phone/user thì `Chưa xác định`.
- Nếu có `course_info.title`, gán `course_name`, dù table dùng `show_mon`.
- Gán `countClass`, `listClass`, tắt loading.
- Nếu rỗng, tạo `emptyList` nguyên văn với học kỳ/năm hiện tại; template hiện tại không render biến này.

## 7. UI list/grid

### 7.1 Toolbar

- Search keyword chỉ áp dụng khi Enter/NumpadEnter; trim rồi set `objectFilter.name`, reset trang. Keyup khác với text còn lại không đổi query.
- Input trống/whitespace hoặc gọi `searchClass(null)`: xóa name và reset. Hai điều kiện là hai `if` độc lập: Enter trên input trống set `name=''` + reset trước, rồi delete `name` + reset lần nữa. Không chuẩn hóa thành một request nếu đang giữ parity tuyệt đối.
- Nút grid/list đổi index và class primary/secondary.
- Nút filter mở overlay chứa năm/học kỳ; khoa và GV chỉ hiện cho Đào tạo/Admin.
- Nút thêm chỉ hiện cho Đào tạo.

### 7.2 Table

- Mọi cột trừ `name` và `editer_name` render text trực tiếp.
- Cột name render link details và ba action:
  - Meet luôn có nút; class `no-google-meet` khi không có code; click chỉ mở tab mới nếu có code.
  - Edit chỉ hiện cho Đào tạo/LĐ khoa/Admin **và** `canUpdate`.
  - Delete tương tự với `canDelete`.

### 7.3 Cards

Mỗi card: ảnh, overlay tối, tên/link, id, tín chỉ, năm-học kỳ, GV, điện thoại. Giá trị thiếu GV/phone hiện `Chưa xác định` và class đỏ. Nút menu chỉ hiện cho Đào tạo/LĐ khoa/Admin; item edit/delete luôn tồn tại trong menu nhưng disabled theo role + permission.

## 8. Filter và phân trang

`onChangeFilter(event,key)`: dùng `event.value` nếu truthy, nếu không dùng `event.id`; null thì xóa key; luôn reset page. `onResetPage()` gọi paginator page 0 nếu paginator không empty; nếu empty gọi API page 1. `changePage({page})` chuyển UI page 0-based thành API page 1-based.

`cancelFilter()` xóa `name`; với Đào tạo/Admin xóa thêm `category_id`; không xóa học kỳ, năm hoặc manager; reset page. Hàm có tồn tại nhưng nút template bị comment.

## 9. Form thêm/sửa

### 9.1 `resetForm()`

Reset form; set user/status; `isUpdated=false`; set ảnh metadata mặc định id 21271; manager mặc định user hiện tại và `display_name + ' *'`. Nếu profile có khoa: set category, bật loading, tải bộ môn và courses theo category, tắt loading. Nếu có bộ môn: set `nganh_bomon_id`.

### 9.2 Side navigation

- `openFormAddClass(flag,event?)`: gọi `resetForm()` nhưng **không await**, title “Thêm lớp học”, set flag, mở side menu width 700/top 0; nếu edit gọi `editClass(event)` và chính method này đổi title sang “Sửa thông tin lớp học”.
- `actionsEvent(editDataClasses)`: set `selectedClass` trước `resetForm()`; sau đó nếu role cho phép thì `isUpdated=true`, gọi `editClass(selectedClass)` (không await), mới mở side menu. Khi không có quyền, vẫn đã set selectedClass và bắt đầu reset form trước toast. Không thêm guard làm đổi thứ tự observable này.
- Close gọi NotificationService, phát menu name mặc định `close`.

### 9.3 `editClass()`

Map category, bộ môn, course, image, ký hiệu, tín chỉ, status, năm, học kỳ, name, khóa, đợt. Manager chính là phần tử đầu array; `manager_info` là segment đầu trước dấu phẩy. Nếu category tồn tại trong list khoa: tải lại bộ môn/courses.

### 9.4 Dropdown cascading

- Khoa đổi: **await tuần tự** bộ môn rồi courses. Bộ môn theo `status<>-1`, `donvi_id`, `type=bomon`, `donvi_chuyenmon_id`, `limit=-1`; courses theo `category_ids=event.id`. Null chỉ clear bộ môn, không clear course theo code gốc.
- Bộ môn đổi: tải courses vẫn theo `category_ids=event.id`; tham số `col` không dùng. Null clear courses.
- Course đổi: set `course_id`, `course_info={title}`; null clear cả hai.
- Teacher đổi: set id và `display_name + ' *'`; null trở lại user hiện tại.
- Course list loại `status <= -1`, mutate title thành `title - [maso]`; lỗi toast rồi resolve `[]`.

### 9.5 Kiểm tra trùng

Keyup name/kyhieu gọi `onFocusoutTitle`. Name chuyển slug Việt; ký hiệu giữ nguyên. Query `status<>-1` + field bằng value; khi edit thêm `id<>selectedClass.id`. Có `setTimeout(1000)`, không debounce/cancel request cũ. Có record thì set `slugIsValid` hoặc `kyhieuIsValid=false`; không có thì true. Param `valid` không dùng.

**Không nhầm warning UI với validator:** hai cờ duplicate không được gắn vào `FormControl.errors`, không được kiểm tra trong `addClass()`, không disable nút Lưu. Nếu form required hợp lệ nhưng tên trùng, bản gốc vẫn gửi request. `resetForm()` không reset hai cờ này; xóa trắng input không tự đổi chúng về true. `checkIsValid` không có callback error; timer cũng không bị hủy khi component destroy.

## 10. Payload create/update/delete

### 10.1 Add/update chung

Nếu form invalid: toast `Vui lòng điền đầy đủ thông tin cần thiết`, không bật loading. Nếu valid:

- `getRawValue()` trả object mới của Reactive Forms (không deep clone nested metadata);
- sinh `slug`;
- manager thành one-element array;
- đoạn fallback `manager_info` kiểm tra sau khi manager đã thành array nên thực tế nhánh fallback khó đạt; giữ nguyên;
- xóa `course_info`/`image` nếu falsy;
- bật loading.

### 10.2 Create

Serialize manager thành `|id|`; POST class. Thành công: toast, reset form, reset page, close menu. Lỗi: warning `Thêm thất bại`, tắt loading.

### 10.3 Update

Nếu `selectedClass.manager_ids` tồn tại, code gốc dùng `splice(1, length)`, do đó **mutate** selected row để lấy manager phụ; `manager_info.split(',').splice(1, length)`; concat manager mới + phụ; serialize pipe và comma. Nếu không có managers nhưng manager form là array length 1 thì serialize pipe. PUT class id. Thành công: toast, reset, reload `pageIndex`, close. Lỗi: warning, tắt loading.

### 10.4 Delete

Confirm; nếu true bật loading và `forkJoin` DELETE class + DELETE `class-students/<classId>?by=class_id`. Đây là song song, không tuần tự. Thành công toast và reload `pageIndex`; lỗi toast `Xóa thất bại, lỗi kết nối`, tắt loading. Reject confirm bị bỏ qua.

## 11. Code thử nghiệm không chạy tự động

`btngetClass()` chỉ được nhắc trong comment ở `ngOnInit`, không gọi. Nếu gọi tay: hard-code năm 2025_2026/học kỳ 2, tải toàn bộ lớp, rồi `getStudent()` gọi tuần tự API report cho từng lớp với `class_id`, `check_ban=CAM` và `nghi_20_pecent=CẤM THI` (điều kiện thứ ba `orWhere='or'`), `paged=1`, `limit=-1`, `select=id,class_id,so_buoinghi,check_ban,nghi_20_pecent`; mutate `haveGet`, gom records cấm thi và log console. Đây không phải luồng UI production nhưng là thành viên class gốc; rebuild giữ để parity, test rằng init không gọi nó.

## 12. Service/API contracts

Base URL từ `getRoute('<resource>/')`. `HttpParamsHeplerService` serialize mỗi condition thành `condition[i][key|value|compare|type]`.

| Service method | Verb/resource | Params/response dùng bởi feature |
|---|---|---|
| `RoleService.getRolesByPageNew` | GET `roles/` | ConditionOption; `{data,recordsFiltered}` |
| `ClassesService.getClassesByCols` | GET `class/` | HttpParams; `data[]` |
| `ClassesService.getClassesByPageNew` | GET `class/` | `paged`, conditions, set; `{data,recordsFiltered}` |
| create/update/delete class | POST `class/`; PUT/DELETE `class/<id>` | map `res.data` |
| `UserService.getUserByCol('role_ids',id)` | GET `users` (service không thêm slash cuối) | `role_ids=<id>&limit=-1`; `data[]` |
| `DonViService.getDonViByCols` | GET `donvi/` | HttpParams; `data[]` |
| `ElngUserProfileService.getElngUserProfileByItem` | GET `user-profile/` | legacy `condition=user_id,=,<id>&limit=-1` |
| `getUserProfileByPageNewV2` | GET `user-profile/` | ConditionOption; `{data,recordsFiltered}` |
| `ElnKhoaHocService.getElnKhoaHocByCol` | GET `courses/` | status>-1 + dynamic condition + limit=-1; `data[]` |
| `getKhoaHocByPageNew_2` | GET `courses/` | ConditionOption; `{data,recordsFiltered}` |
| `ElnChuyenMucService.getElnChuyenMucByCols` | GET `nganh-bomon/` | HttpParams; `data[]` |
| `ClassStudentService.deleteClassStudentByCol` | DELETE `class-students/<classId>` | `by=class_id`; `res.data` |
| `RptClassStudentPointsService.getDataByPageNew` | GET `rpt-class-student-points/` | chỉ code thử nghiệm |

## 13. Authentication/header boundary

Feature không tự gắn token/App ID. Mọi request service qua `HttpClient` và interceptor chung. Với URL bắt đầu bằng `getHost()`:

- `Authorization: Bearer <localStorage ACCESS_TOKEN>` nếu có token, URL không refresh-token và query không có `token`.
- Luôn gắn Request Header `X-APP-ID` và `x-request-signature`.
- `limit=-1` được interceptor đổi thành 1000; nếu response đầu có `next`, `data.length===1000` và request limit 1000, interceptor tiếp tục GET với `paged=next`, append `data` cho tới khi response `count` không còn 1000. Vì vậy component yêu cầu `-1` nhưng Observable service có thể nhận data đã gộp nhiều page.

DevTools phải xem **Request Headers**. `Access-Control-Allow-*` là **Response Headers**, không chứng minh token/App ID request thiếu. Ảnh Network trước đó chỉ liệt kê `Authorization` trong `Access-Control-Allow-Headers` do server trả, không chứng minh header đó được gửi. Nếu có lỗi auth cần đối chiếu status/response body và Request Headers (che Bearer token) bằng phiên ứng dụng thật. Unit test mock service không kiểm chứng được interceptor; không khẳng định vấn đề token/App ID đã được giải quyết chỉ bằng rebuild feature. Rebuild không thay auth/interceptor/environment.

## 14. CSS observable, core-new và dead styles

### 14.1 Quyết định giao diện mới

Bản rebuild **không dùng tên `admin-warp-table`** vì class này không tồn tại. Dùng đúng các class/core-new sau:

- Page/table shell: `admin-section--table ictu-admin-page`, `admin-wrap-table ictu-admin-table-shell`.
- Toolbar: `admin-wrap-table__head`; content scroll: `ictu-admin-table-shell__body` + `ictu-admin-table-scroll`; paginator/footer: `admin-wrap-table__foot`.
- Table: `admin-table` kết hợp `table-hover` nếu cần hover. Với PrimeNG 21, dùng `tableStyleClass="admin-table table-hover"` để class nằm trên phần tử `<table>` thật; `styleClass` gắn root wrapper, không thay thế table class. Giữ selected row class/binding tương ứng.
- Form: `ictu-form`, `ictu-form__row`, `ictu-form__label`, `ictu-form__label--required`, `ictu-form__input-field`; wrapper mỗi trường phải dùng `ictu-form__row` để core-new áp typography, height 43px, border, focus ring và invalid style.
- Buttons: `ictu-button-primary-light`, `ictu-button-secondary-light`, `ictu-button-success-light`, `ictu-button-danger-light`, `ictu-button-info-light`; action icon dùng `ictu-admin-icon-button`; nhóm thao tác dùng `admin-table__btn-actions` hoặc `ictu-admin-table-actions` (đều có trong source).
- Side form/footer: giữ shell side navigation hiện có, thêm `ictu-form` cho nội dung và `ictu-admin-drawer-footer` / `ictu-admin-footer-button` cho footer. Không áp `ictu-p-drawer` như thể shell là PrimeNG Drawer: selector đó phục vụ `p-drawer`, không phải side navigation hiện tại. Không đổi NotificationService hoặc chuyển sang `p-dialog`/`p-drawer` chỉ để lấy style.

Các stylesheet đã được load toàn cục tại `angular.json`:

- `src/app/core-new/styles/ictu-admin-form.css`
- `src/app/core-new/styles/ictu-buttons.css`
- `src/app/core-new/styles/ictu-notification.css`
- `src/app/core-new/styles/fonts/tabler-icons.min.css`

### 14.2 Visual contract core-new

- `admin-wrap-table` là flex column full width; header/footer nền trắng, border, min-height 55px, padding ngang 10px.
- `admin-table` width 100%, border collapse; cell padding 10px 15px, font 14px Roboto, border theo `--admin-table-border-color`; header nền `#f7f7f7`.
- `ictu-form` padding 15px, gap 20px; input/select radius 4px, padding 10px, height chuẩn khoảng 43px; label 14px/500.
- Required label dùng `.ictu-form__label--required` thay marker trang trí khi phù hợp. Marker CSS không thêm validator: vẫn giữ 17 controls/8 validators và điều kiện Lưu như bản gốc. Dấu `*` của ảnh ở HTML gốc không biến `image` thành required.
- Button core-new có radius 4px, hover theo light variant; action icon dùng helper 32px. Toolbar `admin-wrap-table__head-actions` có rule trực tiếp đặt button 35px: không ép helper 32px lên toolbar. Gap icon/text lấy từ helper hiện có hoặc adapter local nhỏ, không giả định tất cả `ictu-button-*` tự có gap.
- Giữ accessibility tối thiểu: `type="button"`, `aria-label` cho icon-only button, caption/label phù hợp; không đổi event/permission.

### 14.3 CSS baseline cũ

Phần UI cũ dùng toolbar/search, `.class-layout-bottom`, grid/card/image/title/info/menu, `.title-col-flex`, hover. Các rule dead cho điểm/sinh viên/calendar không cần chép nếu không được template dùng; không tạo thêm UI/API từ chúng. Card width 300px, image area 150px, overlay tối, hover card nhấc 5px chỉ là fallback baseline; core-new là ưu tiên visual mới. Bản Angular 21 vẫn thêm adapter Tabs cục bộ và không sửa selector global dùng bởi feature cũ khác.

## 15. Quirks/bug gốc phải được ghi nhận, không âm thầm sửa

1. `getRolesPromise` giả định `_role.data` là array; null sẽ throw trong callback.
2. `initData` tiếp tục sau khi role promise resolve null; fallback role có thể undefined.
3. Manager ID enrichment push array lồng và so sánh teacher array `.toString()`.
4. `splice` update mutate `selectedClass.manager_ids`.
5. `pageIndex` khởi tạo 0; một số success path có thể reload page 0.
6. Empty text được tạo nhưng không render.
7. `canAdd`, `modalService`, một số module/state/local arrays không tác động UI hiện tại.
8. `checkIsValid` không cancel timer/API cũ; race có thể đổi validity.
9. `onChangeDonviCM(null)` không clear courses.
10. `Paginator.changePage(0)` chỉ emit nếu `pageCount > 0`; vì vậy `onResetPage()` tách nhánh `empty()` để tự gọi API page 1.
11. Delete parent/children chạy song song.
12. Side-menu reset async không được await.
13. Code thử nghiệm/log vẫn tồn tại nhưng không chạy từ init.

## 16. Bản đồ method và dòng source gốc

Dòng dưới đây là line 1-based của TS gốc; dùng như chỉ mục kiểm chứng, không phải yêu cầu giữ cách triển khai private giống từng byte.

| Thành viên | Dòng gốc | Contract |
|---|---:|---|
| constructor | 137–218 | identity, quyền, form 17 controls, năm, cột |
| `ngOnInit` / `ngOnDestroy` | 224–227 / 220–222 | initData; destroy rỗng |
| `btngetClass` / `getStudent` | 230–261 / 263–307 | thử nghiệm, không tự gọi |
| `fC` | 309–311 | getter trả trực tiếp `formClass.controls` |
| `getRolesPromise` / `initData` | 313–343 / 345–453 | roles trước, metadata song song, học kỳ năm mới nhất |
| `loadPageClass` | 455–631 | scope, query, enrichment, hiển thị |
| `searchClass` / `onChangeFilter` | 633–650 / 652–659 | keyword/dropdown và reset |
| `onResetPage` / `changePage` | 661–667 / 870–873 | paginator 0-based, API 1-based |
| `resetForm` | 669–699 | defaults và tải category/course tuần tự |
| `actionsEvent` | 701–732 | selected row + edit/delete/meet theo key |
| `editClass` / `deleteClass` | 734–761 / 763–785 | map form / confirm + hai DELETE song song |
| `getDonviPromise` | 789–829 | GET bộ môn, lỗi resolve `[]` không toast |
| `getCoursePromise` | 831–847 | GET môn, lọc status, sửa label, lỗi toast + `[]` |
| `onChangeDonviCM` / `loadCourse` | 849–858 / 860–868 | cascade; loadCourse bỏ qua tham số col |
| `openFormAddClass` / `chooseStyleClass` | 875–883 / 885–887 | mở form không await reset / đổi index |
| `cancelFilter` / `closeSideMenu` | 889–895 / 897–899 | clear một phần filter / phát close event |
| `onChangeCourse` | 901–909 | course_id + course_info |
| `onFocusoutTitle` / `checkIsValid` | 911–923 / 925–969 | timer 1s, duplicate lookup |
| `onChangeTeacher` | 971–981 | manager id + display_name marker |
| `addClass` | 983–1044 | getRawValue, payload, POST hoặc PUT, callback |

> Đếm theo AST constructor: **17 form controls**, trong đó 8 control required. Các hàng gộp `khoa/dothoc/nganh_bomon_id` trong bảng form đại diện ba control riêng.

## 17. Bản đồ template chi tiết và equivalence Angular 21

### 17.1 Toolbar — HTML gốc 1–37

| Element gốc | Điều kiện/binding nguyên gốc | Equivalence bắt buộc |
|---|---|---|
| Search input | `(keyup)="searchClass($event)"`, `pInputText`, placeholder `Nhập tên lớp rồi nhấn enter` | Giữ event keyboard, text; dùng class search core-new, không đổi sang debounce input tự động |
| Grid button | `(click)="chooseStyleClass(1)"`, class primary khi `activeIndex_class===1` | Giữ value tab số `1` |
| List button | `(click)="chooseStyleClass(0)"`, class primary khi index 0 | Giữ value tab số `0` |
| Filter | `op.toggle($event)`, tooltip `Lọc`, overlay append body | Đổi `p-overlayPanel` thành `p-popover`; event target vẫn là button, không được mất append body |
| Add | `*ngIf="routerDaotao"`, `openFormAddClass(false)` | `@if (routerDaotao)`, không dùng `canAdd` |

### 17.2 Tabs/table — HTML gốc 39–92

- Tab list gốc không phải thao tác trực tiếp của user vì global CSS ẩn nav. Rebuild tạo hai `p-tab` value 0/1 để `p-tabs [value]="activeIndex_class"` có ownership hợp lệ, nhưng phải ẩn tablist.
- Header loop của `cols_class`: 8 `<th>`, width/class lấy dynamic property. Migrate `@for (col of cols_class; track col['key'])`.
- Body loop dùng đúng cùng track. Không render cột `editer_name` và cột `name` qua span; đó là logic template dù mảng cột hiện không chứa `editer_name`.
- Row focus condition chính xác: `selectedClass && selectedClass.id === row.id`.
- Cột name: link relative `['class-details']`, query `code: row.id`; nút Meet phát `{key:'google_meet'}`; edit/delete phát object literal keys `editDataClasses`/`requireDelete`.
- Nút table Edit condition: `(routerDaotao || routerLanhdaokhoa || routerAdmin) && canUpdate`. Nút Delete thay `canDelete`. Không có `routerLanhdaobomon` ở hai condition này.

### 17.3 Cards — HTML gốc 93–162

- Grid loop dùng **cùng `listClass`**; `@for (class of listClass; track class.id)` phải giữ một card/item.
- Tên và ảnh: link cùng route/query; ảnh bind `class['blob']`; overlay `<div class="image-layout-card-color">` giữ nguyên để readable white title.
- Card menu chỉ dựng button khi `routerDaotao || routerLanhdaokhoa || routerAdmin`. `mat-menu` được giữ trong mỗi card và menu item disabled bằng biểu thức ternary gốc: role OR rồi `canUpdate/canDelete`.
- Các giá trị literal: `Mã lớp HP`, `Số tín chỉ`, `Năm học`, `Giảng viên`, `Điện thoại`; format năm `: <namhoc> - Học kỳ <hocky>`; missing GV/phone `: Chưa xác định`.
- Card không gọi `actionsEvent`; edit gọi `openFormAddClass(true,class)`, delete gọi `deleteClass(class)` trực tiếp.

### 17.4 Filter overlay — HTML gốc 170–218

- Năm/học kỳ dùng `showClear=false`; default lần lượt `objectFilter ? objectFilter['namhoc'] : null` và `objectFilter ? objectFilter['hocky'] : null`.
- Category và teacher phải nằm trong **hai hàng riêng** nhưng cùng điều kiện role `routerDaotao || routerAdmin`; category option `title/id`, teacher option `show_name/id`.
- Teacher vẫn có `filterBy="title"` dù label dùng `show_name`; giữ quirk này.
- Nút Hủy tìm kiếm tồn tại ở HTML comment, không được đưa thành UI đang chạy.

### 17.5 Side form — HTML gốc 220–360

- `#createClass` là `ng-template`; metadata `let-c`/`let-d` hiện không dùng nhưng giữ nếu copy layout.
- Side-form body gốc có inline height `calc(100vh - 51px - 57px - 18px)`; bản mới được dùng flex/min-height/scroll cục bộ để tương thích `ictu-form`. Giữ side navigation template và footer truy cập được, không chuyển sang dialog/modal.
- Các dropdown khoa/bộ môn/môn dùng `formField` để widget tự set form control; course change vẫn đồng thời gọi `onChangeCourse` để set `course_info`.
- Khoa disabled khi không phải đào tạo/admin; bộ môn không disabled theo role.
- `resizing-image` có id `image`, aspect ratio 2, default từ control image.
- Thông báo duplicate xuất hiện **trước** input tương ứng khi `!slugIsValid` / `!kyhieuIsValid`.
- Dropdown giảng viên chỉ tồn tại cho Đào tạo/LĐ khoa/Admin, dù default `manager_ids` cho mọi role.
- Footer luôn có notes bắt buộc và một nút Lưu gọi `addClass()`; không có Cancel button riêng.

## 18. Bản đồ CSS chi tiết và ranh giới rebuild

### 18.1 Class baseline chỉ giữ khi mang behavior

| Selector cũ | Behavior cần bảo toàn | Cách dùng với core-new |
|---|---|---|
| `.class-layout-bottom` | vùng tab scroll/cao | thay bằng/ghép `ictu-admin-table-shell` và `ictu-admin-table-scroll`; tab panel vẫn full height |
| `.grid-class-card-layout` | card wrap/center | giữ hoặc đổi class local tương đương |
| `.class-card` | mapping một lớp/một card, hover nhận biết | có thể thiết kế lại bằng token core-new, không đổi dữ liệu/card action |
| `.image-layout-card*` | ảnh + overlay để tên đọc được | giữ semantic layers; style mới theo token core-new |
| `.title-col-flex` | link name và action cùng cell | có thể thay class local, giữ order và handlers |
| `.no-google-meet` | Meet không có code phải visibly disabled/mờ | giữ visual state, không thay click contract |
| `.focus-row-table` | selected row rõ ràng | dùng `.item--highlight`/local mapping core-new nếu behavior tương đương |

Không cần copy nguyên xi `.class-layout-top`, search 300px/30px hoặc color/shadow hardcode cũ vì user yêu cầu dùng core-new.

### 18.2 Adapter Tabs 21

CSS component mới phải đảm bảo `p-tabs`, `p-tabpanels`, `p-tabpanel` cao 100%, panel inactive `[hidden]` không display và tablist ẩn. Padding/scroll phải dựa `ictu-admin-table-shell` trước; chỉ thêm CSS local tối thiểu. Không sửa/xóa `.p-tabview-*` trong `src/assets/css/style.css`: selector đó còn có thể phục vụ feature cũ khác và ngoài footprint rebuild.

### 18.3 Rule legacy không được lấy làm lý do đổi behavior

Rule đầu file liên quan `.create-point-*`, `.table-student-in-class`, calendar, `button-load-more-class`, `.grey-class-layout-bottom`, v.v. không có selector trong HTML hiện tại; không copy vào CSS mới và không tạo thêm UI/API từ chúng.

## 19. Ma trận test tối thiểu gắn với baseline

| Nhóm | Test observable bắt buộc |
|---|---|
| Init | roles → forkJoin metadata → học kỳ mới nhất → page 1; branch không có năm; lỗi roles/metadata/học kỳ |
| Scope | 5 flags role; teacher/khoa/bộ môn filter; 2 toast thiếu profile |
| Table/cards | 8 headers, row/card count, link code, button visibility/disabled, missing values, action row đúng |
| Query | name LIKE, manager pipe LIKE, all exact filters, page mapping, `limit=20` |
| Form | defaults, category/course cascade, course_info, teacher reset, duplicate timer/query |
| CRUD | invalid, POST serialization, PUT serialization/mutation quirk, delete `forkJoin`, success/error notifications |
| Framework | compiled `@if/@for`, tab active/hidden, popover open/toggle/outside/destroy; no unintended global overlay cleanup |
| Non-regression | `btngetClass` không được tự chạy; interceptor/header không bị component can thiệp |

## 20. Checklist nghiệm thu rebuild

- [ ] 5 role flags và ba permission flags giữ nguyên nguồn.
- [ ] 17 form controls và validators/defaults giữ nguyên; 8 control có `Validators.required`.
- [ ] Init call sequence, query conditions, fallback học kỳ giữ nguyên.
- [ ] Role restrictions và text toast giữ nguyên.
- [ ] 8 table columns, card fields, links/actions giữ nguyên.
- [ ] List enrichment, image URL token query, manager serialization giữ nguyên.
- [ ] Search/filter/pagination giữ nguyên.
- [ ] Form cascade, duplicate check, create/update/delete giữ nguyên.
- [ ] Code thử nghiệm không tự chạy.
- [ ] Angular 21 dùng `@if/@for`, Tabs/Popover mới; không còn API legacy hoạt động.
- [ ] Build pass; focused ChromeHeadless tests pass; component coverage >=80% cả 4 metric.
- [ ] Test xác minh popover không tồn DOM, tab chỉ hiện một panel, role matrix, query/payload/error paths.
- [ ] Giao diện dùng `admin-wrap-table`, `ictu-form`, `ictu-button-*`, đúng class hiện có của core-new; không tạo class sai `admin-warp-table`.
- [ ] Style tính toán thực tế của bảng, input/select, toolbar, footer và overlay đúng core-new; không chỉ kiểm tra có class.

## 21. Phụ lục yêu cầu core-new cho bản rebuild

### 21.1 Ưu tiên và phạm vi

Yêu cầu bổ sung này cho phép **đổi lớp trình bày**, không đổi nghiệp vụ. Những kích thước, màu hoặc class cũ ở mục 7, 14, 17, 18 là tài liệu tham chiếu, không là yêu cầu giữ từng pixel. Vẫn giữ số/thứ tự cột và trường, dữ liệu, nhãn, route, menu, quyền, handler, event timing, query, payload. Không thêm nút hay chuyển bộ lọc ra vị trí khác chỉ vì màn hình mẫu core-new có chúng.

Chỉ dùng CSS/token/helper sẵn có từ core-new. Không chuyển sang service auth/notification/table state mới, không thay paginator hoặc widget form chỉ để lấy style. `ictu-form` và `ictu-button-*` ở đây là **class CSS**, không phải yêu cầu tạo Angular component tên `ictu-form`/`ictu-button`.

### 21.2 Nguồn tham chiếu đã xác minh

Các đường dẫn dưới đây thuộc repo Angular 21, khác với source nghiệp vụ gốc `dtkh_v2.x`:

| Nguồn | Phần dùng |
|---|---|
| [ictu-admin-form.css](../src/app/core-new/styles/ictu-admin-form.css#L52) | `.admin-wrap-table`, `__head`, `__body`, `__foot`, toolbar actions/search |
| [Shell và scroll](../src/app/core-new/styles/ictu-admin-form.css#L318) | `.ictu-admin-page`, `.ictu-admin-table-shell`, `__body`, `.ictu-admin-table-scroll`, icon/footer helpers |
| [Table](../src/app/core-new/styles/ictu-admin-form.css#L648) | `.admin-table`, `.table-hover`, row highlight, cell spacing |
| [Form](../src/app/core-new/styles/ictu-admin-form.css#L935) | `.ictu-form`, `__row`, `__label`, `__input-field`, CSS variables |
| [Buttons](../src/app/core-new/styles/ictu-buttons.css#L107) | `.ictu-button-*-light`, radius, hover/disabled; token `--c2-*`, `--primary-*`, `--accent-*`, `--ictu-*` |
| [Notification styles](../src/app/core-new/styles/ictu-notification.css) | style dùng chung đã load; không đổi NotificationService để áp selector |
| [Global styles](../angular.json#L44) | CSS core-new đã nằm trong build styles; không import/load trùng |
| [Màn hình mẫu](../src/app/modules/admin/features/course-management/course-management.component.html#L10) | tham khảo shell/body/footer/icon button, không sao chép nghiệp vụ/filter/paginator của màn hình này |

### 21.3 Mapping cụ thể

| Khu vực | Class / cách áp dụng | Bất biến |
|---|---|---|
| Page | `admin-section--table ictu-admin-page`; container `admin-wrap-table ictu-admin-table-shell` | một màn hình, giữ list/grid |
| Toolbar | `admin-wrap-table__head`, `admin-wrap-table__head-actions`; search `admin-wrap-table__head-actions__search` | Enter/clear và thứ tự button cũ |
| Body | `admin-wrap-table__body ictu-admin-table-shell__body` + vùng scroll thích hợp | giữ tất cả dòng/cột; không cắt action/menu |
| Table | giữ `p-table`, `tableStyleClass="admin-table table-hover"`; chọn class `item--highlight` với điều kiện selectedClass cũ | 8 cột, link/action cùng dữ liệu; không thêm cột hành động |
| Footer | `admin-wrap-table__foot` chứa `p-paginator` hiện có | 20 rows, onPageChange cũ; không chuyển sang `ictu-paginator` |
| Filter popover | wrapper `.ictu-form`, mỗi nhóm `.ictu-form__row`, label `.ictu-form__label` | năm/học kỳ/khoa/GV, showClear/quyền/filterBy cũ; `appendTo="body"` |
| Side form | `<form class="ictu-form" [formGroup]="formClass">`, row/label/input classes | 17 controls, 8 validators; side menu 700/top 0 và NotificationService cũ |
| Input | `pInputText class="ictu-form__input-field"`; number inputs giữ type/min/control | không tự thêm validation |
| Dropdown/ảnh | giữ `ovic-dropdown`/`resizing-image` trong wrapper core-new | giữ `formField`, default, onChange, aspectRatio |
| Nút thêm, Meet | `ictu-button-success-light` + helper phù hợp vị trí | giữ role và logic thiếu Meet |
| Nút sửa, Lưu | `ictu-button-primary-light`; Lưu thêm `ictu-admin-footer-button` trong `ictu-admin-drawer-footer` | giữ handler, không thêm disabled do duplicate warning |
| Nút xóa | `ictu-button-danger-light` | confirm, quyền và hai DELETE cũ |
| Grid/list/Lọc/Đóng | biến thể `ictu-button-primary-light` / `ictu-button-secondary-light`; active state bám `activeIndex_class` | không giữ `btn-primary/btn-secondary` cũ đồng thời nếu override màu core-new |
| Icon | dùng font/icon đã load (ưu tiên `ti ti-*` có thật) và `aria-label` tương ứng | vẫn nhận biết chức năng; không giả định tên icon tồn tại |

### 21.4 CSS và overlay

- Không chép toàn bộ stylesheet core-new vào CSS component, không sửa các token `:root` hoặc shared stylesheet chỉ cho feature này.
- Loại các selector legacy không dùng khỏi **bản CSS viết mới**; không xóa CSS global hoặc CSS của feature khác.
- Adapter local chỉ xử lý full-height/scroll của Tabs, bố cục card, cascade của widget và trạng thái không có Meet. Dùng token core-new; bỏ rule cũ cạnh tranh màu/height/padding với class mới.
- `p-popover appendTo="body"` và menu/Select overlay ra ngoài page: đặt `.ictu-form` ngay trong nội dung template filter để CSS variables đi theo nội dung; không dựa vào selector ancestor chỉ tồn tại trong page.
- Giữ `p-tabpanel[hidden] { display: none; }` khi thêm display/flex; không làm cả list và grid cùng hiện. Tránh dùng `.admin-wrap-table__body--fill` cùng công thức height cố định nếu đã dùng flex shell, vì helper đó chỉ trừ một header 55px và có thể đẩy mất footer.
- Footer hiện có notes và nút Lưu: giữ notes; đặt helper button trong nhóm riêng để không ép notes thành action. Style không tự thêm nút Hủy/Đóng mới.
- Không biến icon Meet mờ thành `[disabled]` mới: click không có code vẫn no-op theo handler gốc. Icon/menu button có thể đổi màu/kích thước nhưng giữ các điều kiện disabled đang có.

### 21.5 Kiểm chứng giao diện mới

1. Tải CSS core-new trong test giao diện hoặc trình duyệt dùng stylesheet build thực tế. Test chỉ với `src/styles.css` không chứng minh core-new đã áp dụng.
2. Kiểm tra toolbar/footer hiển thị, bảng scroll không làm mất cột/action, card wrap, tab inactive ẩn; form 700px không mất nút Lưu, màn hẹp vẫn thao tác được.
3. Kiểm tra computed style cho input/Select/label/button và trạng thái focus/disabled/selected. Required marker chỉ là trình bày, không đổi required controls hay điều kiện submit.
4. Mở popover, mở dropdown bên trong, chọn/clear theo bản gốc, click ngoài, đổi tab, mở/đóng side form; overlay không bị cắt/sót, style không rơi về Bootstrap cũ.
5. Đổi selector test theo handler/accessibility/data của hàng, không giữ assertion phụ thuộc icon/class Bootstrap cũ. Các assertion query/payload/quyền phải giữ nguyên.
6. Không coi cập nhật tài liệu là đã làm UI. Chỉ đánh dấu core-new đã áp dụng sau implementation và kiểm chứng.
