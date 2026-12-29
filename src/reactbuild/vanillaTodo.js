/* The plain-DOM to-do list of lesson 15: no React in here. Returns a function that removes everything. */
export function mountTodo(root) {
  let todos = [{ id: 1, text: 'Read the question', done: true }, { id: 2, text: 'Handle the empty state', done: false }];
  let filter = 'all';
  let nextId = 3;

  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) node.setAttribute(k, v);
    node.append(...children); // strings are added as text, never parsed as HTML
    return node;
  };

  const input = el('input', { class: 'rd-input', 'aria-label': 'New to-do', placeholder: 'What needs doing?', maxlength: '120' });
  const form = el('form', { class: 'rd-actions' }, input, el('button', { type: 'submit', class: 'pb-btn primary' }, 'Add'));
  const filters = el('div', { class: 'rd-actions', role: 'group', 'aria-label': 'Filter' },
    ...['all', 'open', 'done'].map((f) => el('button', { type: 'button', class: 'pb-btn small', 'data-filter': f }, f[0].toUpperCase() + f.slice(1))));
  const list = el('ul', { class: 'rd-cart' });
  const status = el('p', { class: 'rd-note', 'aria-live': 'polite' });

  const render = () => {
    const shown = todos.filter((t) => filter === 'all' || t.done === (filter === 'done'));
    list.replaceChildren(...shown.map((t) => el('li', { 'data-id': t.id },
      el('span', { class: t.done ? 'rb-done' : '' }, t.text),
      el('span', { class: 'rb-row-actions' },
        el('button', { type: 'button', class: 'pb-btn small', 'data-action': 'toggle', 'aria-label': `${t.done ? 'Undo' : 'Done'}: ${t.text}` }, t.done ? 'Undo' : 'Done'),
        el('button', { type: 'button', class: 'pb-btn small', 'data-action': 'delete', 'aria-label': `Delete: ${t.text}` }, 'Delete')))));
    filters.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === filter)));
    status.textContent = `${todos.filter((t) => !t.done).length} open · ${shown.length} shown`;
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    todos = [...todos, { id: nextId++, text, done: false }];
    input.value = '';
    render();
  };
  const onList = (e) => {
    const button = e.target.closest('button[data-action]');
    if (!button) return;
    const id = Number(button.closest('li').dataset.id);
    const { action } = button.dataset;
    const row = [...list.children].indexOf(button.closest('li'));
    todos = action === 'delete' ? todos.filter((t) => t.id !== id) : todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    render();
    /* rebuilding the list loses focus: put it back on the same row, or the input */
    (list.children[Math.min(row, list.children.length - 1)]?.querySelector(`[data-action="${action}"]`) ?? input).focus();
  };
  const onFilter = (e) => {
    const button = e.target.closest('button[data-filter]');
    if (!button) return;
    filter = button.dataset.filter;
    render();
  };

  form.addEventListener('submit', onSubmit);
  list.addEventListener('click', onList);
  filters.addEventListener('click', onFilter);
  root.replaceChildren(form, filters, list, status);
  render();

  return () => {
    form.removeEventListener('submit', onSubmit);
    list.removeEventListener('click', onList);
    filters.removeEventListener('click', onFilter);
    root.replaceChildren();
  };
}
