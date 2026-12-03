# Tổng quan nghiệp vụ từ Bộ CTĐT đến Học phần

## 1. Mô hình tổng thể

Hệ thống tổ chức dữ liệu đào tạo theo luồng:

```text
BỘ CTĐT                               MÔN HỌC
├── Thông tin Bộ                      ├── Thông tin cơ bản
├── Mục tiêu mẫu (PEO)                ├── Học liệu
└── Chuẩn đầu ra mẫu (PLO/PI)        └── CO/CLO cấu hình trước
       │                                      │
       ↓                                      │
CHƯƠNG TRÌNH ĐÀO TẠO (CTĐT)                   │
├── Lựa chọn PEO/PLO từ Bộ CTĐT               │
└── Tổ chức khung chương trình               │
       │                                      │
       └──────── Gắn Môn học vào CTĐT ────────┘
                          │
                          ↓
                      HỌC PHẦN
              ├── Kế hoạch giảng dạy
              └── Kiểm tra đánh giá
```

**Bộ CTĐT** và **Môn học** là hai nguồn dữ liệu được chuẩn bị song song:

- Bộ CTĐT chuẩn bị PEO, PLO/PI và là cơ sở để tạo các CTĐT cụ thể.
- Môn học chuẩn bị thông tin chuyên môn, học liệu và CO/CLO.
- Khi gắn Môn học vào CTĐT, Môn học trở thành Học phần trong chương trình.
- Học phần nhận thông tin ban đầu từ Môn học và được hoàn thiện ở hai phần Kế hoạch giảng dạy và Kiểm tra đánh giá.

---

## 2. Bộ CTĐT

Bộ CTĐT dùng để chuẩn bị trước những nội dung có thể sử dụng chung cho nhiều CTĐT.

Một Bộ CTĐT gồm:

- Thông tin nhận diện của Bộ;
- Phạm vi khoa áp dụng;
- Danh sách Môn học;
- Mục tiêu đào tạo mẫu (PEO);
- Chuẩn đầu ra mẫu (PLO) và các chỉ báo PI.

PEO và PLO được cấu hình tại Bộ CTĐT với vai trò là **dữ liệu mẫu**. Khi xây dựng một CTĐT thuộc Bộ, đơn vị có thể chọn lại các PEO, PLO và PI phù hợp thay vì soạn lại từ đầu.

Không bắt buộc mọi CTĐT trong cùng một Bộ phải sử dụng toàn bộ PEO và PLO đã có. Mỗi CTĐT có thể lựa chọn và điều chỉnh theo mục tiêu đào tạo riêng.

---

## 3. Môn học

Môn học là dữ liệu mẫu dùng để chuẩn bị trước thông tin chuyên môn trước khi hình thành Học phần.

Một Môn học có thể được cấu hình trước:

- Thông tin cơ bản và số tín chỉ;
- Khối lượng học tập;
- Định dạng kiểm tra;
- Mô tả môn học và yêu cầu đối với sinh viên;
- Mục tiêu chung;
- Tài liệu chính và tài liệu tham khảo;
- Mục tiêu chi tiết (CO);
- Chuẩn đầu ra môn học (CLO);
- Quan hệ giữa CO và CLO.

Mục đích của việc cấu hình Môn học trước là tạo dữ liệu nền thống nhất, giúp các Học phần được tạo sau đó không phải nhập lại toàn bộ thông tin ban đầu.

---

## 4. Từ Môn học thành Học phần

Về nghiệp vụ, Môn học trở thành Học phần khi được gắn vào một CTĐT. Học phần sử dụng thông tin ban đầu từ Môn học và có vị trí cụ thể trong khung chương trình.

Học phần nhận các thông tin trực tiếp đã có ở Môn học, gồm:

- Tên và mô tả;
- Số tín chỉ và tín chỉ thực hành;
- Khối lượng học tập;
- Định dạng kiểm tra;
- Mục tiêu chung;
- Yêu cầu đối với sinh viên;
- Tài liệu chính và tài liệu tham khảo.

Thông tin lấy từ Môn học chỉ là dữ liệu khởi tạo. Giảng viên phụ trách Học phần vẫn có thể điều chỉnh nội dung để phù hợp với chương trình, khóa đào tạo hoặc cách tổ chức giảng dạy thực tế.

Việc chỉnh sửa tại Học phần không làm thay đổi Môn học gốc.

Ở luồng hiện tại, CO/CLO của Môn học chưa được tự động sao chép sang Học phần. CO/CLO cần được kiểm tra và hoàn thiện trong Học phần.

---

## 5. Chương trình đào tạo (CTĐT)

CTĐT là chương trình cụ thể được xây dựng trong một Bộ CTĐT. Một Bộ CTĐT có thể có nhiều CTĐT khác nhau theo khóa, ngành hoặc hệ đào tạo.

