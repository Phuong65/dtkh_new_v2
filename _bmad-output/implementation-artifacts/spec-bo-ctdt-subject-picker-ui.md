---
title: 'Cải thiện giao diện chọn môn học Bộ CTĐT'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Phần chọn môn học trong cấu hình Bộ CTĐT hiện là danh sách nút đơn giản, khó quét nhanh và thiếu phản hồi rõ về tổng số đã chọn, lựa chọn trên trang và thay đổi chưa lưu.

**Approach:** Cải thiện riêng giao diện picker: header có thống kê/trạng thái, tìm kiếm rõ ràng, thao tác chọn/bỏ chọn toàn bộ trang, mỗi dòng tách mã–tên–tín chỉ, trạng thái chọn/focus/disabled dễ nhận biết và responsive. Giữ nguyên API, luồng lưu, retry, payload copy subject sang course và các khu vực khác.

**Always:** Chọn/bỏ chọn trang chỉ tác động các subject đang hiển thị; giữ lựa chọn qua phân trang/tìm kiếm; không làm mất lựa chọn chưa lưu.

**Never:** Không đổi API/backend, không đổi cách lưu/xóa liên kết, không copy CO/CLO, không đổi payload course, không thêm thao tác tự động ngoài lựa chọn hiện tại.

</frozen-after-approval>

## Code Map

- `src/app/modules/admin/features/bo-ctdt/bo-ctdt/bo-ctdt.component.html` -- template picker tại `configurationSection() === 'subjects'`; hiện có search input, subject buttons, paginator.
- `src/app/modules/admin/features/bo-ctdt/bo-ctdt/bo-ctdt.component.css` -- style `.bo-ctdt-config__subjects`, `.bo-ctdt-list__subject`, responsive breakpoint hiện tại.
- `src/app/modules/admin/features/bo-ctdt/bo-ctdt/bo-ctdt.component.ts` -- `selectedSubjectIds`, `loadSubjectPicker`, `toggleSubject`, `subjectsDirty`, `saveSubjects`; thêm helper chọn/bỏ chọn trang, không đổi API.
- `src/app/modules/admin/features/bo-ctdt/bo-ctdt/bo-ctdt.component.spec.ts` -- test picker và lưu subject; bổ sung test helper chọn trang/giữ lựa chọn.

## Tasks & Acceptance

**Execution:**
- [x] Cập nhật template picker: thống kê, trạng thái chưa lưu, nút tìm kiếm/xóa tìm kiếm, chọn/bỏ chọn trang, row code/name/credits.
- [x] Cập nhật CSS scoped cho hierarchy, spacing, selected/hover/focus/disabled, responsive.
- [x] Thêm helper TypeScript chỉ thao tác `selectedSubjectIds` trên trang hiện tại; giữ `selectedSubjectData` cho subject được chọn.
- [x] Bổ sung test hành vi chọn/bỏ chọn trang và giữ lựa chọn khi xóa tìm kiếm.

**Acceptance Criteria:**
- Given picker có nhiều subject, when người dùng nhìn danh sách, then mã, tên và tín chỉ được phân biệt rõ, hàng selected nổi bật.
- Given trang hiện tại có subject, when bấm chọn tất cả/bỏ chọn tất cả, then chỉ subject của trang đó thay đổi.
- Given đã chọn subject chưa lưu, when đổi trang hoặc tìm kiếm, then lựa chọn vẫn được giữ trong state.
- Given màn hình hẹp, when mở picker, then search, actions, rows không tràn ngang và control có vùng bấm rõ.
- Given API/lưu hiện tại, when submit, then payload và request sequence không đổi.

## Implementation Notes

- Thống kê tổng dùng `selectedSubjectIds().size`; thống kê trang dùng subject IDs của `subjects()`.
- Nút chọn trang disabled khi loading, saving, read-only hoặc không có subject.
- Đã cập nhật template/CSS/TypeScript/spec trong phạm vi picker; không đổi API, save/retry hoặc payload course.
- Đã chạy `npx tsc -p tsconfig.app.json --noEmit`, `npx tsc -p tsconfig.spec.json --noEmit` và `git diff --check`: đạt; chưa chạy unit test/build runtime.
- Không commit/push theo yêu cầu.
