import { createContext, useContext, useState } from 'react';

// In-memory only, same as the original — accounts and session reset on
// page refresh since there's no backend. The Groq key is no longer part
// of this state; it now comes from .env via src/lib/groq.js.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [users, setUsers] = useState({}); // email -> { name, password }
  const [currentUser, setCurrentUser] = useState(null); // { name, email }
  const [error, setError] = useState('');

  function signup({ name, email, password }) {
    const key = email.trim().toLowerCase();
    setError('');
    if (!name || !key || !password) return setError('Please fill in every field.');
    if (password.length < 6) return setError('Password should be at least 6 characters.');
    if (users[key]) return setError('An account with that email already exists.');
    const nextUsers = { ...users, [key]: { name, password } };
    setUsers(nextUsers);
    setCurrentUser({ name, email: key });
  }

  function login({ email, password }) {
    const key = email.trim().toLowerCase();
    setError('');
    const u = users[key];
    if (!u || u.password !== password) return setError('Incorrect email or password.');
    setCurrentUser({ name: u.name, email: key });
  }

  function logout() {
    setCurrentUser(null);
    setError('');
  }

  return (
    <AuthContext.Provider value={{ currentUser, error, signup, login, logout, setError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
