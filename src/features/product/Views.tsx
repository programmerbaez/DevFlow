import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  FolderKanban,
  GitBranch,
  Kanban,
  Layers,
  LayoutGrid,
  List,
  ListChecks,
  Map as MapIcon,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Workflow,
  X,
} from 'lucide-react';
import { SafeMarkdown } from './MarkdownEditor';
import { useProduct } from './context';
import {
  api,
  dateNow,
  kinds,
  overdue,
  priorities,
  projectProgress,
  progress,
  statuses,
  text,
  type Row,
  type Table,
} from './model';
import {
  AvatarChip,
  KindBadge,
  PriorityBadge,
  STATUS_DOT_COLOR,
  StatusBadge,
} from './ui';

const PRIORITY_RANK: Record<string, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
  none: 4,
};

export function Empty({
  message,
  action,
}: {
  message: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true">
        <Workflow size={22} />
      </div>
      <p className="muted" style={{ margin: 0, maxWidth: 420 }}>
        {message}
      </p>
      {action && (
        <button type="button" className="primary" onClick={action.onClick}>
          <Plus size={15} />
          {action.label}
        </button>
      )}
    </div>
  );
}

export function Title({
  title,
  description,
  action,
  extra,
}: {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  extra?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {(extra || action) && (
        <div className="page-title-actions">
          {extra}
          {action && (
            <button type="button" className="primary" onClick={action.onClick}>
              <Plus size={16} />
              {action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function Progress({ rows }: { rows: Row[] }) {
  const c = useProduct();
  const p = progress(rows);
  return (
    <div className="progress-group">
      <div className="spread">
        <small>
          {p.done}/{p.total} {c.t('tareas', 'tasks')}
        </small>
        <small>{p.percent === null ? '—' : `${p.percent}%`}</small>
      </div>
      <div className="progress-track">
        <div style={{ width: `${p.percent ?? 0}%` }} />
      </div>
    </div>
  );
}

export function EntityActions({
  table,
  row,
  archive = false,
}: {
  table: Table;
  row: Row;
  archive?: boolean;
}) {
  const c = useProduct();
  return (
    <div className="actions compact">
      <button
        type="button"
        title={c.t('Editar', 'Edit')}
        aria-label={c.t('Editar', 'Edit')}
        onClick={() => c.edit({ table, row })}
      >
        <Pencil size={14} />
      </button>
      {archive && (
        <button
          type="button"
          title={row.archived_at ? c.t('Restaurar', 'Restore') : c.t('Archivar', 'Archive')}
          aria-label={row.archived_at ? c.t('Restaurar', 'Restore') : c.t('Archivar', 'Archive')}
          onClick={() =>
            void c.run(() =>
              api('save_entity', {
                table,
                id: row.id,
                scope: null,
                values: {
                  archived_at: row.archived_at ? null : dateNow(),
                  ...(table === 'projects' ? { status: row.archived_at ? 'active' : 'archived' } : {}),
                },
              }),
            )
          }
        >
          {row.archived_at ? <RotateCcw size={14} /> : <Archive size={14} />}
        </button>
      )}
      <button
        type="button"
        className="danger"
        title={c.t('Eliminar', 'Delete')}
        aria-label={c.t('Eliminar', 'Delete')}
        onClick={() => c.remove(table, row)}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

export function ProjectRequired({ children }: { children: ReactNode }) {
  const c = useProduct();
  const navigate = useNavigate();
  if (c.project) return <>{children}</>;
  return (
    <Empty
      message={c.t('Selecciona o crea un proyecto para trabajar aquí.', 'Select or create a project to work here.')}
      action={
        c.workspace
          ? {
              label: c.projects.length ? c.t('Ir a Proyectos', 'Go to Projects') : c.t('Crear proyecto', 'Create project'),
              onClick: () => (c.projects.length ? navigate('/projects') : c.edit({ table: 'projects' })),
            }
          : undefined
      }
    />
  );
}

export function TaskTitle({ row }: { row: Row }) {
  const c = useProduct();
  const p = c.data.projects.find((x) => x.id === row.project_id);
  return (
    <>
      <small className="prefix-pill">
        {p?.prefix}-{String(row.number).padStart(3, '0')}
      </small>
      <strong>{row.title}</strong>
    </>
  );
}

export function Dashboard() {
  const c = useProduct();
  const navigate = useNavigate();
  const all = c.data.tasks.filter(
    (t) => c.projects.some((p) => p.id === t.project_id && !p.archived_at) && !t.archived_at,
  );
  const nonCancelled = all.filter((t) => t.status !== 'cancelled');
  const overdueCount = all.filter(overdue).length;

  const metrics = [
    {
      label: c.t('Proyectos activos', 'Active projects'),
      value: c.projects.filter((p) => p.status === 'active' && !p.archived_at).length,
      icon: FolderKanban,
      tone: 'accent',
      to: '/projects',
    },
    {
      label: c.t('Pendientes', 'Pending'),
      value: all.filter((t) => ['backlog', 'pending'].includes(text(t, 'status'))).length,
      icon: Layers,
      tone: 'info',
      to: '/tasks',
    },
    {
      label: c.t('En desarrollo', 'In progress'),
      value: all.filter((t) => ['in_progress', 'review', 'testing'].includes(text(t, 'status'))).length,
      icon: Workflow,
      tone: 'warning',
      to: '/boards',
    },
    {
      label: c.t('Completadas', 'Completed'),
      value: all.filter((t) => t.status === 'completed').length,
      icon: CheckCircle2,
      tone: 'success',
      to: '/analytics',
    },
    {
      label: c.t('Vencidas', 'Overdue'),
      value: overdueCount,
      icon: AlertTriangle,
      tone: overdueCount > 0 ? 'danger' : '',
      to: '/inbox',
    },
    {
      label: c.t('Ciclos activos', 'Active cycles'),
      value: c.data.cycles.filter(
        (x) => x.status === 'active' && c.projects.some((p) => p.id === x.project_id),
      ).length,
      icon: CalendarRange,
      tone: 'accent',
      to: '/cycles',
    },
  ];

  const recentProjects = [...c.projects]
    .filter((p) => !p.archived_at)
    .sort((a, b) => text(b, 'updated_at').localeCompare(text(a, 'updated_at')))
    .slice(0, 6);

  const upcomingDeadlines = all
    .filter((t) => t.due_date && !['completed', 'cancelled'].includes(text(t, 'status')))
    .sort((a, b) => text(a, 'due_date').localeCompare(text(b, 'due_date')))
    .slice(0, 7);

  return (
    <section className="dashboard">
      <Title
        title={c.t('Centro de desarrollo', 'Development center')}
        description={
          c.workspace
            ? `${text(c.workspace, 'name')} · ${c.t('Resumen operativo local', 'Local operational overview')}`
            : c.t('Crea tu primer espacio de trabajo', 'Create your first workspace')
        }
        extra={
          c.project ? (
            <button type="button" onClick={() => c.edit({ table: 'tasks' })}>
              <Plus size={15} />
              {c.t('Nueva tarea', 'New task')}
            </button>
          ) : undefined
        }
        action={{
          label: c.workspace ? c.t('Nuevo proyecto', 'New project') : c.t('Nuevo espacio', 'New workspace'),
          onClick: () => (c.workspace ? c.edit({ table: 'projects' }) : c.edit({ table: 'workspaces' })),
        }}
      />

      <div className="metric-grid">
        {metrics.map(({ label, value, icon: Icon, tone, to }) => (
          <button type="button" className="metric" key={label} onClick={() => navigate(to)}>
            <div className="metric-copy">
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
            <div className={`metric-icon ${tone}`} aria-hidden="true">
              <Icon size={18} />
            </div>
          </button>
        ))}
      </div>

      {nonCancelled.length > 0 && (
        <div className="module" style={{ marginBottom: 22 }}>
          <div className="spread">
            <h2 style={{ margin: 0 }}>{c.t('Distribución del trabajo', 'Work distribution')}</h2>
            <small className="muted tabular">
              {nonCancelled.length} {c.t('tareas activas', 'active tasks')}
            </small>
          </div>
          <div className="status-strip" role="img" aria-label={c.t('Distribución de estados', 'Status distribution')}>
            {statuses
              .filter((s) => s !== 'cancelled')
              .map((s) => {
                const count = nonCancelled.filter((t) => t.status === s).length;
                if (!count) return null;
                const pct = (count / nonCancelled.length) * 100;
                return (
                  <div
                    key={s}
                    className="status-strip-seg"
                    style={{ width: `${pct}%`, background: STATUS_DOT_COLOR[s] }}
                    title={`${c.word(s)}: ${count}`}
                  />
                );
              })}
          </div>
          <div className="status-legend">
            {statuses
              .filter((s) => s !== 'cancelled')
              .map((s) => {
                const count = nonCancelled.filter((t) => t.status === s).length;
                if (!count) return null;
                return (
                  <span key={s} className="status-legend-item">
                    <span className="pill-dot" style={{ background: STATUS_DOT_COLOR[s] }} />
                    <span>{c.word(s)}</span>
                    <strong className="tabular">{count}</strong>
                  </span>
                );
              })}
          </div>
        </div>
      )}

      <div className="section-heading">
        <h2>{c.t('Proyectos recientes', 'Recent projects')}</h2>
        <button type="button" className="ghost-btn" onClick={() => navigate('/projects')}>
          {c.t('Ver todos', 'View all')}
          <ArrowRight size={14} />
        </button>
      </div>

      <div className="module-grid">
        {recentProjects.map((p) => (
          <button
            type="button"
            className="project-card"
            key={p.id}
            onClick={() => void c.selectProject(p.id).then(() => navigate('/project'))}
          >
            <div className="spread">
              <strong style={{ display: 'inline-flex', alignItems: 'center' }}>
                <span className="color-dot" style={{ background: text(p, 'color') }} />
                {p.name}
              </strong>
              <StatusBadge value={text(p, 'status')} />
            </div>
            <p className="muted">{p.description || p.prefix}</p>
            <div className="tags" style={{ marginBottom: 4 }}>
              <span className="prefix-pill">{p.prefix}</span>
              {p.version && <span className="pill">v{p.version}</span>}
              {p.target_date && (
                <span className="pill tabular">
                  <Calendar size={11} />
                  {p.target_date}
                </span>
              )}
            </div>
            <Progress rows={all.filter((t) => t.project_id === p.id)} />
          </button>
        ))}
      </div>

      {!c.projects.length && (
        <Empty
          message={c.t('No hay proyectos todavía. Crea uno para comenzar a planificar.', 'No projects yet. Create one to start planning.')}
          action={
            c.workspace
              ? { label: c.t('Crear primer proyecto', 'Create first project'), onClick: () => c.edit({ table: 'projects' }) }
              : undefined
          }
        />
      )}

      <div className="two-col section-space">
        <div className="module">
          <div className="spread" style={{ marginBottom: 6 }}>
            <h2 style={{ margin: 0 }}>{c.t('Próximos vencimientos', 'Upcoming deadlines')}</h2>
            <button type="button" className="ghost-btn" onClick={() => navigate('/inbox')}>
              {c.t('Bandeja', 'Inbox')}
              <ArrowRight size={14} />
            </button>
          </div>
          {upcomingDeadlines.map((t) => (
            <div className="record-row" key={t.id}>
              <Calendar size={15} className={overdue(t) ? 'danger' : 'muted'} aria-hidden="true" />
              <button type="button" className="task-title" onClick={() => c.edit({ table: 'tasks', row: t })}>
                <TaskTitle row={t} />
              </button>
              <StatusBadge value={text(t, 'status')} />
              <small className={`tabular ${overdue(t) ? 'danger' : 'muted'}`}>{t.due_date}</small>
            </div>
          ))}
          {!upcomingDeadlines.length && (
            <p className="muted">{c.t('Sin fechas límite próximas.', 'No upcoming deadlines.')}</p>
          )}
        </div>

        <div className="module">
          <h2 style={{ marginBottom: 6 }}>{c.t('Actividad reciente', 'Recent activity')}</h2>
          <Activity limit={7} />
        </div>
      </div>
    </section>
  );
}

export function Projects() {
  const c = useProduct();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('recent');
  const [grid, setGrid] = useState(true);

  const list = c.projects
    .filter(
      (p) =>
        (!status || p.status === status) &&
        (!q || `${p.name} ${p.prefix} ${p.description}`.toLowerCase().includes(q.toLowerCase())),
    )
    .sort((a, b) => {
      if (sort === 'name') return text(a, 'name').localeCompare(text(b, 'name'));
      if (sort === 'progress') {
        const pa = projectProgress(
          c.data.tasks.filter((t) => t.project_id === a.id),
          c.data.project_columns.filter((column) => column.project_id === a.id && !column.archived_at),
        ).percent ?? -1;
        const pb = projectProgress(
          c.data.tasks.filter((t) => t.project_id === b.id),
          c.data.project_columns.filter((column) => column.project_id === b.id && !column.archived_at),
        ).percent ?? -1;
        return pb - pa;
      }
      return text(b, 'updated_at').localeCompare(text(a, 'updated_at'));
    });

  return (
    <section className="dashboard">
      <Title
        title={c.t('Proyectos', 'Projects')}
        description={c.t('Administra tus repositorios y productos locales.', 'Manage your local repositories and products.')}
        action={
          c.workspace
            ? { label: c.t('Nuevo proyecto', 'New project'), onClick: () => c.edit({ table: 'projects' }) }
            : undefined
        }
      />

      <div className="filter-panel">
        <div className="toolbar">
          <input
            placeholder={c.t('Buscar por nombre, prefijo o descripción…', 'Search by name, prefix or description…')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select aria-label={c.t('Estado', 'Status')} value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{c.t('Todos los estados', 'All statuses')}</option>
            {['planned', 'active', 'paused', 'completed', 'archived'].map((s) => (
              <option key={s} value={s}>
                {c.word(s)}
              </option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label={c.t('Ordenar', 'Sort')}>
            <option value="recent">{c.t('Más recientes', 'Most recent')}</option>
            <option value="name">{c.t('Nombre A–Z', 'Name A–Z')}</option>
            <option value="progress">{c.t('Mayor progreso', 'Highest progress')}</option>
          </select>
          <div className="segmented" role="group" aria-label={c.t('Modo de vista', 'View mode')}>
            <button
              type="button"
              className={grid ? 'active' : ''}
              onClick={() => setGrid(true)}
              aria-label={c.t('Cuadrícula', 'Grid')}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              className={!grid ? 'active' : ''}
              onClick={() => setGrid(false)}
              aria-label={c.t('Lista', 'List')}
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </div>

      <div className={grid ? 'module-grid' : 'record-list'}>
        {list.map((p) => {
          const isCurrent = c.project?.id === p.id;
          return (
            <article className={`module ${isCurrent ? 'project-card-selectable selected' : ''}`} key={p.id}>
              <div className="spread">
                <strong style={{ display: 'inline-flex', alignItems: 'center' }}>
                  <span className="color-dot" style={{ background: text(p, 'color') }} />
                  {p.name}
                </strong>
                <StatusBadge value={text(p, 'status')} />
              </div>

              <p className="muted" style={{ margin: '8px 0 10px' }}>
                {p.description || c.t('Sin descripción', 'No description')}
              </p>

              <div className="tags" style={{ marginBottom: 12 }}>
                <span className="prefix-pill">{p.prefix}</span>
                <PriorityBadge value={text(p, 'priority') || 'none'} />
                {p.version && <span className="pill">v{p.version}</span>}
                {p.target_date && (
                  <span className="pill tabular">
                    <Calendar size={11} />
                    {p.target_date}
                  </span>
                )}
                {p.repository_url && (
                  <span className="pill">
                    <GitBranch size={11} />
                    GitHub
                  </span>
                )}
              </div>

              {(() => {
                const stats = projectProgress(
                  c.data.tasks.filter((t) => t.project_id === p.id),
                  c.data.project_columns.filter((column) => column.project_id === p.id && !column.archived_at),
                );
                return (
                  <div className="progress-wrap">
                    <div className="spread">
                      <small>{c.t('Progreso', 'Progress')}</small>
                      <small className="tabular">
                        {stats.done}/{stats.nonCancelled}
                        {stats.percent == null ? '' : ` · ${stats.percent}%`}
                      </small>
                    </div>
                    <div className="progress-track" role="progressbar" aria-valuenow={stats.percent ?? 0} aria-valuemin={0} aria-valuemax={100}>
                      <div className="progress-fill" style={{ width: `${stats.percent ?? 0}%` }} />
                    </div>
                    <small className="muted">
                      {stats.pending} {c.t('pendientes', 'pending')} · {stats.active} {c.t('activas', 'active')} · {stats.done} {c.t('completadas', 'completed')} · {stats.cancelled} {c.t('canceladas', 'cancelled')}
                    </small>
                  </div>
                );
              })()}

              <div className="spread section-space">
                <button
                  type="button"
                  className={isCurrent ? 'primary' : ''}
                  disabled={!!p.archived_at || p.status === 'archived'}
                  onClick={() => void c.selectProject(p.id).then(() => navigate('/project'))}
                >
                  {isCurrent ? c.t('Ir al resumen', 'Go to overview') : c.t('Abrir proyecto', 'Open project')}
                  <ArrowRight size={14} />
                </button>
                <EntityActions table="projects" row={p} archive />
              </div>
            </article>
          );
        })}
      </div>

      {!list.length && (
        <Empty
          message={c.t('No hay proyectos que coincidan con tu filtro.', 'No projects match your filter.')}
          action={
            q || status
              ? {
                  label: c.t('Limpiar filtros', 'Clear filters'),
                  onClick: () => {
                    setQ('');
                    setStatus('');
                  },
                }
              : c.workspace
                ? { label: c.t('Nuevo proyecto', 'New project'), onClick: () => c.edit({ table: 'projects' }) }
                : undefined
          }
        />
      )}
    </section>
  );
}

export function Tasks({ board = false }: { board?: boolean }) {
  const c = useProduct();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [priority, setPriority] = useState('');
  const [kind, setKind] = useState('');
  const [cycle, setCycle] = useState('');
  const [label, setLabel] = useState('');
  const [status, setStatus] = useState('');
  const [assigned, setAssigned] = useState('');
  const [sort, setSort] = useState('order');
  const [grouped, setGrouped] = useState(true);
  const [showArchived, setShowArchived] = useState(false);

  const [drag, setDrag] = useState('');
  const [dragLane, setDragLane] = useState('');
  const [dragBefore, setDragBefore] = useState('');
  const [collapsedColumns, setCollapsedColumns] = useState<string[]>([]);
  const [columnDrag, setColumnDrag] = useState('');

  const memberById = useMemo(
    () => new Map(c.data.members.map((m) => [m.id, text(m, 'name')])),
    [c.data.members],
  );

  const hasFilters = !!(q || priority || kind || cycle || label || status || assigned || showArchived);

  const clearFilters = () => {
    setQ('');
    setPriority('');
    setKind('');
    setCycle('');
    setLabel('');
    setStatus('');
    setAssigned('');
    setShowArchived(false);
  };

  const rows = useMemo(() => {
    const filtered = c.tasks.filter(
      (t) =>
        (showArchived || !t.archived_at) &&
        (!priority || t.priority === priority) &&
        (!kind || t.kind === kind) &&
        (!cycle || t.cycle_id === cycle) &&
        (!status || t.status === status) &&
        (!assigned || t.assignee_id === assigned) &&
        (!label || c.data.task_labels.some((l) => l.task_id === t.id && l.label_id === label)) &&
        (!q ||
          `${c.project?.prefix}-${String(t.number).padStart(3, '0')} ${t.title} ${t.description}`
            .toLowerCase()
            .includes(q.toLowerCase())),
    );
    if (sort === 'priority') {
      return [...filtered].sort(
        (a, b) => (PRIORITY_RANK[text(a, 'priority')] ?? 9) - (PRIORITY_RANK[text(b, 'priority')] ?? 9),
      );
    }
    if (sort === 'due') {
      return [...filtered].sort((a, b) =>
        (text(a, 'due_date') || '9999-99-99').localeCompare(text(b, 'due_date') || '9999-99-99'),
      );
    }
    if (sort === 'updated') {
      return [...filtered].sort((a, b) => text(b, 'updated_at').localeCompare(text(a, 'updated_at')));
    }
    return filtered;
  }, [
    assigned,
    c.data.task_labels,
    c.project?.prefix,
    c.tasks,
    cycle,
    kind,
    label,
    priority,
    q,
    showArchived,
    sort,
    status,
  ]);

  function move(id: string, s: string, before: string | null = null) {
    if (id && id !== before) {
      void c.run(() => api('move_task', { id, status: s, before }));
    }
    setDrag('');
    setDragLane('');
    setDragBefore('');
  }

  const columns = c.data.project_columns
    .filter((column) => column.project_id === c.project?.id && !column.archived_at)
    .sort((a, b) => Number(a.position ?? 0) - Number(b.position ?? 0));

  function moveToColumn(id: string, columnId: string, before: string | null = null) {
    if (id && id !== before) void c.run(() => api('move_task_to_column', { id, columnId, before }));
    setDrag('');
    setDragLane('');
    setDragBefore('');
  }

  function reorderColumns(source: string, target: string) {
    if (!source || source === target || !c.project) return;
    const ids = columns.map((column) => column.id);
    const from = ids.indexOf(source);
    const to = ids.indexOf(target);
    if (from < 0 || to < 0) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    void c.run(() => api('reorder_columns', { projectId: c.project!.id, orderedIds: ids }));
    setColumnDrag('');
  }

  const labelsFor = (t: Row) =>
    c.data.labels.filter((l) =>
      c.data.task_labels.some((x) => x.task_id === t.id && x.label_id === l.id),
    );

  const renderTaskRow = (t: Row) => {
    const assignee = t.assignee_id ? memberById.get(text(t, 'assignee_id')) : undefined;
    return (
      <article key={t.id} className="record-row task-row">
        <button type="button" className="task-title" onClick={() => c.edit({ table: 'tasks', row: t })}>
          <TaskTitle row={t} />
        </button>
        <div className="tags">
          {labelsFor(t).map((l) => (
            <span className="pill" key={l.id}>
              <span className="color-dot" style={{ background: text(l, 'color') }} />
              {l.name}
            </span>
          ))}
        </div>
        <KindBadge value={text(t, 'kind') || 'feature'} />
        <PriorityBadge value={text(t, 'priority') || 'none'} />
        {assignee && <AvatarChip name={assignee} />}
        <select
          aria-label={c.t('Estado', 'Status')}
          value={text(t, 'status')}
          disabled={c.busy}
          onChange={(e) => move(t.id, e.target.value)}
        >
          {statuses.map((x) => (
            <option key={x} value={x}>
              {c.word(x)}
            </option>
          ))}
        </select>
        {t.due_date && (
          <small className={`tabular ${overdue(t) ? 'danger' : 'muted'}`}>{t.due_date}</small>
        )}
        <EntityActions table="tasks" row={t} archive />
      </article>
    );
  };

  return (
    <section className={`dashboard ${board ? 'board-page' : ''}`}>
      <Title
        title={board ? c.t('Tablero Kanban', 'Kanban board') : c.t('Tareas e incidencias', 'Tasks and issues')}
        description={
          c.project
            ? `${text(c.project, 'name')} · ${rows.length} ${c.t('elementos visibles', 'visible items')}`
            : undefined
        }
        extra={
          c.project ? (
            <div className="segmented" role="group" aria-label={c.t('Vista de tareas', 'Task view')}>
              <button
                type="button"
                className={!board ? 'active' : ''}
                onClick={() => navigate('/tasks')}
              >
                <ListChecks size={14} />
                {c.t('Lista', 'List')}
              </button>
              <button
                type="button"
                className={board ? 'active' : ''}
                onClick={() => navigate('/boards')}
              >
                <Kanban size={14} />
                {c.t('Tablero', 'Board')}
              </button>
            </div>
          ) : undefined
        }
        action={
          c.project
            ? { label: c.t('Nueva tarea', 'New task'), onClick: () => c.edit({ table: 'tasks' }) }
            : undefined
        }
      />

      <ProjectRequired>
        <div className="filter-panel">
          <div className="toolbar">
            <input
              placeholder={c.t('Buscar por clave, título o descripción…', 'Search by key, title or description…')}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select aria-label={c.t('Estado', 'Status')} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">{c.t('Estado: todos', 'Status: all')}</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {c.word(s)}
                </option>
              ))}
            </select>
            <select
              aria-label={c.t('Prioridad', 'Priority')}
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
            >
              <option value="">{c.t('Prioridad: todas', 'Priority: all')}</option>
              {priorities.map((s) => (
                <option key={s} value={s}>
                  {c.word(s)}
                </option>
              ))}
            </select>
            <select aria-label={c.t('Tipo', 'Type')} value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">{c.t('Tipo: todos', 'Type: all')}</option>
              {kinds.map((s) => (
                <option key={s} value={s}>
                  {c.word(s)}
                </option>
              ))}
            </select>
          </div>

          <div className="toolbar">
            <select aria-label={c.t('Ciclo', 'Cycle')} value={cycle} onChange={(e) => setCycle(e.target.value)}>
              <option value="">{c.t('Ciclo: todos', 'Cycle: all')}</option>
              {c.data.cycles
                .filter((r) => r.project_id === c.project?.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
            <select aria-label={c.t('Etiqueta', 'Label')} value={label} onChange={(e) => setLabel(e.target.value)}>
              <option value="">{c.t('Etiqueta: todas', 'Label: all')}</option>
              {c.data.labels
                .filter((r) => r.project_id === c.project?.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
            <select
              aria-label={c.t('Responsable', 'Assignee')}
              value={assigned}
              onChange={(e) => setAssigned(e.target.value)}
            >
              <option value="">{c.t('Responsable: todos', 'Assignee: all')}</option>
              {c.data.members
                .filter((r) => r.workspace_id === c.workspace?.id)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </select>
            {!board && (
              <select aria-label={c.t('Ordenar', 'Sort')} value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="order">{c.t('Orden del tablero', 'Board order')}</option>
                <option value="priority">{c.t('Por prioridad', 'By priority')}</option>
                <option value="due">{c.t('Por vencimiento', 'By due date')}</option>
                <option value="updated">{c.t('Más recientes', 'Recently updated')}</option>
              </select>
            )}
            {!board && (
              <label className="inline-check">
                <input type="checkbox" checked={grouped} onChange={(e) => setGrouped(e.target.checked)} />
                {c.t('Agrupar por estado', 'Group by status')}
              </label>
            )}
            <label className="inline-check">
              <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
              {c.t('Incluir archivadas', 'Include archived')}
            </label>
            {hasFilters && (
              <button type="button" className="ghost-btn" onClick={clearFilters}>
                <X size={14} />
                {c.t('Limpiar filtros', 'Clear filters')}
              </button>
            )}
          </div>
        </div>

        {board ? (
          <div className="kanban">
            {columns.map((column) => {
                const laneRows = rows.filter((t) => t.column_id === column.id);
                const collapsed = collapsedColumns.includes(column.id);
                return (
                  <section
                    key={column.id}
                    draggable={!c.busy}
                    onDragStart={(e) => {
                      if (e.target !== e.currentTarget && !(e.target as HTMLElement).closest('.kanban-lane-header')) return;
                      setColumnDrag(column.id);
                      e.dataTransfer.setData('text/plain', `column:${column.id}`);
                    }}
                    onDragOver={(e) => {
                      if (columnDrag && columnDrag !== column.id) e.preventDefault();
                      else if (drag) { e.preventDefault(); setDragLane(column.id); }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const transfer = e.dataTransfer.getData('text/plain');
                      if (transfer.startsWith('column:')) reorderColumns(transfer.slice(7), column.id);
                      else moveToColumn(drag, column.id);
                    }}
                    onDragEnd={() => setColumnDrag('')}
                    className={`kanban-lane ${dragLane === column.id ? 'drag-over' : ''}`}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        setDragLane('');
                        setDragBefore('');
                      }
                    }}
                  >
                    <div className="kanban-lane-header">
                      <div className="kanban-lane-title">
                        <span className="pill-dot" style={{ background: text(column, 'color') || STATUS_DOT_COLOR[text(column, 'category') || ''] || '#64748b' }} />
                        <span>{column.name}</span>
                        <span className="kanban-count">{laneRows.length}</span>
                      </div>
                      <div className="actions compact">
                        <button type="button" title={collapsed ? c.t('Expandir', 'Expand') : c.t('Contraer', 'Collapse')} onClick={() => setCollapsedColumns((prev) => collapsed ? prev.filter((id) => id !== column.id) : [...prev, column.id])}>{collapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}</button>
                        <button type="button" title={c.t('Editar columna', 'Edit column')} onClick={() => c.edit({ table: 'project_columns', row: column })}><Pencil size={13} /></button>
                        <button type="button" title={c.t('Duplicar columna', 'Duplicate column')} onClick={() => void c.run(() => api('duplicate_column', { id: column.id }))}><Layers size={13} /></button>
                        <button type="button" title={c.t('Archivar columna', 'Archive column')} onClick={() => void c.run(() => api('save_entity', { table: 'project_columns', id: column.id, scope: null, values: { archived_at: dateNow() } }))}><Archive size={13} /></button>
                        <button type="button" className="danger" title={c.t('Eliminar columna', 'Delete column')} onClick={() => {
                          const targets = columns.filter((item) => item.id !== column.id);
                          if (!targets.length) { window.alert(c.t('Crea otra columna antes de eliminar esta.', 'Create another column before deleting this one.')); return; }
                          const target = window.prompt(`${c.t('Escribe el nombre de la columna de destino para trasladar sus tareas:', 'Enter the target column name to transfer its tasks:')} ${targets.map((item) => item.name).join(', ')}`, text(targets[0], 'name'));
                          const selected = targets.find((item) => item.name === target);
                          if (selected && window.confirm(c.t('Eliminar columna y trasladar sus tareas a la columna elegida?', 'Delete this column and transfer its tasks to the selected column?'))) void c.run(() => api('delete_column_with_transfer', { id: column.id, targetColumnId: selected.id }));
                        }}><Trash2 size={13} /></button>
                        <button type="button" className="icon-button" aria-label={`${c.t('Añadir tarea en', 'Add task in')} ${column.name}`} onClick={() => c.edit({ table: 'tasks', defaults: { column_id: column.id } })}><Plus size={15} /></button>
                      </div>
                    </div>

                    {!collapsed && laneRows.map((t) => {
                      const assignee = t.assignee_id ? memberById.get(text(t, 'assignee_id')) : undefined;
                      return (
                        <article
                          key={t.id}
                    draggable={!c.busy}
                          onDragStart={(e) => {
                            setDrag(t.id);
                            e.dataTransfer.setData('text/plain', t.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDrag('');
                            setDragLane('');
                            setDragBefore('');
                          }}
                          onDragOver={(e) => {
                            if (drag && drag !== t.id) {
                              e.preventDefault();
                              setDragLane(column.id);
                              setDragBefore(t.id);
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            moveToColumn(drag, column.id, t.id);
                          }}
                          className={`kanban-card ${drag === t.id ? 'dragging' : ''} ${
                            dragBefore === t.id && drag !== t.id ? 'drop-before' : ''
                          }`}
                        >
                          <div className="kanban-card-meta">
                            <span className="prefix-pill">
                              {c.project?.prefix}-{String(t.number).padStart(3, '0')}
                            </span>
                            {t.estimate != null && (
                              <span className="pill tabular">{t.estimate} pt</span>
                            )}
                          </div>

                          <button
                            type="button"
                            className="task-title"
                            onClick={() => c.edit({ table: 'tasks', row: t })}
                          >
                            <strong>{t.title}</strong>
                          </button>

                          <div className="tags">
                            <PriorityBadge value={text(t, 'priority') || 'none'} />
                            <KindBadge value={text(t, 'kind') || 'feature'} />
                            {labelsFor(t).map((l) => (
                              <span className="pill" key={l.id}>
                                <span className="color-dot" style={{ background: text(l, 'color') }} />
                                {l.name}
                              </span>
                            ))}
                          </div>

                          {(assignee || t.due_date) && (
                            <div className="kanban-card-meta">
                              {assignee ? <AvatarChip name={assignee} /> : <span />}
                              {t.due_date && (
                                <small className={`tabular ${overdue(t) ? 'danger' : 'muted'}`}>
                                  {t.due_date}
                                </small>
                              )}
                            </div>
                          )}

                        </article>
                      );
                    })}

                    {!collapsed && !laneRows.length && (
                      <div className="kanban-empty-drop">
                        {c.t('Arrastra aquí o pulsa +', 'Drag here or press +')}
                      </div>
                    )}
                  </section>
                );
              })}
            <button type="button" className="ghost-btn" onClick={() => c.project && c.edit({ table: 'project_columns', defaults: { project_id: c.project.id } })}><Plus size={14} />{c.t('Añadir columna', 'Add column')}</button>
          </div>
        ) : grouped && !status ? (
          <div>
            {statuses.map((s) => {
              const groupRows = rows.filter((t) => t.status === s);
              if (!groupRows.length) return null;
              return (
                <div className="task-group" key={s}>
                  <div className="task-group-header">
                    <div className="kanban-lane-title">
                      <StatusBadge value={s} />
                      <span className="kanban-count">{groupRows.length}</span>
                    </div>
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => c.edit({ table: 'tasks', defaults: { status: s } })}
                    >
                      <Plus size={14} />
                      {c.t('Añadir', 'Add')}
                    </button>
                  </div>
                  <div className="record-list">{groupRows.map(renderTaskRow)}</div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="record-list">{rows.map(renderTaskRow)}</div>
        )}

        {!rows.length && !board && (
          <Empty
            message={
              hasFilters
                ? c.t('Ninguna tarea coincide con los filtros actuales.', 'No tasks match your current filters.')
                : c.t('No hay tareas en este proyecto todavía.', 'No tasks in this project yet.')
            }
            action={
              hasFilters
                ? { label: c.t('Limpiar filtros', 'Clear filters'), onClick: clearFilters }
                : { label: c.t('Crear primera tarea', 'Create first task'), onClick: () => c.edit({ table: 'tasks' }) }
            }
          />
        )}
      </ProjectRequired>
    </section>
  );
}

export function Activity({ limit = 100 }: { limit?: number }) {
  const c = useProduct();
  const rows = c.data.activity_logs
    .filter((r) => r.workspace_id === c.workspace?.id)
    .slice(0, limit);
  return (
    <>
      {rows.map((r) => (
        <div className="record-row" key={r.id}>
          <CheckCircle2 size={15} style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <span style={{ fontWeight: 500 }}>{c.word(text(r, 'entity_type'))}</span>
          <span className="pill">{c.word(text(r, 'action'))}</span>
          <small className="muted tabular">{new Date(text(r, 'created_at')).toLocaleString()}</small>
        </div>
      ))}
      {!rows.length && (
        <p className="muted">{c.t('Sin actividad registrada.', 'No recorded activity.')}</p>
      )}
    </>
  );
}

export function Stages({ table }: { table: 'cycles' | 'milestones' }) {
  const c = useProduct();
  const [selected, setSelected] = useState('');
  const list = c.data[table]
    .filter((r) => r.project_id === c.project?.id)
    .sort((a, b) =>
      text(a, table === 'cycles' ? 'start_date' : 'target_date').localeCompare(
        text(b, table === 'cycles' ? 'start_date' : 'target_date'),
      ),
    );
  const item = list.find((r) => r.id === selected) ?? list[0];
  const field = table === 'cycles' ? 'cycle_id' : 'milestone_id';

  return (
    <section className="dashboard">
      <Title
        title={table === 'cycles' ? c.t('Ciclos y sprints', 'Cycles and sprints') : c.t('Roadmap y versiones', 'Roadmap and versions')}
        description={c.project ? text(c.project, 'name') : undefined}
        action={
          c.project
            ? {
                label: table === 'cycles' ? c.t('Nuevo ciclo', 'New cycle') : c.t('Nuevo hito', 'New milestone'),
                onClick: () => c.edit({ table }),
              }
            : undefined
        }
      />

      <ProjectRequired>
        <div className="module-grid">
          {list.map((r) => {
            const isSelected = item?.id === r.id;
            return (
              <article
                className={`module ${isSelected ? 'project-card-selectable selected' : ''}`}
                key={r.id}
              >
                <div className="spread">
                  <button type="button" className="text-button" onClick={() => setSelected(r.id)}>
                    <strong style={{ fontSize: 15 }}>{r.name}</strong>
                  </button>
                  <div className="actions">
                    <StatusBadge value={text(r, 'status')} />
                    <EntityActions table={table} row={r} />
                  </div>
                </div>
                {r.description && (
                  <p className="muted" style={{ margin: '6px 0 8px' }}>
                    {r.description}
                  </p>
                )}
                <div className="tags" style={{ margin: '8px 0 12px' }}>
                  {table === 'cycles' ? (
                    <span className="pill tabular">
                      <Calendar size={11} />
                      {r.start_date} — {r.end_date}
                    </span>
                  ) : (
                    <>
                      {r.version && <span className="pill">v{r.version}</span>}
                      {r.target_date && (
                        <span className="pill tabular">
                          <Calendar size={11} />
                          {r.target_date}
                        </span>
                      )}
                    </>
                  )}
                </div>
                <Progress rows={c.tasks.filter((t) => t[field] === r.id)} />
                <div className="section-space">
                  <button
                    type="button"
                    className={isSelected ? 'primary' : ''}
                    onClick={() => setSelected(r.id)}
                  >
                    {isSelected ? c.t('Planificación abierta', 'Planning open') : c.t('Ver planificación', 'View planning')}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {!list.length && (
          <Empty
            message={c.t('Todavía no hay elementos planificados.', 'No planned items yet.')}
            action={{
              label: table === 'cycles' ? c.t('Crear primer ciclo', 'Create first cycle') : c.t('Crear primer hito', 'Create first milestone'),
              onClick: () => c.edit({ table }),
            }}
          />
        )}

        {item && (
          <div className="module section-space">
            <div className="spread" style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0 }}>{item.name}</h2>
                <StatusBadge value={text(item, 'status')} />
              </div>
              <button type="button" className="ghost-btn" onClick={() => setSelected('')}>
                {c.t('Contraer', 'Collapse')}
              </button>
            </div>

            <div className="toolbar">
              <button
                type="button"
                className="primary"
                onClick={() => c.edit({ table: 'tasks', defaults: { [field]: item.id } })}
              >
                <Plus size={15} />
                {c.t('Nueva tarea', 'New task')}
              </button>
              <select
                aria-label={c.t('Añadir tarea existente', 'Add existing task')}
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    void c.run(() =>
                      api('save_entity', {
                        table: 'tasks',
                        id: e.target.value,
                        scope: null,
                        values: { [field]: item.id },
                      }),
                    );
                  }
                }}
              >
                <option value="">{c.t('Asignar tarea existente…', 'Assign existing task…')}</option>
                {c.tasks
                  .filter((t) => t[field] !== item.id && !t.archived_at)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {c.project?.prefix}-{String(t.number).padStart(3, '0')} · {t.title}
                    </option>
                  ))}
              </select>
            </div>

            {c.tasks
              .filter((t) => t[field] === item.id)
              .map((t) => (
                <div className="record-row" key={t.id}>
                  <button
                    type="button"
                    className="task-title"
                    onClick={() => c.edit({ table: 'tasks', row: t })}
                  >
                    <TaskTitle row={t} />
                  </button>
                  <PriorityBadge value={text(t, 'priority') || 'none'} />
                  <StatusBadge value={text(t, 'status')} />
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() =>
                      void c.run(() =>
                        api('save_entity', {
                          table: 'tasks',
                          id: t.id,
                          scope: null,
                          values: { [field]: null },
                        }),
                      )
                    }
                  >
                    {c.t('Quitar', 'Remove')}
                  </button>
                </div>
              ))}

            {!c.tasks.some((t) => t[field] === item.id) && (
              <p className="muted">
                {c.t('Sin tareas asignadas aún. Crea una nueva o asigna una existente.', 'No assigned tasks yet. Create one or assign an existing task.')}
              </p>
            )}

            {table === 'cycles' && <BurnDown cycle={item} />}
          </div>
        )}
      </ProjectRequired>
    </section>
  );
}

function BurnDown({ cycle }: { cycle: Row }) {
  const c = useProduct();
  const tasks = c.tasks.filter(
    (t) => t.cycle_id === cycle.id && t.status !== 'cancelled' && !t.archived_at,
  );
  const start = Date.parse(`${cycle.start_date}T00:00:00Z`);
  const end = Date.parse(`${cycle.end_date}T00:00:00Z`);
  const days = Math.max(1, Math.min(366, Math.round((end - start) / 86400000) + 1));
  const total = tasks.reduce((s, t) => s + Number(t.estimate ?? 1), 0);
  const series = Array.from({ length: days }, (_, i) => {
    const day = new Date(start + i * 86400000).toISOString().slice(0, 10);
    const done = tasks
      .filter((t) => t.completed_at && text(t, 'completed_at').slice(0, 10) <= day)
      .reduce((s, t) => s + Number(t.estimate ?? 1), 0);
    return { day, remaining: total - done };
  });

  const max = Math.max(total, 1);
  const x = (i: number) => 42 + (i * 556) / Math.max(1, days - 1);
  const y = (n: number) => 145 - (n * 118) / max;
  const actual = series.filter((s) => s.day <= dateNow());

  return (
    <div className="section-space">
      <div className="spread">
        <h3 style={{ margin: 0 }}>Burndown</h3>
        <div className="status-legend" style={{ fontSize: 11.5 }}>
          <span className="status-legend-item">
            <span className="pill-dot" style={{ background: 'var(--muted)' }} />
            {c.t('Ideal', 'Ideal')}
          </span>
          <span className="status-legend-item">
            <span className="pill-dot" style={{ background: 'var(--accent)' }} />
            {c.t('Restante real', 'Actual remaining')}
          </span>
        </div>
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>
        {c.t(
          'Estimación retrospectiva basada en el alcance actual y fechas de cierre; no conserva cambios históricos de alcance.',
          'Retrospective estimate based on current scope and completion dates; historical scope changes are not retained.',
        )}
      </p>
      <svg className="chart" viewBox="0 0 630 185" role="img" aria-label="Burndown">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const val = Math.round(max * ratio);
          const py = y(val);
          return (
            <g key={ratio}>
              <line x1={42} y1={py} x2={598} y2={py} stroke="currentColor" opacity={0.1} />
              <text x={34} y={py + 4} fontSize="10.5" fill="currentColor" opacity={0.65} textAnchor="end">
                {val}
              </text>
            </g>
          );
        })}
        <path d="M42 18V145H598" fill="none" stroke="currentColor" opacity={0.35} />
        <line
          x1={42}
          y1={y(total)}
          x2={598}
          y2={145}
          stroke="currentColor"
          opacity={0.45}
          strokeDasharray="5 5"
        />
        {actual.length > 0 && (
          <polyline
            points={actual.map((s, i) => `${x(i)},${y(s.remaining)}`).join(' ')}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {actual.map((s, i) => (
          <circle key={s.day} cx={x(i)} cy={y(s.remaining)} r="3.5" fill="var(--accent)">
            <title>{`${s.day}: ${s.remaining} pt`}</title>
          </circle>
        ))}
        <text x={42} y={168} fontSize="11" fill="currentColor" opacity={0.7}>
          {series[0]?.day}
        </text>
        <text x={598} y={168} fontSize="11" fill="currentColor" opacity={0.7} textAnchor="end">
          {series[series.length - 1]?.day}
        </text>
      </svg>
    </div>
  );
}

export function Documents() {
  const c = useProduct();
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState('');
  const docs = c.data.documents.filter((d) => d.project_id === c.project?.id);

  const tree = useMemo(() => {
    const seen = new Set<string>();
    const result: { row: Row; depth: number }[] = [];
    function visit(parent: string | null, depth: number) {
      for (const row of docs.filter((d) => (d.parent_id ?? null) === parent)) {
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        result.push({ row, depth });
        visit(row.id, depth + 1);
      }
    }
    visit(null, 0);
    return result;
  }, [docs]);

  const item = docs.find((d) => d.id === selected) ?? tree[0]?.row;
  const parentDoc = item?.parent_id ? docs.find((d) => d.id === item.parent_id) : undefined;
  const wordsCount = item ? text(item, 'body').trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <section className="dashboard">
      <Title
        title={c.t('Documentación', 'Documentation')}
        description={c.t('Páginas jerárquicas y notas Markdown locales.', 'Hierarchical pages and local Markdown notes.')}
        action={
          c.project
            ? { label: c.t('Nueva página', 'New page'), onClick: () => c.edit({ table: 'documents' }) }
            : undefined
        }
      />
      <ProjectRequired>
        <div className="doc-layout">
          <aside className="module doc-list">
            <div className="spread" style={{ marginBottom: 4 }}>
              <small className="muted" style={{ fontWeight: 650 }}>
                {c.t('PÁGINAS', 'PAGES')} ({docs.length})
              </small>
              <button
                type="button"
                className="icon-button"
                aria-label={c.t('Nueva página', 'New page')}
                onClick={() => c.edit({ table: 'documents' })}
              >
                <Plus size={15} />
              </button>
            </div>
            <input
              placeholder={c.t('Filtrar páginas…', 'Filter pages…')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ marginBottom: 6 }}
            />
            {tree
              .filter(
                ({ row }) =>
                  !query || `${row.title} ${row.body}`.toLowerCase().includes(query.toLowerCase()),
              )
              .map(({ row, depth }) => (
                <button
                  type="button"
                  key={row.id}
                  className={row.id === item?.id ? 'selected' : ''}
                  style={{ paddingLeft: 10 + Math.min(depth, 8) * 14 }}
                  onClick={() => setSelected(row.id)}
                >
                  <FileText size={14} style={{ flexShrink: 0 }} />
                  <span>{row.title}</span>
                </button>
              ))}
            {!docs.length && (
              <p className="muted" style={{ fontSize: 12, padding: '6px 4px' }}>
                {c.t('Sin páginas aún.', 'No pages yet.')}
              </p>
            )}
          </aside>

          <article className="module doc-content">
            {item ? (
              <>
                {parentDoc && (
                  <button
                    type="button"
                    className="ghost-btn"
                    style={{ marginBottom: 6, padding: '2px 6px', minHeight: 24, fontSize: 12 }}
                    onClick={() => setSelected(parentDoc.id)}
                  >
                    ↑ {parentDoc.title}
                  </button>
                )}
                <div className="spread">
                  <h2 style={{ fontSize: 20, margin: 0 }}>{item.title}</h2>
                  <EntityActions table="documents" row={item} />
                </div>
                <div className="toolbar" style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    onClick={() => c.edit({ table: 'documents', defaults: { parent_id: item.id } })}
                  >
                    <Plus size={14} />
                    {c.t('Subpágina', 'Subpage')}
                  </button>
                  <button type="button" onClick={() => c.edit({ table: 'documents', row: item })}>
                    <Pencil size={14} />
                    {c.t('Editar contenido', 'Edit content')}
                  </button>
                  <small className="muted tabular" style={{ marginLeft: 'auto' }}>
                    {wordsCount} {c.t('palabras', 'words')}
                  </small>
                </div>
                <SafeMarkdown>{text(item, 'body') || `*${c.t('Página vacía', 'Empty page')}*`}</SafeMarkdown>
              </>
            ) : (
              <Empty
                message={c.t('Selecciona una página o crea la primera.', 'Select a page or create the first one.')}
                action={{
                  label: c.t('Crear página', 'Create page'),
                  onClick: () => c.edit({ table: 'documents' }),
                }}
              />
            )}
          </article>
        </div>
      </ProjectRequired>
    </section>
  );
}

export function Analytics() {
  const c = useProduct();
  const list = c.projects.filter((p) => !p.archived_at);
  const all = c.data.tasks.filter(
    (t) => list.some((p) => p.id === t.project_id) && !t.archived_at && t.status !== 'cancelled',
  );
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = new Date();
    end.setDate(end.getDate() - (7 - i) * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    const a = start.toISOString().slice(0, 10);
    const b = end.toISOString().slice(0, 10);
    const completed = all.filter(
      (t) => t.completed_at && text(t, 'completed_at').slice(0, 10) >= a && text(t, 'completed_at').slice(0, 10) <= b,
    );
    return {
      label: a,
      count: completed.length,
      points: completed.reduce((s, t) => s + Number(t.estimate ?? 1), 0),
    };
  });

  const max = Math.max(1, ...weeks.map((w) => w.points));
  const totalPoints = weeks.reduce((s, w) => s + w.points, 0);
  const avgPoints = (totalPoints / 8).toFixed(1);
  const overallProgress = progress(all);

  return (
    <section className="dashboard">
      <Title
        title={c.t('Estadísticas de desarrollo', 'Development analytics')}
        description={c.t('Métricas locales del espacio de trabajo activo.', 'Local metrics for the active workspace.')}
      />

      <div className="metric-grid">
        <div className="metric">
          <div className="metric-copy">
            <small>{c.t('Puntos (8 semanas)', 'Points (8 weeks)')}</small>
            <strong>{totalPoints}</strong>
          </div>
          <div className="metric-icon accent">
            <BarChart3 size={18} />
          </div>
        </div>
        <div className="metric">
          <div className="metric-copy">
            <small>{c.t('Media semanal', 'Weekly average')}</small>
            <strong>{avgPoints} pt</strong>
          </div>
          <div className="metric-icon info">
            <Clock size={18} />
          </div>
        </div>
        <div className="metric">
          <div className="metric-copy">
            <small>{c.t('Tasa de finalización', 'Completion rate')}</small>
            <strong>{overallProgress.percent === null ? '—' : `${overallProgress.percent}%`}</strong>
          </div>
          <div className="metric-icon success">
            <CheckCircle2 size={18} />
          </div>
        </div>
      </div>

      <div className="module">
        <div className="spread">
          <h2>
            <BarChart3 size={17} /> {c.t('Velocidad: últimas 8 semanas', 'Velocity: last 8 weeks')}
          </h2>
          <small className="muted">{c.t('1 punto por defecto si no hay estimación', '1 pt default when unestimated')}</small>
        </div>
        <div className="bar-chart">
          {weeks.map((w) => (
            <div key={w.label} title={`${w.label}: ${w.points} pt (${w.count} ${c.t('tareas', 'tasks')})`}>
              <strong className="tabular">{w.points}</strong>
              <div className="bar-column" style={{ height: `${Math.max(4, (w.points / max) * 140)}px` }} />
              <small className="tabular">{w.label.slice(5)}</small>
              <small className="muted tabular">
                {w.count} {c.t('t.', 't.')}
              </small>
            </div>
          ))}
        </div>
      </div>

      <div className="module section-space">
        <h2>{c.t('Progreso por proyecto', 'Progress by project')}</h2>
        {list.map((p) => (
          <div key={p.id} className="section-space">
            <div className="spread" style={{ marginBottom: 4 }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center' }}>
                <span className="color-dot" style={{ background: text(p, 'color') }} />
                {p.name}
              </strong>
              <StatusBadge value={text(p, 'status')} />
            </div>
            <Progress rows={all.filter((t) => t.project_id === p.id)} />
          </div>
        ))}
        {!list.length && <p className="muted">{c.t('No hay proyectos activos.', 'No active projects.')}</p>}
      </div>

      <div className="two-col section-space">
        <div className="module">
          <h2>{c.t('Distribución de estados', 'Status distribution')}</h2>
          {statuses.map((s) => {
            const count = c.data.tasks.filter(
              (t) => list.some((p) => p.id === t.project_id) && !t.archived_at && t.status === s,
            ).length;
            const totalTasks = Math.max(1, c.data.tasks.filter((t) => list.some((p) => p.id === t.project_id) && !t.archived_at).length);
            return (
              <div key={s} style={{ marginTop: 10 }}>
                <div className="spread" style={{ marginBottom: 4 }}>
                  <StatusBadge value={s} />
                  <strong className="tabular">{count}</strong>
                </div>
                <div className="progress-track">
                  <div
                    style={{
                      width: `${(count / totalTasks) * 100}%`,
                      background: STATUS_DOT_COLOR[s],
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="module">
          <h2>{c.t('Distribución por prioridad', 'Priority distribution')}</h2>
          {priorities.map((pr) => {
            const count = all.filter((t) => t.priority === pr).length;
            const totalTasks = Math.max(1, all.length);
            return (
              <div key={pr} style={{ marginTop: 10 }}>
                <div className="spread" style={{ marginBottom: 4 }}>
                  <PriorityBadge value={pr} />
                  <strong className="tabular">{count}</strong>
                </div>
                <div className="progress-track">
                  <div style={{ width: `${(count / totalTasks) * 100}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function SearchView({ query }: { query: string }) {
  const c = useProduct();
  const navigate = useNavigate();
  const q = query.trim().toLowerCase();

  const projects = q
    ? c.projects.filter((p) => `${p.name} ${p.description} ${p.prefix}`.toLowerCase().includes(q))
    : [];
  const tasks = q
    ? c.data.tasks.filter(
        (t) =>
          c.projects.some((p) => p.id === t.project_id) &&
          `${t.title} ${t.description} ${t.number} ${c.projects.find((p) => p.id === t.project_id)?.prefix}-${String(t.number).padStart(3, '0')}`
            .toLowerCase()
            .includes(q),
      )
    : [];
  const docs = q
    ? c.data.documents.filter(
        (d) =>
          c.projects.some((p) => p.id === d.project_id) &&
          `${d.title} ${d.body}`.toLowerCase().includes(q),
      )
    : [];
  const cycles = q
    ? c.data.cycles.filter(
        (cy) =>
          c.projects.some((p) => p.id === cy.project_id) &&
          `${cy.name} ${cy.description}`.toLowerCase().includes(q),
      )
    : [];
  const milestones = q
    ? c.data.milestones.filter(
        (m) =>
          c.projects.some((p) => p.id === m.project_id) &&
          `${m.name} ${m.description} ${m.version ?? ''}`.toLowerCase().includes(q),
      )
    : [];

  const totalMatches = projects.length + tasks.length + docs.length + cycles.length + milestones.length;

  return (
    <section className="dashboard">
      <Title
        title={c.t('Búsqueda global', 'Global search')}
        description={
          q
            ? `${totalMatches} ${c.t('resultados para', 'results for')} "${query.trim()}"`
            : c.t('Busca proyectos, tareas, documentos, ciclos e hitos.', 'Search projects, tasks, documents, cycles and milestones.')
        }
      />

      {!q ? (
        <Empty message={c.t('Escribe en la barra superior o pulsa ⌘K para buscar.', 'Type in the top bar or press ⌘K to search.')} />
      ) : totalMatches === 0 ? (
        <Empty message={c.t('No se encontraron coincidencias.', 'No matching records found.')} />
      ) : (
        <div className="record-list" style={{ gap: 14 }}>
          {projects.length > 0 && (
            <div className="module">
              <h2>
                <FolderKanban size={16} /> {c.t('Proyectos', 'Projects')} ({projects.length})
              </h2>
              {projects.slice(0, 50).map((p) => (
                <div key={p.id} className="record-row">
                  <Search size={14} className="muted" />
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => void c.selectProject(p.id).then(() => navigate('/project'))}
                  >
                    <strong>{p.name}</strong>
                  </button>
                  <span className="prefix-pill">{p.prefix}</span>
                  <StatusBadge value={text(p, 'status')} />
                </div>
              ))}
            </div>
          )}

          {tasks.length > 0 && (
            <div className="module">
              <h2>
                <ListChecks size={16} /> {c.t('Tareas', 'Tasks')} ({tasks.length})
              </h2>
              {tasks.slice(0, 100).map((t) => (
                <div key={t.id} className="record-row">
                  <button
                    type="button"
                    className="task-title"
                    onClick={() => c.edit({ table: 'tasks', row: t })}
                  >
                    <TaskTitle row={t} />
                  </button>
                  <PriorityBadge value={text(t, 'priority') || 'none'} />
                  <StatusBadge value={text(t, 'status')} />
                </div>
              ))}
            </div>
          )}

          {docs.length > 0 && (
            <div className="module">
              <h2>
                <BookOpen size={16} /> {c.t('Documentación', 'Documentation')} ({docs.length})
              </h2>
              {docs.slice(0, 50).map((d) => (
                <div key={d.id} className="record-row">
                  <FileText size={14} className="muted" />
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      void c.selectProject(text(d, 'project_id')).then(() => navigate('/documents'))
                    }
                  >
                    <strong>{d.title}</strong>
                  </button>
                </div>
              ))}
            </div>
          )}

          {(cycles.length > 0 || milestones.length > 0) && (
            <div className="module">
              <h2>
                <CalendarRange size={16} /> {c.t('Ciclos e hitos', 'Cycles and milestones')} (
                {cycles.length + milestones.length})
              </h2>
              {cycles.map((cy) => (
                <div key={cy.id} className="record-row">
                  <CalendarRange size={14} className="muted" />
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      void c.selectProject(text(cy, 'project_id')).then(() => navigate('/cycles'))
                    }
                  >
                    <strong>{cy.name}</strong>
                  </button>
                  <StatusBadge value={text(cy, 'status')} />
                </div>
              ))}
              {milestones.map((m) => (
                <div key={m.id} className="record-row">
                  <MapIcon size={14} className="muted" />
                  <button
                    type="button"
                    className="text-button"
                    onClick={() =>
                      void c.selectProject(text(m, 'project_id')).then(() => navigate('/roadmap'))
                    }
                  >
                    <strong>{m.name}</strong>
                  </button>
                  <StatusBadge value={text(m, 'status')} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function ProjectOverview() {
  const c = useProduct();
  const navigate = useNavigate();
  const p = c.project;
  const active = c.data.cycles.filter((r) => r.project_id === p?.id && r.status === 'active');
  const milestones = c.data.milestones.filter((r) => r.project_id === p?.id && r.status !== 'completed');
  const docsCount = c.data.documents.filter((d) => d.project_id === p?.id).length;

  return (
    <section className="dashboard">
      <Title
        title={p ? text(p, 'name') : c.t('Resumen del proyecto', 'Project overview')}
        description={p ? text(p, 'description') : undefined}
        action={
          p ? { label: c.t('Nueva tarea', 'New task'), onClick: () => c.edit({ table: 'tasks' }) } : undefined
        }
      />
      <ProjectRequired>
        {p && (
          <>
            <div className="module">
              <div className="spread">
                <div className="tags">
                  <span className="prefix-pill" style={{ display: 'inline-flex', alignItems: 'center' }}>
                    <span className="color-dot" style={{ background: text(p, 'color') }} />
                    {p.prefix}
                  </span>
                  <StatusBadge value={text(p, 'status')} />
                  <PriorityBadge value={text(p, 'priority') || 'none'} />
                </div>
                <EntityActions table="projects" row={p} archive />
              </div>

              <div className="form-grid section-space" style={{ marginBottom: 14 }}>
                <div>
                  <small className="muted">{c.t('Versión actual', 'Current version')}</small>
                  <p style={{ margin: '2px 0 0', fontWeight: 600 }}>{p.version ?? '—'}</p>
                </div>
                <div>
                  <small className="muted">{c.t('Fecha objetivo', 'Target date')}</small>
                  <p style={{ margin: '2px 0 0', fontWeight: 600 }} className="tabular">
                    {p.target_date ?? '—'}
                  </p>
                </div>
              </div>

              <Progress rows={c.tasks} />

              {p.repository_url && (
                <button
                  type="button"
                  className="section-space"
                  onClick={() => void c.run(() => api('open_repository', { id: p.id }))}
                >
                  <GitBranch size={14} />
                  {c.t('Abrir repositorio', 'Open repository')}
                </button>
              )}
            </div>

            <div className="toolbar" style={{ marginTop: 14 }}>
              {[
                ['/tasks', `${c.t('Tareas', 'Tasks')} (${c.tasks.filter((t) => !t.archived_at).length})`],
                ['/boards', c.t('Tablero Kanban', 'Kanban board')],
                ['/cycles', `${c.t('Ciclos', 'Cycles')} (${c.data.cycles.filter((r) => r.project_id === p.id).length})`],
                ['/roadmap', `${c.t('Roadmap', 'Roadmap')} (${c.data.milestones.filter((r) => r.project_id === p.id).length})`],
                ['/documents', `${c.t('Documentación', 'Docs')} (${docsCount})`],
                ['/integrations', 'GitHub'],
              ].map(([path, label]) => (
                <button type="button" key={path} onClick={() => navigate(path)}>
                  {label}
                  <ArrowRight size={14} />
                </button>
              ))}
            </div>

            <div className="two-col section-space">
              <div className="module">
                <h2>{c.t('Ciclos activos', 'Active cycles')}</h2>
                {active.map((r) => (
                  <div key={r.id} className="section-space">
                    <div className="spread" style={{ marginBottom: 4 }}>
                      <strong>{r.name}</strong>
                      <small className="muted tabular">
                        {r.start_date} — {r.end_date}
                      </small>
                    </div>
                    <Progress rows={c.tasks.filter((t) => t.cycle_id === r.id)} />
                  </div>
                ))}
                {!active.length && <p className="muted">{c.t('Sin ciclos activos.', 'No active cycles.')}</p>}
              </div>

              <div className="module">
                <h2>{c.t('Hitos pendientes', 'Upcoming milestones')}</h2>
                {milestones.map((r) => (
                  <div className="record-row" key={r.id}>
                    <MapIcon size={14} className="muted" />
                    <span style={{ fontWeight: 550 }}>{r.name}</span>
                    {r.version && <span className="pill">v{r.version}</span>}
                    <small className="muted tabular">{r.target_date ?? ''}</small>
                  </div>
                ))}
                {!milestones.length && <p className="muted">{c.t('Sin hitos pendientes.', 'No pending milestones.')}</p>}
              </div>
            </div>

            <div className="module section-space">
              <h2>{c.t('Tareas recientes', 'Recent tasks')}</h2>
              {[...c.tasks]
                .filter((t) => !t.archived_at)
                .sort((a, b) => text(b, 'updated_at').localeCompare(text(a, 'updated_at')))
                .slice(0, 8)
                .map((r) => (
                  <div className="record-row" key={r.id}>
                    <button
                      type="button"
                      className="task-title"
                      onClick={() => c.edit({ table: 'tasks', row: r })}
                    >
                      <TaskTitle row={r} />
                    </button>
                    <PriorityBadge value={text(r, 'priority') || 'none'} />
                    <StatusBadge value={text(r, 'status')} />
                  </div>
                ))}
              {!c.tasks.length && <p className="muted">{c.t('Sin tareas todavía.', 'No tasks yet.')}</p>}
            </div>
          </>
        )}
      </ProjectRequired>
    </section>
  );
}

export function Inbox() {
  const c = useProduct();
  const rows = c.data.tasks
    .filter(
      (t) =>
        c.projects.some((p) => p.id === t.project_id && !p.archived_at) &&
        !t.archived_at &&
        t.due_date &&
        !['completed', 'cancelled'].includes(text(t, 'status')),
    )
    .sort((a, b) => text(a, 'due_date').localeCompare(text(b, 'due_date')));

  const limit = new Date();
  limit.setDate(limit.getDate() + 7);
  const date = limit.toISOString().slice(0, 10);

  const overdueRows = rows.filter((t) => overdue(t));
  const dueSoonRows = rows.filter((t) => !overdue(t) && text(t, 'due_date') <= date);

  return (
    <section className="dashboard">
      <Title
        title={c.t('Bandeja de entrada', 'Inbox')}
        description={c.t('Vencimientos próximos y actividad local del espacio.', 'Upcoming deadlines and local workspace activity.')}
      />

      <div className="two-col">
        <div className="module">
          <div className="spread" style={{ marginBottom: 8 }}>
            <h2 style={{ margin: 0 }}>
              <AlertTriangle size={16} className="danger" />
              {c.t('Vencidas', 'Overdue')}
            </h2>
            <span className="kanban-count">{overdueRows.length}</span>
          </div>
          {overdueRows.map((t) => (
            <div className="record-row" key={t.id}>
              <button type="button" className="task-title" onClick={() => c.edit({ table: 'tasks', row: t })}>
                <TaskTitle row={t} />
              </button>
              <PriorityBadge value={text(t, 'priority') || 'none'} />
              <small className="danger tabular">{t.due_date}</small>
            </div>
          ))}
          {!overdueRows.length && (
            <p className="muted">{c.t('Sin tareas vencidas.', 'No overdue tasks.')}</p>
          )}
        </div>

        <div className="module">
          <div className="spread" style={{ marginBottom: 8 }}>
            <h2 style={{ margin: 0 }}>
              <Clock size={16} style={{ color: 'var(--info)' }} />
              {c.t('Próximos 7 días', 'Next 7 days')}
            </h2>
            <span className="kanban-count">{dueSoonRows.length}</span>
          </div>
          {dueSoonRows.map((t) => (
            <div className="record-row" key={t.id}>
              <button type="button" className="task-title" onClick={() => c.edit({ table: 'tasks', row: t })}>
                <TaskTitle row={t} />
              </button>
              <StatusBadge value={text(t, 'status')} />
              <small className="muted tabular">{t.due_date}</small>
            </div>
          ))}
          {!dueSoonRows.length && (
            <p className="muted">{c.t('Sin vencimientos en los próximos 7 días.', 'No deadlines in the next 7 days.')}</p>
          )}
        </div>
      </div>

      <div className="module section-space">
        <h2>{c.t('Historial del espacio', 'Workspace history')}</h2>
        <Activity />
      </div>
    </section>
  );
}
