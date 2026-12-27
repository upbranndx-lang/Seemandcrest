'use client';
import { useEffect, useRef } from 'react';
import { categoryHtml, looksLikeHtml, plainToHtml } from '../lib/categoryHtml';

const BLOCKS = [
  ['p', 'Paragraph'],
  ['h1', 'Heading 1'],
  ['h2', 'Heading 2'],
  ['h3', 'Heading 3'],
];

export default function ContentEditor({ value, onChange }) {
  const ref = useRef(null);
  const html = looksLikeHtml(value) ? value : plainToHtml(value);

  useEffect(() => {
    if (!ref.current) return;
    if (ref.current.innerHTML !== html) ref.current.innerHTML = html || '';
  }, [html]);

  const emit = () => onChange(categoryHtml(ref.current?.innerHTML || ''));
  const run = (command, arg) => {
    ref.current?.focus();
    document.execCommand(command, false, arg);
    emit();
  };
  const addLink = () => {
    const current = document.getSelection()?.anchorNode?.parentElement?.closest('a')?.getAttribute('href') || '/';
    const href = window.prompt('Link URL. Use a store path like /varsity-jackets or a full https:// address.', current);
    if (href === null) return;
    if (!href.trim()) {
      run('unlink');
      return;
    }
    run('createLink', href.trim());
  };

  return (
    <div className="admin-editor">
      <div className="admin-editor-bar" role="toolbar" aria-label="Content formatting">
        <select aria-label="Text style" defaultValue="p" onChange={(e) => run('formatBlock', e.target.value)}>
          {BLOCKS.map(([tag, label]) => <option key={tag} value={tag}>{label}</option>)}
        </select>
        <button type="button" onClick={() => run('bold')}><b>B</b></button>
        <button type="button" onClick={() => run('italic')}><i>I</i></button>
        <button type="button" onClick={() => run('insertUnorderedList')}>List</button>
        <button type="button" onClick={() => run('insertOrderedList')}>Numbers</button>
        <button type="button" onClick={addLink}>Link</button>
        <button type="button" onClick={() => run('unlink')}>Unlink</button>
      </div>
      <div
        ref={ref}
        className="admin-editor-area"
        contentEditable
        role="textbox"
        aria-multiline="true"
        aria-label="Category page content"
        onInput={emit}
        onBlur={emit}
      />
      <span className="admin-muted">This content appears under the product cards. Use headings, lists, and links to store pages.</span>
    </div>
  );
}
