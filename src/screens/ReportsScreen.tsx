import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { 
  Card, 
  Text, 
  Button, 
  useTheme,
  Title,
  Paragraph,
  Chip,
  Menu,
  Divider,
  Surface,
  SegmentedButtons
} from 'react-native-paper';
import { LineChart, BarChart, PieChart } from 'react-native-chart-kit';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { DatabaseService } from '../services/DatabaseService';
import { Hazard, CorrectiveAction, ComplianceItem } from '../types';

interface ReportData {
  hazardTrends: any[];
  riskDistribution: any[];
  actionStatus: any[];
  complianceMetrics: any[];
  monthlyStats: any[];
}

interface TimeRange {
  label: string;
  months: number;
}

const timeRanges: TimeRange[] = [
  { label: 'Last 3 months', months: 3 },
  { label: 'Last 6 months', months: 6 },
  { label: 'Last 12 months', months: 12 },
];

const ReportsScreen: React.FC = () => {
  const theme = useTheme();
  const screenWidth = Dimensions.get('window').width;
  
  const [reportData, setReportData] = useState<ReportData>({
    hazardTrends: [],
    riskDistribution: [],
    actionStatus: [],
    complianceMetrics: [],
    monthlyStats: [],
  });
  const [selectedTimeRange, setSelectedTimeRange] = useState(0);
  const [selectedReportType, setSelectedReportType] = useState('overview');
  const [exportMenuVisible, setExportMenuVisible] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadReportData();
    }, [selectedTimeRange])
  );

  const loadReportData = async () => {
    try {
      const [hazards, actions, complianceItems] = await Promise.all([
        DatabaseService.getHazards(),
        DatabaseService.getActions(),
        DatabaseService.getComplianceItems(),
      ]);

      const months = timeRanges[selectedTimeRange].months;
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - months);

      // Filter data by selected time range
      const filteredHazards = hazards.filter(h => new Date(h.reportedDate) >= startDate);
      const filteredActions = actions.filter(a => new Date(a.createdDate) >= startDate);

      setReportData({
        hazardTrends: generateHazardTrends(filteredHazards, months),
        riskDistribution: generateRiskDistribution(filteredHazards),
        actionStatus: generateActionStatus(filteredActions),
        complianceMetrics: generateComplianceMetrics(complianceItems),
        monthlyStats: generateMonthlyStats(filteredHazards, filteredActions, months),
      });
    } catch (error) {
      console.error('Failed to load report data:', error);
    }
  };

  const generateHazardTrends = (hazards: Hazard[], months: number) => {
    const monthLabels = [];
    const data = [];
    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const month = new Date(now);
      month.setMonth(month.getMonth() - i);
      const monthKey = `${month.getFullYear()}-${month.getMonth() + 1}`;
      monthLabels.push(month.toLocaleDateString('en-US', { month: 'short' }));

      const monthHazards = hazards.filter(h => {
        const hazardDate = new Date(h.reportedDate);
        return hazardDate.getFullYear() === month.getFullYear() && 
               hazardDate.getMonth() === month.getMonth();
      }).length;

      data.push(monthHazards);
    }

    return {
      labels: monthLabels,
      datasets: [{
        data,
        color: (opacity = 1) => theme.colors.primary,
        strokeWidth: 2
      }]
    };
  };

  const generateRiskDistribution = (hazards: Hazard[]) => {
    const riskCounts = {
      Low: 0,
      Medium: 0,
      High: 0,
      Critical: 0
    };

    hazards.forEach(hazard => {
      riskCounts[hazard.riskLevel]++;
    });

    return Object.entries(riskCounts).map(([level, count], index) => ({
      name: level,
      population: count,
      color: [
        theme.colors.riskLow,
        theme.colors.riskMedium,
        theme.colors.riskHigh,
        theme.colors.riskCritical
      ][index],
      legendFontColor: theme.colors.onSurface,
      legendFontSize: 12,
    }));
  };

  const generateActionStatus = (actions: CorrectiveAction[]) => {
    const statusCounts = {
      Pending: 0,
      'In Progress': 0,
      Completed: 0,
      Overdue: 0,
      Cancelled: 0
    };

    const now = new Date();
    actions.forEach(action => {
      if (action.status === 'Overdue' || 
          (action.status !== 'Completed' && new Date(action.dueDate) < now)) {
        statusCounts.Overdue++;
      } else {
        statusCounts[action.status]++;
      }
    });

    return {
      labels: Object.keys(statusCounts),
      datasets: [{
        data: Object.values(statusCounts),
        backgroundColor: [
          theme.colors.warning,
          theme.colors.primary,
          theme.colors.success,
          theme.colors.error,
          theme.colors.outline
        ]
      }]
    };
  };

  const generateComplianceMetrics = (items: ComplianceItem[]) => {
    const statusCounts = {
      Compliant: 0,
      'Due Soon': 0,
      Overdue: 0,
      'Not Applicable': 0
    };

    items.forEach(item => {
      statusCounts[item.status]++;
    });

    const total = items.length;
    const complianceRate = total > 0 ? (statusCounts.Compliant / total) * 100 : 0;

    return {
      statusCounts,
      complianceRate,
      total
    };
  };

  const generateMonthlyStats = (hazards: Hazard[], actions: CorrectiveAction[], months: number) => {
    const stats = [];
    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const month = new Date(now);
      month.setMonth(month.getMonth() - i);
      const monthKey = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      const monthHazards = hazards.filter(h => {
        const hazardDate = new Date(h.reportedDate);
        return hazardDate.getFullYear() === month.getFullYear() && 
               hazardDate.getMonth() === month.getMonth();
      });

      const monthActions = actions.filter(a => {
        const actionDate = new Date(a.createdDate);
        return actionDate.getFullYear() === month.getFullYear() && 
               actionDate.getMonth() === month.getMonth();
      });

      stats.push({
        month: monthKey,
        hazards: monthHazards.length,
        highRiskHazards: monthHazards.filter(h => h.riskLevel === 'High' || h.riskLevel === 'Critical').length,
        actionsCreated: monthActions.length,
        actionsCompleted: monthActions.filter(a => a.status === 'Completed').length,
      });
    }

    return stats;
  };

  const chartConfig = {
    backgroundColor: theme.colors.surface,
    backgroundGradientFrom: theme.colors.surface,
    backgroundGradientTo: theme.colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => theme.colors.primary,
    labelColor: (opacity = 1) => theme.colors.onSurface,
    style: {
      borderRadius: 16
    },
    propsForDots: {
      r: "4",
      strokeWidth: "2",
      stroke: theme.colors.primary
    }
  };

  const exportReport = (format: string) => {
    // Implement export functionality
    console.log(`Exporting report in ${format} format`);
    setExportMenuVisible(false);
  };

  const renderOverviewReport = () => (
    <ScrollView>
      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <Card style={styles.summaryCard}>
          <Card.Content style={styles.summaryContent}>
            <Ionicons name="warning" size={24} color={theme.colors.warning} />
            <Text style={styles.summaryNumber}>
              {reportData.hazardTrends.datasets?.[0]?.data?.reduce((a, b) => a + b, 0) || 0}
            </Text>
            <Text style={styles.summaryLabel}>Total Hazards</Text>
          </Card.Content>
        </Card>

        <Card style={styles.summaryCard}>
          <Card.Content style={styles.summaryContent}>
            <Ionicons name="checkmark-circle" size={24} color={theme.colors.success} />
            <Text style={styles.summaryNumber}>
              {reportData.actionStatus.datasets?.[0]?.data?.[2] || 0}
            </Text>
            <Text style={styles.summaryLabel}>Actions Completed</Text>
          </Card.Content>
        </Card>

        <Card style={styles.summaryCard}>
          <Card.Content style={styles.summaryContent}>
            <Ionicons name="shield-checkmark" size={24} color={theme.colors.primary} />
            <Text style={styles.summaryNumber}>
              {reportData.complianceMetrics.complianceRate?.toFixed(1) || 0}%
            </Text>
            <Text style={styles.summaryLabel}>Compliance Rate</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Hazard Trends Chart */}
      {reportData.hazardTrends.labels?.length > 0 && (
        <Card style={styles.chartCard}>
          <Card.Content>
            <Title>Hazard Reporting Trends</Title>
            <LineChart
              data={reportData.hazardTrends}
              width={screenWidth - 64}
              height={200}
              chartConfig={chartConfig}
              bezier
              style={styles.chart}
            />
          </Card.Content>
        </Card>
      )}

      {/* Risk Distribution Chart */}
      {reportData.riskDistribution.length > 0 && (
        <Card style={styles.chartCard}>
          <Card.Content>
            <Title>Risk Level Distribution</Title>
            <PieChart
              data={reportData.riskDistribution}
              width={screenWidth - 64}
              height={200}
              chartConfig={chartConfig}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
              style={styles.chart}
            />
          </Card.Content>
        </Card>
      )}

      {/* Action Status Chart */}
      {reportData.actionStatus.labels?.length > 0 && (
        <Card style={styles.chartCard}>
          <Card.Content>
            <Title>Corrective Action Status</Title>
            <BarChart
              data={reportData.actionStatus}
              width={screenWidth - 64}
              height={200}
              chartConfig={chartConfig}
              style={styles.chart}
              yAxisLabel=""
              yAxisSuffix=""
            />
          </Card.Content>
        </Card>
      )}

      {/* Monthly Statistics */}
      <Card style={styles.chartCard}>
        <Card.Content>
          <Title>Monthly Summary</Title>
          {reportData.monthlyStats.map((stat, index) => (
            <View key={index} style={styles.monthlyStatItem}>
              <View style={styles.monthlyStatHeader}>
                <Text style={styles.monthlyStatMonth}>{stat.month}</Text>
              </View>
              <View style={styles.monthlyStatData}>
                <View style={styles.statGroup}>
                  <Text style={styles.statValue}>{stat.hazards}</Text>
                  <Text style={styles.statDescription}>Hazards</Text>
                </View>
                <View style={styles.statGroup}>
                  <Text style={[styles.statValue, { color: theme.colors.error }]}>
                    {stat.highRiskHazards}
                  </Text>
                  <Text style={styles.statDescription}>High Risk</Text>
                </View>
                <View style={styles.statGroup}>
                  <Text style={styles.statValue}>{stat.actionsCreated}</Text>
                  <Text style={styles.statDescription}>Actions Created</Text>
                </View>
                <View style={styles.statGroup}>
                  <Text style={[styles.statValue, { color: theme.colors.success }]}>
                    {stat.actionsCompleted}
                  </Text>
                  <Text style={styles.statDescription}>Actions Completed</Text>
                </View>
              </View>
              {index < reportData.monthlyStats.length - 1 && <Divider style={styles.divider} />}
            </View>
          ))}
        </Card.Content>
      </Card>
    </ScrollView>
  );

  return (
    <View style={styles.container}>
      {/* Header Controls */}
      <Surface style={styles.header}>
        <View style={styles.headerTop}>
          <Title>Safety Reports</Title>
          <Menu
            visible={exportMenuVisible}
            onDismiss={() => setExportMenuVisible(false)}
            anchor={
              <Button 
                mode="outlined"
                onPress={() => setExportMenuVisible(true)}
                icon="download"
                compact
              >
                Export
              </Button>
            }
          >
            <Menu.Item onPress={() => exportReport('PDF')} title="Export as PDF" />
            <Menu.Item onPress={() => exportReport('Excel')} title="Export as Excel" />
            <Menu.Item onPress={() => exportReport('CSV')} title="Export as CSV" />
          </Menu>
        </View>

        <SegmentedButtons
          value={selectedReportType}
          onValueChange={setSelectedReportType}
          buttons={[
            { value: 'overview', label: 'Overview' },
            { value: 'hazards', label: 'Hazards' },
            { value: 'actions', label: 'Actions' },
            { value: 'compliance', label: 'Compliance' },
          ]}
          style={styles.segmentedButtons}
        />

        <View style={styles.timeRangeContainer}>
          {timeRanges.map((range, index) => (
            <Chip
              key={index}
              selected={selectedTimeRange === index}
              onPress={() => setSelectedTimeRange(index)}
              style={styles.timeRangeChip}
              textStyle={styles.timeRangeText}
            >
              {range.label}
            </Chip>
          ))}
        </View>
      </Surface>

      {/* Report Content */}
      <View style={styles.content}>
        {selectedReportType === 'overview' && renderOverviewReport()}
        {selectedReportType === 'hazards' && (
          <ScrollView>
            <Text>Hazard-specific reports coming soon...</Text>
          </ScrollView>
        )}
        {selectedReportType === 'actions' && (
          <ScrollView>
            <Text>Action-specific reports coming soon...</Text>
          </ScrollView>
        )}
        {selectedReportType === 'compliance' && (
          <ScrollView>
            <Text>Compliance-specific reports coming soon...</Text>
          </ScrollView>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    elevation: 4,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  segmentedButtons: {
    marginBottom: 16,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  timeRangeChip: {
    marginBottom: 4,
  },
  timeRangeText: {
    fontSize: 12,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
  },
  summaryContent: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  summaryLabel: {
    fontSize: 12,
    opacity: 0.7,
    textAlign: 'center',
  },
  chartCard: {
    marginBottom: 16,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  monthlyStatItem: {
    paddingVertical: 12,
  },
  monthlyStatHeader: {
    marginBottom: 8,
  },
  monthlyStatMonth: {
    fontSize: 16,
    fontWeight: '600',
  },
  monthlyStatData: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statGroup: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  statDescription: {
    fontSize: 11,
    opacity: 0.7,
  },
  divider: {
    marginTop: 12,
  },
});

export default ReportsScreen;