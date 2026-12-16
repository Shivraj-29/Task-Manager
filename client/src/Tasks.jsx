import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const STATUSES = ['Pending', 'In Progress', 'Completed'];
const EMPTY = { title: '', description: '', status: 'Pending' };

export default function Tasks({ name, onLogout }) {
  const [tasks, setTasks] = useState([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let stale = false; // ignore slow replies to older searches
    api(`/tasks?${new URLSearchParams({ q, status })}`)
      .then((data) => !stale && setTasks(data))
      .catch((err) => !stale && setError(err.message));
    return () => { stale = true; };
  }, [q, status, version]);

  async function run(action) {
    setError('');
    try {
      await action();
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  const reset = () => { setForm(EMPTY); setEditing(null); setTitleError(''); };
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = (e) => {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setTitleError('Enter a task title.');
      return;
    }
    setTitleError('');
    run(async () => {
      await api(editing ? `/tasks/${editing}` : '/tasks', {
        method: editing ? 'PATCH' : 'POST',
        body: { ...form, title },
      });
      reset();
    });
  };
  const edit = ({ _id, title, description, status }) => {
    setEditing(_id);
    setTitleError('');
    setForm({ title, description, status });
    window.scrollTo(0, 0);
  };
  const remove = (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    run(async () => {
      await api(`/tasks/${task._id}`, { method: 'DELETE' });
      if (editing === task._id) reset();
    });
  };
  const options = STATUSES.map((s) => <option key={s}>{s}</option>);

  return (
    <main>
      <header>
        <h1>{name}’s tasks</h1>
        <button className="link" onClick={onLogout}>Log out</button>
      </header>

      <form onSubmit={save}>
        <label>Title
          <input
            value={form.title}
            onChange={(e) => { setForm({ ...form, title: e.target.value }); setTitleError(''); }}
            maxLength={120}
            aria-invalid={!!titleError}
            aria-describedby="title-error"
          />
        </label>
        {titleError && <p id="title-error" role="alert">{titleError}</p>}
        <label>Description<textarea value={form.description} onChange={set('description')} maxLength={1000} /></label>
        <label>Status<select value={form.status} onChange={set('status')}>{options}</select></label>
        <div className="row">
          <button>{editing ? 'Save changes' : 'Add task'}</button>
          {editing && <button type="button" className="link" onClick={reset}>Cancel</button>}
        </div>
      </form>

      <div className="row filters">
        <input aria-label="Search tasks" placeholder="Search tasks" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {options}
        </select>
      </div>
      {error && <p role="alert">{error}</p>}

      <ul>
        {tasks.map((task) => (
          <li key={task._id} data-status={task.status}>
            <h2>{task.title}</h2>
            {task.description && <p>{task.description}</p>}
            <div className="row">
              <select aria-label={`Status of ${task.title}`} value={task.status}
                onChange={(e) => run(() => api(`/tasks/${task._id}`, { method: 'PATCH', body: { status: e.target.value } }))}>
                {options}
              </select>
              <button className="link" onClick={() => edit(task)}>Edit</button>
              <button className="link danger" onClick={() => remove(task)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
      {!tasks.length && <p>{q || status ? 'No tasks match. Try another search or status.' : 'No tasks yet. Add your first one above.'}</p>}
    </main>
  );
}