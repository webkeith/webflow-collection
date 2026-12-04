export interface IxStep { type: 'opacity' | 'move' | 'scale' | 'rotate' | 'size' | 'display'; target: string; value?: number | string; x?: number; y?: number; unit?: string; duration?: number; delay?: number; easing?: string; scope?: string }
export interface IxSpec { type: string; trigger: string; image?: string; track?: string; duration?: number; distance?: number; title?: string; note?: string; media?: string[]; offset?: number; in?: IxStep[]; out?: IxStep[]; first?: IxStep[]; second?: IxStep[]; initial?: IxStep[]; animate?: IxStep[] }
export interface BlockMeta { key: string; selector: string; name: string; category: string; desc?: string; nav?: boolean; ix?: IxSpec[]; behaviors?: ({ type: string } & Record<string, unknown>)[]; static?: { remove?: string[]; css?: string[] } }
export interface TemplateMeta { slug: string; name: string; source?: string; fonts?: string; font_names?: string; page?: string[]; blocks: BlockMeta[] }
export interface RegistryImage { file: string; ratio?: string; size?: string; use?: string; alt?: string; prompt?: string; figma?: string; status?: string }
export type Registry = Record<string, RegistryImage>;
export interface WfNode { _id: string; text?: boolean; v?: string; type?: string; tag?: string; classes?: string[]; children?: string[]; data?: Record<string, any> }
export interface WfStyle { _id: string; fake: boolean; type: string; name: string; namespace: string; comb: string; styleLess: string; variants: Record<string, { styleLess: string }>; children: string[]; createdBy: string; origin: null; selector: null }
export interface WfPayload { type: string; payload: { nodes: WfNode[]; styles: WfStyle[]; assets: any[]; ix1: any[]; ix2: { interactions: any[]; events: any[]; actionLists: any[] } }; meta: Record<string, number> }
