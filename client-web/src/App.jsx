import React from 'react';
import { AuthProvider, PermissionProvider, ThemeProvider } from './context';
import { AppRouter } from './routes/AppRouter';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PermissionProvider>
          <AppRouter />
        </PermissionProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
