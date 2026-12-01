---
title: 'Migrate quanly-lophocphan-v2 lên Angular 21'
type: 'refactor'
created: '2026-11-27'
status: 'in-review'
route: 'dispatch'
baseline_commit: '4ed3197ac4ccc6317d45a2bb54c6b984761c7db9'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Feature quản lý lớp học phần đang dùng template control-flow và component API của Angular 14/PrimeNG cũ. Với dependency hiện tại Angular 21.1.1 và PrimeNG 21.1.1, các import/markup `TabView` và `OverlayPanel` không còn là API tương thích.

**Approach:** Dùng bản đang có trong working tree và bản gốc tại `E:/New folder (3)/dtkh_v2.x` làm behavioral baseline; chỉ thay đổi API framework/PrimeNG bắt buộc và chuyển structural directives sang `@if`/`@for`. Không lấy các thay đổi đã có trên `HEAD` làm baseline, không sửa nghiệp vụ hoặc “dọn lỗi” ngoài phạm vi migration.

## Boundaries & Constraints

**Always:** Giữ nguyên điều kiện phân quyền, thứ tự gọi API, bộ lọc, phân trang, giá trị form, payload create/update/delete, route, event handler và text hiển thị của bản gốc; dùng API PrimeNG 21 từ `primeng/tabs` và `primeng/popover`; giữ `resizing-image` trong standalone imports; `@for` phải có `track` ổn định (`col`/`class.id` khi phù hợp, `$index` nếu dữ liệu không có khóa); cập nhật selector CSS tương ứng nhưng giữ giao diện hiện tại.

**Never:** Không thay đổi endpoint/service/model, không đổi quy ước trang API, không đổi serialization `manager_ids`/`manager_info`, không thêm guard làm thay đổi success/error behavior, không sửa các bug nghiệp vụ có sẵn, không thêm debug/API thử nghiệm, không sửa feature ngoài thư mục này trừ test trực tiếp bắt buộc.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Vai trò và dữ liệu ban đầu | Các response roles/danh mục/lớp như baseline | `initData()` gọi đúng service, lọc mặc định và tải trang đầu như bản gốc | Giữ nguyên toast/loading/error path của baseline |
| Quyền người dùng | Đào tạo, lãnh đạo khoa, lãnh đạo bộ môn, giảng viên, admin | Nút thêm/sửa/xóa, bộ lọc khoa/giảng viên và form giảng viên hiển thị đúng điều kiện cũ | Không nới hoặc thu hẹp quyền |
| Danh sách lớp | `cols_class` và `listClass` có nhiều dòng | Bảng render đúng cột; `@for` không tạo duplicate/mất dòng; action giữ đúng row | Không thay đổi data mapping |
| Chuyển chế độ xem | `activeIndex_class` là 0 hoặc 1 | Tabs mới mở đúng list/grid, cùng hành vi chọn chế độ cũ | Không reset lựa chọn ngoài baseline |
| Popover lọc | PrimeNG 21 `p-popover`, append body | Nút lọc mở/đóng đúng target; nội dung lọc và callback giữ nguyên | Không để overlay tồn đọng; không thêm workaround nếu chưa chứng minh cần |
| Form CRUD | Thêm/sửa/xóa lớp, gồm lớp có nhiều giảng viên | Form, payload và refresh giữ nguyên baseline | Giữ nguyên thông báo và trạng thái loading |

</frozen-after-approval>

## Code Map

- `src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/quanly-lophocphan-v2.component.ts` -- standalone component; đổi import PrimeNG `TabsModule`/`PopoverModule` theo package 21 nếu cần, giữ toàn bộ service injection và phương thức nghiệp vụ.
- `src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/quanly-lophocphan-v2.component.html` -- chuyển tất cả `*ngIf`/`*ngFor` đang hoạt động sang built-in control flow; đổi `p-tabView` sang cấu trúc `p-tabs`/`p-tablist`/`p-tab`/`p-tabpanels`/`p-tabpanel`, đổi `p-overlayPanel` sang `p-popover`.
- `src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/quanly-lophocphan-v2.component.css` và `src/assets/css/style.css` -- cập nhật selector TabView cũ sang class DOM của Tabs 21, giữ layout list/grid và chiều cao hiện tại.
- `src/app/modules/shared/components/resizing-image/resizing-image.component.ts` -- component standalone được template dùng; không được bỏ khỏi imports.
- `src/app/modules/admin/routings/dao-tao/dao-tao-routing.module.ts`, `giang-vien/giang-vien-routing.module.ts`, `lanhdao-bomon/lanhdao-bomon-routing.module.ts`, `lanhdao-khoa/lanhdao-khoa-routing.module.ts` -- các route lazy-load component; chỉ dùng để kiểm tra không làm hỏng compile, không sửa route.
- `E:/New folder (3)/dtkh_v2.x/src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/` -- behavioral baseline Angular 14; dùng để đối chiếu, không sửa.

## Tasks & Acceptance

