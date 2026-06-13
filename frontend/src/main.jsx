import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ToastProvider } from './hooks/useToast.jsx';
import { AuthProvider } from './hooks/useAuth.jsx';
import { SettingsProvider } from './hooks/useSettings.jsx';
import { CustomFieldsProvider } from './hooks/useCustomFields.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SettingsProvider>
            <CustomFieldsProvider>
              <App />
            </CustomFieldsProvider>
          </SettingsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);
