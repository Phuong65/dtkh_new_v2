export interface CourseFormTuluan {
    id?: number;
    course_id: number;
    week: number;
    cdr: number;
    ordering: number;
    question_take: number;
    point: number;
    course_plan_activity_id: number;
    course_ds_form_tx_id?: number;
    form_type?: '15P' | 'TX';
}
