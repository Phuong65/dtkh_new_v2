---
title: 'Làm mới quanly-lophocphan-v2 từ bản gốc'
type: 'refactor'
created: '2026-11-27'
status: 'in-review'
route: 'dispatch'
review_loop_iteration: 0
baseline_commit: '4ed3197ac4ccc6317d45a2bb54c6b984761c7db9'
context:
  - '{project-root}/docs/quanly-lophocphan-v2-original-spec.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Bản Angular 21 cần được dựng lại có hệ thống từ feature `quanly-lophocphan-v2` trong `E:/New folder (3)/dtkh_v2.x`, thay vì tiếp tục chắp vá migration hiện tại. Trước khi viết code phải có tài liệu Markdown đủ chi tiết để mọi hành vi có thể đối chiếu.

**Approach:** Đọc toàn bộ TS/HTML/CSS, routes, service contracts và widget trực tiếp của bản gốc; ghi `docs/quanly-lophocphan-v2-original-spec.md` như behavioral baseline. Sau đó thay mới feature Angular 21: giữ nguyên nghiệp vụ, API contract, quyền, dữ liệu, text, thứ tự trường/cột và thao tác; giao diện **dùng `admin-wrap-table`, `ictu-form`, `ictu-button-*` và các stylesheet sẵn có của `core-new`**. Chuyển API framework bắt buộc (`@if/@for`, PrimeNG 21 Tabs/Popover, standalone imports). Không yêu cầu giữ pixel/class CSS cũ.

## Boundaries & Constraints

**Always:** Bản gốc `dtkh_v2.x` là nguồn sự thật cho nghiệp vụ; giữ thứ tự init/API, filter, role restriction, transformation, pagination, CRUD payload, notification và side-navigation behavior. UI mới dùng class đúng tên `admin-wrap-table` (không phải `admin-warp-table`), `ictu-form`, các biến thể `ictu-button-*`, `admin-table`, shell/scroll/footer helper từ `core-new`; CSS đã load toàn cục qua `angular.json`. Mọi HTTP request vẫn qua service/interceptor chung.

**Never:** Không sửa authentication/interceptor/environment/App ID; không sửa service/model/route/shared core-new stylesheet hoặc token ngoài lỗi compile đã được người dùng duyệt riêng; không âm thầm sửa bug gốc; không dùng migration hiện tại làm nguồn logic; không bỏ `resizing-image`, popover, list/grid; không copy toàn bộ CSS core-new vào component; không đổi sang `ictu-paginator`, `p-drawer` hoặc service mới chỉ để lấy style.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Khởi tạo | User/roles/usecase hợp lệ | Tải roles, năm, học kỳ, teachers, đơn vị, profile; chọn năm/học kỳ mới nhất; tải page 1 | Giữ đúng toast/loading từng nhánh gốc |
| Role scope | Khoa/bộ môn/giảng viên | Thêm điều kiện `category_id`/`nganh_bomon_id`/`manager_ids`; thiếu profile thì dừng | Toast nguyên văn bản gốc |
| List/Grid | Dữ liệu lớp có/không có ảnh, môn, GV, Meet | Render 8 cột hoặc card; link details; Meet; menu quyền | Không đổi data enrichment |
| Filter/Page | Search Enter/clear, dropdown, paginator | Reset page; dựng query `like/equal`; UI 0-based sang API 1-based | Không gọi ngoài điều kiện gốc |
| Create/Edit | Form hợp lệ/không hợp lệ, nhiều GV | Giữ default form, slug, optional field deletion, pipe serialization | Toast và loading nguyên bản |
| Delete | Confirm true/false | Xóa lớp và class-students bằng `forkJoin`; reload page hiện tại | Toast nguyên bản |
| Overlay | Mở/đóng filter và side form | PrimeNG 21 render tương đương; không tồn DOM overlay | Lifecycle test thực tế |

</frozen-after-approval>

## Code Map

