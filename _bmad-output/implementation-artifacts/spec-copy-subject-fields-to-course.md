---
title: 'Sao chép thông tin subject sang course khi thêm vào Bộ CTĐT'
type: 'feature'
created: '2026-12-02'
status: 'done'
route: 'oneshot'
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Khi thêm môn học vào Bộ CTĐT, course mới hiện chỉ nhận `title`, `desc` và hai giá trị tín chỉ; các thông tin đã nhập trực tiếp trên bản ghi `subjects` không được mang sang course.

**Approach:** Mở rộng payload tạo course trong frontend để sao chép toàn bộ field trực tiếp của `Subject`, gồm `params`, `av`, `muctieu`, `yeucau_sinhvien`, `tailieu_chinh` và `tailieu_thamkhao`. Không sao chép CO/CLO hoặc dữ liệu từ các bảng subject riêng; không sửa backend.

</frozen-after-approval>

## Implementation Notes

- Thay đổi chính tại `src/app/modules/admin/features/bo-ctdt/bo-ctdt/bo-ctdt.component.ts`, trong `createRelation()`.
- Giữ nguyên các field định danh do luồng hiện tại tạo: `bo_ctdt_id`, `subject_id`, `title`, `maso`, `slug`, `status`.
- `params` phải giữ toàn bộ key đã có trên subject, đồng thời ghi đè `sotinchi` và `sotinchi_th` bằng giá trị top-level của subject khi có; không làm mất các key khối lượng học tập.
- Sao chép array tài liệu bằng bản sao nông để payload không dùng chung mảng với dữ liệu picker.
- Không gọi service hoặc API của `subject_muctieu_chitiet`, `subject_clo` hay bảng liên quan.
- Giữ nguyên cơ chế bulk tuần tự và retry hiện tại; không gộp tối ưu concurrency vào thay đổi này.
- Cập nhật `bo-ctdt.component.spec.ts` để kiểm tra payload đầy đủ, tài liệu/params và retry không tạo course trùng.
- Nếu API course không lưu được field mở rộng, đó là giới hạn backend ngoài phạm vi frontend này; không thêm workaround ghi vào bảng khác.
- Đã sửa `bo-ctdt.component.ts`: thêm `buildCourseFromSubject()` để giữ toàn bộ `Subject.params`, ưu tiên tín chỉ top-level, sao chép field nội dung/tài liệu và không đụng CO/CLO.
- Đã cập nhật `bo-ctdt.component.spec.ts` cho payload đầy đủ, subject tối giản, ưu tiên tín chỉ và bản sao mảng/object.
- Đã kiểm tra `npx tsc -p tsconfig.app.json --noEmit` và `npx tsc -p tsconfig.spec.json --noEmit`: thành công.
- Không chạy unit test/build runtime theo yêu cầu phạm vi hiện tại; không sửa backend, không đổi concurrency.
- Các review agent không chạy được do cấu hình worktree redirect của repository; đã kiểm tra diff và type-check nội tuyến.

## Verification

**Commands:**
- `npx tsc -p tsconfig.app.json --noEmit` -- thành công.
- `npx tsc -p tsconfig.spec.json --noEmit` -- thành công.
- `git diff --check` -- thành công, chỉ có cảnh báo chuyển LF/CRLF.

**Manual checks:**
- Payload tạo course gồm thông tin trực tiếp từ subject, params đầy đủ, tài liệu và nội dung chung.
- Không có request CO/CLO trong luồng thêm subject.
- Retry liên kết vẫn dùng `pendingCourseIds`, không tạo course trùng.
