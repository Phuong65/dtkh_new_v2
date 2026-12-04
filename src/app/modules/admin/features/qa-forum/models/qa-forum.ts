import { OvicFileStore } from '@shared/models/file-store';

/**
 * Phạm vi câu hỏi
 * FIELD: Hỏi theo lĩnh vực môn học
 * COURSE: Hỏi theo môn học
 * CLASS: Hỏi theo lớp học phần
 */
export type QaScopeType = 'FIELD' | 'COURSE' | 'CLASS';

/**
 * Trạng thái xử lý của câu hỏi
 * OPEN: Mới tạo, chưa có câu trả lời
 * ANSWERED: Đã có câu trả lời, chưa chốt hài lòng/xong
 * RESOLVED: Đã được giải quyết (đã chốt câu trả lời thỏa đáng)
 * CLOSED: Đóng thảo luận
 */
export type QaQuestionStatus = 'OPEN' | 'ANSWERED' | 'RESOLVED' | 'CLOSED';

/**
 * Vai trò người tham gia trả lời / tích điểm
 */
export type QaUserRole = 'GIANG_VIEN' | 'SINH_VIEN' | 'CAN_BO';

/**
 * Các trường audit log và xóa mềm dùng chung cho các bảng
 */
export interface QaBaseEntity {
  /** Thời điểm tạo bản ghi (định dạng TIMESTAMP/ISO string) */
  created_at?: string;
  /** Thời điểm cập nhật gần nhất */
  updated_at?: string;
  /** User ID người tạo */
  created_by?: number;
  /** User ID người cập nhật gần nhất */
  updated_by?: number;
  /** Trạng thái xóa mềm: 0=Bình thường, 1=Đã xóa */
  is_deleted?: number;
  /** User ID người xóa */
  deleted_by?: number;
  /** Thời điểm xóa */
  deleted_at?: string;
}

/**
 * 1. Bảng `qa_fields` - Lĩnh vực câu hỏi / môn học
 */
export interface QaField extends QaBaseEntity {
  /** Khóa chính */
  id?: number;
  /** Tên lĩnh vực (VD: Công nghệ thông tin, Kinh tế, Ngoại ngữ...) */
  name: string;
  /** Mã viết tắt lĩnh vực (VD: CNTT, KTVP) */
  code: string;
  /** Mô tả chi tiết lĩnh vực */
  description?: string;
  /** Trạng thái hoạt động: 1=Hoạt động, 0=Khóa */
  is_active: number;
}

/**
 * 2. Bảng `qa_questions` - Danh sách câu hỏi forum
 */
export interface QaQuestion extends QaBaseEntity {
  /** Khóa chính */
  id?: number;
  /** Tiêu đề câu hỏi */
  title: string;
  /** Nội dung chi tiết câu hỏi (hỗ trợ rich text/HTML/Markdown) */
  content: string;
  /** Danh sách file/ảnh đính kèm */
  attachments?: OvicFileStore[] | any;
  /** Phạm vi câu hỏi: 'FIELD' | 'COURSE' | 'CLASS' */
  scope_type: QaScopeType;
  /** ID Lĩnh vực (tham chiếu qa_fields.id) - có giá trị khi scope_type = 'FIELD' hoặc phân loại theo lĩnh vực */
  field_id?: number;
  /** ID Môn học (tham chiếu courses.id) - có giá trị khi hỏi theo môn hoặc lớp */
  course_id?: number;
  /** ID Lớp học phần (tham chiếu classes.id) - có giá trị khi hỏi trong lớp cụ thể */
  class_id?: number;
  /** User ID của sinh viên đặt câu hỏi */
  student_id: number;
  /** Trạng thái câu hỏi: 'OPEN' | 'ANSWERED' | 'RESOLVED' | 'CLOSED' */
  status: QaQuestionStatus;
  /** Bộ đếm tổng số câu trả lời hiện có (cache để thống kê/query nhanh) */
  answers_count?: number;
  /** ID câu trả lời được chọn là câu trả lời giải quyết vấn đề (qa_answers.id) */
  resolved_answer_id?: number;
  /** Thời điểm đánh dấu hoàn thành câu hỏi */
  resolved_at?: string;
  /** Cờ đánh dấu câu hỏi đã từng được CBQL (admin/manager/chuyenvien_dt) sửa lại lĩnh vực/môn/lớp: 1=Đã sửa, 0=Chưa */
  is_classified_edited?: number;
}

/**
 * 3. Bảng `qa_answers` - Danh sách câu trả lời
 */
export interface QaAnswer extends QaBaseEntity {
  /** Khóa chính */
  id?: number;
  /** ID câu hỏi (tham chiếu qa_questions.id) */
  question_id: number;
  /** ID câu trả lời cha (tham chiếu qa_answers.id) phục vụ trả lời phân cấp (nested reply/thảo luận con) */
  parent_id?: number;
  /** User ID người trả lời (Giảng viên, Sinh viên hoặc Cán bộ) */
  user_id: number;
  /** Vai trò người trả lời lúc gửi câu trả lời */
  user_role: QaUserRole;
  /** Nội dung câu trả lời */
  content: string;
  /** Danh sách file/ảnh đính kèm */
  attachments?: OvicFileStore[] | any;
  /** Đánh dấu câu trả lời giải quyết được câu hỏi: 1=Đúng/chấp nhận, 0=Chưa */
  is_solution?: number;
  /** Tổng số lượt người học tích hài lòng (+1 điểm cho người trả lời trên mỗi lượt) */
  satisfied_count?: number;
  /** Tổng số lượt người học tích không hài lòng */
  unsatisfied_count?: number;
}

/**
 * 4. Bảng `qa_answer_feedbacks` - Đánh giá hài lòng / không hài lòng cho câu trả lời
 */
export interface QaAnswerFeedback extends QaBaseEntity {
  /** Khóa chính */
  id?: number;
  /** ID câu trả lời được đánh giá (tham chiếu qa_answers.id) */
  answer_id: number;
  /** User ID người thực hiện đánh giá */
  user_id: number;
  /** Mức độ hài lòng: 1=Hài lòng, 0=Không hài lòng */
  is_satisfied: number;
  /** Lý do khi không hài lòng (bắt buộc nhập khi is_satisfied = 0) */
  reason?: string;
}

/**
 * 5. Bảng `qa_user_profiles` - Hồ sơ tổng hợp điểm hoạt động & xếp hạng GV/SV
 */
export interface QaUserProfile extends QaBaseEntity {
  /** Khóa chính */
  id?: number;
  /** User ID thành viên */
  user_id: number;
  /** Vai trò thành viên: 'GIANG_VIEN' | 'SINH_VIEN' */
  user_role: 'GIANG_VIEN' | 'SINH_VIEN';
  /** Tổng điểm tích lũy (mỗi lượt câu trả lời được hài lòng = +1 điểm) */
  total_points: number;
  /** Tổng số câu hỏi thành viên đã tạo */
  questions_count: number;
  /** Tổng số câu trả lời thành viên đã gửi */
  answers_count: number;
  /** Tổng số lượt câu trả lời được đánh giá hài lòng */
  satisfied_count: number;
  /** Số câu trả lời đạt chuẩn giải quyết vấn đề (best solution) */
  best_solutions: number;
}
