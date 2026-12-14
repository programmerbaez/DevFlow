import {describe,it,expect} from 'vitest';
import {progress,overdue,dateNow,translate,type Row} from './model';
import {splitMarkdown} from './MarkdownEditor';
const row=(status:string,more:Record<string,string|number|null>={}):Row=>({id:status,status,...more});
describe('development metrics',()=>{
 it('counts actual non-cancelled tasks only',()=>expect(progress([row('completed'),row('pending'),row('cancelled'),row('completed',{archived_at:'2025-01-01'})])).toEqual({total:2,done:1,percent:50}));
 it('returns null with no tasks',()=>expect(progress([]).percent).toBeNull());
 it('does not flag completed or cancelled tasks',()=>{expect(overdue(row('completed',{due_date:'2000-01-01'}))).toBe(false);expect(overdue(row('pending',{due_date:'2000-01-01'}))).toBe(true);expect(overdue(row('pending',{due_date:dateNow()}))).toBe(false)});
 it('translates status labels',()=>{expect(translate('in_progress','es')).toBe('En desarrollo');expect(translate('in_progress','en')).toBe('In progress')});
});
describe('Markdown blocks',()=>{
 it('preserves fenced code and whitespace',()=>{const s='## Title\n\n```rust\nfn main() {\n\n}\n```\n\n- Item\n';expect(splitMarkdown(s)).toHaveLength(3);expect(splitMarkdown(s).join('\n\n')).toBe(s)});
 it('round trips empty and extra blank lines',()=>{for(const s of ['', 'a\n\n\nb', 'a\n\n','\n\na','a\n\nb'])expect(splitMarkdown(s).join('\n\n')).toBe(s)});
});
