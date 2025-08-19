import React, { useState, useEffect } from 'react';
import { View, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { 
  Card, 
  Text, 
  Chip, 
  FAB, 
  Searchbar, 
  Menu, 
  Button,
  useTheme,
  ProgressBar,
  Divider
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { DatabaseService } from '../services/DatabaseService';
import { CorrectiveAction, ActionStatus, Priority } from '../types';

type NavigationProp = StackNavigationProp<RootStackParamList>;

interface FilterOptions {
  status?: ActionStatus;
  priority?: Priority;
  overdue?: boolean;
}

const ActionsScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  
  const [actions, setActions] = useState<CorrectiveAction[]>([]);
  const [filteredActions, setFilteredActions] = useState<CorrectiveAction[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filterMenuVisible, setFilterMenuVisible] = useState(false);
  const [sortMenuVisible, setSortMenuVisible] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({});
  const [sortBy, setSortBy] = useState<'dueDate' | 'priority' | 'status' | 'created'>('dueDate');

  useFocusEffect(
    React.useCallback(() => {
      loadActions();
    }, [])
  );

  useEffect(() => {
    applyFiltersAndSearch();
  }, [actions, searchQuery, filters, sortBy]);

  const loadActions = async () => {
    try {
      const data = await DatabaseService.getActions();
      setActions(data);
    } catch (error) {
      console.error('Failed to load actions:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadActions();
    setRefreshing(false);
  };

  const applyFiltersAndSearch = () => {
    let filtered = [...actions];
    const now = new Date();

    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(action =>
        action.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        action.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        action.assignedTo.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply filters
    if (filters.status) {
      filtered = filtered.filter(action => action.status === filters.status);
    }
    if (filters.priority) {
      filtered = filtered.filter(action => action.priority === filters.priority);
    }
    if (filters.overdue) {
      filtered = filtered.filter(action => 
        action.status !== 'Completed' && new Date(action.dueDate) < now
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'priority':
          const priorityOrder = { 'Critical': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        case 'status':
          return a.status.localeCompare(b.status);
        case 'created':
          return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
        case 'dueDate':
        default:
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
    });

    setFilteredActions(filtered);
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

  const getDaysUntilDue = (dueDate: Date) => {
    const now = new Date();
    const due = new Date(dueDate);
    const diffTime = due.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getProgress = (action: CorrectiveAction) => {
    if (action.status === 'Completed') return 1;
    if (action.status === 'In Progress') return 0.6;
    if (action.status === 'Pending') return 0.2;
    return 0;
  };

  const clearFilters = () => {
    setFilters({});
    setSearchQuery('');
  };

  const renderActionItem = ({ item }: { item: CorrectiveAction }) => {
    const daysUntilDue = getDaysUntilDue(item.dueDate);
    const isOverdue = daysUntilDue < 0 && item.status !== 'Completed';
    const progress = getProgress(item);

    return (
      <Card 
        style={[styles.actionCard, isOverdue && styles.overdueCard]} 
        onPress={() => navigation.navigate('ActionDetail', { actionId: item.id })}
      >
        <Card.Content>
          <View style={styles.actionHeader}>
            <View style={styles.actionTitle}>
              <Text style={styles.titleText} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.subtitleText}>
                Assigned to: {item.assignedTo}
              </Text>
            </View>
            <View style={styles.actionChips}>
              <Chip 
                style={[styles.priorityChip, { backgroundColor: getPriorityColor(item.priority) }]}
                textStyle={{ color: theme.colors.onPrimary, fontSize: 11 }}
              >
                {item.priority}
              </Chip>
            </View>
          </View>
          
          <Text style={styles.descriptionText} numberOfLines={2}>
            {item.description}
          </Text>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <Text style={styles.progressLabel}>Progress</Text>
            <ProgressBar 
              progress={progress} 
              color={getStatusColor(item.status)}
              style={styles.progressBar}
            />
          </View>

          <View style={styles.actionFooter}>
            <View style={styles.dueDateInfo}>
              <Ionicons 
                name={isOverdue ? "time" : "calendar"} 
                size={14} 
                color={isOverdue ? theme.colors.error : theme.colors.onSurfaceVariant} 
              />
              <Text style={[
                styles.dueDateText, 
                isOverdue && { color: theme.colors.error, fontWeight: '600' }
              ]}>
                {isOverdue ? `${Math.abs(daysUntilDue)} days overdue` :
                 daysUntilDue === 0 ? 'Due today' :
                 daysUntilDue === 1 ? 'Due tomorrow' :
                 `Due in ${daysUntilDue} days`}
              </Text>
            </View>
            <Chip 
              style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) }]}
              textStyle={{ color: theme.colors.onPrimary, fontSize: 11 }}
            >
              {item.status}
            </Chip>
          </View>

          <View style={styles.metaInfo}>
            <Text style={styles.metaText}>
              Created: {new Date(item.createdDate).toLocaleDateString()}
            </Text>
            <Text style={styles.metaText}>
              Due: {new Date(item.dueDate).toLocaleDateString()}
            </Text>
            {item.completedDate && (
              <Text style={styles.metaText}>
                Completed: {new Date(item.completedDate).toLocaleDateString()}
              </Text>
            )}
          </View>

          {item.notes && item.notes.length > 0 && (
            <View style={styles.notesContainer}>
              <Ionicons name="document-text" size={14} color={theme.colors.onSurfaceVariant} />
              <Text style={styles.notesText}>
                {item.notes.length} note{item.notes.length !== 1 ? 's' : ''}
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>
    );
  };

  const getActiveFilterCount = () => {
    return Object.values(filters).filter(Boolean).length;
  };

  const getOverdueCount = () => {
    const now = new Date();
    return actions.filter(action => 
      action.status !== 'Completed' && new Date(action.dueDate) < now
    ).length;
  };

  return (
    <View style={styles.container}>
      {/* Search and Filter Header */}
      <View style={styles.header}>
        <Searchbar
          style={styles.searchbar}
          placeholder="Search actions..."
          onChangeText={setSearchQuery}
          value={searchQuery}
        />
        <View style={styles.filterButtons}>
          <Menu
            visible={filterMenuVisible}
            onDismiss={() => setFilterMenuVisible(false)}
            anchor={
              <Button 
                mode={getActiveFilterCount() > 0 ? "contained" : "outlined"}
                onPress={() => setFilterMenuVisible(true)}
                icon="filter"
                compact
              >
                Filter {getActiveFilterCount() > 0 && `(${getActiveFilterCount()})`}
              </Button>
            }
          >
            <Menu.Item 
              onPress={() => {
                setFilters({ ...filters, overdue: true });
                setFilterMenuVisible(false);
              }} 
              title={`Overdue (${getOverdueCount()})`}
            />
            <Menu.Item 
              onPress={() => {
                setFilters({ ...filters, status: 'In Progress' });
                setFilterMenuVisible(false);
              }} 
              title="In Progress" 
            />
            <Menu.Item 
              onPress={() => {
                setFilters({ ...filters, priority: 'Critical' });
                setFilterMenuVisible(false);
              }} 
              title="Critical Priority" 
            />
            <Menu.Item 
              onPress={() => {
                setFilters({ ...filters, priority: 'High' });
                setFilterMenuVisible(false);
              }} 
              title="High Priority" 
            />
            <Divider />
            <Menu.Item onPress={clearFilters} title="Clear Filters" />
          </Menu>

          <Menu
            visible={sortMenuVisible}
            onDismiss={() => setSortMenuVisible(false)}
            anchor={
              <Button 
                mode="outlined"
                onPress={() => setSortMenuVisible(true)}
                icon="sort"
                compact
              >
                Sort
              </Button>
            }
          >
            <Menu.Item 
              onPress={() => {
                setSortBy('dueDate');
                setSortMenuVisible(false);
              }} 
              title="By Due Date" 
            />
            <Menu.Item 
              onPress={() => {
                setSortBy('priority');
                setSortMenuVisible(false);
              }} 
              title="By Priority" 
            />
            <Menu.Item 
              onPress={() => {
                setSortBy('status');
                setSortMenuVisible(false);
              }} 
              title="By Status" 
            />
            <Menu.Item 
              onPress={() => {
                setSortBy('created');
                setSortMenuVisible(false);
              }} 
              title="By Created Date" 
            />
          </Menu>
        </View>
      </View>

      {/* Actions List */}
      <FlatList
        data={filteredActions}
        renderItem={renderActionItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="checkmark-circle-outline" size={64} color={theme.colors.onSurfaceVariant} />
            <Text style={styles.emptyTitle}>No actions found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || Object.keys(filters).length > 0 
                ? 'Try adjusting your search or filters'
                : 'Actions will appear here when hazards require corrective measures'}
            </Text>
          </View>
        }
      />

      <FAB
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        icon="plus"
        onPress={() => navigation.navigate('AddAction')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    paddingBottom: 8,
  },
  searchbar: {
    marginBottom: 12,
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
  },
  actionCard: {
    marginBottom: 12,
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#dc2626',
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  actionTitle: {
    flex: 1,
    marginRight: 8,
  },
  titleText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  subtitleText: {
    fontSize: 12,
    opacity: 0.7,
  },
  actionChips: {
    alignItems: 'flex-end',
  },
  priorityChip: {
    height: 24,
  },
  descriptionText: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 4,
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
  },
  actionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dueDateInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  dueDateText: {
    fontSize: 12,
  },
  statusChip: {
    height: 22,
  },
  metaInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  metaText: {
    fontSize: 11,
    opacity: 0.6,
  },
  notesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  notesText: {
    fontSize: 12,
    opacity: 0.7,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
  },
});

export default ActionsScreen;