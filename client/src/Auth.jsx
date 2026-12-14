import { useState } from 'react';
import { api } from './api.js';

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    const body = Object.fromEntries(new FormData(e.target));
    try {
      onLogin(await api(`/auth/${isNew ? 'register' : 'login'}`, { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="auth">
      <h1>{isNew ? 'Create your account' : 'Log in to your tasks'}</h1>
      <form onSubmit={submit}>
        {isNew && <label>Name<input name="name" required maxLength={60} /></label>}
        <label>Email<input name="email" type="email" required /></label>
        <label>Password<input name="password" type="password" required minLength={8} /></label>
        {error && <p role="alert">{error}</p>}
        <button>{isNew ? 'Register' : 'Log in'}</button>
      </form>
      <button className="link" onClick={() => { setIsNew(!isNew); setError(''); }}>
        {isNew ? 'I already have an account' : 'Create an account'}
      </button>
    </main>
  );
}
