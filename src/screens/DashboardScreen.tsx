import React, { useState, useEffect } from 'react';
import { ScrollView, View, StyleSheet, RefreshControl } from 'react-native';
import { 
  Card, 
  Title, 
  Paragraph, 
  Chip, 
  FAB, 
  useTheme,
  Text,
  Button,
  Surface,
  Divider
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { DatabaseService } from '../services/DatabaseService';
import { useApp } from '../context/AppContext';
import { Hazard, CorrectiveAction, ComplianceItem, SafetyAlert, RiskLevel } from '../types';

type NavigationProp = StackNavigationProp<RootStackParamList>;

interface DashboardStats {
  totalHazards: number;
  openHazards: number;
  highRiskHazards: number;
  overdueActions: number;
  complianceIssues: number;
  unreadAlerts: number;
}

const DashboardScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { state } = useApp();
  
  const [stats, setStats] = useState<DashboardStats>({
    totalHazards: 0,
    openHazards: 0,
    highRiskHazards: 0,
    overdueActions: 0,
    complianceIssues: 0,
    unreadAlerts: 0,
  });
  
  const [recentHazards, setRecentHazards] = useState<Hazard[]>([]);
  const [urgentActions, setUrgentActions] = useState<CorrectiveAction[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<SafetyAlert[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [hazards, actions, complianceItems, alerts] = await Promise.all([
        DatabaseService.getHazards(),
        DatabaseService.getActions(),
        DatabaseService.getComplianceItems(),
        DatabaseService.getSafetyAlerts(5),
      ]);

      // Calculate statistics
      const now = new Date();
      const openHazards = hazards.filter(h => h.status !== 'Closed').length;
      const highRiskHazards = hazards.filter(h => h.riskLevel === 'High' || h.riskLevel === 'Critical').length;
      const overdueActions = actions.filter(a => 
        a.status !== 'Completed' && new Date(a.dueDate) < now
      ).length;
      const complianceIssues = complianceItems.filter(c => 
        c.status === 'Overdue' || c.status === 'Due Soon'
      ).length;
      const unreadAlerts = alerts.filter(a => !a.isRead).length;

      setStats({
        totalHazards: hazards.length,
        openHazards,
        highRiskHazards,
        overdueActions,
        complianceIssues,
        unreadAlerts,
      });

      // Set recent data
      setRecentHazards(hazards.slice(0, 3));
      setUrgentActions(
        actions
          .filter(a => a.status !== 'Completed')
          .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
          .slice(0, 3)
      );
      setRecentAlerts(alerts);

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Overdue': return theme.colors.error;
      case 'Due Soon': return theme.colors.warning;
      case 'Completed': return theme.colors.success;
      default: return theme.colors.primary;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Welcome Section */}
        <Surface style={[styles.welcomeCard, { backgroundColor: theme.colors.primaryContainer }]}>
          <View style={styles.welcomeContent}>
            <Title style={[styles.welcomeTitle, { color: theme.colors.onPrimaryContainer }]}>
              Welcome back, {state.user?.name || 'Safety Manager'}
            </Title>
            <Paragraph style={{ color: theme.colors.onPrimaryContainer }}>
              {state.settings.organizationName || 'SMS Manager Pro'}
            </Paragraph>
          </View>
          <Ionicons 
            name="shield-checkmark" 
            size={48} 
            color={theme.colors.onPrimaryContainer} 
          />
        </Surface>

        {/* Statistics Cards */}
        <View style={styles.statsGrid}>
          <Card style={[styles.statCard, styles.statCardHalf]}>
            <Card.Content style={styles.statContent}>
              <View style={styles.statHeader}>
                <Ionicons name="warning" size={24} color={theme.colors.warning} />
                <Text style={styles.statNumber}>{stats.openHazards}</Text>
              </View>
              <Text style={styles.statLabel}>Open Hazards</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, styles.statCardHalf]}>
            <Card.Content style={styles.statContent}>
              <View style={styles.statHeader}>
                <Ionicons name="alert-circle" size={24} color={theme.colors.error} />
                <Text style={styles.statNumber}>{stats.highRiskHazards}</Text>
              </View>
              <Text style={styles.statLabel}>High Risk</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, styles.statCardHalf]}>
            <Card.Content style={styles.statContent}>
              <View style={styles.statHeader}>
                <Ionicons name="time" size={24} color={theme.colors.error} />
                <Text style={styles.statNumber}>{stats.overdueActions}</Text>
              </View>
              <Text style={styles.statLabel}>Overdue Actions</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, styles.statCardHalf]}>
            <Card.Content style={styles.statContent}>
              <View style={styles.statHeader}>
                <Ionicons name="shield" size={24} color={theme.colors.warning} />
                <Text style={styles.statNumber}>{stats.complianceIssues}</Text>
              </View>
              <Text style={styles.statLabel}>Compliance Issues</Text>
            </Card.Content>
          </Card>
        </View>

        {/* Recent Hazards */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Title>Recent Hazards</Title>
              <Button 
                mode="text" 
                onPress={() => navigation.navigate('MainTabs', { screen: 'Hazards' })}
              >
                View All
              </Button>
            </View>
            {recentHazards.length > 0 ? (
              recentHazards.map((hazard, index) => (
                <View key={hazard.id}>
                  <View style={styles.listItem}>
                    <View style={styles.listItemContent}>
                      <Text style={styles.listItemTitle}>{hazard.title}</Text>
                      <Text style={styles.listItemSubtitle}>
                        {hazard.category} • {hazard.reportedBy}
                      </Text>
                    </View>
                    <Chip 
                      style={[styles.riskChip, { backgroundColor: getRiskColor(hazard.riskLevel) }]}
                      textStyle={{ color: theme.colors.onPrimary }}
                    >
                      {hazard.riskLevel}
                    </Chip>
                  </View>
                  {index < recentHazards.length - 1 && <Divider style={styles.divider} />}
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No recent hazards</Text>
            )}
          </Card.Content>
        </Card>

        {/* Urgent Actions */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <View style={styles.sectionHeader}>
              <Title>Urgent Actions</Title>
              <Button 
                mode="text" 
                onPress={() => navigation.navigate('MainTabs', { screen: 'Actions' })}
              >
                View All
              </Button>
            </View>
            {urgentActions.length > 0 ? (
              urgentActions.map((action, index) => (
                <View key={action.id}>
                  <View style={styles.listItem}>
                    <View style={styles.listItemContent}>
                      <Text style={styles.listItemTitle}>{action.title}</Text>
                      <Text style={styles.listItemSubtitle}>
                        Due: {new Date(action.dueDate).toLocaleDateString()}
                      </Text>
                    </View>
                    <Chip 
                      style={[styles.statusChip, { backgroundColor: getStatusColor(action.status) }]}
                      textStyle={{ color: theme.colors.onPrimary }}
                    >
                      {action.status}
                    </Chip>
                  </View>
                  {index < urgentActions.length - 1 && <Divider style={styles.divider} />}
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No urgent actions</Text>
            )}
          </Card.Content>
        </Card>

        {/* Recent Safety Alerts */}
        {recentAlerts.length > 0 && (
          <Card style={styles.sectionCard}>
            <Card.Content>
              <View style={styles.sectionHeader}>
                <Title>Recent Safety Alerts</Title>
                <Button 
                  mode="text" 
                  onPress={() => navigation.navigate('MainTabs', { screen: 'Compliance' })}
                >
                  View All
                </Button>
              </View>
              {recentAlerts.map((alert, index) => (
                <View key={alert.id}>
                  <View style={styles.listItem}>
                    <View style={styles.listItemContent}>
                      <Text style={[styles.listItemTitle, !alert.isRead && styles.unreadText]}>
                        {alert.title}
                      </Text>
                      <Text style={styles.listItemSubtitle}>
                        {alert.source} • {new Date(alert.publishedDate).toLocaleDateString()}
                      </Text>
                    </View>
                    {!alert.isRead && (
                      <View style={[styles.unreadDot, { backgroundColor: theme.colors.primary }]} />
                    )}
                  </View>
                  {index < recentAlerts.length - 1 && <Divider style={styles.divider} />}
                </View>
              ))}
            </Card.Content>
          </Card>
        )}
      </ScrollView>

      <FAB
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        icon="plus"
        onPress={() => navigation.navigate('AddHazard')}
        label="Report Hazard"
      />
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
  welcomeCard: {
    marginBottom: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  welcomeContent: {
    flex: 1,
  },
  welcomeTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 8,
  },
  statCard: {
    marginBottom: 8,
  },
  statCardHalf: {
    width: '48%',
  },
  statContent: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  sectionCard: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  listItemContent: {
    flex: 1,
  },
  listItemTitle: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  listItemSubtitle: {
    fontSize: 12,
    opacity: 0.7,
  },
  unreadText: {
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  riskChip: {
    height: 28,
  },
  statusChip: {
    height: 28,
  },
  divider: {
    marginVertical: 8,
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.6,
    paddingVertical: 20,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default DashboardScreen;