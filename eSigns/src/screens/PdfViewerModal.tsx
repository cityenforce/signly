
import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Share,
  Alert,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import qrcode from 'qrcode-generator';
import { QRCodeView } from '../components/QRCodeView';
import { SignPlate, getRuleText, getDayText, getTimeText } from '../components/SignPlate';
import { CloseIcon, PdfIcon } from '../components/Icons';
import { ThemeColors } from '../constants/theme';
import { SignReport } from '../types';
import { ApiService } from '../services/api';

interface PdfViewerModalProps {
  visible: boolean;
  theme: ThemeColors;
  report: SignReport | null;
  officerData?: {
    reports: SignReport[];
    filters: any;
  } | null;
  onClose: () => void;
}

const escHtml = (s: any) =>
  String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

export function buildQrPayload(r: SignReport): string {
  const date = (r.submitted || r.created || '').slice(0, 10);
  const lines = [
    'i-Sign Report',
    `Ref: ${r.ref}`,
    `Code: ${r.signCode || r.code || ''}`,
    date ? `Date: ${date}` : '',
    r.client ? `Client: ${r.client}` : '',
    `Location: ${r.street || ''}${r.suburb ? `, ${r.suburb}` : ''}${r.side ? ` (${r.side})` : ''}`,
    r.from || r.to ? `Between: ${r.from || '-'} and ${r.to || '-'}` : '',
    r.address ? `Address: ${r.address}` : '',
    r.gps ? `GPS: ${r.gps}` : '',
    r.officer ? `Officer: ${r.officer.name}${r.officer.no ? ` #${r.officer.no}` : ''}` : '',
    r.notes?.trim() ? `Notes: ${r.notes.trim().slice(0, 150)}` : '',
  ].filter(Boolean);

  const signLines = (r.signs || []).flatMap((s, idx) =>
    (s.conds || []).map(c => {
      const parts = [
        `${getRuleText(c)}${c.arrow ? ` ${c.arrow}` : ''}`,
        getDayText(c),
        getTimeText(c),
      ].filter(Boolean);
      return `Sign ${idx + 1}${s.type ? ` (${s.type})` : ''}: ${parts.join(' | ')}`;
    })
  );

  return [...lines, ...signLines].join('\n');
  return ApiService.getReportQrUrl(r);
}

