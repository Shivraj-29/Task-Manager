import { useState } from 'react';
import Auth from './Auth.jsx';
import Tasks from './Tasks.jsx';

export default function App() {
  const [name, setName] = useState(localStorage.getItem('name'));

  const login = (session) => {
    localStorage.setItem('token', session.token);
    localStorage.setItem('name', session.name);
    setName(session.name);
  };
  const logout = () => {
    localStorage.clear();
    setName(null);
  };

  return name ? <Tasks name={name} onLogout={logout} /> : <Auth onLogin={login} />;
}
