import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StatusBar,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { getThemeColors } from './src/constants/theme';
import { ScreenType, SignReport, UserSession } from './src/types';
import { LoginMode, LoginScreen } from './src/screens/LoginScreen';
import { ReportFormScreen } from './src/screens/ReportFormScreen';
import { SubmittedScreen } from './src/screens/SubmittedScreen';
import { ReportsListScreen } from './src/screens/ReportsListScreen';
import { PdfViewerModal } from './src/screens/PdfViewerModal';
import { PeopleLeadersScreen } from './src/screens/PeopleLeadersScreen';
import { AdminControlScreen } from './src/screens/AdminControlScreen';
import { ApiService } from './src/services/api';

const LOGIN_MODE_KEY = '@isign_login_mode';

export default function App() {
  const systemColorScheme = useColorScheme();
  const [manualTheme, setManualTheme] = useState<'light' | 'dark' | null>(null);
  const [currentScreen, setCurrentScreen] = useState<ScreenType>('login');
  const [sessionChecked, setSessionChecked] = useState(false);
  const [activeReport, setActiveReport] = useState<SignReport | null>(null);
  const [editReport, setEditReport] = useState<SignReport | null>(null);

  // PDF Viewer Modal State
  const [pdfModalVisible, setPdfModalVisible] = useState(false);
  const [pdfReport, setPdfReport] = useState<SignReport | null>(null);
  const [officerPdfData, setOfficerPdfData] = useState<{
    reports: SignReport[];
    filters: any;
  } | null>(null);

  // Determine current active theme
  const isDark = manualTheme !== null ? manualTheme === 'dark' : systemColorScheme === 'dark';
  const theme = getThemeColors(isDark);

  const toggleTheme = () => {
    setManualTheme(prev => {
      if (prev === null) {
        return systemColorScheme === 'dark' ? 'light' : 'dark';
      }
      return prev === 'dark' ? 'light' : 'dark';
    });
  };

  // Restore persisted session on app start until user explicitly signs out
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [token, user, savedMode] = await Promise.all([
          ApiService.getStoredToken(),
          ApiService.getCurrentUser(),
          AsyncStorage.getItem(LOGIN_MODE_KEY),
        ]);
        if (!mounted) return;
        if (token && user) {
          if (savedMode === 'ac' && user.role === 'admin') {
            setCurrentScreen('adminControl');
          } else if (savedMode === 'leader' && user.role === 'leader') {
            setCurrentScreen('leader');
          } else if (savedMode === 'user' && user.role === 'officer') {
            setCurrentScreen('form');
          } else {
            await AsyncStorage.removeItem(LOGIN_MODE_KEY).catch(() => {});
            await ApiService.logout();
          }
        }
      } catch {
        // Ignore storage errors and stay on login
      } finally {
        if (mounted) setSessionChecked(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Screen Transitions
  const handleLoginSuccess = async (_user: UserSession, mode: LoginMode) => {
    setEditReport(null);
    await AsyncStorage.setItem(LOGIN_MODE_KEY, mode).catch(() => {});
    if (mode === 'ac') {
      setCurrentScreen('adminControl');
    } else if (mode === 'leader') {
      setCurrentScreen('leader');
    } else {
      setCurrentScreen('form');
    }
  };

  const handleSignOut = async () => {
    await AsyncStorage.removeItem(LOGIN_MODE_KEY).catch(() => {});
    await ApiService.logout();
    setEditReport(null);
    setActiveReport(null);
    setCurrentScreen('login');
  };

  const handleSubmitSuccess = (report: SignReport) => {
    setActiveReport(report);
    setCurrentScreen('done');
  };

  const handleEditReport = (report: SignReport) => {
    setEditReport(report);
    setCurrentScreen('form');
  };

  const handleStartNewReport = () => {
    setEditReport(null);
    setCurrentScreen('form');
  };

  const handleOpenPdf = (report: SignReport) => {
    setPdfReport(report);
    setOfficerPdfData(null);
    setPdfModalVisible(true);
  };

  const handleOpenOfficerPdf = (reports: SignReport[], filters: any) => {
    setPdfReport(null);
    setOfficerPdfData({ reports, filters });
    setPdfModalVisible(true);
  };

  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={[styles.root, { backgroundColor: theme.bg }]}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

        <View style={styles.container}>
          {!sessionChecked ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator size="large" color={theme.clay} />
            </View>
          ) : (
            <>
              {currentScreen === 'login' && (
                <LoginScreen
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  onLoginSuccess={handleLoginSuccess}
                />
              )}

              {currentScreen === 'form' && (
                <ReportFormScreen
                  theme={theme}
                  editReport={editReport}
                  onOpenReportsList={() => setCurrentScreen('list')}
                  onToggleTheme={toggleTheme}
                  onSignOut={handleSignOut}
                  onSubmitSuccess={handleSubmitSuccess}
                />
              )}

              {currentScreen === 'done' && activeReport && (
                <SubmittedScreen
                  theme={theme}
                  report={activeReport}
                  onBack={() => setCurrentScreen('form')}
                  onOpenPdf={handleOpenPdf}
                  onViewReportsList={() => setCurrentScreen('list')}
                  onStartNewReport={handleStartNewReport}
                  onToggleTheme={toggleTheme}
                  onSignOut={handleSignOut}
                />
              )}

              {currentScreen === 'list' && (
                <ReportsListScreen
                  theme={theme}
                  onBack={() => setCurrentScreen('form')}
                  onStartNewReport={handleStartNewReport}
                  onEditReport={handleEditReport}
                  onOpenPdf={handleOpenPdf}
                  onOpenOfficerPdf={handleOpenOfficerPdf}
                  onToggleTheme={toggleTheme}
                  onSignOut={handleSignOut}
                />
              )}

              {currentScreen === 'leader' && (
                <PeopleLeadersScreen
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  onSignOut={handleSignOut}
                />
              )}

              {currentScreen === 'adminControl' && (
                <AdminControlScreen
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  onSignOut={handleSignOut}
                />
              )}
            </>
          )}
        </View>

        {/* Export / Printable PDF Record Modal */}
        <PdfViewerModal
          visible={pdfModalVisible}
          theme={theme}
          report={pdfReport}
          officerData={officerPdfData}
          onClose={() => setPdfModalVisible(false)}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    width: '100%',
  },
});
