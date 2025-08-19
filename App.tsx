import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider, Portal, Snackbar } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { View, Alert, StyleSheet } from 'react-native';
import { ActivityIndicator, Text, Button } from 'react-native-paper';

import { AppNavigator } from './src/navigation/AppNavigator';
import { DatabaseService, DatabaseError, DatabaseErrorType } from './src/services/DatabaseService';
import { NotificationService } from './src/services/NotificationService';
import { theme } from './src/theme/theme';
import { AppProvider, useApp } from './src/context/AppContext';

// Error display component using AppContext
const ErrorNotifications: React.FC = () => {
  const { state, dismissError, retryDatabaseOperation } = useApp();

  const handleRetry = async (errorId: string, retryAction?: string) => {
    if (retryAction) {
      const success = await retryDatabaseOperation(retryAction);
      if (success) {
        dismissError(errorId);
      }
    }
  };

  return (
    <Portal>
      {state.errors
        .filter(error => !error.dismissed)
        .map(error => (
          <Snackbar
            key={error.id}
            visible={!error.dismissed}
            onDismiss={() => dismissError(error.id)}
            duration={error.isRecoverable ? 10000 : 5000}
            style={[
              styles.errorSnackbar,
              { backgroundColor: error.type === 'database' ? theme.colors.error : theme.colors.surface }
            ]}
            action={
              error.retryAction
                ? {
                    label: state.isRecovering ? 'Retrying...' : 'Retry',
                    onPress: () => handleRetry(error.id, error.retryAction),
                    disabled: state.isRecovering,
                  }
                : undefined
            }
          >
            <View>
              <Text style={[styles.errorTitle, { color: theme.colors.onError }]}>
                {error.title}
              </Text>
              <Text style={[styles.errorMessage, { color: theme.colors.onError }]}>
                {error.message}
              </Text>
              {error.suggestedAction && (
                <Text style={[styles.errorSuggestion, { color: theme.colors.onError }]}>
                  💡 {error.suggestedAction}
                </Text>
              )}
            </View>
          </Snackbar>
        ))
      }
    </Portal>
  );
};

interface AppState {
  isInitializing: boolean;
  isReady: boolean;
  error: DatabaseError | null;
  retryCount: number;
}

