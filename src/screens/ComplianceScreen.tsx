import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { 
  Card, 
  Text, 
  Chip, 
  useTheme,
  Title,
  ProgressBar,
  Button,
  List,
  Divider,
  Surface
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { DatabaseService } from '../services/DatabaseService';
import { ComplianceItem, SafetyAlert, ComplianceStatus } from '../types';

interface ComplianceStats {
  total: number;
  compliant: number;
  dueSoon: number;
  overdue: number;
  complianceRate: number;
}

const ComplianceScreen: React.FC = () => {
  const theme = useTheme();
  
  const [complianceItems, setComplianceItems] = useState<ComplianceItem[]>([]);
  const [safetyAlerts, setSafetyAlerts] = useState<SafetyAlert[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const [stats, setStats] = useState<ComplianceStats>({
    total: 0,
    compliant: 0,
    dueSoon: 0,
    overdue: 0,
    complianceRate: 0,
  });

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  useEffect(() => {
    calculateStats();
  }, [complianceItems]);

  const loadData = async () => {
    try {
      const [compliance, alerts] = await Promise.all([
        DatabaseService.getComplianceItems(),
        DatabaseService.getSafetyAlerts(10),
      ]);
      setComplianceItems(compliance);
      setSafetyAlerts(alerts);
    } catch (error) {
      console.error('Failed to load compliance data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const calculateStats = () => {
    const total = complianceItems.length;
    const compliant = complianceItems.filter(item => item.status === 'Compliant').length;
    const dueSoon = complianceItems.filter(item => item.status === 'Due Soon').length;
    const overdue = complianceItems.filter(item => item.status === 'Overdue').length;
    const complianceRate = total > 0 ? (compliant / total) * 100 : 0;

    setStats({
      total,
      compliant,
      dueSoon,
      overdue,
      complianceRate,
    });
  };

  const getStatusColor = (status: ComplianceStatus) => {
    switch (status) {
      case 'Compliant': return theme.colors.success;
      case 'Due Soon': return theme.colors.warning;
      case 'Overdue': return theme.colors.error;
      case 'Not Applicable': return theme.colors.outline;
      default: return theme.colors.outline;
    }
  };

  const getAlertTypeColor = (type: string) => {
    switch (type) {
      case 'Safety Alert': return theme.colors.error;
      case 'Airworthiness Directive': return theme.colors.warning;
      case 'Service Bulletin': return theme.colors.info;
      default: return theme.colors.primary;
    }
  };

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [sectionId]: !prev[sectionId]
    }));
  };

  const getDaysUntilDue = (dueDate: Date) => {
    const now = new Date();
    const due = new Date(dueDate);
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Group compliance items by regulation
  const groupedCompliance = complianceItems.reduce((groups, item) => {
    const regulation = item.regulation;
    if (!groups[regulation]) {
      groups[regulation] = [];
    }
    groups[regulation].push(item);
    return groups;
  }, {} as Record<string, ComplianceItem[]>);

  const renderComplianceOverview = () => (
    <Card style={styles.overviewCard}>
      <Card.Content>
        <Title>Compliance Overview</Title>
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total Items</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: theme.colors.success }]}>
              {stats.compliant}
            </Text>
            <Text style={styles.statLabel}>Compliant</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: theme.colors.warning }]}>
              {stats.dueSoon}
            </Text>
            <Text style={styles.statLabel}>Due Soon</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: theme.colors.error }]}>
              {stats.overdue}
            </Text>
            <Text style={styles.statLabel}>Overdue</Text>
          </View>
        </View>
        
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Compliance Rate</Text>
            <Text style={styles.progressValue}>{stats.complianceRate.toFixed(1)}%</Text>
          </View>
          <ProgressBar 
            progress={stats.complianceRate / 100} 
            color={stats.complianceRate > 80 ? theme.colors.success : 
                   stats.complianceRate > 60 ? theme.colors.warning : theme.colors.error}
            style={styles.progressBar}
          />
        </View>
      </Card.Content>
    </Card>
  );

  const renderComplianceSection = (regulation: string, items: ComplianceItem[]) => {
    const isExpanded = expandedSections[regulation];
    const hasIssues = items.some(item => item.status === 'Overdue' || item.status === 'Due Soon');

    return (
      <Card key={regulation} style={[styles.sectionCard, hasIssues && styles.issueCard]}>
        <List.Accordion
          title={regulation}
          description={`${items.length} requirement${items.length !== 1 ? 's' : ''}`}
          expanded={isExpanded}
          onPress={() => toggleSection(regulation)}
          left={props => (
            <Ionicons 
              name={hasIssues ? "warning" : "shield-checkmark"} 
              size={24} 
              color={hasIssues ? theme.colors.warning : theme.colors.success}
              style={props.style}
            />
          )}
          right={props => (
            <View style={styles.accordionRight}>
              {hasIssues && (
                <Chip 
                  style={[styles.issueChip, { backgroundColor: theme.colors.warning }]}
                  textStyle={{ color: theme.colors.onPrimary, fontSize: 11 }}
                >
                  Issues
                </Chip>
              )}
              <List.Icon {...props} />
            </View>
          )}
        >
          {items.map((item, index) => {
            const daysUntilDue = getDaysUntilDue(item.dueDate);
            return (
              <View key={item.id}>
                <View style={styles.complianceItem}>
                  <View style={styles.itemHeader}>
                    <Text style={styles.itemTitle}>{item.requirement}</Text>
                    <Chip 
                      style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) }]}
                      textStyle={{ color: theme.colors.onPrimary, fontSize: 11 }}
                    >
                      {item.status}
                    </Chip>
                  </View>
                  
                  <Text style={styles.itemDescription} numberOfLines={2}>
                    {item.description}
                  </Text>
                  
                  <View style={styles.itemFooter}>
                    <View style={styles.dateInfo}>
                      <Ionicons name="calendar" size={14} color={theme.colors.onSurfaceVariant} />
                      <Text style={styles.dateText}>
                        {item.status === 'Overdue' ? `${Math.abs(daysUntilDue)} days overdue` :
                         daysUntilDue === 0 ? 'Due today' :
                         daysUntilDue === 1 ? 'Due tomorrow' :
                         `Due in ${daysUntilDue} days`}
                      </Text>
                    </View>
                    <View style={styles.personInfo}>
                      <Ionicons name="person" size={14} color={theme.colors.onSurfaceVariant} />
                      <Text style={styles.personText}>{item.responsiblePerson}</Text>
                    </View>
                  </View>

                  {item.notes && (
                    <Text style={styles.itemNotes}>{item.notes}</Text>
                  )}
                </View>
                {index < items.length - 1 && <Divider style={styles.itemDivider} />}
              </View>
            );
          })}
        </List.Accordion>
      </Card>
    );
  };

  const renderSafetyAlerts = () => (
    <Card style={styles.sectionCard}>
      <Card.Content>
        <View style={styles.sectionHeader}>
          <Title>Recent Safety Alerts</Title>
          <Button mode="text" onPress={() => {}}>
            View All
          </Button>
        </View>
        
        {safetyAlerts.length > 0 ? (
          safetyAlerts.slice(0, 5).map((alert, index) => (
            <View key={alert.id}>
              <View style={styles.alertItem}>
                <View style={styles.alertHeader}>
                  <View style={styles.alertTitle}>
                    <Text style={[styles.alertTitleText, !alert.isRead && styles.unreadText]}>
                      {alert.title}
                    </Text>
                    <Text style={styles.alertSource}>
                      {alert.source} • {new Date(alert.publishedDate).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.alertChips}>
                    <Chip 
                      style={[styles.alertTypeChip, { backgroundColor: getAlertTypeColor(alert.alertType) }]}
                      textStyle={{ color: theme.colors.onPrimary, fontSize: 10 }}
                    >
                      {alert.alertType}
                    </Chip>
                    {!alert.isRead && (
                      <View style={[styles.unreadDot, { backgroundColor: theme.colors.primary }]} />
                    )}
                  </View>
                </View>
                
                <Text style={styles.alertContent} numberOfLines={2}>
                  {alert.content}
                </Text>
                
                {alert.applicableAircraft && alert.applicableAircraft.length > 0 && (
                  <View style={styles.aircraftTags}>
                    <Ionicons name="airplane" size={12} color={theme.colors.onSurfaceVariant} />
                    <Text style={styles.aircraftText}>
                      {alert.applicableAircraft.slice(0, 2).join(', ')}
                      {alert.applicableAircraft.length > 2 && ` +${alert.applicableAircraft.length - 2} more`}
                    </Text>
                  </View>
                )}
              </View>
              {index < safetyAlerts.length - 1 && <Divider style={styles.itemDivider} />}
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>No recent safety alerts</Text>
        )}
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {renderComplianceOverview()}
        
        {/* Compliance Items by Regulation */}
        <View style={styles.section}>
          <Title style={styles.sectionTitle}>Regulatory Compliance</Title>
          {Object.keys(groupedCompliance).length > 0 ? (
            Object.entries(groupedCompliance).map(([regulation, items]) =>
              renderComplianceSection(regulation, items)
            )
          ) : (
            <Surface style={styles.emptyContainer}>
              <Ionicons name="shield-outline" size={48} color={theme.colors.onSurfaceVariant} />
              <Text style={styles.emptyTitle}>No compliance items</Text>
              <Text style={styles.emptySubtitle}>
                Compliance requirements will appear here when added
              </Text>
            </Surface>
          )}
        </View>

        {/* Safety Alerts */}
        {renderSafetyAlerts()}
      </ScrollView>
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
  overviewCard: {
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  progressSection: {
    marginTop: 16,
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
    fontSize: 16,
    fontWeight: '600',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  sectionCard: {
    marginBottom: 12,
  },
  issueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  accordionRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  issueChip: {
    height: 20,
  },
  complianceItem: {
    padding: 16,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  statusChip: {
    height: 22,
  },
  itemDescription: {
    fontSize: 12,
    marginBottom: 8,
    lineHeight: 16,
    opacity: 0.8,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  dateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    fontSize: 11,
    opacity: 0.7,
  },
  personInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  personText: {
    fontSize: 11,
    opacity: 0.7,
  },
  itemNotes: {
    fontSize: 11,
    opacity: 0.6,
    fontStyle: 'italic',
    marginTop: 4,
  },
  itemDivider: {
    marginHorizontal: 16,
  },
  alertItem: {
    paddingVertical: 8,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  alertTitle: {
    flex: 1,
    marginRight: 8,
  },
  alertTitleText: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  unreadText: {
    fontWeight: '600',
  },
  alertSource: {
    fontSize: 11,
    opacity: 0.7,
  },
  alertChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  alertTypeChip: {
    height: 20,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  alertContent: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  aircraftTags: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  aircraftText: {
    fontSize: 10,
    opacity: 0.6,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    marginVertical: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    opacity: 0.7,
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    opacity: 0.6,
    paddingVertical: 20,
  },
});

export default ComplianceScreen;