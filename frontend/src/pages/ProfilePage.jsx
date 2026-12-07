import { useState } from 'react';
import { Alert } from '../components/Alert.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setFieldErrors({});
    setSaving(true);
    try {
      const updatedUser = await updateProfile({ name, email });
      setName(updatedUser.name);
      setEmail(updatedUser.email);
      setSuccess('Your account details have been updated.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to update your account.');
      setFieldErrors(requestError.details || {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="section-eyebrow">Your Shopora Account</span>
          <h1 className="page-title">Profile details</h1>
          <p className="page-subtitle">Keep your name and email address up to date.</p>
        </div>
      </div>

      <form className="card card-body profile-form" onSubmit={handleSubmit} noValidate>
        <Alert type="error" message={error} />
        <Alert type="success" message={success} />

        <div className="form-group">
          <label htmlFor="profile-name" className="form-label">Full name</label>
          <input
            id="profile-name"
            className={`form-control ${fieldErrors.name ? 'has-error' : ''}`}
            value={name}
            autoComplete="name"
            onChange={(event) => setName(event.target.value)}
          />
          {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="profile-email" className="form-label">Email address</label>
          <input
            id="profile-email"
            type="email"
            className={`form-control ${fieldErrors.email ? 'has-error' : ''}`}
            value={email}
            autoComplete="email"
            onChange={(event) => setEmail(event.target.value)}
          />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving details...' : 'Save changes'}
        </button>
      </form>
    </div>
  );
}