**Execution:**
- [x] `quanly-lophocphan-v2.component.ts` -- thay import/module references sang API PrimeNG 21 và sửa ViewChild/template refs tối thiểu cần thiết; không thay đổi service calls, payload hoặc nghiệp vụ.
- [x] `quanly-lophocphan-v2.component.html` -- chuyển toàn bộ control flow hoạt động sang `@if`/`@for`; dùng cú pháp Tabs/Popover 21 và giữ nguyên binding/event/điều kiện.
- [x] `quanly-lophocphan-v2.component.css` và `src/assets/css/style.css` -- đổi selector cần thiết cho DOM PrimeNG 21; giữ layout bằng kiểm tra DOM/class.
- [x] `quanly-lophocphan-v2.component.spec.ts` hoặc test compile tương đương -- thêm kiểm tra tối thiểu cho render control-flow, quyền hiển thị và chuyển list/grid nếu hạ tầng test hỗ trợ; không tạo test giả lập API nếu không thể inject dependency đúng cách.
- [x] Build/test -- chạy kiểm tra Angular compiler, unit test khả dụng và diff whitespace; không sửa package ngoài phạm vi lỗi trực tiếp.

**Acceptance Criteria:**
- Given template feature, when tìm structural directives hoạt động, then không còn `*ngIf`, `*ngFor` hoặc `*ngSwitch`; mọi điều kiện/lặp tương đương baseline.
- Given Angular/PrimeNG 21.1.1, when compile component, then import `primeng/tabs`/`primeng/popover` và markup mới hợp lệ; không còn import `primeng/tabview` hoặc `primeng/overlaypanel`.
- Given mỗi vai trò và cùng dữ liệu API, when mở feature, then quyền, bộ lọc, list/grid, paginator, form và thông báo giống baseline.
- Given thao tác thêm/sửa/xóa, when service nhận request, then endpoint, tham số và payload giữ nguyên baseline, kể cả serialization giảng viên.
- Given tabs list/grid và popover lọc, when người dùng chuyển/mở/đóng, then đúng nội dung, vị trí và không có overlay tồn đọng.
- Given build và test dự án, when chạy các lệnh verification, then không có lỗi Angular template/type/import phát sinh từ feature.

## Implementation Notes

- Đã xác minh `package.json`/`package-lock.json`: Angular 21.1.1, PrimeNG 21.1.1, TypeScript 5.9.2.
- Đã xác minh ba file feature TS/HTML/CSS trong working tree hiện tại giống byte-for-byte bản gốc `dtkh_v2.x`; đây là baseline hành vi. Diff trên `HEAD` là một lần migration dang dở, không phải baseline.
- PrimeNG 21 export `TabsModule` ở `primeng/tabs` và `PopoverModule` ở `primeng/popover`; các entry point `primeng/tabview`/`primeng/overlaypanel` không còn được package 21 export.
- CSS hiện có selector `.p-tabview-*`; migration phải cập nhật selector, nếu không build có thể xanh nhưng giao diện tab bị sai.
- File `popover-repro.spec.ts` đang bị xóa trong working tree; không phục hồi test workaround như một yêu cầu nghiệp vụ nếu chưa tái hiện bằng test/build. Có thể thay bằng test hành vi thực tế sau khi markup PrimeNG 21 hoàn tất.
- Đã kiểm tra AST của 66 class members TS: toàn bộ constructor, trường và phương thức nghiệp vụ trùng bản gốc Angular 14; chỉ imports/metadata standalone đổi.
- ChromeHeadless: 36/36 test feature pass, coverage component statements 98.73%, branches 88.62%, functions 97.43%, lines 98.7%; build Angular development pass.
- CSS `src/assets/css/style.css` giữ nguyên: selector legacy dùng chung với feature khác; CSS PrimeNG 21 được đặt trong stylesheet riêng của component để không ảnh hưởng màn hình khác.

## Review Triage Log

- Chưa thực hiện — Các reviewer độc lập không khởi chạy được: công cụ từ chối isolation worktree và báo lỗi `core.worktree redirect`. Chưa xác định nguyên nhân cấu hình; không có kết luận review độc lập. Giữ trạng thái `in-review`, không đánh dấu hoàn tất review.
- Đã kiểm chứng trực tiếp — Build Angular 21 development pass; 36/36 ChromeHeadless tests pass; AST parity 66/66 class members; không còn directive control flow/API PrimeNG legacy đang hoạt động trong feature.
- Giới hạn — Test dùng service mocks và stub hai widget `ovic-dropdown`/`resizing-image`; chưa xác minh luồng đăng nhập, backend thật, tải file ảnh hoặc toàn bộ test suite dự án. Coverage nêu trên chỉ của component, không phải toàn dự án.

## Verification

**Commands:**
- `npm run build -- --configuration development` -- expected: Angular compiler hoàn tất, không lỗi template/import/type.
- `npm test -- --watch=false --browsers=ChromeHeadless` -- expected: test hiện có chạy; nếu môi trường thiếu Chrome, ghi rõ lỗi môi trường, không giả định pass.
- `git diff --check` -- expected: không có whitespace error.
- Tìm kiếm `*ngIf|*ngFor|*ngSwitch|primeng/tabview|primeng/overlaypanel` trong feature -- expected: không có directive/API legacy đang hoạt động.
