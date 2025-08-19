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
  Divider
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import { RootStackParamList } from '../navigation/AppNavigator';
import { DatabaseService } from '../services/DatabaseService';
import { Hazard, RiskLevel, HazardStatus, HazardCategory } from '../types';

type NavigationProp = StackNavigationProp<RootStackParamList>;

interface FilterOptions {
  riskLevel?: RiskLevel;
  status?: HazardStatus;
  category?: HazardCategory;
}

const HazardRegistryScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  
  const [hazards, setHazards] = useState<Hazard[]>([]);
  const [filteredHazards, setFilteredHazards] = useState<Hazard[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [filterMenuVisible, setFilterMenuVisible] = useState(false);
  const [sortMenuVisible, setSortMenuVisible] = useState(false);
  const [filters, setFilters] = useState<FilterOptions>({});
  const [sortBy, setSortBy] = useState<'date' | 'risk' | 'status'>('date');

  useFocusEffect(
    React.useCallback(() => {
      loadHazards();
    }, [])
  );

  useEffect(() => {
    applyFiltersAndSearch();
  }, [hazards, searchQuery, filters, sortBy]);

  const loadHazards = async () => {
    try {
      const data = await DatabaseService.getHazards();
      setHazards(data);
    } catch (error) {
      console.error('Failed to load hazards:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHazards();
    setRefreshing(false);
  };

  const applyFiltersAndSearch = () => {
    let filtered = [...hazards];

    // Apply search
    if (searchQuery) {
      filtered = filtered.filter(hazard =>
        hazard.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        hazard.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        hazard.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        hazard.reportedBy.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply filters
    if (filters.riskLevel) {
      filtered = filtered.filter(hazard => hazard.riskLevel === filters.riskLevel);
    }
    if (filters.status) {
      filtered = filtered.filter(hazard => hazard.status === filters.status);
    }
    if (filters.category) {
      filtered = filtered.filter(hazard => hazard.category === filters.category);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'risk':
          const riskOrder = { 'Critical': 4, 'High': 3, 'Medium': 2, 'Low': 1 };
          return riskOrder[b.riskLevel] - riskOrder[a.riskLevel];
        case 'status':
          return a.status.localeCompare(b.status);
        case 'date':
        default:
          return new Date(b.reportedDate).getTime() - new Date(a.reportedDate).getTime();
      }
    });

    setFilteredHazards(filtered);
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

  const clearFilters = () => {
    setFilters({});
    setSearchQuery('');
  };

  const renderHazardItem = ({ item }: { item: Hazard }) => (
    <Card 
      style={styles.hazardCard} 
      onPress={() => navigation.navigate('HazardDetail', { hazardId: item.id })}
    >
      <Card.Content>
        <View style={styles.hazardHeader}>
          <View style={styles.hazardTitle}>
            <Text style={styles.titleText} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.subtitleText}>
              {item.category} • {new Date(item.reportedDate).toLocaleDateString()}
            </Text>
          </View>
          <View style={styles.hazardChips}>
            <Chip 
              style={[styles.riskChip, { backgroundColor: getRiskColor(item.riskLevel) }]}
              textStyle={{ color: theme.colors.onPrimary, fontSize: 12 }}
            >
              {item.riskLevel}
            </Chip>
          </View>
        </View>
        
        <Text style={styles.descriptionText} numberOfLines={2}>
          {item.description}
        </Text>

        <View style={styles.hazardFooter}>
          <View style={styles.metaInfo}>
            <Ionicons name="person" size={14} color={theme.colors.onSurfaceVariant} />
            <Text style={styles.metaText}>{item.reportedBy}</Text>
            {item.location && (
              <>
                <Ionicons name="location" size={14} color={theme.colors.onSurfaceVariant} />
                <Text style={styles.metaText}>{item.location}</Text>
              </>
            )}
          </View>
          <Chip 
            style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) }]}
            textStyle={{ color: theme.colors.onPrimary, fontSize: 11 }}
          >
            {item.status}
          </Chip>
        </View>

        {item.tags && item.tags.length > 0 && (
          <View style={styles.tagsContainer}>
            {item.tags.slice(0, 3).map((tag, index) => (
              <Chip key={index} style={styles.tagChip} textStyle={styles.tagText}>
                {tag}
              </Chip>
            ))}
            {item.tags.length > 3 && (
              <Text style={styles.moreTagsText}>+{item.tags.length - 3} more</Text>
            )}
          </View>
        )}
      </Card.Content>
    </Card>
  );

  const getActiveFilterCount = () => {
    return Object.values(filters).filter(Boolean).length;
  };

  return (
    <View style={styles.container}>
      {/* Search and Filter Header */}
      <View style={styles.header}>
        <Searchbar
          style={styles.searchbar}
          placeholder="Search hazards..."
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
                setFilters({ ...filters, riskLevel: 'Critical' });
                setFilterMenuVisible(false);
              }} 
              title="Critical Risk" 
            />
            <Menu.Item 
              onPress={() => {
                setFilters({ ...filters, riskLevel: 'High' });
                setFilterMenuVisible(false);
              }} 
              title="High Risk" 
            />
            <Menu.Item 
              onPress={() => {
                setFilters({ ...filters, status: 'Open' });
                setFilterMenuVisible(false);
              }} 
              title="Open Status" 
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
                setSortBy('date');
                setSortMenuVisible(false);
              }} 
              title="By Date" 
            />
            <Menu.Item 
              onPress={() => {
                setSortBy('risk');
                setSortMenuVisible(false);
              }} 
              title="By Risk Level" 
            />
            <Menu.Item 
              onPress={() => {
                setSortBy('status');
                setSortMenuVisible(false);
              }} 
              title="By Status" 
            />
          </Menu>
        </View>
      </View>

      {/* Hazards List */}
      <FlatList
        data={filteredHazards}
        renderItem={renderHazardItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="warning-outline" size={64} color={theme.colors.onSurfaceVariant} />
            <Text style={styles.emptyTitle}>No hazards found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || Object.keys(filters).length > 0 
                ? 'Try adjusting your search or filters'
                : 'Tap the + button to report your first hazard'}
            </Text>
          </View>
        }
      />

      <FAB
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        icon="plus"
        onPress={() => navigation.navigate('AddHazard')}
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
  hazardCard: {
    marginBottom: 12,
  },
  hazardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  hazardTitle: {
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
  hazardChips: {
    alignItems: 'flex-end',
  },
  riskChip: {
    height: 24,
  },
  descriptionText: {
    fontSize: 14,
    marginBottom: 12,
    lineHeight: 20,
  },
  hazardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    opacity: 0.7,
    marginRight: 8,
  },
  statusChip: {
    height: 22,
  },
  tagsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  tagChip: {
    height: 20,
    backgroundColor: 'transparent',
  },
  tagText: {
    fontSize: 10,
  },
  moreTagsText: {
    fontSize: 10,
    opacity: 0.6,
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

export default HazardRegistryScreen;