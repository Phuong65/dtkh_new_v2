import { IctuMedia } from '@modules/kiem-thu-ngan-hang-cau-hoi/models/file';
import { OvicFileStore } from './file-store';
import { MEDIA } from './question';
export interface CourseQuestions {
    id?: number;
    course_id: number;
    question_direction: string;
    question_type: string;
    answer_option: Answers[];
    answer_correct: any;
    group_id: number;
    status?: number;
    question_number?: number;
    code?: string;
    media?: any;
    course_plan_activity_id?: number;
    config?: Config;
    part?: number;
    cdr?: number;
    reference_id?: number;
    reference?: string;
    count_teacher?: number;
    count_answer_true?: number;
    count_answer_false?: number;
    count_answer_later?: number;
    hint?: string;
    explain?: string;
    children?: CourseQuestions[];
    approved_by?: number;
    approved_at?: string;
    private?: number;
    cdr_id?: number;
    old_status?: number;
    status_captruong?: number;
    approved_captruong_by?: number;
    approved_captruong_at?: string;
    student_answer?: string;
    result?: number;
    week?: number;
    question_root_id?: number;
    created_at?: string;
    updated_at?: string;
    structure_code?: string;
    skill?: string;
}

export interface StructureCodeOption {
    label: string;
    value: string;
    ordering: number;
    code: string;
    limit_child: number;
    skills?: string[];
    point?: number;
}

export const STRUCTURE_CODE: StructureCodeOption[] = [
    { label: 'Questions 1 - 8', value: '1-8', ordering: 1, code: 'Part-1', limit_child: 8, point: 2 },
    { label: 'Questions 9 - 12', value: '9-12', ordering: 2, code: 'Part-2', limit_child: 4, point: 1 },
    { label: 'Questions 13 - 16', value: '13-16', ordering: 3, code: 'Part-3', limit_child: 4, point: 1 },
    { label: 'Questions 17 - 24', value: '17-24', ordering: 4, code: 'Part-4', limit_child: 8, point: 2 },
    { label: 'Questions 25', value: '25', ordering: 5, code: 'Part-5', limit_child: 1, point: 4 },
];

export interface Answers {
    id: string;
    value: string;
}

export interface Config {
    cols: 1 | 2 | 3 | 4;
    invertedAnswer?: boolean;
    contentHtml?: boolean;
}
