import { LinhVucHocPhi } from './hoc-phi.enum';

export interface HocPhiCtdt {
    id: number;
    title: string;
    code: string;
    donvi_id: number;
    nganh_id: number;
    he_daotao: string;
    khoa: string;
    nam_hoc: string;
    status: number;
    linh_vuc_dao_tao?: LinhVucHocPhi;
    desc?: string;
}

