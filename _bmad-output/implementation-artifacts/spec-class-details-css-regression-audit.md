---
title: 'Khôi phục giao diện CSS các component class-details'
type: 'bugfix'
created: '2026-12-01'
status: 'draft'
route: 'dispatch'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Nhiều màn hình trong `lop-hoc-phan/class-details` đang lệch layout, kích thước, khoảng cách hoặc trạng thái hiển thị sau các thay đổi Angular 21/PrimeNG và các lần chỉnh sidebar/tooltip. Một số selector CSS global vẫn phụ thuộc DOM/API cũ, khiến build có thể thành công nhưng giao diện thực tế sai.

**Approach:** Rà soát toàn bộ component thuộc `class-details`, đối chiếu template/metadata/CSS với baseline `E:/New folder (3)/dtkh_v2.x`, xác định khác biệt có ảnh hưởng trực tiếp đến giao diện rồi sửa tối thiểu theo từng nhóm. Giữ API Angular 21/PrimeNG 21 hiện tại, giữ chuyển đổi `pTooltip`, giữ sidebar không có radio indicator và không thay đổi nghiệp vụ.

## Boundaries & Constraints

**Always:** Ưu tiên CSS/component stylesheet và selector DOM thực tế; giữ nguyên service, API, điều kiện phân quyền, route, event handler và dữ liệu; tương thích Angular 21.1.1, Angular Material 21.1.1 và PrimeNG 21.1.1; dùng `TooltipModule`/`pTooltip`/`tooltipPosition`; giữ sidebar dùng button semantic, không phục hồi `mat-selection-list` radio UI; đối chiếu từng thay đổi với baseline trước khi áp dụng.

**Never:** Không chép nguyên CSS/HTML Angular 14 từ baseline nếu làm mất API Angular 21; không khôi phục `primeng/resources` legacy theme hoặc đổi builder trong `angular.json`; không sửa component ngoài `class-details` trừ stylesheet global khi bằng chứng cho thấy selector dùng chung gây lỗi; không commit.

</frozen-after-approval>

## Open Questions

- Phạm vi ưu tiên — lựa chọn A: rà và sửa toàn bộ component có trong `class-details` trong một vòng (độ phủ rộng, thay đổi lớn hơn) / lựa chọn B: chỉ sửa các màn hình người dùng xác nhận đang lỗi trước (an toàn hơn, có thể còn lỗi ở màn hình chưa kiểm tra).

## Code Map

- `src/app/modules/admin/features/lop-hoc-phan/class-details/**` -- 36 standalone component TypeScript files, templates và component styles; cần kiểm tra `styleUrls`, class names, layout containers, PrimeNG/Material DOM selectors.
- `src/app/modules/admin/features/lop-hoc-phan/class-details/manage-class-details/manage-class-details.component.{html,css,ts}` -- sidebar đã chuyển khỏi `mat-selection-list`; phải giữ active state, collapse/open và không có radio indicator.
- `src/app/assets/css/style.css` -- không tồn tại; stylesheet global thực tế là `src/assets/css/style.css`, chứa selector dùng chung cho list/table/Material/PrimeNG và có khác biệt so với baseline.
- `src/assets/css/style.css`, `src/assets/css/base.css`, `src/assets/css/admin-dashboard.css`, `src/assets/css/secondary.css` -- nguồn style global có thể ảnh hưởng toàn bộ class-details; chỉ sửa selector có bằng chứng.
- `angular.json`, `src/app/app.module.ts` -- cấu hình stylesheet và PrimeNG Lara preset; không đổi builder/theme legacy trong quá trình sửa.
- `E:/New folder (3)/dtkh_v2.x/src/app/modules/admin/features/lop-hoc-phan/class-details/**` -- baseline giao diện/markup để đối chiếu, không sửa.

## Tasks & Acceptance

**Execution:**
- [ ] Lập ma trận component/template/styleUrl và so sánh selector CSS hiện tại với baseline; ghi rõ khác biệt gây lỗi.
- [ ] Sửa các selector/layout CSS đã xác minh; cập nhật component CSS hoặc global CSS ở phạm vi nhỏ nhất.
- [ ] Kiểm tra các component PrimeNG/Material sau migration: bảng, tab, panel, paginator, overlay, list và các layout có chiều cao `100%`/`calc(...)`.
- [ ] Xác minh sidebar class-details vẫn không render radio indicator, active item và nút collapse hoạt động.
- [ ] Chạy build, kiểm tra whitespace và tìm lại selector/API legacy liên quan.

**Acceptance Criteria:**
- Given mỗi component trong phạm vi `class-details`, when render với cùng cấu trúc dữ liệu baseline, then container, spacing, typography, table/list và overflow không bị vỡ do selector hoặc styleUrl sai.
- Given PrimeNG/Angular Material 21, when render tabs, tables, panels, buttons và overlays, then selector CSS khớp DOM hiện tại và không phụ thuộc API legacy đã bị loại bỏ.
- Given sidebar class-details, when mở/chọn/thu gọn, then item active hiển thị đúng, không có radio indicator và vùng nội dung mở rộng đúng chiều rộng.
- Given toàn bộ thay đổi, when chạy `npm run build`, then Angular build hoàn tất không có lỗi template/import/style.

## Implementation Notes

- Đã kiểm tra `angular.json`: stylesheet `core-new` hiện đã được nạp; không áp dụng giả thuyết thiếu `ictu-admin-form.css`, `ictu-buttons.css`, `ictu-notification.css`.
- Đã đối chiếu inventory CSS: các component CSS chính trong `class-details` tồn tại; đa số CSS byte-size tương đương baseline `dtkh_v2.x`. Khác biệt lớn hiện tập trung ở template/TS migration và `manage-class-details.component.css`, không có bằng chứng để chép toàn bộ CSS baseline.
- Đã xác minh `src/app/app.module.ts` dùng `providePrimeNG` với Lara preset; không cần thêm PrimeNG legacy resources vào `angular.json`.
- Reviewer subagent không khởi chạy được vì worktree bị `core.worktree redirect`; kết luận hiện tại dựa trên rà soát trực tiếp repository và đối chiếu baseline.

## Verification

**Commands:**
- `npm run build` -- expected: Angular compiler hoàn tất, exit code 0.
- `git diff --check` -- expected: không có whitespace error.
- Tìm `ngbTooltip|[ngbTooltip]|NgbTooltipModule|placement=|container="body"` trong `class-details` -- expected: không còn API Bootstrap tooltip sau migration.
- Kiểm tra `styleUrls` và file CSS tương ứng trong toàn bộ `class-details` -- expected: không có stylesheet reference bị thiếu.
