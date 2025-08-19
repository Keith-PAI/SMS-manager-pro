import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert, Image } from 'react-native';
import { 
  Card, 
  Text, 
  Button, 
  Chip, 
  useTheme,
  Title,
  Paragraph,
  FAB,
  Menu,
  Divider,
  ProgressBar,
  Surface,
  TextInput,
  Dialog,
  Portal
} from 'react-native-paper';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { RootStackParamList } from '../navigation/AppNavigator';
import { DatabaseService } from '../services/DatabaseService';
import { CorrectiveAction, ActionStatus, Priority } from '../types';

type NavigationProp = StackNavigationProp<RootStackParamList, 'ActionDetail'>;
type RouteParams = RouteProp<RootStackParamList, 'ActionDetail'>;

const ActionDetailScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteParams>();
  
  const [action, setAction] = useState<CorrectiveAction | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuVisible, setMenuVisible] = useState(false);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);
  const [noteDialogVisible, setNoteDialogVisible] = useState(false);
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    loadActionDetails();
  }, [route.params.actionId]);

  const loadActionDetails = async () => {
    try {
      setLoading(true);
      const actionData = await DatabaseService.getActionById?.(route.params.actionId);
      setAction(actionData);
    } catch (error) {
      console.error('Failed to load action details:', error);
      Alert.alert('Error', 'Failed to load action details');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: ActionStatus) => {
    if (!action) return;
    
    try {
      const updates: Partial<CorrectiveAction> = { status: newStatus };
      
      if (newStatus === 'Completed' && action.status !== 'Completed') {
        updates.completedDate = new Date();
      }
      
      await DatabaseService.updateAction?.(action.id, updates);
      setAction(prev => prev ? { ...prev, ...updates } : null);
      setStatusMenuVisible(false);
      
      if (newStatus === 'Completed') {
        Alert.alert('Success', 'Action marked as completed!');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to update action status');
    }
  };

  const handleAddNote = async () => {
    if (!action || !newNote.trim()) return;
    
    try {
      const updatedNotes = [...(action.notes || []), newNote.trim()];
      await DatabaseService.updateAction?.(action.id, { notes: updatedNotes });
      setAction(prev => prev ? { ...prev, notes: updatedNotes } : null);
      setNewNote('');
      setNoteDialogVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to add note');
    }
  };

  const handleAddValidationPhoto = async (type: 'before' | 'after') => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera roll permissions to add photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0] && action) {
      try {
        const currentPhotos = type === 'before' ? action.beforePhotos || [] : action.afterPhotos || [];
        const updatedPhotos = [...currentPhotos, result.assets[0].uri];
        
        const updates = type === 'before' 
          ? { beforePhotos: updatedPhotos }
          : { afterPhotos: updatedPhotos };
          
        await DatabaseService.updateAction?.(action.id, updates);
        setAction(prev => prev ? { ...prev, ...updates } : null);
      } catch (error) {
        Alert.alert('Error', 'Failed to add photo');
      }
    }
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case 'Critical': return theme.colors.riskCritical;
      case 'High': return theme.colors.riskHigh;
      case 'Medium': return theme.colors.riskMedium;
      case 'Low': return theme.colors.riskLow;
      default: return theme.colors.outline;
    }
  };

  const getStatusColor = (status: ActionStatus) => {
    switch (status) {
      case 'Completed': return theme.colors.success;
      case 'In Progress': return theme.colors.primary;
      case 'Overdue': return theme.colors.error;
      case 'Cancelled': return theme.colors.outline;
      case 'Pending':
      default: return theme.colors.warning;
    }
  };

  const getProgress = () => {
    if (!action) return 0;
    if (action.status === 'Completed') return 1;
    if (action.status === 'In Progress') return 0.6;
    if (action.status === 'Pending') return 0.2;
    return 0;
  };

  const getDaysUntilDue = () => {
    if (!action) return 0;
    const now = new Date();
    const due = new Date(action.dueDate);
    const diffTime = due.getTime() - now.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const isOverdue = () => {
    if (!action) return false;
    return action.status !== 'Completed' && getDaysUntilDue() < 0;
  };

  if (loading || !action) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  const daysUntilDue = getDaysUntilDue();
  const overdue = isOverdue();
  const progress = getProgress();

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header Card */}
        <Card style={[styles.headerCard, overdue && styles.overdueCard]}>
          <Card.Content>
            <View style={styles.headerTop}>
              <View style={styles.titleSection}>
                <Title style={styles.title}>{action.title}</Title>
                <Text style={styles.subtitle}>
                  Assigned to: {action.assignedTo}
                </Text>
                <Text style={styles.dateText}>
                  Created: {new Date(action.createdDate).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.chips}>
                <Chip 
                  style={[styles.priorityChip, { backgroundColor: getPriorityColor(action.priority) }]}
                  textStyle={{ color: theme.colors.onPrimary }}
                >
                  {action.priority} Priority
                </Chip>
              </View>
            </View>
            
            <Menu
              visible={statusMenuVisible}
              onDismiss={() => setStatusMenuVisible(false)}
              anchor={
                <Chip 
                  style={[styles.statusChip, { backgroundColor: getStatusColor(action.status) }]}
                  textStyle={{ color: theme.colors.onPrimary }}
                  onPress={() => setStatusMenuVisible(true)}
                  icon="chevron-down"
                >
                  {action.status}
                </Chip>
              }
            >
              <Menu.Item onPress={() => handleStatusChange('Pending')} title="Pending" />
              <Menu.Item onPress={() => handleStatusChange('In Progress')} title="In Progress" />
              <Menu.Item onPress={() => handleStatusChange('Completed')} title="Completed" />
              <Menu.Item onPress={() => handleStatusChange('Cancelled')} title="Cancelled" />
            </Menu>

            {/* Progress Bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Progress</Text>
                <Text style={styles.progressValue}>{Math.round(progress * 100)}%</Text>
              </View>
              <ProgressBar 
                progress={progress} 
                color={getStatusColor(action.status)}
                style={styles.progressBar}
              />
            </View>
          </Card.Content>
        </Card>

        {/* Due Date Alert */}
        {overdue && (
          <Surface style={[styles.alertCard, { backgroundColor: theme.colors.errorContainer }]}>
            <View style={styles.alertContent}>
              <Ionicons name="alert-circle" size={24} color={theme.colors.error} />
              <View style={styles.alertText}>
                <Text style={[styles.alertTitle, { color: theme.colors.error }]}>
                  Action Overdue
                </Text>
                <Text style={styles.alertMessage}>
                  This action is {Math.abs(daysUntilDue)} days overdue
                </Text>
              </View>
            </View>
          </Surface>
        )}

        {/* Description */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Description</Title>
            <Paragraph style={styles.description}>{action.description}</Paragraph>
          </Card.Content>
        </Card>

        {/* Timeline */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Timeline</Title>
            <View style={styles.timelineInfo}>
              <View style={styles.timelineItem}>
                <Ionicons name="calendar" size={16} color={theme.colors.primary} />
                <Text style={styles.timelineText}>
                  Created: {new Date(action.createdDate).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.timelineItem}>
                <Ionicons 
                  name={overdue ? "time" : "calendar-outline"} 
                  size={16} 
                  color={overdue ? theme.colors.error : theme.colors.primary} 
                />
                <Text style={[styles.timelineText, overdue && { color: theme.colors.error }]}>
                  Due: {new Date(action.dueDate).toLocaleDateString()}
                  {overdue ? ` (${Math.abs(daysUntilDue)} days overdue)` : 
                   daysUntilDue === 0 ? ' (Due today)' :
                   daysUntilDue > 0 ? ` (${daysUntilDue} days remaining)` : ''}
                </Text>
              </View>
              {action.completedDate && (
                <View style={styles.timelineItem}>
                  <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                  <Text style={styles.timelineText}>
                    Completed: {new Date(action.completedDate).toLocaleDateString()}
                  </Text>
                </View>
              )}
            </View>
          </Card.Content>
        </Card>

        {/* Notes */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <View style={styles.notesHeader}>
              <Title>Notes ({action.notes?.length || 0})</Title>
              <Button
                mode="text"
                onPress={() => setNoteDialogVisible(true)}
                icon="plus"
              >
                Add Note
              </Button>
            </View>
            
            {action.notes && action.notes.length > 0 ? (
              action.notes.map((note, index) => (
                <Surface key={index} style={styles.noteItem}>
                  <Text style={styles.noteText}>{note}</Text>
                  <Text style={styles.noteDate}>
                    Note {index + 1} • Added {new Date().toLocaleDateString()}
                  </Text>
                </Surface>
              ))
            ) : (
              <View style={styles.noNotesContainer}>
                <Ionicons name="document-text-outline" size={32} color={theme.colors.onSurfaceVariant} />
                <Text style={styles.noNotesText}>No notes yet</Text>
                <Text style={styles.noNotesSubtext}>Add notes to track progress</Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Validation Photos */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Validation Photos</Title>
            
            {/* Before Photos */}
            <View style={styles.photoSection}>
              <View style={styles.photoSectionHeader}>
                <Text style={styles.photoSectionTitle}>Before Photos</Text>
                <Button
                  mode="text"
                  onPress={() => handleAddValidationPhoto('before')}
                  icon="camera-plus"
                  compact
                >
                  Add
                </Button>
              </View>
              {action.beforePhotos && action.beforePhotos.length > 0 ? (
                <View style={styles.photosContainer}>
                  {action.beforePhotos.map((photo, index) => (
                    <Image
                      key={index}
                      source={{ uri: photo }}
                      style={styles.photo}
                      resizeMode="cover"
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.noPhotosText}>No before photos</Text>
              )}
            </View>

            <Divider style={styles.photoDivider} />

            {/* After Photos */}
            <View style={styles.photoSection}>
              <View style={styles.photoSectionHeader}>
                <Text style={styles.photoSectionTitle}>After Photos</Text>
                <Button
                  mode="text"
                  onPress={() => handleAddValidationPhoto('after')}
                  icon="camera-plus"
                  compact
                >
                  Add
                </Button>
              </View>
              {action.afterPhotos && action.afterPhotos.length > 0 ? (
                <View style={styles.photosContainer}>
                  {action.afterPhotos.map((photo, index) => (
                    <Image
                      key={index}
                      source={{ uri: photo }}
                      style={styles.photo}
                      resizeMode="cover"
                    />
                  ))}
                </View>
              ) : (
                <Text style={styles.noPhotosText}>No after photos</Text>
              )}
            </View>
          </Card.Content>
        </Card>

        {/* Validation */}
        {action.validatedBy && (
          <Card style={styles.sectionCard}>
            <Card.Content>
              <Title>Validation</Title>
              <View style={styles.validationInfo}>
                <View style={styles.validationItem}>
                  <Ionicons name="person" size={16} color={theme.colors.success} />
                  <Text style={styles.validationText}>
                    Validated by: {action.validatedBy}
                  </Text>
                </View>
                {action.validatedDate && (
                  <View style={styles.validationItem}>
                    <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                    <Text style={styles.validationText}>
                      Date: {new Date(action.validatedDate).toLocaleDateString()}
                    </Text>
                  </View>
                )}
              </View>
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      {/* Action Menu */}
      <Menu
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <FAB
            style={[styles.fab, { backgroundColor: theme.colors.primary }]}
            icon="dots-vertical"
            onPress={() => setMenuVisible(true)}
          />
        }
      >
        <Menu.Item 
          onPress={() => {
            setMenuVisible(false);
            navigation.navigate('AddAction', { actionId: action.id });
          }} 
          title="Edit Action" 
          leadingIcon="pencil" 
        />
        <Menu.Item 
          onPress={() => {
            setMenuVisible(false);
            setNoteDialogVisible(true);
          }} 
          title="Add Note" 
          leadingIcon="note-plus" 
        />
        {action.status === 'Completed' && !action.validatedBy && (
          <Menu.Item 
            onPress={() => setMenuVisible(false)} 
            title="Validate Completion" 
            leadingIcon="shield-checkmark" 
          />
        )}
      </Menu>

      {/* Add Note Dialog */}
      <Portal>
        <Dialog visible={noteDialogVisible} onDismiss={() => setNoteDialogVisible(false)}>
          <Dialog.Title>Add Note</Dialog.Title>
          <Dialog.Content>
            <TextInput
              mode="outlined"
              label="Note"
              value={newNote}
              onChangeText={setNewNote}
              multiline
              numberOfLines={3}
              placeholder="Enter a note about progress, issues, or updates..."
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setNoteDialogVisible(false)}>Cancel</Button>
            <Button onPress={handleAddNote} disabled={!newNote.trim()}>Add Note</Button>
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
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerCard: {
    margin: 16,
    marginBottom: 8,
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleSection: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 2,
  },
  dateText: {
    fontSize: 12,
    opacity: 0.6,
  },
  chips: {
    alignItems: 'flex-end',
  },
  priorityChip: {
    marginBottom: 8,
  },
  statusChip: {
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  progressSection: {
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  progressValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
  },
  alertCard: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    padding: 16,
    borderRadius: 8,
  },
  alertContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  alertText: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  alertMessage: {
    fontSize: 14,
    opacity: 0.8,
  },
  sectionCard: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
  timelineInfo: {
    gap: 8,
  },
  timelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timelineText: {
    fontSize: 14,
  },
  notesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  noteItem: {
    padding: 12,
    marginVertical: 4,
    borderRadius: 8,
    elevation: 1,
  },
  noteText: {
    fontSize: 14,
    marginBottom: 4,
  },
  noteDate: {
    fontSize: 12,
    opacity: 0.6,
  },
  noNotesContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  noNotesText: {
    fontSize: 14,
    fontWeight: '500',
    marginTop: 8,
    marginBottom: 4,
  },
  noNotesSubtext: {
    fontSize: 12,
    opacity: 0.6,
  },
  photoSection: {
    marginVertical: 8,
  },
  photoSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  photoSectionTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  photosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  noPhotosText: {
    fontSize: 14,
    opacity: 0.6,
    paddingVertical: 8,
  },
  photoDivider: {
    marginVertical: 12,
  },
  validationInfo: {
    gap: 8,
  },
  validationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  validationText: {
    fontSize: 14,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default ActionDetailScreen;