export interface ThiQuestionBankTh {
    id?: number;
    course_id: number;
    title: number;
    slug: string;
    questions: number[];
    total: number;
    ordering: number;
    shift_id?: number;
}