Một CTĐT gồm ba nhóm nội dung chính:

### 5.1. Thông tin chương trình

Phần này mô tả chương trình cụ thể, gồm:

- Tên và mã chương trình;
- Khoa, ngành và hệ đào tạo;
- Khóa áp dụng và thời gian đào tạo;
- Danh hiệu tốt nghiệp;
- Mô tả chương trình;
- Cơ hội học tập và vị trí việc làm sau tốt nghiệp.

### 5.2. Mục tiêu và chuẩn đầu ra

CTĐT có thể lựa chọn PEO, PLO và PI đã được chuẩn bị ở Bộ CTĐT hoặc xây dựng nội dung riêng.

Phần này thể hiện:

- Chương trình hướng đến những mục tiêu đào tạo nào;
- Sinh viên cần đạt những chuẩn đầu ra nào;
- Các chỉ báo nào được dùng để đánh giá từng chuẩn đầu ra;
- Mối liên hệ giữa mục tiêu, định hướng và chuẩn đầu ra.

### 5.3. Khung chương trình

Khung chương trình tổ chức các Học phần theo:

- Khối kiến thức bắt buộc hoặc tự chọn;
- Số tín chỉ dự kiến của từng khối;
- Học kỳ triển khai;
- Học phần học trước;
- Học phần tiên quyết;
- Học phần song hành.

Khi Môn học được gắn vào CTĐT, Môn học trở thành Học phần trong chương trình. CTĐT xác định Học phần nằm ở khối kiến thức nào, học kỳ nào và có điều kiện học trước, tiên quyết hay song hành hay không.

Thông tin ban đầu của Học phần được lấy từ Môn học và có thể được giảng viên điều chỉnh theo nội dung giảng dạy thực tế.

---

## 6. Cấu trúc của Học phần

Học phần được chia thành hai khu vực nghiệp vụ:

1. **Kế hoạch giảng dạy**;
2. **Kiểm tra đánh giá**.

Hai khu vực có mục đích và người chịu trách nhiệm khác nhau.

### 6.1. Kế hoạch giảng dạy

Kế hoạch giảng dạy mô tả Học phần sẽ dạy nội dung gì, tổ chức theo bài như thế nào và sinh viên cần đạt được gì.

Khu vực này gồm:

- Thông tin chung của Học phần;
- Phân bổ thời lượng;
- Mô tả và yêu cầu sinh viên;
- Mục tiêu chung;
- CO/CLO và quan hệ giữa CO với CLO;
- Quan hệ giữa CLO của Học phần với PLO/PI của CTĐT;
- Cấu trúc bài học;
- Mục tiêu từng bài;
- PDF, slide, video và tài liệu tham khảo;
- Trạng thái soạn thảo, duyệt và chỉnh sửa nội dung.

### 6.2. Kiểm tra đánh giá

Kiểm tra đánh giá mô tả Học phần sẽ đánh giá sinh viên như thế nào và hệ thống sẽ tạo đề dựa trên dữ liệu nào.

Khu vực này gồm:

- Phân bổ câu hỏi theo bài học;
- Phân bổ câu hỏi theo chuẩn đầu ra/CĐR;
- Ma trận câu hỏi;
- Cấu hình form đề;
- Câu hỏi đã được duyệt;
- Điều kiện sinh đề;
- Sinh đề và quản lý kết quả sinh đề.

Form đề chỉ là cấu hình quy tắc lấy câu hỏi. Đề kiểm tra thực tế chỉ được tạo ở bước sinh đề khi đã có đủ câu hỏi và dữ liệu cần thiết.

---

## 7. Giảng viên phụ trách Học phần

**Giảng viên phụ trách Học phần** là người chịu trách nhiệm chính đối với toàn bộ khu vực **Kế hoạch giảng dạy**.

Trách nhiệm của Giảng viên phụ trách Học phần gồm:

- Kiểm tra và điều chỉnh thông tin được lấy từ Môn học;
- Hoàn thiện đề cương Học phần;
- Xây dựng mục tiêu chung, CO và CLO;
- Liên kết CLO với CO;
- Liên kết CLO với PLO/PI của CTĐT;
- Xây dựng cấu trúc bài học;
- Soạn mục tiêu và nội dung từng bài;
- Chuẩn bị tài liệu, PDF, slide và video;
- Theo dõi trạng thái duyệt;
- Chỉnh sửa nội dung theo nhận xét của người duyệt.

## 8. Giảng viên phụ trách đề

**Giảng viên phụ trách đề** là người chịu trách nhiệm chính đối với toàn bộ khu vực **Kiểm tra đánh giá**.

