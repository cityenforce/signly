import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Api, setAuthToken } from '../services/api';
import { User } from '../types';

interface LoginPageProps {
  onLoginSuccess: (user: User) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  isDark,
  onToggleTheme
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isFirstSetup, setIsFirstSetup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Forgot password state
  const [forgotView, setForgotView] = useState<'none' | 'request' | 'verify' | 'reset'>('none');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (isFirstSetup) {
        if (password.length < 8) {
          throw new Error('Password must be at least 8 characters');
        }
        if (password !== confirmPassword) {
          throw new Error('Passwords do not match');
        }
        const res = await Api.setupAdmin({ username, password });
        setAuthToken(res.token);
        onLoginSuccess(res.user);
        return;
      }

      if (!username.trim() || !password) {
        throw new Error('Please enter email and password');
      }

      if (!username.trim().includes('@')) {
        throw new Error('Please sign in using your People Leader email address');
      }

      const res = await Api.login(username.trim(), password);

      if (res.user.role !== 'leader') {
        throw new Error('Access denied. Only People Leader accounts can sign in to this portal.');
      }

      setAuthToken(res.token);
      onLoginSuccess(res.user);
    } catch (err: any) {
      if (err.message && err.message.includes('not found')) {
        setIsFirstSetup(true);
      }
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!resetIdentifier.trim()) {
      setError('Please enter your email.');
      return;
    }
    setLoading(true);
    try {
      const res = await Api.forgotPassword(resetIdentifier.trim());
      setSuccessMsg(res.message);
      setResetCode('');
      setForgotView('verify');
    } catch (err: any) {
      setError(err.message || 'Could not send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!resetCode.trim()) {
      setError('Please enter the 6-digit OTP code from your email.');
      return;
    }
    setLoading(true);
    try {
      const res = await Api.verifyResetCode(resetIdentifier.trim(), resetCode.trim());
      setSuccessMsg(res.message);
      setForgotView('reset');
    } catch (err: any) {
      setError(err.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!resetCode.trim()) {
      setError('Please enter the 6-digit reset code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await Api.resetPassword(resetIdentifier.trim(), resetCode.trim(), newPassword);
      setSuccessMsg(res.message);
      setForgotView('none');
      setPassword('');
    } catch (err: any) {
      setError(err.message || 'Invalid or expired reset code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        backgroundColor: 'var(--bg)',
        position: 'relative'
      }}
    >
      <button
        onClick={onToggleTheme}
        aria-label="Toggle theme"
        style={{
          position: 'absolute',
          top: '24px',
          right: '24px',
          background: 'none',
          border: '1px solid var(--line)',
          borderRadius: 'var(--radius-sm)',
          width: '36px',
          height: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--ink)'
        }}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        ◐
      </button>

      <div style={{ textAlign: 'center', marginBottom: '28px' }}>
        <svg width="84" height="84" viewBox="0 0 1254 1254" aria-label="i-Sign" style={{ borderRadius: '16px', marginBottom: '12px' }}>
          <rect width="1254" height="1254" rx="236" fill="#DE6D4A" />
          <g fill="#F9F8F2">
            <ellipse cx="626" cy="506.5" rx="346" ry="337.5" />
            <path d="M577 820H676V1035C676 1062 654 1084 626.5 1084S577 1062 577 1035Z" />
          </g>
          <path fill="#CF5D39" d="M630 284C735 284 802 332 816 365C819 372 820 378 820 385C820 409 800 428 775 428C759 428 746 421 737 410C716 383 680 365 630 365C572 365 529 388 529 420C529 447 555 457 600 464L694 480C783 496 834 529 834 598C834 677 747 739 632 739C537 739 466 700 438 650C432 640 429 632 429 623C429 599 449 579 473 579C492 579 508 589 516 605C533 638 576 660 632 660C692 660 736 635 736 605C736 580 713 570 668 563L575 547C486 531 432 494 432 426C432 346 516 284 630 284Z" />
        </svg>

        <h1 style={{ fontSize: '40px', marginBottom: '4px', fontWeight: 400 }}>
          i-<span style={{ color: 'var(--clay)' }}>Sign</span>
        </h1>
        <p style={{ color: 'var(--mute)', fontSize: '15px' }}>
          Parking &amp; Road Sign Data – People Leaders
        </p>
      </div>

      <div className="card" style={{ width: '100%', maxWidth: '390px', padding: '28px' }}>
        {isFirstSetup && forgotView === 'none' && (
          <div
            style={{
              backgroundColor: 'var(--clay-light)',
              color: 'var(--clay)',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '12px',
              marginBottom: '16px'
            }}
          >
            First-time setup: Create the primary administrator account for i-Sign.
          </div>
        )}

        {error && (
          <div
            style={{
              backgroundColor: 'var(--red-bg)',
              color: 'var(--red)',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
              marginBottom: '16px'
            }}
          >
            {error}
          </div>
        )}

        {successMsg && (
          <div
            style={{
              backgroundColor: 'var(--green-bg)',
              color: 'var(--green)',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '13px',
              marginBottom: '16px'
            }}
          >
            {successMsg}
          </div>
        )}

        {forgotView === 'request' && (
          <form onSubmit={handleRequestReset} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '18px' }}>Forgot password</h3>
            <p style={{ fontSize: '13px', color: 'var(--mute)' }}>
              Enter your username or email to receive a 6-digit reset code.
            </p>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500 }}>
                Username or Email
              </label>
              <input
                type="text"
                value={resetIdentifier}
                onChange={(e) => setResetIdentifier(e.target.value)}
                placeholder="Enter username or email"
                autoCapitalize="none"
                required
                style={{ width: '100%' }}
              />
            </div>
            <button type="submit" className="btn" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Sending...' : 'Send reset code'}
            </button>
            <button
              type="button"
              onClick={() => {
                setForgotView('none');
                setError(null);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--clay)',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Back to Sign in
            </button>
          </form>
        )}

        {forgotView === 'verify' && (
          <form onSubmit={handleVerifyReset} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '18px' }}>Verify OTP</h3>
            <p style={{ fontSize: '13px', color: 'var(--mute)' }}>
              Enter the 6-digit OTP sent to <b>{resetIdentifier}</b>.
            </p>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500 }}>
                6-digit OTP Code
              </label>
              <input
                type="text"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                placeholder="Paste 6-digit OTP"
                maxLength={6}
                required
                style={{ width: '100%' }}
              />
            </div>
            <button type="submit" className="btn" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
            <button
              type="button"
              onClick={handleRequestReset}
              disabled={loading}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--clay)',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Resend OTP code
            </button>
          </form>
        )}

        {forgotView === 'reset' && (
          <form onSubmit={handleConfirmReset} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <h3 style={{ fontSize: '18px' }}>Set new password</h3>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500 }}>
                New Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  required
                  style={{ width: '100%', paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--mute)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '4px'
                  }}
                >
                  {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500 }}>
                Confirm New Password
              </label>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Confirm password"
                required
                style={{ width: '100%' }}
              />
              <div style={{ position: 'relative' }}>
                <input
                  type={showConfirmNewPassword ? 'text' : 'password'}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm password"
                  required
                  style={{ width: '100%', paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmNewPassword((v) => !v)}
                  aria-label={showConfirmNewPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--mute)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '4px'
                  }}
                >
                  {showConfirmNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Resetting...' : 'Reset password'}
            </button>
            <button
              type="button"
              onClick={() => {
                setForgotView('none');
                setError(null);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--clay)',
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Back to Sign in
            </button>
          </form>
        )}

        {forgotView === 'none' && (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500 }}>
                Email
              </label>
              <input
                type="email"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter people leader email"
                autoCapitalize="none"
                autoComplete="email"
                required
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500 }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                  style={{ width: '100%', paddingRight: '40px' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--mute)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '4px'
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {isFirstSetup && (
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 500 }}>
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  required
                  style={{ width: '100%' }}
                />
              </div>
            )}

            <button type="submit" className="btn" disabled={loading} style={{ width: '100%', marginTop: '6px' }}>
              {loading ? 'Signing in...' : isFirstSetup ? 'Create Account & Sign In' : 'Sign in as People Leader'}
            </button>

            <button
              type="button"
              onClick={() => {
                setResetIdentifier(username.trim());
                setError(null);
                setSuccessMsg(null);
                setForgotView('request');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--clay)',
                fontSize: '13px',
                cursor: 'pointer',
                marginTop: '2px'
              }}
            >
              Forgot password?
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