- `E:/New folder (3)/dtkh_v2.x/src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/` -- TS/HTML/CSS behavioral baseline; không sửa.
- `docs/quanly-lophocphan-v2-original-spec.md` -- tài liệu baseline chi tiết: state, quyền, API, data flow, template, CSS, method-by-method, quirks, migration map.
- `src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/quanly-lophocphan-v2.component.ts` -- viết lại component Angular 21 từ tài liệu; giữ behavior, dùng imports hiện hành.
- `src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/quanly-lophocphan-v2.component.html` -- viết lại template Angular 21 bằng `@if/@for`, Tabs/Popover 21.
- `src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/quanly-lophocphan-v2.component.css` -- chỉ CSS cục bộ cần thiết cho Tabs, layout card, selected/Meet và tương thích widget; ưu tiên token/core-new, không copy CSS legacy không dùng.
- `src/app/core-new/styles/ictu-admin-form.css` -- `admin-wrap-table`, `admin-table`, `ictu-admin-table-shell/scroll`, `ictu-form`, drawer footer helpers; style toàn cục, không sửa.
- `src/app/core-new/styles/ictu-buttons.css`, `ictu-notification.css`, `fonts/tabler-icons.min.css` -- button variants/tokens, thông báo và icon font; đã được khai báo trong `angular.json`.
- `src/app/modules/admin/features/course-management/course-management.component.html` -- tham khảo áp dụng core-new shell/table/button, không lấy làm baseline nghiệp vụ.
- `src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/quanly-lophocphan-v2.component.spec.ts` -- test observable behavior theo tài liệu, không theo private implementation; phải có ít nhất một suite dùng `OvicDropdownComponent`/`ResizingImageComponent` thật hoặc test integration compile/render riêng, không chỉ stub chúng.
- `src/app/core/services/interceptors.service.ts`, `src/environments/*` -- chỉ ghi nhận contract Request Headers; không sửa.

## Tasks & Acceptance

**Execution:**
- [x] `docs/quanly-lophocphan-v2-original-spec.md` -- ghi baseline chi tiết từ source gốc, chỉ mục method kèm dòng, đánh dấu code không chạy/quirk; tiếp tục đối chiếu khi triển khai, không coi là bằng chứng chạy thực tế.
- [x] `quanly-lophocphan-v2.component.ts` -- thay mới implementation Angular 21 dựa trên tài liệu; không copy logic từ migration hiện tại.
- [x] `quanly-lophocphan-v2.component.html`/`.css` -- áp mapping core-new ở mục 21 của baseline: shell/header/body/footer, `tableStyleClass="admin-table table-hover"`, `ictu-form` cho filter/form, `ictu-button-*` theo action. Giữ PrimeNG paginator, side navigation, 8 cột, card, role/handlers và widget. Không sửa global CSS.
- [x] `quanly-lophocphan-v2.component.spec.ts` -- thay mới test cho matrix, role, API query/payload, lifecycle overlay.
- [x] Verify -- build, focused browser tests + coverage, legacy syntax scan, method/API contract parity audit, computed-style/integration check với core-new stylesheet thật; xác minh bảng scroll, form 43px/focus, button variants, tab/popover/side form ở viewport hẹp.

**Acceptance Criteria:**
- Given tài liệu baseline, when đọc độc lập, then có thể xác định mỗi state/method/API/điều kiện UI/payload/error path và khác biệt framework cần đổi.
- Given cùng user role và service responses, when chạy bản Angular 21, then request sequence/query, list enrichment, quyền, text, list/grid, filter, page và CRUD giống bản gốc.
- Given source template mới, when scan active implementation (không tính docs/baseline và comments), then không còn `*ngIf/*ngFor/*ngSwitch`, `primeng/tabview` hoặc `primeng/overlaypanel` đang hoạt động; baseline gốc vẫn được phép chứa token cũ để audit.
- Given UI rebuild, when inspect active template/classes, then dùng đúng `admin-wrap-table`, `ictu-form`, `ictu-button-*`, `admin-table` và core-new shell/helper; không có `admin-warp-table`, không thay `p-paginator` bằng paginator mới, không dùng `ictu-p-drawer` như side-navigation service.
- Given request feature, when qua HttpClient, then component không tự thêm/bỏ headers; kiểm thử feature chỉ kiểm tra service được gọi đúng contract. `Authorization`, `X-APP-ID`, signature thuộc interceptor và phải được xác minh riêng bằng interceptor unit test/DevTools Request Headers; không dùng test component mock để kết luận header production đúng.
- Given focused test/build, when chạy, then tất cả pass và coverage component >=80% statements/branches/functions/lines; tối thiểu một integration compile/render dùng widget dropdown/ảnh thật, hoặc ghi rõ lỗi Angular provider từ widget và không gọi đó là pass.

## Implementation Notes

