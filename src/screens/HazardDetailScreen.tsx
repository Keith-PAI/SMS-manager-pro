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
  List,
  Surface
} from 'react-native-paper';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { RootStackParamList } from '../navigation/AppNavigator';
import { DatabaseService } from '../services/DatabaseService';
import { Hazard, CorrectiveAction, RiskLevel, HazardStatus } from '../types';

type NavigationProp = StackNavigationProp<RootStackParamList, 'HazardDetail'>;
type RouteParams = RouteProp<RootStackParamList, 'HazardDetail'>;

const HazardDetailScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteParams>();
  
  const [hazard, setHazard] = useState<Hazard | null>(null);
  const [actions, setActions] = useState<CorrectiveAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuVisible, setMenuVisible] = useState(false);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);

  useEffect(() => {
    loadHazardDetails();
  }, [route.params.hazardId]);

  const loadHazardDetails = async () => {
    try {
      setLoading(true);
      const [hazardData, actionsData] = await Promise.all([
        DatabaseService.getHazardById(route.params.hazardId),
        DatabaseService.getActionsByHazardId(route.params.hazardId)
      ]);
      
      setHazard(hazardData);
      setActions(actionsData);
    } catch (error) {
      console.error('Failed to load hazard details:', error);
      Alert.alert('Error', 'Failed to load hazard details');
    } finally {
      setLoading(false);
    }
  };

  const handleEditHazard = () => {
    setMenuVisible(false);
    navigation.navigate('AddHazard', { hazardId: route.params.hazardId });
  };

  const handleDeleteHazard = () => {
    setMenuVisible(false);
    Alert.alert(
      'Delete Hazard',
      'Are you sure you want to delete this hazard? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteHazard(route.params.hazardId);
              Alert.alert('Success', 'Hazard deleted successfully');
              navigation.goBack();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete hazard');
            }
          }
        }
      ]
    );
  };

  const handleStatusChange = async (newStatus: HazardStatus) => {
    if (!hazard) return;
    
    try {
      await DatabaseService.updateHazard(hazard.id, { status: newStatus });
      setHazard(prev => prev ? { ...prev, status: newStatus } : null);
      setStatusMenuVisible(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to update hazard status');
    }
  };

  const getRiskColor = (riskLevel: RiskLevel) => {
    switch (riskLevel) {
      case 'Critical': return theme.colors.riskCritical;
      case 'High': return theme.colors.riskHigh;
      case 'Medium': return theme.colors.riskMedium;
      case 'Low': return theme.colors.riskLow;
      default: return theme.colors.outline;
    }
  };

  const getStatusColor = (status: HazardStatus) => {
    switch (status) {
      case 'Open': return theme.colors.error;
      case 'Under Review': return theme.colors.warning;
      case 'Action Assigned': return theme.colors.info;
      case 'In Progress': return theme.colors.primary;
      case 'Completed': return theme.colors.success;
      case 'Closed': return theme.colors.outline;
      default: return theme.colors.outline;
    }
  };

  const getActionStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return theme.colors.success;
      case 'In Progress': return theme.colors.primary;
      case 'Overdue': return theme.colors.error;
      case 'Cancelled': return theme.colors.outline;
      default: return theme.colors.warning;
    }
  };

  if (loading || !hazard) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header Card */}
        <Card style={styles.headerCard}>
          <Card.Content>
            <View style={styles.headerTop}>
              <View style={styles.titleSection}>
                <Title style={styles.title}>{hazard.title}</Title>
                <Text style={styles.subtitle}>
                  {hazard.category} • Reported by {hazard.reportedBy}
                </Text>
                <Text style={styles.dateText}>
                  {new Date(hazard.reportedDate).toLocaleDateString()}
                </Text>
              </View>
              <View style={styles.chips}>
                <Chip 
                  style={[styles.riskChip, { backgroundColor: getRiskColor(hazard.riskLevel) }]}
                  textStyle={{ color: theme.colors.onPrimary }}
                >
                  {hazard.riskLevel} Risk
                </Chip>
              </View>
            </View>
            
            <Menu
              visible={statusMenuVisible}
              onDismiss={() => setStatusMenuVisible(false)}
              anchor={
                <Chip 
                  style={[styles.statusChip, { backgroundColor: getStatusColor(hazard.status) }]}
                  textStyle={{ color: theme.colors.onPrimary }}
                  onPress={() => setStatusMenuVisible(true)}
                  icon="chevron-down"
                >
                  {hazard.status}
                </Chip>
              }
            >
              <Menu.Item onPress={() => handleStatusChange('Open')} title="Open" />
              <Menu.Item onPress={() => handleStatusChange('Under Review')} title="Under Review" />
              <Menu.Item onPress={() => handleStatusChange('Action Assigned')} title="Action Assigned" />
              <Menu.Item onPress={() => handleStatusChange('In Progress')} title="In Progress" />
              <Menu.Item onPress={() => handleStatusChange('Completed')} title="Completed" />
              <Menu.Item onPress={() => handleStatusChange('Closed')} title="Closed" />
            </Menu>
          </Card.Content>
        </Card>

        {/* Description */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Description</Title>
            <Paragraph style={styles.description}>{hazard.description}</Paragraph>
          </Card.Content>
        </Card>

        {/* Details */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Details</Title>
            <View style={styles.detailsGrid}>
              {hazard.location && (
                <View style={styles.detailItem}>
                  <Ionicons name="location" size={20} color={theme.colors.primary} />
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>Location</Text>
                    <Text style={styles.detailValue}>{hazard.location}</Text>
                  </View>
                </View>
              )}
              
              {hazard.aircraftType && (
                <View style={styles.detailItem}>
                  <Ionicons name="airplane" size={20} color={theme.colors.primary} />
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>Aircraft Type</Text>
                    <Text style={styles.detailValue}>{hazard.aircraftType}</Text>
                  </View>
                </View>
              )}
              
              {hazard.flightPhase && (
                <View style={styles.detailItem}>
                  <Ionicons name="time" size={20} color={theme.colors.primary} />
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>Flight Phase</Text>
                    <Text style={styles.detailValue}>{hazard.flightPhase}</Text>
                  </View>
                </View>
              )}
              
              {hazard.weatherConditions && (
                <View style={styles.detailItem}>
                  <Ionicons name="cloud" size={20} color={theme.colors.primary} />
                  <View style={styles.detailText}>
                    <Text style={styles.detailLabel}>Weather</Text>
                    <Text style={styles.detailValue}>{hazard.weatherConditions}</Text>
                  </View>
                </View>
              )}
            </View>
          </Card.Content>
        </Card>

        {/* Tags */}
        {hazard.tags && hazard.tags.length > 0 && (
          <Card style={styles.sectionCard}>
            <Card.Content>
              <Title>Tags</Title>
              <View style={styles.tagsContainer}>
                {hazard.tags.map((tag, index) => (
                  <Chip key={index} style={styles.tag}>
                    {tag}
                  </Chip>
                ))}
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Photos */}
        {hazard.photos && hazard.photos.length > 0 && (
          <Card style={styles.sectionCard}>
            <Card.Content>
              <Title>Photos</Title>
              <View style={styles.photosContainer}>
                {hazard.photos.map((photo, index) => (
                  <Image
                    key={index}
                    source={{ uri: photo }}
                    style={styles.photo}
                    resizeMode="cover"
                  />
                ))}
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Corrective Actions */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <View style={styles.actionHeader}>
              <Title>Corrective Actions ({actions.length})</Title>
              <Button
                mode="text"
                onPress={() => navigation.navigate('AddAction', { hazardId: hazard.id })}
                icon="plus"
              >
                Add Action
              </Button>
            </View>
            
            {actions.length > 0 ? (
              actions.map((action) => (
                <Surface key={action.id} style={styles.actionItem}>
                  <List.Item
                    title={action.title}
                    description={`Assigned to: ${action.assignedTo}\nDue: ${new Date(action.dueDate).toLocaleDateString()}`}
                    left={() => (
                      <Chip 
                        style={[
                          styles.actionStatusChip, 
                          { backgroundColor: getActionStatusColor(action.status) }
                        ]}
                        textStyle={{ color: theme.colors.onPrimary, fontSize: 10 }}
                      >
                        {action.status}
                      </Chip>
                    )}
                    right={() => <List.Icon icon="chevron-right" />}
                    onPress={() => navigation.navigate('ActionDetail', { actionId: action.id })}
                  />
                </Surface>
              ))
            ) : (
              <View style={styles.noActionsContainer}>
                <Ionicons name="clipboard-outline" size={48} color={theme.colors.onSurfaceVariant} />
                <Text style={styles.noActionsText}>No corrective actions assigned</Text>
                <Text style={styles.noActionsSubtext}>
                  Add actions to track corrective measures for this hazard
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Timeline */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Timeline</Title>
            <View style={styles.timelineItem}>
              <View style={styles.timelineMarker} />
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>Hazard Reported</Text>
                <Text style={styles.timelineDate}>
                  {new Date(hazard.reportedDate).toLocaleString()} by {hazard.reportedBy}
                </Text>
              </View>
            </View>
            
            {hazard.assignedTo && (
              <View style={styles.timelineItem}>
                <View style={styles.timelineMarker} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>Assigned for Review</Text>
                  <Text style={styles.timelineDate}>Assigned to {hazard.assignedTo}</Text>
                </View>
              </View>
            )}
            
            {hazard.completedDate && (
              <View style={styles.timelineItem}>
                <View style={styles.timelineMarker} />
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineTitle}>Completed</Text>
                  <Text style={styles.timelineDate}>
                    {new Date(hazard.completedDate).toLocaleString()}
                  </Text>
                </View>
              </View>
            )}
          </Card.Content>
        </Card>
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
        <Menu.Item onPress={handleEditHazard} title="Edit Hazard" leadingIcon="pencil" />
        <Menu.Item 
          onPress={() => navigation.navigate('AddAction', { hazardId: hazard.id })} 
          title="Add Action" 
          leadingIcon="plus" 
        />
        <Divider />
        <Menu.Item 
          onPress={handleDeleteHazard} 
          title="Delete Hazard" 
          leadingIcon="delete"
          titleStyle={{ color: theme.colors.error }}
        />
      </Menu>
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
  riskChip: {
    marginBottom: 8,
  },
  statusChip: {
    alignSelf: 'flex-start',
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
  detailsGrid: {
    gap: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    marginBottom: 4,
  },
  photosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  actionItem: {
    marginVertical: 4,
    borderRadius: 8,
    elevation: 1,
  },
  actionStatusChip: {
    height: 24,
    alignSelf: 'center',
    marginLeft: 8,
  },
  noActionsContainer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  noActionsText: {
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
    marginBottom: 4,
  },
  noActionsSubtext: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  timelineItem: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  timelineMarker: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#3b82f6',
    marginRight: 12,
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  timelineDate: {
    fontSize: 12,
    opacity: 0.6,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default HazardDetailScreen;