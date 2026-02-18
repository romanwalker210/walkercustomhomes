import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ADMIN_ACCOUNTS, PM_ACCOUNTS } from '../config/constants';
import { fetchProjectByClientEmail } from '../services/airtable';

const AuthContext = createContext(null);

const STORAGE_KEY = 'wch_auth_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setUser(JSON.parse(saved));
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const emailLower = email.trim().toLowerCase();

    // Check admin accounts
    const admin = ADMIN_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === emailLower && a.password === password
    );
    if (admin) {
      const userData = { ...admin, email: admin.email };
      setUser(userData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
      return { success: true, role: 'admin' };
    }

    // Check PM accounts
    const pm = PM_ACCOUNTS.find(
      (a) => a.email.toLowerCase() === emailLower && a.password === password
    );
    if (pm) {
      const userData = { ...pm, email: pm.email };
      setUser(userData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
      return { success: true, role: 'pm' };
    }

    // Check client accounts via Airtable
    try {
      const project = await fetchProjectByClientEmail(email.trim());
      if (project && project.fields['Client Password'] === password) {
        const userData = {
          role: 'client',
          email: email.trim(),
          name: project.fields['Homeowner Name'] || email.trim(),
          projectId: project.id,
          projectAddress: project.fields['Address'],
        };
        setUser(userData);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userData));
        return { success: true, role: 'client' };
      }
    } catch (err) {
      console.error('Airtable client auth error:', err);
    }

    return { success: false, error: 'Invalid email or password.' };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const updateUserProfile = useCallback((updates) => {
    setUser((prev) => {
      const updated = { ...prev, ...updates };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUserProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
