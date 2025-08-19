import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { 
  TextInput, 
  Button, 
  useTheme, 
  HelperText,
  SegmentedButtons,
  Card,
  Title,
  Paragraph,
  Menu,
  Surface
} from 'react-native-paper';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import DateTimePicker from '@react-native-community/datetimepicker';

import { RootStackParamList } from '../navigation/AppNavigator';
import { DatabaseService } from '../services/DatabaseService';
import { NotificationService } from '../services/NotificationService';
import { useApp } from '../context/AppContext';
import { CorrectiveAction, Priority, ActionStatus } from '../types';

type NavigationProp = StackNavigationProp<RootStackParamList, 'AddAction'>;
type RouteProp = RouteProp<RootStackParamList, 'AddAction'>;

const priorities: Priority[] = ['Low', 'Medium', 'High', 'Critical'];

const AddActionScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp>();
  const { state } = useApp();
  
  const isEditing = !!route.params?.actionId;
  const hazardId = route.params?.hazardId;
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    assignedTo: '',
    priority: 'Medium' as Priority,
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Default to 7 days from now
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [assigneeMenuVisible, setAssigneeMenuVisible] = useState(false);

  // Sample assignees - in a real app, this would come from a user management system
  const sampleAssignees = [
    'Safety Manager',
    'Chief Pilot',
    'Maintenance Manager',
    'Ground Operations Manager',
    'Quality Assurance Manager',
  ];

  useEffect(() => {
    if (isEditing) {
      loadAction();
    }
  }, []);

  const loadAction = async () => {
    try {
      if (route.params?.actionId) {
        // This method needs to be implemented in DatabaseService
        const action = await DatabaseService.getActionById?.(route.params.actionId);
        if (action) {
          setFormData({
            title: action.title,
            description: action.description,
            assignedTo: action.assignedTo,
            priority: action.priority,
            dueDate: new Date(action.dueDate),
          });
        }
      }
    } catch (error) {
      console.error('Failed to load action:', error);
      Alert.alert('Error', 'Failed to load action details');
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    if (formData.description.length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }

    if (!formData.assignedTo.trim()) {
      newErrors.assignedTo = 'Assignee is required';
    }

    if (formData.dueDate < new Date()) {
      newErrors.dueDate = 'Due date cannot be in the past';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setSaving(true);
    try {
      const actionData: Omit<CorrectiveAction, 'id'> = {
        hazardId: hazardId || '',
        title: formData.title,
        description: formData.description,
        assignedTo: formData.assignedTo,
        createdDate: new Date(),
        dueDate: formData.dueDate,
        status: 'Pending' as ActionStatus,
        priority: formData.priority,
        notes: [],
      };

      if (isEditing && route.params?.actionId) {
        await DatabaseService.updateAction?.(route.params.actionId, actionData);
        Alert.alert('Success', 'Action updated successfully');
      } else {
        const actionId = await DatabaseService.createAction(actionData);
        
        // Schedule reminder notifications
        await NotificationService.scheduleActionReminder(
          actionId,
          formData.title,
          formData.dueDate
        );
        
        Alert.alert('Success', 'Action created successfully');
      }

      navigation.goBack();
    } catch (error) {
      console.error('Failed to save action:', error);
      Alert.alert('Error', 'Failed to save action');
    } finally {
      setSaving(false);
    }
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case 'Critical': return theme.colors.riskCritical;
      case 'High': return theme.colors.riskHigh;
      case 'Medium': return theme.colors.riskMedium;
      case 'Low': return theme.colors.riskLow;
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setFormData(prev => ({ ...prev, dueDate: selectedDate }));
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
        {/* Basic Information */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Basic Information</Title>
            
            <TextInput
              mode="outlined"
              label="Action Title *"
              value={formData.title}
              onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
              error={!!errors.title}
              style={styles.input}
              placeholder="Brief, action-oriented title"
            />
            <HelperText type="error" visible={!!errors.title}>
              {errors.title}
            </HelperText>

            <TextInput
              mode="outlined"
              label="Description *"
              value={formData.description}
              onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
              multiline
              numberOfLines={4}
              error={!!errors.description}
              style={styles.input}
              placeholder="Detailed description of what needs to be done, including specific steps or requirements"
            />
            <HelperText type="error" visible={!!errors.description}>
              {errors.description}
            </HelperText>
          </Card.Content>
        </Card>

        {/* Assignment */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Assignment</Title>
            
            <Menu
              visible={assigneeMenuVisible}
              onDismiss={() => setAssigneeMenuVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  onPress={() => setAssigneeMenuVisible(true)}
                  contentStyle={styles.menuButton}
                  error={!!errors.assignedTo}
                >
                  Assigned to: {formData.assignedTo || 'Select assignee'}
                </Button>
              }
            >
              {sampleAssignees.map((assignee) => (
                <Menu.Item
                  key={assignee}
                  onPress={() => {
                    setFormData(prev => ({ ...prev, assignedTo: assignee }));
                    setAssigneeMenuVisible(false);
                  }}
                  title={assignee}
                />
              ))}
            </Menu>
            <HelperText type="error" visible={!!errors.assignedTo}>
              {errors.assignedTo}
            </HelperText>

            <View style={styles.dueDateSection}>
              <Paragraph style={styles.sectionLabel}>Due Date</Paragraph>
              <Button
                mode="outlined"
                onPress={() => setShowDatePicker(true)}
                contentStyle={styles.dateButton}
                error={!!errors.dueDate}
              >
                {formData.dueDate.toLocaleDateString()}
              </Button>
              <HelperText type="error" visible={!!errors.dueDate}>
                {errors.dueDate}
              </HelperText>
            </View>

            {showDatePicker && (
              <DateTimePicker
                value={formData.dueDate}
                mode="date"
                display="default"
                minimumDate={new Date()}
                onChange={handleDateChange}
              />
            )}
          </Card.Content>
        </Card>

        {/* Priority */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Priority</Title>
            <Paragraph style={styles.sectionDescription}>
              Set the priority level for this corrective action
            </Paragraph>
            
            <SegmentedButtons
              value={formData.priority}
              onValueChange={(value) => setFormData(prev => ({ ...prev, priority: value as Priority }))}
              buttons={priorities.map((priority) => ({
                value: priority,
                label: priority,
                style: formData.priority === priority ? 
                  { backgroundColor: getPriorityColor(priority) + '20' } : undefined
              }))}
            />
          </Card.Content>
        </Card>

        {/* Priority Guidelines */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Priority Guidelines</Title>
            <View style={styles.guidelinesContainer}>
              <View style={styles.guidelineItem}>
                <View style={[styles.priorityIndicator, { backgroundColor: theme.colors.riskCritical }]} />
                <View style={styles.guidelineText}>
                  <Paragraph style={styles.guidelineTitle}>Critical</Paragraph>
                  <Paragraph style={styles.guidelineDescription}>
                    Immediate action required - safety of flight affected
                  </Paragraph>
                </View>
              </View>
              
              <View style={styles.guidelineItem}>
                <View style={[styles.priorityIndicator, { backgroundColor: theme.colors.riskHigh }]} />
                <View style={styles.guidelineText}>
                  <Paragraph style={styles.guidelineTitle}>High</Paragraph>
                  <Paragraph style={styles.guidelineDescription}>
                    Action needed within days - significant risk
                  </Paragraph>
                </View>
              </View>
              
              <View style={styles.guidelineItem}>
                <View style={[styles.priorityIndicator, { backgroundColor: theme.colors.riskMedium }]} />
                <View style={styles.guidelineText}>
                  <Paragraph style={styles.guidelineTitle}>Medium</Paragraph>
                  <Paragraph style={styles.guidelineDescription}>
                    Action needed within weeks - moderate risk
                  </Paragraph>
                </View>
              </View>
              
              <View style={styles.guidelineItem}>
                <View style={[styles.priorityIndicator, { backgroundColor: theme.colors.riskLow }]} />
                <View style={styles.guidelineText}>
                  <Paragraph style={styles.guidelineTitle}>Low</Paragraph>
                  <Paragraph style={styles.guidelineDescription}>
                    Action can be scheduled - minimal risk
                  </Paragraph>
                </View>
              </View>
            </View>
          </Card.Content>
        </Card>

        {/* Summary */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Action Summary</Title>
            <View style={styles.summaryContainer}>
              <View style={styles.summaryItem}>
                <Paragraph style={styles.summaryLabel}>Title:</Paragraph>
                <Paragraph style={styles.summaryValue}>
                  {formData.title || 'Not set'}
                </Paragraph>
              </View>
              
              <View style={styles.summaryItem}>
                <Paragraph style={styles.summaryLabel}>Assigned to:</Paragraph>
                <Paragraph style={styles.summaryValue}>
                  {formData.assignedTo || 'Not assigned'}
                </Paragraph>
              </View>
              
              <View style={styles.summaryItem}>
                <Paragraph style={styles.summaryLabel}>Priority:</Paragraph>
                <Paragraph 
                  style={[
                    styles.summaryValue, 
                    { color: getPriorityColor(formData.priority) }
                  ]}
                >
                  {formData.priority}
                </Paragraph>
              </View>
              
              <View style={styles.summaryItem}>
                <Paragraph style={styles.summaryLabel}>Due Date:</Paragraph>
                <Paragraph style={styles.summaryValue}>
                  {formData.dueDate.toLocaleDateString()}
                </Paragraph>
              </View>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Save Button */}
      <Surface style={styles.bottomBar}>
        <Button
          mode="contained"
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          style={styles.saveButton}
          contentStyle={styles.saveButtonContent}
        >
          {isEditing ? 'Update Action' : 'Create Action'}
        </Button>
      </Surface>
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
  sectionCard: {
    margin: 16,
    marginBottom: 8,
  },
  input: {
    marginBottom: 8,
  },
  menuButton: {
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  dueDateSection: {
    marginTop: 16,
  },
  sectionLabel: {
    marginBottom: 8,
    fontWeight: '600',
  },
  sectionDescription: {
    marginBottom: 16,
    opacity: 0.7,
  },
  dateButton: {
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
  },
  guidelinesContainer: {
    gap: 12,
  },
  guidelineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  priorityIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  guidelineText: {
    flex: 1,
  },
  guidelineTitle: {
    fontWeight: '600',
    marginBottom: 2,
  },
  guidelineDescription: {
    fontSize: 12,
    opacity: 0.7,
  },
  summaryContainer: {
    gap: 8,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontWeight: '500',
    flex: 1,
  },
  summaryValue: {
    flex: 2,
    textAlign: 'right',
  },
  bottomBar: {
    padding: 16,
    elevation: 8,
  },
  saveButton: {
    marginHorizontal: 0,
  },
  saveButtonContent: {
    paddingVertical: 8,
  },
});

export default AddActionScreen;