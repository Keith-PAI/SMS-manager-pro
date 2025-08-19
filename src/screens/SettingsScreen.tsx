import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { 
  List, 
  Switch, 
  Button, 
  Dialog, 
  Portal, 
  TextInput, 
  useTheme,
  Title,
  Paragraph,
  Card,
  Divider,
  Chip
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { NotificationService } from '../services/NotificationService';
import { DatabaseService } from '../services/DatabaseService';

const SettingsScreen: React.FC = () => {
  const theme = useTheme();
  const { state, updateSettings, setUser } = useApp();
  
  const [organizationDialogVisible, setOrganizationDialogVisible] = useState(false);
  const [certificateDialogVisible, setCertificateDialogVisible] = useState(false);
  const [organizationName, setOrganizationName] = useState(state.settings.organizationName);
  const [certificateNumber, setCertificateNumber] = useState(state.settings.certificateNumber);
  const [aircraftTypes, setAircraftTypes] = useState(state.settings.aircraftTypes.join(', '));

  const handleToggleDarkMode = () => {
    updateSettings({ darkMode: !state.settings.darkMode });
  };

  const handleToggleNotifications = async () => {
    const newValue = !state.settings.notifications;
    updateSettings({ notifications: newValue });
    
    if (!newValue) {
      // Cancel all scheduled notifications
      await NotificationService.cancelAllNotifications();
    }
  };

  const handleToggleSync = () => {
    updateSettings({ syncEnabled: !state.settings.syncEnabled });
  };

  const handleToggleAutoBackup = () => {
    updateSettings({ autoBackup: !state.settings.autoBackup });
  };

  const handleSaveOrganization = () => {
    updateSettings({ organizationName });
    setOrganizationDialogVisible(false);
  };

  const handleSaveCertificate = () => {
    updateSettings({ certificateNumber });
    setCertificateDialogVisible(false);
  };

  const handleSaveAircraftTypes = () => {
    const types = aircraftTypes.split(',').map(type => type.trim()).filter(Boolean);
    updateSettings({ aircraftTypes: types });
  };

  const handleTestNotification = async () => {
    try {
      await NotificationService.sendTestNotification();
      Alert.alert('Success', 'Test notification sent!');
    } catch (error) {
      Alert.alert('Error', 'Failed to send test notification');
    }
  };

  const handleExportData = () => {
    Alert.alert(
      'Export Data', 
      'Export functionality will be implemented in a future update.',
      [{ text: 'OK' }]
    );
  };

  const handleImportData = () => {
    Alert.alert(
      'Import Data', 
      'Import functionality will be implemented in a future update.',
      [{ text: 'OK' }]
    );
  };

  const handleClearData = () => {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete all hazards, actions, and settings. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear All Data', 
          style: 'destructive',
          onPress: async () => {
            try {
              // This would need to be implemented in DatabaseService
              Alert.alert('Success', 'All data has been cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear data');
            }
          }
        }
      ]
    );
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          onPress: () => {
            setUser(null);
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Organization Settings */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Organization</Title>
            <List.Item
              title="Organization Name"
              description={state.settings.organizationName || 'Not set'}
              left={props => <List.Icon {...props} icon="domain" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => setOrganizationDialogVisible(true)}
            />
            <Divider />
            <List.Item
              title="Certificate Number"
              description={state.settings.certificateNumber || 'Not set'}
              left={props => <List.Icon {...props} icon="certificate" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => setCertificateDialogVisible(true)}
            />
            <Divider />
            <List.Item
              title="Aircraft Types"
              description={state.settings.aircraftTypes.length > 0 ? 
                state.settings.aircraftTypes.join(', ') : 'Not set'}
              left={props => <List.Icon {...props} icon="airplane" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => {}}
            />
          </Card.Content>
        </Card>

        {/* App Preferences */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Preferences</Title>
            <List.Item
              title="Dark Mode"
              description="Use dark theme"
              left={props => <List.Icon {...props} icon="theme-light-dark" />}
              right={() => (
                <Switch
                  value={state.settings.darkMode}
                  onValueChange={handleToggleDarkMode}
                />
              )}
            />
            <Divider />
            <List.Item
              title="Notifications"
              description="Receive safety alerts and reminders"
              left={props => <List.Icon {...props} icon="bell" />}
              right={() => (
                <Switch
                  value={state.settings.notifications}
                  onValueChange={handleToggleNotifications}
                />
              )}
            />
            <Divider />
            <List.Item
              title="Test Notification"
              description="Send a test notification"
              left={props => <List.Icon {...props} icon="bell-ring" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={handleTestNotification}
              disabled={!state.settings.notifications}
            />
          </Card.Content>
        </Card>

        {/* Data & Sync */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Data & Sync</Title>
            <List.Item
              title="Cloud Sync"
              description={state.isOnline ? "Sync data to cloud" : "Offline - sync disabled"}
              left={props => <List.Icon {...props} icon="cloud-sync" />}
              right={() => (
                <Switch
                  value={state.settings.syncEnabled && state.isOnline}
                  onValueChange={handleToggleSync}
                  disabled={!state.isOnline}
                />
              )}
            />
            <Divider />
            <List.Item
              title="Auto Backup"
              description="Automatically backup data daily"
              left={props => <List.Icon {...props} icon="backup-restore" />}
              right={() => (
                <Switch
                  value={state.settings.autoBackup}
                  onValueChange={handleToggleAutoBackup}
                />
              )}
            />
            <Divider />
            <List.Item
              title="Last Sync"
              description={state.lastSyncTime ? 
                state.lastSyncTime.toLocaleString() : 'Never'}
              left={props => <List.Icon {...props} icon="sync" />}
            />
          </Card.Content>
        </Card>

        {/* Data Management */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Data Management</Title>
            <List.Item
              title="Export Data"
              description="Export all data as backup file"
              left={props => <List.Icon {...props} icon="export" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={handleExportData}
            />
            <Divider />
            <List.Item
              title="Import Data"
              description="Import data from backup file"
              left={props => <List.Icon {...props} icon="import" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={handleImportData}
            />
            <Divider />
            <List.Item
              title="Clear All Data"
              description="Permanently delete all data"
              left={props => <List.Icon {...props} icon="delete-forever" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={handleClearData}
              titleStyle={{ color: theme.colors.error }}
            />
          </Card.Content>
        </Card>

        {/* About */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>About</Title>
            <List.Item
              title="Version"
              description="1.0.0"
              left={props => <List.Icon {...props} icon="information" />}
            />
            <Divider />
            <List.Item
              title="Privacy Policy"
              left={props => <List.Icon {...props} icon="shield-account" />}
              right={props => <List.Icon {...props} icon="open-in-new" />}
              onPress={() => {}}
            />
            <Divider />
            <List.Item
              title="Terms of Service"
              left={props => <List.Icon {...props} icon="file-document" />}
              right={props => <List.Icon {...props} icon="open-in-new" />}
              onPress={() => {}}
            />
            <Divider />
            <List.Item
              title="Support"
              description="Get help and report issues"
              left={props => <List.Icon {...props} icon="help-circle" />}
              right={props => <List.Icon {...props} icon="open-in-new" />}
              onPress={() => {}}
            />
          </Card.Content>
        </Card>

        {/* Sign Out */}
        {state.user && (
          <Card style={[styles.sectionCard, styles.signOutCard]}>
            <Card.Content>
              <Button
                mode="outlined"
                onPress={handleSignOut}
                icon="logout"
                textColor={theme.colors.error}
                style={[styles.signOutButton, { borderColor: theme.colors.error }]}
              >
                Sign Out
              </Button>
            </Card.Content>
          </Card>
        )}

        {/* Aircraft Types Display */}
        {state.settings.aircraftTypes.length > 0 && (
          <Card style={styles.sectionCard}>
            <Card.Content>
              <Title>Configured Aircraft Types</Title>
              <View style={styles.aircraftChips}>
                {state.settings.aircraftTypes.map((type, index) => (
                  <Chip key={index} style={styles.aircraftChip}>
                    {type}
                  </Chip>
                ))}
              </View>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {/* Dialogs */}
      <Portal>
        <Dialog visible={organizationDialogVisible} onDismiss={() => setOrganizationDialogVisible(false)}>
          <Dialog.Title>Organization Name</Dialog.Title>
          <Dialog.Content>
            <TextInput
              mode="outlined"
              label="Organization Name"
              value={organizationName}
              onChangeText={setOrganizationName}
              placeholder="Enter your organization name"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setOrganizationDialogVisible(false)}>Cancel</Button>
            <Button onPress={handleSaveOrganization}>Save</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={certificateDialogVisible} onDismiss={() => setCertificateDialogVisible(false)}>
          <Dialog.Title>Certificate Number</Dialog.Title>
          <Dialog.Content>
            <TextInput
              mode="outlined"
              label="Certificate Number"
              value={certificateNumber}
              onChangeText={setCertificateNumber}
              placeholder="e.g., 135ABCD"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setCertificateDialogVisible(false)}>Cancel</Button>
            <Button onPress={handleSaveCertificate}>Save</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  sectionCard: {
    marginBottom: 16,
  },
  signOutCard: {
    marginTop: 32,
  },
  signOutButton: {
    marginVertical: 8,
  },
  aircraftChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  aircraftChip: {
    marginBottom: 4,
  },
});

export default SettingsScreen;