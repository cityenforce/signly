import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
} from 'react-native';
import { Logo } from '../components/Logo';
import { ThemeIcon, CloseIcon } from '../components/Icons';
import { ThemeIcon, CloseIcon, EyeIcon, EyeOffIcon } from '../components/Icons';
import { ThemeColors } from '../constants/theme';
import { ApiService } from '../services/api';
import { UserSession } from '../types';

export type LoginMode = 'user' | 'leader' | 'ac';

interface LoginScreenProps {
  theme: ThemeColors;
  onToggleTheme: () => void;
  onLoginSuccess: (user: UserSession, mode: LoginMode) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  theme,
  onToggleTheme,
  onLoginSuccess,
}) => {
  const [mode, setMode] = useState<LoginMode>('user');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);

  // Forgot Password modal state
  const [forgotVisible, setForgotVisible] = useState(false);
  const [forgotStep, setForgotStep] = useState<'request' | 'reset'>('request');
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetInfo, setResetInfo] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  useEffect(() => {
    ApiService.checkHealth().then(setBackendOnline);
  }, []);

  const handleSignIn = async () => {
    if (!username.trim() || !password) {
      Alert.alert('Required', 'Please enter username and password.');
      return;
    }

    setLoading(true);
    const result = await ApiService.login(username.trim(), password);
    setLoading(false);

    if (!result.success || !result.user) {
      Alert.alert('Authentication Failed', result.message || 'Incorrect username or password');
      return;
    }

    const user = result.user;

    if (mode === 'ac' && user.role !== 'admin') {
      await ApiService.logout();
      Alert.alert('Access Denied', 'Administrator privileges are required for Admin Control.');
      return;
    }

    if (mode === 'leader' && user.role !== 'leader' && user.role !== 'admin') {
      await ApiService.logout();
      Alert.alert('Access Denied', 'People Leader privileges are required for People Leaders.');
      return;
    }

    onLoginSuccess(user, mode);
  };

  const handleForgotPassword = () => {
    setResetIdentifier(username.trim());
    setResetCode('');
    setNewPassword('');
    setConfirmNewPassword('');
    setResetInfo('');
    setForgotStep('request');
    setForgotVisible(true);
  };

  const handleRequestResetCode = async () => {
    if (!resetIdentifier.trim()) {
      Alert.alert('Required', 'Please enter your username or email.');
      return;
    }
    setResetBusy(true);
    try {
      const res = await ApiService.forgotPassword(resetIdentifier.trim());
      setResetInfo(res.message);
      if (res.devResetCode) {
        setResetCode(res.devResetCode);
      }
      setForgotStep('reset');
    } catch (err: any) {
      Alert.alert('Request Failed', err?.message || 'Could not send reset code.');
    } finally {
      setResetBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!resetCode.trim()) {
      Alert.alert('Required', 'Enter the 6-digit reset code.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Invalid Password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    setResetBusy(true);
    try {
      const res = await ApiService.resetPassword(
        resetIdentifier.trim(),
        resetCode.trim(),
        newPassword
      );
      setForgotVisible(false);
      setPassword('');
      Alert.alert('Success', res.message);
    } catch (err: any) {
      Alert.alert('Reset Failed', err?.message || 'Invalid or expired reset code.');
    } finally {
      setResetBusy(false);
    }
  };

  const buttonLabel =
    mode === 'ac'
      ? 'Sign in as Admin Control'
      : mode === 'leader'
      ? 'Sign in as people leader'
      : 'Sign in as user';

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: theme.bg }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Top-right Theme Toggle */}
        <TouchableOpacity
          onPress={onToggleTheme}
          style={[styles.themeBtn, { backgroundColor: theme.card, borderColor: theme.line }]}
          accessibilityLabel="Theme"
        >
          <Text style={[styles.themeBtnText, { color: theme.ink }]}>◐</Text>
          <ThemeIcon size={20} color={theme.ink} />
        </TouchableOpacity>

        <View style={styles.center}>
          <Logo size={124} />
          <Text style={[styles.brand, { color: theme.ink }]}>
            i-<Text style={[styles.brandAccent, { color: theme.clay }]}>Sign</Text>
          </Text>
          <Text style={[styles.sub, { color: theme.mute }]}>
            Parking &amp; Road Sign Data Report
          </Text>

          {backendOnline !== null && (
            <View style={styles.statusBadge}>
              <View
                style={[
                  styles.statusDot,
                  backendOnline
                    ? styles.statusDotOnline
                    : { backgroundColor: theme.mute },
                ]}
              />
              <Text style={[styles.statusText, { color: theme.mute }]}>
                {backendOnline ? 'Backend API connected' : 'Server unreachable'}
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.line }]}>
          {/* Segmented Toggle: User | People Leaders */}
          <View style={styles.seg}>
            <TouchableOpacity
              style={[
                styles.segBtn,
                {
                  borderColor: mode === 'user' ? theme.clay : theme.line,
                  backgroundColor: mode === 'user' ? theme.clay : 'transparent',
                },
              ]}
              onPress={() => setMode('user')}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.segText,
                  { color: mode === 'user' ? theme.on : theme.ink },
                ]}
              >
                User
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.segBtn,
                {
                  borderColor: mode === 'leader' ? theme.clay : theme.line,
                  backgroundColor: mode === 'leader' ? theme.clay : 'transparent',
                },
              ]}
              onPress={() => setMode('leader')}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.segText,
                  { color: mode === 'leader' ? theme.on : theme.ink },
                ]}
              >
                People Leaders
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.label, { color: theme.mute }]}>Username</Text>
          <Text style={[styles.label, { color: theme.mute }]}>Email</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.in,
                color: theme.ink,
                borderColor: theme.line,
              },
            ]}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Enter username"
            placeholder="Enter email"
            placeholderTextColor={theme.mute}
            value={username}
            onChangeText={setUsername}
          />

          <Text style={[styles.label, { color: theme.mute }]}>Password</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.in,
                color: theme.ink,
                borderColor: theme.line,
              },
            ]}
            secureTextEntry
            placeholder="Enter password"
            placeholderTextColor={theme.mute}
            value={password}
            onChangeText={setPassword}
          />
          <View style={styles.pwWrap}>
            <TextInput
              style={[
                styles.input,
                styles.pwInput,
                {
                  backgroundColor: theme.in,
                  color: theme.ink,
                  borderColor: theme.line,
                },
              ]}
              secureTextEntry={!showPassword}
              placeholder="Enter password"
              placeholderTextColor={theme.mute}
              value={password}
              onChangeText={setPassword}
            />
            <TouchableOpacity
              style={styles.pwEye}
              onPress={() => setShowPassword((v) => !v)}
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOffIcon size={18} color={theme.mute} />
              ) : (
                <EyeIcon size={18} color={theme.mute} />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.btn, { backgroundColor: theme.clay }]}
            activeOpacity={0.85}
            onPress={handleSignIn}
            disabled={loading}
          >
            <Text style={[styles.btnText, { color: theme.on }]}>
              {loading ? 'Signing in…' : buttonLabel}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleForgotPassword} style={styles.linkContainer}>
            <Text style={[styles.link, { color: theme.clayDark }]}>Forgot password?</Text>
          </TouchableOpacity>
        </View>

        {/* Bottom Admin Control button */}
        <TouchableOpacity
          style={[
            styles.acBtn,
            {
              borderColor: mode === 'ac' ? theme.clay : theme.line,
              backgroundColor: mode === 'ac' ? theme.clay : 'transparent',
            },
          ]}
          onPress={() => setMode(mode === 'ac' ? 'user' : 'ac')}
          activeOpacity={0.85}
        >
          <Text
            style={[
              styles.acBtnText,
              { color: mode === 'ac' ? theme.on : theme.ink },
            ]}
          >
            Admin Control
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Forgot / Reset Password Modal */}
      <Modal
        visible={forgotVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setForgotVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.line }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.ink }]}>
                {forgotStep === 'request' ? 'Reset password' : 'Enter reset code'}
              </Text>
              <TouchableOpacity onPress={() => setForgotVisible(false)}>
                <Text style={{ color: theme.mute, fontSize: 18 }}>✕</Text>
                <CloseIcon size={20} color={theme.mute} />
              </TouchableOpacity>
            </View>

            {forgotStep === 'request' ? (
              <>
                <Text style={[styles.sub, { color: theme.mute, textAlign: 'left', marginBottom: 8 }]}>
                  Enter your username or email address to receive a 6-digit reset code.
                </Text>
                <Text style={[styles.label, { color: theme.mute }]}>Username or Email</Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: theme.in, color: theme.ink, borderColor: theme.line },
                  ]}
                  autoCapitalize="none"
                  value={resetIdentifier}
                  onChangeText={setResetIdentifier}
                  placeholder="Enter username or email"
                  placeholderTextColor={theme.mute}
                />
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: theme.clay }]}
                  onPress={handleRequestResetCode}
                  disabled={resetBusy}
                >
                  <Text style={[styles.btnText, { color: theme.on }]}>
                    {resetBusy ? 'Sending…' : 'Send reset code'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                {!!resetInfo && (
                  <Text style={{ color: theme.clayDark, fontSize: 13, marginBottom: 8 }}>
                    {resetInfo}
                  </Text>
                )}
                <Text style={[styles.label, { color: theme.mute }]}>6-digit Reset Code</Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: theme.in, color: theme.ink, borderColor: theme.line },
                  ]}
                  keyboardType="numeric"
                  maxLength={6}
                  value={resetCode}
                  onChangeText={setResetCode}
                  placeholder="e.g. 123456"
                  placeholderTextColor={theme.mute}
                />
                <Text style={[styles.label, { color: theme.mute }]}>New Password (6+ characters)</Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: theme.in, color: theme.ink, borderColor: theme.line },
                  ]}
                  secureTextEntry
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="New password"
                  placeholderTextColor={theme.mute}
                />
                <View style={styles.pwWrap}>
                  <TextInput
                    style={[
                      styles.input,
                      styles.pwInput,
                      { backgroundColor: theme.in, color: theme.ink, borderColor: theme.line },
                    ]}
                    secureTextEntry={!showNewPassword}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    placeholder="New password"
                    placeholderTextColor={theme.mute}
                  />
                  <TouchableOpacity
                    style={styles.pwEye}
                    onPress={() => setShowNewPassword((v) => !v)}
                    accessibilityLabel={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? (
                      <EyeOffIcon size={18} color={theme.mute} />
                    ) : (
                      <EyeIcon size={18} color={theme.mute} />
                    )}
                  </TouchableOpacity>
                </View>
                <Text style={[styles.label, { color: theme.mute }]}>Confirm New Password</Text>
                <TextInput
                  style={[
                    styles.input,
                    { backgroundColor: theme.in, color: theme.ink, borderColor: theme.line },
                  ]}
                  secureTextEntry
                  value={confirmNewPassword}
                  onChangeText={setConfirmNewPassword}
                  placeholder="Confirm password"
                  placeholderTextColor={theme.mute}
                />
                <View style={styles.pwWrap}>
                  <TextInput
                    style={[
                      styles.input,
                      styles.pwInput,
                      { backgroundColor: theme.in, color: theme.ink, borderColor: theme.line },
                    ]}
                    secureTextEntry={!showConfirmNewPassword}
                    value={confirmNewPassword}
                    onChangeText={setConfirmNewPassword}
                    placeholder="Confirm password"
                    placeholderTextColor={theme.mute}
                  />
                  <TouchableOpacity
                    style={styles.pwEye}
                    onPress={() => setShowConfirmNewPassword((v) => !v)}
                    accessibilityLabel={showConfirmNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmNewPassword ? (
                      <EyeOffIcon size={18} color={theme.mute} />
                    ) : (
                      <EyeIcon size={18} color={theme.mute} />
                    )}
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: theme.clay }]}
                  onPress={handleConfirmReset}
                  disabled={resetBusy}
                >
                  <Text style={[styles.btnText, { color: theme.on }]}>
                    {resetBusy ? 'Resetting…' : 'Reset password'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 28,
    maxWidth: 430,
    alignSelf: 'center',
    width: '100%',
  },
  themeBtn: {
    position: 'absolute',
    right: 16,
    top: 12,
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  themeBtnText: {
    fontSize: 18,
  },
  center: {
    alignItems: 'center',
    marginBottom: 14,
    paddingTop: 32,
  },
  brand: {
    fontFamily: 'Georgia',
    fontSize: 48,
    marginTop: 16,
    letterSpacing: -0.5,
    fontWeight: '400',
  },
  brandAccent: {
    fontWeight: '400',
  },
  sub: {
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusDotOnline: {
    backgroundColor: '#00843D',
  },
  statusText: {
    fontSize: 12,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    width: '100%',
    marginVertical: 10,
  },
  seg: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  segBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segText: {
    fontSize: 15,
    fontWeight: '600',
  },
  label: {
    fontSize: 13,
    marginTop: 12,
    marginBottom: 4,
  },
  pwWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  pwInput: {
    paddingRight: 44,
  },
  pwEye: {
    position: 'absolute',
    right: 6,
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    width: '100%',
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 16,
  },
  btn: {
    width: '100%',
    minHeight: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  btnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  linkContainer: {
    alignItems: 'center',
    marginTop: 10,
    minHeight: 36,
    justifyContent: 'center',
  },
  link: {
    fontSize: 14,
  },
  acBtn: {
    width: '100%',
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  acBtnText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontFamily: 'Georgia',
    fontSize: 20,
    fontWeight: '700',
  },
});
