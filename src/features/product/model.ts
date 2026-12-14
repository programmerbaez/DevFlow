import { invoke } from '@tauri-apps/api/core';
export type Scalar = string | number | null;
export type Row = Record<string, Scalar> & { id: string };
export type Table = 'workspaces'|'projects'|'tasks'|'cycles'|'milestones'|'documents'|'members'|'labels'|'rules';
export type Data = Record<Table|'activity_logs'|'github_cache'|'task_labels',Row[]> & {settings:Record<string,string>};
export const emptyData=():Data=>({workspaces:[],projects:[],tasks:[],cycles:[],milestones:[],documents:[],members:[],labels:[],rules:[],activity_logs:[],github_cache:[],task_labels:[],settings:{}});
export const api=<T>(command:string,args:Record<string,unknown>={})=>invoke<T>(command,command==='save_entity'?{labels:null,...args}:args);
export const statuses=['backlog','pending','in_progress','review','testing','completed','cancelled'];
export const priorities=['none','low','medium','high','urgent'];
export const kinds=['feature','bug','improvement','refactor','documentation','test','security','maintenance'];
export const projectStatuses=['planned','active','paused','completed','archived'];
export const stageStatuses=['planned','active','completed'];
export const dateNow=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
export const text=(r:Row|undefined,k:string)=>String(r?.[k]??'');
export function progress(tasks:Row[]){const valid=tasks.filter(t=>t.status!=='cancelled'&&!t.archived_at);return {total:valid.length,done:valid.filter(t=>t.status==='completed').length,percent:valid.length?Math.round(valid.filter(t=>t.status==='completed').length*100/valid.length):null};}
export const overdue=(r:Row)=>!!r.due_date&&text(r,'due_date')<dateNow()&&!['completed','cancelled'].includes(text(r,'status'));
export const errorText=(e:unknown)=>typeof e==='object'&&e!==null&&'message'in e?String(e.message):String(e);
export const es:Record<string,string>={backlog:'Backlog',pending:'Pendiente',in_progress:'En desarrollo',review:'En revisión',testing:'En pruebas',completed:'Completado',cancelled:'Cancelado',planned:'Planificado',active:'Activo',paused:'En pausa',archived:'Archivado',none:'Sin prioridad',low:'Baja',medium:'Media',high:'Alta',urgent:'Urgente',feature:'Funcionalidad',bug:'Error',improvement:'Mejora',refactor:'Refactorización',documentation:'Documentación',test:'Pruebas',security:'Seguridad',maintenance:'Mantenimiento',developer:'Desarrollador',designer:'Diseñador',manager:'Responsable',created:'Creado',updated:'Actualizado',deleted:'Eliminado',moved:'Movido',automation:'Automatización',imported:'Importado',synced:'Sincronizado',issues:'Incidencias',pulls:'Pull requests',commits:'Commits',branches:'Ramas',releases:'Releases',milestones:'Hitos',runs:'GitHub Actions',tasks:'Tareas',projects:'Proyectos',workspaces:'Espacios',documents:'Documentos',cycles:'Ciclos',members:'Miembros',rules:'Reglas',labels:'Etiquetas',open:'Abierto',closed:'Cerrado'};
export const en:Record<string,string>={in_progress:'In progress',review:'In review',testing:'Testing',none:'No priority',pulls:'Pull requests',runs:'GitHub Actions'};
export function translate(value:string,language:string){return language==='es'?(es[value]??value):(en[value]??value.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()));}
