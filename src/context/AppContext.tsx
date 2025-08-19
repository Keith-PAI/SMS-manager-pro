import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, User, AppError, DatabaseStatus } from '../types';
import { DatabaseService, DatabaseError, DatabaseErrorType } from '../services/DatabaseService';

interface AppState {
  user: User | null;
  settings: AppSettings;
  isLoading: boolean;
  isOnline: boolean;
  lastSyncTime?: Date;
  errors: AppError[];
  databaseStatus: DatabaseStatus;
  isRecovering: boolean;
}

type AppAction = 
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ONLINE'; payload: boolean }
  | { type: 'SET_LAST_SYNC'; payload: Date }
  | { type: 'INITIALIZE'; payload: { user: User | null; settings: AppSettings } }
  | { type: 'ADD_ERROR'; payload: AppError }
  | { type: 'DISMISS_ERROR'; payload: string }
  | { type: 'CLEAR_ERRORS' }
  | { type: 'UPDATE_DATABASE_STATUS'; payload: DatabaseStatus }
  | { type: 'SET_RECOVERING'; payload: boolean };

const initialSettings: AppSettings = {
  organizationName: '',
  certificateNumber: '',
  aircraftTypes: [],
  darkMode: false,
  notifications: true,
  syncEnabled: true,
  autoBackup: true,
};

const initialState: AppState = {
  user: null,
  settings: initialSettings,
  isLoading: true,
  isOnline: true,
  errors: [],
  databaseStatus: {
    isConnected: false,
    isHealthy: false,
    backupAvailable: false,
    issues: []
  },
  isRecovering: false,
};

const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload };
    case 'UPDATE_SETTINGS':
      return { 
        ...state, 
        settings: { ...state.settings, ...action.payload } 
      };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ONLINE':
      return { ...state, isOnline: action.payload };
    case 'SET_LAST_SYNC':
      return { ...state, lastSyncTime: action.payload };
    case 'INITIALIZE':
      return {
        ...state,
        user: action.payload.user,
        settings: action.payload.settings,
        isLoading: false,
      };
    case 'ADD_ERROR':
      return {
        ...state,
        errors: [...state.errors.filter(e => e.id !== action.payload.id), action.payload]
      };
    case 'DISMISS_ERROR':
      return {
        ...state,
        errors: state.errors.map(error => 
          error.id === action.payload ? { ...error, dismissed: true } : error
        )
      };
    case 'CLEAR_ERRORS':
      return { ...state, errors: [] };
    case 'UPDATE_DATABASE_STATUS':
      return { ...state, databaseStatus: action.payload };
    case 'SET_RECOVERING':
      return { ...state, isRecovering: action.payload };
    default:
      return state;
  }
};

interface AppContextValue {
  state: AppState;
  setUser: (user: User | null) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  setLoading: (loading: boolean) => void;
  setOnline: (online: boolean) => void;
  setLastSync: (date: Date) => void;
  addError: (error: Omit<AppError, 'id' | 'timestamp' | 'dismissed'>) => void;
  dismissError: (errorId: string) => void;
  clearErrors: () => void;
  handleDatabaseError: (error: DatabaseError) => void;
  updateDatabaseStatus: (status: DatabaseStatus) => void;
  retryDatabaseOperation: (operation: string) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      const [userString, settingsString] = await Promise.all([
        AsyncStorage.getItem('user'),
        AsyncStorage.getItem('settings'),
      ]);

      const user = userString ? JSON.parse(userString) : null;
      const settings = settingsString ? 
        { ...initialSettings, ...JSON.parse(settingsString) } : 
        initialSettings;

      dispatch({ type: 'INITIALIZE', payload: { user, settings } });
    } catch (error) {
      console.error('Failed to initialize app:', error);
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const setUser = async (user: User | null) => {
    try {
      if (user) {
        await AsyncStorage.setItem('user', JSON.stringify(user));
      } else {
        await AsyncStorage.removeItem('user');
      }
      dispatch({ type: 'SET_USER', payload: user });
    } catch (error) {
      console.error('Failed to save user:', error);
    }
  };

  const updateSettings = async (newSettings: Partial<AppSettings>) => {
    try {
      const updatedSettings = { ...state.settings, ...newSettings };
      await AsyncStorage.setItem('settings', JSON.stringify(updatedSettings));
      dispatch({ type: 'UPDATE_SETTINGS', payload: newSettings });
    } catch (error) {
      console.error('Failed to save settings:', error);
    }
  };

  const setLoading = (loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  };

  const setOnline = (online: boolean) => {
    dispatch({ type: 'SET_ONLINE', payload: online });
  };

  const setLastSync = (date: Date) => {
    dispatch({ type: 'SET_LAST_SYNC', payload: date });
  };

  const addError = (error: Omit<AppError, 'id' | 'timestamp' | 'dismissed'>) => {
    const fullError: AppError = {
      ...error,
      id: `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      dismissed: false,
    };
    dispatch({ type: 'ADD_ERROR', payload: fullError });
  };

  const dismissError = (errorId: string) => {
    dispatch({ type: 'DISMISS_ERROR', payload: errorId });
  };

  const clearErrors = () => {
    dispatch({ type: 'CLEAR_ERRORS' });
  };

  const handleDatabaseError = (error: DatabaseError) => {
    let errorType: AppError['type'];
    
    switch (error.type) {
      case DatabaseErrorType.CONNECTION:
        errorType = 'database';
        break;
      case DatabaseErrorType.PERMISSION:
        errorType = 'permission';
        break;
      case DatabaseErrorType.DISK_FULL:
        errorType = 'storage';
        break;
      default:
        errorType = 'database';
    }

    addError({
      type: errorType,
      title: 'Database Error',
      message: error.userMessage,
      isRecoverable: error.isRecoverable,
      suggestedAction: error.suggestedAction,
      retryAction: error.isRecoverable ? 'retry_database_init' : undefined,
    });
  };

  const updateDatabaseStatus = (status: DatabaseStatus) => {
    dispatch({ type: 'UPDATE_DATABASE_STATUS', payload: status });
  };

  const retryDatabaseOperation = async (operation: string): Promise<boolean> => {
    dispatch({ type: 'SET_RECOVERING', payload: true });
    
    try {
      switch (operation) {
        case 'retry_database_init':
          await DatabaseService.initializeDatabase();
          const health = await DatabaseService.performHealthCheck();
          updateDatabaseStatus({
            isConnected: true,
            isHealthy: health.isHealthy,
            lastHealthCheck: health.lastChecked,
            backupAvailable: true, // We'll check this properly later
            issues: health.issues,
          });
          return true;
        
        case 'restore_backup':
          await DatabaseService.restoreFromBackup();
          await DatabaseService.initializeDatabase();
          return true;
        
        case 'create_backup':
          await DatabaseService.createBackup();
          return true;
        
        default:
          console.warn(`Unknown retry operation: ${operation}`);
          return false;
      }
    } catch (error) {
      console.error(`Retry operation ${operation} failed:`, error);
      if (error instanceof DatabaseError) {
        handleDatabaseError(error);
      }
      return false;
    } finally {
      dispatch({ type: 'SET_RECOVERING', payload: false });
    }
  };

  const value: AppContextValue = {
    state,
    setUser,
    updateSettings,
    setLoading,
    setOnline,
    setLastSync,
    addError,
    dismissError,
    clearErrors,
    handleDatabaseError,
    updateDatabaseStatus,
    retryDatabaseOperation,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};