function makeQrSvg(payload: string, size = 180): string {
  try {
    const qr = qrcode(0, 'L');
    qr.addData(payload);
    qr.make();
    const n = qr.getModuleCount();
    const cell = size / (n + 8);
    let rects = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) {
          rects += `<rect x="${((c + 4) * cell).toFixed(2)}" y="${((r + 4) * cell).toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}" fill="#000"/>`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="#fff"/>${rects}</svg>`;
  } catch {
    return '';
  }
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  visible,
  theme,
  report,
  officerData,
  onClose,
}) => {
  const [downloading, setDownloading] = useState(false);
  const [downloadedName, setDownloadedName] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<SignReport | null>(report);
  const autoDownloadedRef = useRef(false);

  useEffect(() => {
    setActiveReport(report);
    if (visible && report && !report.qrToken && report.ref) {
      ApiService.getReportByRef(report.ref).then(fetched => {
        if (fetched?.qrToken) {
          setActiveReport(prev => (prev && prev.ref === report.ref ? { ...prev, qrToken: fetched.qrToken } : prev));
        }
      });
    }
  }, [visible, report]);

  const isOfficerReport = Boolean(officerData);

  const handleSavePdf = async (silent = false) => {
    if (downloading) return;
    setDownloading(true);
    try {
      const PdfModule = NativeModules.PdfModule;
      const DownloadModule = NativeModules.DownloadModule;
      if (
        Platform.OS !== 'android' ||
        ((!DownloadModule || typeof DownloadModule.savePdfWithNotification !== 'function') &&
          (!PdfModule || typeof PdfModule.printHtml !== 'function'))
      ) {
        if (!silent) await handleShare();
        return;
      }

      let html = '';
      let jobName = 'i-Sign-Report';

      if (isOfficerReport && officerData) {
        jobName = 'i-Sign-Officer-Reports';
        const rows = officerData.reports
          .map(r => {
            const condLines = (r.signs || [])
              .flatMap(s =>
                (s.conds || []).map(
                  c =>
                    `<div>${escHtml(s.type)}: ${escHtml(getRuleText(c))} ${escHtml(c.arrow || '')} | ${escHtml(getDayText(c))} | ${escHtml(getTimeText(c))}</div>`
                )
              )
              .join('');
            return `<div style="border-bottom:1px solid #ddd;padding:10px 0;">
              <div style="font-weight:700;font-size:13px;">${escHtml(r.ref)} | ${escHtml(r.signCode || r.code)} | ${escHtml((r.submitted || r.created || '').slice(0, 10))}</div>
              <div style="font-size:12px;color:#444;">${escHtml(r.client)} - ${escHtml(r.street)}, ${escHtml(r.suburb)} (${escHtml(r.side)})</div>
              <div style="font-size:12px;margin-top:4px;">${condLines}</div>
            </div>`;
          })
          .join('');
        html = `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;padding:20px;color:#141413;">
          <div style="background:#D97757;color:#fff;padding:14px 18px;font-size:20px;font-weight:bold;">i-Sign - officer report list</div>
          <p style="font-size:12px;color:#555;">Filters: from ${escHtml(officerData.filters.fromDate || 'any')} to ${escHtml(officerData.filters.toDate || 'any')}, suburb ${escHtml(officerData.filters.suburb || 'all')}, condition ${escHtml(officerData.filters.condition || 'all')} | ${officerData.reports.length} reports</p>
          ${rows}
        </body></html>`;
      } else if (report) {
        jobName = `i-Sign-${report.signCode || report.code || report.ref}`;
        const qrSvg = makeQrSvg(buildQrPayload(report), 170);
        const signBlocks = (report.signs || [])
      } else if (activeReport || report) {
        let targetReport = activeReport || report!;
        if (!targetReport.qrToken && targetReport.ref) {
          const fetched = await ApiService.getReportByRef(targetReport.ref);
          if (fetched?.qrToken) {
            targetReport = { ...targetReport, qrToken: fetched.qrToken };
            setActiveReport(targetReport);
          }
        }
        jobName = `i-Sign-${targetReport.signCode || targetReport.code || targetReport.ref}`;
        const qrSvg = makeQrSvg(buildQrPayload(targetReport), 170);
        const signBlocks = (targetReport.signs || [])
          .map(
            (s, idx) => `<div style="margin-top:12px;">
              <div style="font-weight:700;font-size:14px;">Sign ${idx + 1}: ${escHtml(s.type)}</div>
              ${(s.conds || [])
                .map(
                  c =>
                    `<div style="font-size:13px;margin-left:12px;">• ${escHtml(getRuleText(c))} ${escHtml(c.arrow || '')} | ${escHtml(getDayText(c))} | ${escHtml(getTimeText(c))}</div>`
                )
                .join('')}
            </div>`
          )
          .join('');
        html = `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;padding:20px;color:#141413;">
          <div style="background:#D97757;color:#fff;padding:16px 20px;font-size:22px;font-weight:bold;">i-Sign - sign report</div>
          <div style="text-align:center;margin:20px 0;">
            <div style="font-size:28px;font-weight:700;">${escHtml(report.signCode || report.code)}</div>
            <div style="font-size:28px;font-weight:700;">${escHtml(targetReport.signCode || targetReport.code)}</div>
            <div style="margin:12px auto;">${qrSvg}</div>
            <div style="font-size:14px;color:#555;">Ref: ${escHtml(report.ref)}</div>
            <div style="font-size:14px;color:#555;">Ref: ${escHtml(targetReport.ref)}</div>
          </div>
          <div style="font-size:13px;line-height:1.6;border-top:1px solid #ddd;padding-top:12px;">
            <div><b>Date:</b> ${escHtml((report.created || report.submitted || '').slice(0, 10))}</div>
            <div><b>Client:</b> ${escHtml(report.client)}</div>
            <div><b>Location:</b> ${escHtml(report.street)}, ${escHtml(report.suburb)} ${report.address ? `(${escHtml(report.address)})` : ''}</div>
            ${report.gps ? `<div><b>GPS:</b> ${escHtml(report.gps)}</div>` : ''}
            <div><b>Between:</b> ${escHtml(report.from || '-')} and ${escHtml(report.to || '-')}</div>
            <div><b>Side of street:</b> ${escHtml(report.side)}</div>
            ${report.notes ? `<div><b>Notes:</b> ${escHtml(report.notes)}</div>` : ''}
            <div><b>Date:</b> ${escHtml((targetReport.created || targetReport.submitted || '').slice(0, 10))}</div>
            <div><b>Client:</b> ${escHtml(targetReport.client)}</div>
            <div><b>Location:</b> ${escHtml(targetReport.street)}, ${escHtml(targetReport.suburb)} ${targetReport.address ? `(${escHtml(targetReport.address)})` : ''}</div>
            ${targetReport.gps ? `<div><b>GPS:</b> ${escHtml(targetReport.gps)}</div>` : ''}
            <div><b>Between:</b> ${escHtml(targetReport.from || '-')} and ${escHtml(targetReport.to || '-')}</div>
            <div><b>Side of street:</b> ${escHtml(targetReport.side)}</div>
            ${targetReport.notes ? `<div><b>Notes:</b> ${escHtml(targetReport.notes)}</div>` : ''}
          </div>
          ${signBlocks}
        </body></html>`;
      }

      if (html) {
        if (DownloadModule && typeof DownloadModule.savePdfWithNotification === 'function') {
          const apiLevel = typeof Platform.Version === 'number' ? Platform.Version : Number(Platform.Version) || 0;
          if (apiLevel >= 33 && PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS) {
            await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
          }
          if (apiLevel > 0 && apiLevel < 29) {
            await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE).catch(() => {});
          }
          const saved = await DownloadModule.savePdfWithNotification(html, `${jobName}.pdf`);
          const fname = saved?.filename || `${jobName}.pdf`;
          setDownloadedName(fname);
          if (!silent) {
            Alert.alert(
              'PDF Downloaded',
              `Saved ${fname} to Downloads. Tap the notification to open it in File Manager.`
            );
          }
          return;
        }
        if (!silent && PdfModule && typeof PdfModule.printHtml === 'function') {
          await PdfModule.printHtml(html, jobName);
        }
      }
    } catch (err: any) {
      if (!silent) {
        Alert.alert('PDF Error', err?.message || 'Unable to generate PDF.');
      }
    } finally {
      setDownloading(false);
    }
  };

  useEffect(() => {
    if (visible && (report || officerData)) {
      if (!autoDownloadedRef.current) {
        autoDownloadedRef.current = true;
        setDownloadedName(null);
        handleSavePdf(true);
      }
    } else {
      autoDownloadedRef.current = false;
      setDownloadedName(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, report?.ref]);

  if (!visible) return null;

  const handleShare = async () => {
    try {
      if (isOfficerReport && officerData) {
        const textSummary = `i-Sign Officer Record\nReports: ${officerData.reports.length}\nFilters: Suburb: ${officerData.filters.suburb}, Condition: ${officerData.filters.condition}\nGenerated: ${new Date().toLocaleString()}`;
        await Share.share({
          message: textSummary,
          title: 'i-Sign Officer Record',
        });
      } else if (report) {
        const textSummary = `i-Sign Sign Report Record\nRef: ${report.ref}\nSign Code: ${report.signCode || report.code}\nLocation: ${report.street}, ${report.suburb} (${report.side} side)\nClient: ${report.client}\n${report.gps ? `GPS: ${report.gps}\n` : ''}Date: ${new Date(report.submitted || report.created || '').toLocaleString()}`;
        await Share.share({
          message: textSummary,
          title: `i-Sign Record ${report.ref}`,
        });
      }
    } catch {
      Alert.alert('Share Failed', 'Unable to share document.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.bg }]} edges={['top', 'left', 'right', 'bottom']}>
        {/* Modal Top Bar */}
        <View style={[styles.topBar, { borderBottomColor: theme.line }]}>
          <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
            <CloseIcon size={16} color={theme.ink} />
            <Text style={[styles.closeBtnText, { color: theme.ink }]}>Close</Text>
          </TouchableOpacity>
          <Text style={[styles.topTitle, { color: theme.ink }]} numberOfLines={1}>
            {isOfficerReport ? 'Officer PDF' : 'Sign Report PDF'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <TouchableOpacity onPress={() => handleSavePdf(false)} disabled={downloading} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <PdfIcon size={16} color={theme.clayDark} />
              <Text style={[styles.shareBtnText, { color: theme.clayDark }]}>
                {downloading ? 'Saving…' : 'Download PDF'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleShare} style={styles.shareBtn}>
              <Text style={[styles.shareBtnText, { color: theme.ink }]}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        {downloadedName && (
          <View style={{ backgroundColor: '#E8F5E9', paddingVertical: 8, paddingHorizontal: 14, borderBottomWidth: 1, borderBottomColor: '#C8E6C9' }}>
            <Text style={{ color: '#1B5E20', fontSize: 12, fontWeight: '600', textAlign: 'center' }}>
              Downloaded {downloadedName} — Tap notification to open in File Manager
            </Text>
          </View>
        )}

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Printable A4 Styled Document Sheet */}
          <View style={styles.sheet}>
            <View style={styles.pdfHeader}>
              <Text style={styles.pdfHeaderTitle}>
                {isOfficerReport
                  ? 'i-Sign - officer report list'
                  : 'i-Sign - sign report'}
              </Text>
            </View>

            {isOfficerReport && officerData ? (
              <View style={styles.pdfBody}>
                <Text style={styles.metaLine}>
                  <Text style={styles.bold}>Filters:</Text> from {officerData.filters.fromDate || 'any'} to{' '}
                  {officerData.filters.toDate || 'any'}, suburb {officerData.filters.suburb || 'all'}, condition{' '}
                  {officerData.filters.condition || 'all'} | {officerData.reports.length} reports
                </Text>
                <View style={styles.divider} />

                {officerData.reports.map(r => (
                  <View key={r.ref} style={styles.officerItem}>
                    <View style={styles.officerItemLeft}>
                      <Text style={styles.itemHeader}>
                        {r.ref}  |  {r.signCode || r.code}  |  {(r.created || r.submitted || '').slice(0, 10)}
                      </Text>
                      <Text style={styles.itemSub}>
                        {r.client} - {r.street}, {r.suburb} ({r.side}); between {r.from || '-'} / {r.to || '-'}
                      </Text>
                      {r.gps ? <Text style={styles.itemSub}>GPS: {r.gps}</Text> : null}
                      {(r.signs || []).flatMap(s =>
                        (s.conds || []).map((c, j) => (
                          <Text key={j} style={styles.itemCond}>
                            • {s.type}: {getRuleText(c)} {c.arrow ? `${c.arrow}` : ''} | {getDayText(c)} | {getTimeText(c)}
                          </Text>
                        ))
                      )}
                      {r.notes ? <Text style={styles.itemSub}>Notes: {r.notes}</Text> : null}
                    </View>
                    <View style={styles.officerItemQr}>
                      <QRCodeView
                        value={buildQrPayload(r)}
                        size={68}
                      />
                    </View>
                  </View>
                ))}
              </View>
            ) : report ? (
              <View style={styles.pdfBody}>
                <Text style={styles.singleCode}>{report.signCode || report.code}</Text>

                <View style={styles.singleQrBox}>
                  <QRCodeView
                    value={buildQrPayload(report)}
                    value={buildQrPayload(activeReport || report)}
                    size={160}
                  />
                </View>
                <Text style={styles.singleRef}>{report.ref}</Text>

                <View style={styles.metaSection}>
                  <Text style={styles.metaLine}>
                    <Text style={styles.bold}>Date:</Text> {(report.created || report.submitted || '').slice(0, 10)}
                    {report.updated ? ` (updated ${report.updated.slice(0, 10)})` : ''}
                  </Text>
                  <Text style={styles.metaLine}>
                    <Text style={styles.bold}>Client:</Text> {report.client}
                  </Text>
                  <Text style={styles.metaLine}>
                    <Text style={styles.bold}>Location:</Text> {report.street}, {report.suburb}{' '}
                    {report.address ? `(${report.address})` : ''}
                  </Text>
                  {report.gps ? (
                    <Text style={styles.metaLine}>
                      <Text style={styles.bold}>GPS:</Text> {report.gps}
                    </Text>
                  ) : null}
                  <Text style={styles.metaLine}>
                    <Text style={styles.bold}>Between:</Text> {report.from || '-'} and {report.to || '-'}
                  </Text>
                  <Text style={styles.metaLine}>
                    <Text style={styles.bold}>Side of street:</Text> {report.side}
                  </Text>
                  {report.notes ? (
                    <Text style={styles.metaLine}>
                      <Text style={styles.bold}>Notes:</Text> {report.notes}
                    </Text>
                  ) : null}
                  <Text style={styles.metaLine}>
                    <Text style={styles.bold}>Photos:</Text> {(report.photos || []).length} attached in app
                  </Text>
                </View>

                {(report.signs || []).map((s, idx) => (
                  <View key={idx} style={styles.signBlock}>
                    <Text style={styles.signTitle}>
                      Sign {idx + 1}: {s.type}
                    </Text>
                    {(s.conds || []).map((c, j) => (
                      <Text key={j} style={styles.signCondLine}>
                        • {getRuleText(c)} {c.arrow ? `${c.arrow}` : ''} | {getDayText(c)} | {getTimeText(c)}
                      </Text>
                    ))}
                    <View style={styles.platesRow}>
                      {(s.conds || []).map((c, j) => (
                        <View key={j} style={styles.plateItem}>
                          <SignPlate condition={c} scale={0.6} />
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  closeBtn: {
    paddingVertical: 4,
    paddingRight: 8,
  },
  closeBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  topTitle: {
    fontFamily: 'Georgia',
    fontSize: 17,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
  },
  shareBtn: {
    paddingVertical: 4,
    paddingLeft: 4,
  },
  shareBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#DCD8C9',
  },
  pdfHeader: {
    backgroundColor: '#D97757',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  pdfHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  pdfBody: {
    padding: 18,
  },
  singleCode: {
    fontSize: 24,
    fontWeight: '700',
    color: '#141413',
    textAlign: 'center',
    marginTop: 4,
  },
  singleQrBox: {
    alignItems: 'center',
    marginVertical: 14,
  },
  singleRef: {
    fontSize: 13,
    color: '#6B6A63',
    textAlign: 'center',
    marginBottom: 14,
  },
  metaSection: {
    borderTopWidth: 1,
    borderTopColor: '#E3E0D3',
    paddingTop: 12,
    marginBottom: 8,
  },
  metaLine: {
    fontSize: 13,
    color: '#141413',
    lineHeight: 20,
  },
  bold: {
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#E3E0D3',
    marginVertical: 10,
  },
  signBlock: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0EDE4',
  },
  signTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#141413',
    marginBottom: 4,
  },
  signCondLine: {
    fontSize: 12,
    color: '#333330',
    marginLeft: 8,
    lineHeight: 18,
  },
  platesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  plateItem: {
    marginRight: 4,
  },
  officerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#E3E0D3',
    paddingVertical: 10,
    gap: 10,
  },
  officerItemLeft: {
    flex: 1,
  },
  officerItemQr: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#141413',
  },
  itemSub: {
    fontSize: 11,
    color: '#6B6A63',
    marginTop: 2,
  },
  itemCond: {
    fontSize: 11,
    color: '#141413',
    marginTop: 2,
  },
});