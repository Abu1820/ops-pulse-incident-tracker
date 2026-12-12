import { useId, useState } from 'react';
import { ModalDialog } from './ModalDialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function AuthDialog({ open, onClose, onSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('sre');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const formId = useId();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email, password });
        onSuccess?.('Signed in successfully.');
      } else {
        await register({ name, email, password, role });
        onSuccess?.('Account created and signed in.');
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await login({ email: 'demo@opspulse.dev', password: 'OpsPulse!2026' });
      onSuccess?.('Signed in as Demo SRE.');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={mode === 'login' ? 'Sign in to OpsPulse' : 'Create engineer account'}
      size="sm"
    >
      {error && (
        <div role="alert" className="alert-banner alert-error">
          {error}
        </div>
      )}

      <div className="alert-banner alert-info">
        <span>Want to evaluate immediately?</span>
        <button type="button" className="btn btn-sm btn-primary" disabled={submitting} onClick={handleDemoLogin}>
          Demo SRE Sign-In
        </button>
      </div>

      <form onSubmit={handleSubmit} aria-labelledby={formId} className="field" style={{ gap: '0.85rem' }}>
        <span id={formId} className="visually-hidden">
          {mode === 'login' ? 'Sign in form' : 'Registration form'}
        </span>

        {mode === 'register' && (
          <div className="field">
            <label htmlFor="auth-name">Full name</label>
            <input
              id="auth-name"
              name="name"
              type="text"
              required
              minLength={2}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <span className="error-msg">Error: Enter at least 2 characters for your name.</span>
          </div>
        )}

        <div className="field">
          <label htmlFor="auth-email">Work email</label>
          <span id="auth-email-hint" className="hint">Format: engineer@company.com</span>
          <input
            id="auth-email"
            name="email"
            type="email"
            required
            autoFocus={mode === 'login'}
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby="auth-email-hint"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <span className="error-msg">Error: Enter a valid email address.</span>
        </div>

        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <span id="auth-pwd-hint" className="hint">At least 8 characters.</span>
          <input
            id="auth-password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            aria-describedby="auth-pwd-hint"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <span className="error-msg">Error: Password must be at least 8 characters.</span>
        </div>

        {mode === 'register' && (
          <div className="field">
            <label htmlFor="auth-role">Role</label>
            <select id="auth-role" name="role" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="sre">Site Reliability Engineer</option>
              <option value="engineer">Software Engineer</option>
              <option value="lead">Incident Commander / Lead</option>
            </select>
          </div>
        )}

        <div className="dialog-footer" style={{ justifyContent: 'space-between', width: '100%' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              setError('');
              setMode((prev) => (prev === 'login' ? 'register' : 'login'));
            }}
          >
            {mode === 'login' ? 'Need an account? Register' : 'Already registered? Sign in'}
          </button>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Submitting...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
