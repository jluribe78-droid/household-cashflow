import {test} from 'node:test';
import assert from 'node:assert/strict';
import {icon} from '../v2-f/icons.mjs';
import {contextualIcon} from '../v2-f/action-controls.mjs';
test('Contextual actions retain a specific accessible name and escape imported text',()=>{
 const markup=contextualIcon('note:example"','Edit note','Example <household> & "guest"','note-edit');
 assert(markup.includes('aria-label="Edit note for Example &lt;household&gt; &amp; &quot;guest&quot;"'));
 assert(markup.includes('data-action="note:example&quot;"'));
 assert(markup.includes('aria-hidden="true"'));
 assert(markup.includes('data-icon="note-edit"'));
 assert(markup.includes('class="contextual-icon-label">Edit note</span>'));
 assert.notEqual(icon('note'),icon('note-edit'));
 assert.notEqual(icon('payment'),icon('card'));
 assert.notEqual(icon('card'),icon('use-card'));
});
test('Shared controls support debt actions without allowing arbitrary event attributes or icon markup',()=>{
 const markup=contextualIcon('edit:example','Edit account','Example account','edit','data-debt-action');
 assert(markup.includes('data-debt-action="edit:example"'));
 assert(!markup.includes(' data-action='));
 assert.throws(()=>contextualIcon('x','Edit','Example','edit','onclick'),/Unsupported/);
 assert.throws(()=>icon('<script>'),/Unknown/);
 assert.throws(()=>icon('edit',23),/unsupported/);
 for(const size of [16,18,20])assert(icon('edit',size).includes('width="'+size+'"'));
});
