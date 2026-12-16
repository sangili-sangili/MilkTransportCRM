import React from 'react';
import { AuthProvider, PermissionProvider, ThemeProvider, ToastProvider } from './context';
import { Toaster } from './components/ui';
import { AppRouter } from './routes/AppRouter';

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <PermissionProvider>
            <AppRouter />
            <Toaster />
          </PermissionProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