- Working tree đã có migration/test/spec trước đó; yêu cầu mới cho phép thay các file feature bằng rebuild mới nhưng phải bảo toàn thay đổi ngoài feature.
- `dtkh_v2.x` dùng Angular/PrimeNG cũ: `p-tabView`, `p-overlayPanel`, structural directives; Angular 21 phải chuyển sang `p-tabs`, `p-popover`, built-in control flow.
- Ảnh Network trước đó chỉ cho thấy Response Headers/CORS; `Authorization` nằm trong danh sách header server cho phép, không chứng minh request đã hoặc chưa có token/App ID. Kiểm thử hợp đồng HttpClient dùng token giả, cùng host từ `getHost()` và không gọi backend thật; rebuild không thay auth wiring.
- Test widget thật đã tái hiện `NG05100` vì shared `resizing-image` import `BrowserModule` trong khi root AppModule cũng import. Người dùng đã duyệt đổi riêng widget này sang `CommonModule`; integration compile/render sau đó pass. Đây là thay đổi tối thiểu ở dependency dùng chung, không đổi input/output/hành vi ảnh.
- Style correction theo feedback: shell/table/toolbar/footer bám trực tiếp `course-management.component.css` — toolbar 58px, input 38px, cell padding 9px 10px, border `#e5ebf2`, header `#f8fafc`, card/form bám clone-course/core-new. TypeScript fingerprint giữ `7703f8cbe28595421f26a13c8c1152d25ad52c4b6065140759b40fe4aa8393b5` trước/sau style correction.
- Feedback tiếp theo: drawer dùng `ictu-form ictu-form--label-on-top`, mỗi field/grid child dùng `ictu-form__row`, input dùng `pInputText`; header icon buttons dùng đúng Material `mat-flat-button` + `ictu-badge-btn--*-reverse`, không dùng light variant. Test 29/29 pass sau lần chạy đầu; đang chạy lại sau hoàn tất CSS.

## Verification

**Kết quả hiện tại:**

- Build development chạy foreground hoàn tất với exit 0.
- Focused ChromeHeadless suite: 28/28 test pass với cấu hình test mặc định sau khi bổ sung ba stylesheet core-new vào target test của `angular.json`.
- Coverage riêng component: statements 99.42%, branches 91.97%, functions 98.71%, lines 99.65%. Coverage summary toàn import graph không phải coverage feature.
- Có test widget dropdown/ảnh thật, popover lifecycle, computed style header/table/input/button, request header interceptor với token giả và HttpTestingController. Không gọi backend thật.
- `git diff --check` pass; không còn structural directive/API PrimeNG legacy đang hoạt động trong feature.
- Chưa xác minh phiên đăng nhập/API backend thật, chưa kiểm tra browser E2E trên route thật hoặc viewport hẹp. Playwright MCP kết nối thất bại. Không kết luận token/App ID production đã được khắc phục.
- Review độc lập chưa chạy được do tool từ chối isolation worktree. Giữ `in-review`; không đánh dấu hoàn tất toàn bộ workflow.

**Lệnh:**

- `npm run build -- --configuration development`
- `npm test -- --watch=false --browsers=ChromeHeadless --include=src/app/modules/admin/features/lop-hoc-phan/quanly-lophocphan-v2/quanly-lophocphan-v2.component.spec.ts --code-coverage`
- `git diff --check`
- Static scan legacy template/PrimeNG imports.

## Spec Change Log

- Bổ sung theo yêu cầu người dùng: UI dùng `admin-wrap-table` (đúng tên class trong repo), `ictu-form`, `ictu-button-*` và style/token của core-new. Thay yêu cầu giữ CSS/layout cũ từng pixel bằng parity nghiệp vụ và nội dung; giữ service, paginator, side navigation và callback gốc. Baseline mục 21 là mapping UI ưu tiên.

## Review Triage Log

- Review tiếp theo: sửa tài liệu API `users` không có slash cuối; đếm lại bằng TypeScript AST là 17 controls, 8 required.
- Bổ sung double reset khi Enter trên input rỗng, warning trùng không chặn submit, sequencing async side form, dropdown lifecycle và header boundary.
- Rủi ro chưa xác nhận: standalone `resizing-image` import BrowserModule, root cũng import; runtime/integration với widget thật phải kiểm tra, không kết luận lỗi chỉ từ source.
- Core-new đã được xác minh là stylesheet global trong `angular.json`; `course-management.component.html` là mẫu dùng `admin-wrap-table`/`admin-table`/`ictu-admin-table-scroll`/`ictu-button-*`, chỉ dùng để tham chiếu presentation.
- Reviewer độc lập không khởi chạy được do tool từ chối isolation worktree (`core.worktree redirect`); các kiểm tra trên được thực hiện trực tiếp.
- Đã sửa lỗi UI phát hiện trực tiếp: active button không đồng thời mang cả primary/secondary light; CSS grid form khôi phục line-height cho input/dropdown thật; side form height theo shell thay vì cố định 100vh.
- Test core-new ban đầu fail khi không nạp styles; thêm đúng CSS đã dùng trong app vào target test `angular.json`, sau đó lệnh test không cần flags styles bổ sung và 28/28 pass.
- Header unit test xác nhận interceptor thêm Authorization/X-APP-ID/signature với token giả; không thay auth/interceptor/environment, không chứng minh session/backend thật hợp lệ.
