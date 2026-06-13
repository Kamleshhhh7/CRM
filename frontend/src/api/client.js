import axios from 'axios';
import { notify, extractMessage } from '../lib/notify.js';

export const api = axios.create({
  baseURL: 'https://crm-5-i2w4.onrender.com/api',
  headers: { 'Content-Type': 'application/json' },
});

const TOKEN_KEY = 'crm.token';  

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

api.interceptors.request.use((cfg) => {
  const t = tokenStore.get();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    const status = err?.response?.status;
    const url = err?.config?.url || '';
    const silent = err?.config?.silent;
    const isAuthEndpoint = url.startsWith('/auth/');

    if (status === 401) {
      if (!isAuthEndpoint) {
        tokenStore.clear();
        if (!window.location.pathname.startsWith('/login')) {
          notify('error', 'Session expired. Please sign in again.');
          window.location.href = '/login';
        }
      }
    } else if (!silent) {
      notify('error', extractMessage(err));
    }
    return Promise.reject(err);
  }
);

export const endpoints = {
  customers: '/customers',
  products: '/products',
  lowStock: '/products/low-stock',
  sales: '/sales',
  saleInvoice: (id) => `/sales/${id}/invoice`,
  purchases: '/purchases',
  ledger: '/finance/ledger',
  dashboard: '/reports/dashboard',
  salesTrend: '/reports/sales-trend',
  topProducts: '/reports/top-products',
  settings: '/settings',
  login: '/auth/login',
  register: '/auth/register',
  me: '/auth/me',
  forgotPassword: '/auth/forgot-password',
  resetPassword: '/auth/reset-password',
  customFields: '/custom-fields',
  customerPayments: (id) => `/customers/${id}/payments`,
  customerLedger:   (id) => `/customers/${id}/ledger`,
  finExpense: '/finance/expenses',
  finIncome:  '/finance/income',
  finDelete:  (id) => `/finance/ledger/${id}`,
  stockMovements: '/stock/movements',
  stockAdjust:    '/stock/adjustments',
  productImport:  '/products/import',
  tasks:          '/tasks',
  taskById:       (id) => `/tasks/${id}`,
  taskStatus:     (id) => `/tasks/${id}/status`,
  tasksOverdue:   '/tasks/overdue',
  returns:        '/returns',
  returnById:     (id) => `/returns/${id}`,
  returnsBySale:  (saleId) => `/returns/sale/${saleId}`,
  auditLogs:      '/audit-logs',
  backupDownload: '/backup',
  backupPreview:  '/backup/preview',
  backupRestore:  '/backup/restore',
  exportCsv:      (name) => `/export/${name}.csv`,
  exportXlsx:     (name) => `/export/${name}.xlsx`,
  exportPdf:      (name) => `/export/${name}.pdf`,
};
