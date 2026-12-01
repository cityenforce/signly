import AsyncStorage from '@react-native-async-storage/async-storage';
import { SignReport } from '../types';

const STORAGE_KEY = '@signly_reports';

export const StorageService = {
  async getLocalReports(): Promise<SignReport[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.warn('Storage read failed:', e);
    }
    return [];
  },

  async saveLocalReports(reports: SignReport[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    } catch (e) {
      console.warn('Storage write failed:', e);
    }
  },

  async upsertLocalReport(report: SignReport): Promise<void> {
    const list = await this.getLocalReports();
    const idx = list.findIndex(r => r.ref === report.ref);
    if (idx >= 0) {
      list[idx] = report;
    } else {
      list.unshift(report);
    }
    await this.saveLocalReports(list);
  },

  async removeLocalReport(ref: string): Promise<void> {
    const list = await this.getLocalReports();
    const filtered = list.filter(r => r.ref !== ref);
    await this.saveLocalReports(filtered);
  },
};