Trách nhiệm của Giảng viên phụ trách đề gồm:

- Xác định cách đánh giá Học phần;
- Theo dõi cấu hình các bài kiểm tra;
- Phân bổ câu hỏi theo bài học;
- Phân bổ câu hỏi theo chuẩn đầu ra;
- Chuẩn bị và kiểm tra dữ liệu câu hỏi;
- Theo dõi trạng thái duyệt câu hỏi;
- Cấu hình form đề;
- Kiểm tra điều kiện sinh đề;
- Sinh đề và kiểm tra kết quả sau khi sinh.

## 9. Quan hệ giữa hai giảng viên

Giảng viên phụ trách Học phần và Giảng viên phụ trách đề cùng làm việc trên một Học phần nhưng phụ trách hai phạm vi khác nhau.

| Nội dung | Giảng viên phụ trách Học phần | Giảng viên phụ trách đề |
|---|:---:|:---:|
| Thông tin và đề cương Học phần | Chính | Tham khảo |
| CO/CLO và liên kết PLO/PI | Chính | Sử dụng để lập ma trận câu hỏi |
| Bài học và học liệu | Chính | Sử dụng để phân bổ câu hỏi |
| Ma trận câu hỏi | Phối hợp | Chính |
| Câu hỏi và form đề | Phối hợp khi cần | Chính |
| Sinh đề | Không phụ trách chính | Chính |

Hai vai trò có thể do hai người khác nhau đảm nhiệm. Một người cũng có thể được phân công cả hai vai trò nếu đơn vị có nhu cầu.

Việc phân công không tạo hai Học phần khác nhau. Hệ thống dùng thông tin phân công để xác định giảng viên được làm việc với khu vực **Kế hoạch giảng dạy**, khu vực **Kiểm tra đánh giá**, hoặc cả hai.

Sự phối hợp giữa hai giảng viên tập trung ở các điểm:

- Bài học do Giảng viên phụ trách Học phần xây dựng là cơ sở để Giảng viên phụ trách đề phân bổ câu hỏi;
- CO/CLO và PLO/PI là cơ sở để lập ma trận câu hỏi và đánh giá chuẩn đầu ra;
- Khi nội dung bài học hoặc chuẩn đầu ra thay đổi, cấu hình câu hỏi và form đề cần được kiểm tra lại;
- Chỉ nên sinh đề sau khi nội dung, câu hỏi và form đề đã đầy đủ.

---

## 10. Tóm tắt luồng nghiệp vụ

```text
BỘ CTĐT                                  MÔN HỌC
  ├── PEO mẫu                              ├── Thông tin môn học
  ├── PLO/PI mẫu                           ├── Học liệu
  └── Phạm vi áp dụng                      └── CO/CLO
          │                                      │
          ├── Tạo CTĐT                         │
          │                                    │
          └──────────────┐      Gắn Môn học vào CTĐT
                         │                    │
                         ↓                    ↓
                  CHƯƠNG TRÌNH ĐÀO TẠO
                  ├── Chọn PEO/PLO từ Bộ
                  ├── Tổ chức khối kiến thức
                  └── Xếp học kỳ, điều kiện
                                               │
                                               ↓
                              MÔN HỌC trở thành HỌC PHẦN
                              ├── Nhận thông tin từ Môn học
                              ├── Có thể điều chỉnh lại
                              ├── Kế hoạch giảng dạy
                              └── Kiểm tra đánh giá
                                               │
                         ┌───────────────────┴───────────────────┐
                         ↓                                       ↓
          GV phụ trách Học phần                         GV phụ trách đề
          Kế hoạch giảng dạy                             Kiểm tra đánh giá
```

## 11. Các lưu ý quan trọng

- PEO/PLO ở Bộ CTĐT là dữ liệu mẫu để CTĐT lựa chọn, không tự động áp dụng toàn bộ cho mọi CTĐT.
- Thông tin Môn học được dùng để khởi tạo Học phần; Học phần có thể được điều chỉnh riêng.
- Thay đổi Môn học sau khi Học phần đã được tạo không tự động cập nhật lại Học phần trong luồng hiện tại.
- CO/CLO của Môn học hiện chưa được tự động sao chép sang Học phần khi gắn Môn học vào CTĐT.
- Học phần hình thành trong CTĐT sau khi Môn học được gắn vào; khối kiến thức, học kỳ và điều kiện học thuộc về CTĐT đó.
- Giảng viên phụ trách Học phần chịu trách nhiệm chính về nội dung dạy học.
- Giảng viên phụ trách đề chịu trách nhiệm chính về câu hỏi, form đề và sinh đề.
- Hai giảng viên cần phối hợp khi thay đổi bài học, CO/CLO hoặc cấu trúc đánh giá.