// Component that handles initialization within AppContext
const AppInitializer: React.FC = () => {
  const { handleDatabaseError, updateDatabaseStatus } = useApp();
  const [appState, setAppState] = useState<AppState>({
    isInitializing: true,
    isReady: false,
    error: null,
    retryCount: 0
  });

  const initializeServices = async (): Promise<void> => {
    try {
      setAppState(prev => ({ ...prev, isInitializing: true, error: null }));
      
      console.log('Starting SMS Manager Pro initialization...');
      
      // Initialize database with comprehensive error handling
      await DatabaseService.initializeDatabase();
      console.log('Database initialization completed');
      
      // Verify database is ready
      if (!DatabaseService.isReady()) {
        throw new DatabaseError(
          DatabaseErrorType.CONNECTION,
          'Database not ready after initialization',
          'Database setup incomplete. Please restart the app.',
          true
        );
      }
      
      // Check database health and update status
      const health = await DatabaseService.performHealthCheck();
      updateDatabaseStatus({
        isConnected: true,
        isHealthy: health.isHealthy,
        lastHealthCheck: health.lastChecked,
        backupAvailable: true, // We'll implement backup checking later
        issues: health.issues,
      });
      
      // Initialize notifications
      await NotificationService.initializeNotifications();
      console.log('Notification service initialization completed');
      
      setAppState({
        isInitializing: false,
        isReady: true,
        error: null,
        retryCount: 0
      });
      
      console.log('SMS Manager Pro successfully initialized');
      
    } catch (error) {
      console.error('App initialization failed:', error);
      
      let dbError: DatabaseError;
      if (error instanceof DatabaseError) {
        dbError = error;
        // Use AppContext error handling
        handleDatabaseError(dbError);
      } else {
        dbError = new DatabaseError(
          DatabaseErrorType.UNKNOWN,
          `Initialization failed: ${error}`,
          'Failed to start the app. Please try again.',
          true,
          error as Error
        );
        handleDatabaseError(dbError);
      }
      
      setAppState(prev => ({
        isInitializing: false,
        isReady: false,
        error: dbError,
        retryCount: prev.retryCount + 1
      }));
    }
  };

  const handleRetry = async (): Promise<void> => {
    if (appState.retryCount >= 3) {
      Alert.alert(
        'Initialization Failed',
        'Unable to start the app after multiple attempts. Please restart the application.',
        [{ text: 'OK' }]
      );
      return;
    }
    
    await initializeServices();
  };

  const handleForceRestart = (): void => {
    Alert.alert(
      'Restart Required',
      'The app needs to be restarted to fix this issue.',
      [
        { text: 'OK', onPress: () => console.log('User acknowledged restart requirement') }
      ]
    );
  };

  useEffect(() => {
    initializeServices();
    
    // Cleanup database connection on unmount
    return () => {
      DatabaseService.closeConnection().catch(error => {
        console.warn('Error closing database connection:', error);
      });
    };
  }, []);

  // Loading state
  if (appState.isInitializing) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center',
        backgroundColor: theme.colors.background,
        padding: 20
      }}>
        <ActivityIndicator 
          size="large" 
          color={theme.colors.primary} 
          style={{ marginBottom: 16 }}
        />
        <Text 
          variant="headlineSmall" 
          style={{ 
            marginBottom: 8,
            color: theme.colors.onBackground,
            textAlign: 'center'
          }}
        >
          Starting SMS Manager Pro
        </Text>
        <Text 
          variant="bodyMedium" 
          style={{ 
            color: theme.colors.onSurfaceVariant,
            textAlign: 'center'
          }}
        >
          Initializing database and services...
        </Text>
      </View>
    );
  }

  // Error state
  if (appState.error && !appState.isReady) {
    return (
      <View style={{ 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center',
        backgroundColor: theme.colors.background,
        padding: 20
      }}>
        <Text 
          variant="headlineSmall" 
          style={{ 
            marginBottom: 16,
            color: theme.colors.error,
            textAlign: 'center'
          }}
        >
          Initialization Failed
        </Text>
        <Text 
          variant="bodyLarge" 
          style={{ 
            marginBottom: 8,
            color: theme.colors.onBackground,
            textAlign: 'center'
          }}
        >
          {appState.error.userMessage}
        </Text>
        {appState.error.suggestedAction && (
          <Text 
            variant="bodyMedium" 
            style={{ 
              marginBottom: 24,
              color: theme.colors.onSurfaceVariant,
              textAlign: 'center',
              fontStyle: 'italic'
            }}
          >
            Suggestion: {appState.error.suggestedAction}
          </Text>
        )}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          {appState.error.isRecoverable && appState.retryCount < 3 && (
            <Button 
              mode="contained" 
              onPress={handleRetry}
              style={{ flex: 1 }}
            >
              Retry ({3 - appState.retryCount} attempts left)
            </Button>
          )}
          <Button 
            mode="outlined" 
            onPress={handleForceRestart}
            style={{ flex: 1 }}
          >
            Restart App
          </Button>
        </View>
        <Text 
          variant="bodySmall" 
          style={{ 
            marginTop: 16,
            color: theme.colors.onSurfaceVariant,
            textAlign: 'center'
          }}
        >
          Error Type: {appState.error.type}
        </Text>
      </View>
    );
  }

  // Main app content - only render when fully initialized
  return (
    <>
      <NavigationContainer>
        <AppNavigator />
        <StatusBar style="auto" />
      </NavigationContainer>
      <ErrorNotifications />
    </>
  );
};

// Main App component
export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={theme}>
          <AppProvider>
            <AppInitializer />
          </AppProvider>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  errorSnackbar: {
    marginBottom: 16,
  },
  errorTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 4,
  },
  errorMessage: {
    fontSize: 14,
    marginBottom: 4,
  },
  errorSuggestion: {
    fontSize: 12,
    fontStyle: 'italic',
  },
});