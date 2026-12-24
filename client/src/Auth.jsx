
import { useState } from 'react';
import { login, signup } from './utils/auth';

function Auth({ onLoginSuccess }) {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let data;

      if (isSignup) {
        data = await signup(name, email, password);
      } else {
        data = await login(email, password);
      }

      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      maxWidth: '400px',
      margin: '60px auto',
      padding: '25px',
      border: '1px solid #ddd',
      borderRadius: '12px',
      fontFamily: 'Arial'
    }}>
      <h1 style={{ textAlign: 'center' }}>Krikbuzz Live</h1>

      <h2 style={{ textAlign: 'center' }}>
        {isSignup ? 'Create Account' : 'Welcome Back'}
      </h2>

      <form onSubmit={handleSubmit}>
        {isSignup && (
          <input
            type="text"
            placeholder="Your Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={inputStyle}
          />
        )}

        <input
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={inputStyle}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          style={inputStyle}
        />

        {error && (
          <p style={{ color: 'red' }}>{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading
            ? 'Please wait...'
            : isSignup
              ? 'Sign Up'
              : 'Login'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: '20px' }}>
        {isSignup
          ? 'Already have an account?'
          : "Don't have an account?"}

        <button
          onClick={() => {
            setIsSignup(!isSignup);
            setError('');
          }}
          style={{
            border: 'none',
            background: 'none',
            color: 'blue',
            cursor: 'pointer',
            marginLeft: '5px'
          }}
        >
          {isSignup ? 'Login' : 'Sign Up'}
        </button>
      </p>
    </div>
  );
}

const inputStyle = {
  width: '100%',
  padding: '12px',
  marginBottom: '15px',
  boxSizing: 'border-box'
};

const buttonStyle = {
  width: '100%',
  padding: '12px',
  background: '#1565c0',
  color: 'white',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer'
};

export default Auth;
