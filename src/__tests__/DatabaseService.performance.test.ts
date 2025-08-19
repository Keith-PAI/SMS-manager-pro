import { DatabaseService } from '../services/DatabaseService';
import { Hazard, CorrectiveAction } from '../types';

// Mock database implementation for performance testing
const mockDb = {
  execAsync: jest.fn(),
  runAsync: jest.fn(),
  getAllAsync: jest.fn(),
  getFirstAsync: jest.fn(),
  closeAsync: jest.fn(),
  withTransactionAsync: jest.fn(),
};

// Simulation of realistic database response times
const simulateLatency = (baseMs: number, variance: number = 0.2) => {
  return new Promise(resolve => {
    const delay = baseMs + (Math.random() - 0.5) * baseMs * variance;
    setTimeout(resolve, Math.max(1, delay));
  });
};

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(() => Promise.resolve(mockDb)),
}));

describe('DatabaseService Performance Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset database service
    (DatabaseService as any).db = null;
    (DatabaseService as any).isInitialized = false;
    (DatabaseService as any).queryCache.clear();
    (DatabaseService as any).performanceMetrics.length = 0;
    
    // Setup realistic performance mocks
    setupPerformanceMocks();
  });

  function setupPerformanceMocks() {
    // Mock fast table creation
    mockDb.execAsync.mockImplementation(async (query: string) => {
      await simulateLatency(5); // 5ms average for DDL
      return Promise.resolve();
    });

    // Mock realistic query performance
    mockDb.getAllAsync.mockImplementation(async (query: string, params: any[] = []) => {
      if (query.includes('LIMIT')) {
        await simulateLatency(10); // 10ms for paginated queries
        return generateMockHazards(10);
      }
      
      if (query.includes('COUNT(*)')) {
        await simulateLatency(5); // 5ms for count queries
        return [{ total: 1000, count: 1000 }];
      }
      
      await simulateLatency(25); // 25ms for full table scans
      return generateMockHazards(100);
    });

    mockDb.getFirstAsync.mockImplementation(async (query: string, params: any[] = []) => {
      if (query.includes('PRAGMA')) {
        await simulateLatency(2); // 2ms for pragma queries
        if (query.includes('page_count')) return { page_count: 100 };
        if (query.includes('page_size')) return { page_size: 4096 };
        if (query.includes('integrity_check')) return { integrity_check: 'ok' };
        return null;
      }
      
      await simulateLatency(8); // 8ms for single record lookups
      return generateMockHazards(1)[0] || null;
    });

    mockDb.runAsync.mockImplementation(async (query: string, params: any[] = []) => {
      if (query.includes('INSERT')) {
        await simulateLatency(15); // 15ms for inserts
      } else if (query.includes('UPDATE')) {
        await simulateLatency(12); // 12ms for updates
      } else if (query.includes('DELETE')) {
        await simulateLatency(10); // 10ms for deletes
      }
      return { changes: 1 };
    });

    mockDb.withTransactionAsync.mockImplementation(async (callback: () => Promise<void>) => {
      await simulateLatency(3); // 3ms transaction overhead
      return await callback();
    });
  }

  function generateMockHazards(count: number): any[] {
    return Array.from({ length: count }, (_, i) => ({
      id: `hazard_${i}`,
      title: `Performance Test Hazard ${i}`,
      description: `Description ${i}`,
      category: 'Flight Operations',
      riskLevel: i % 3 === 0 ? 'High' : i % 3 === 1 ? 'Medium' : 'Low',
      status: 'Open',
      reportedBy: `Reporter ${i}`,
      reportedDate: new Date().toISOString(),
      tags: `["tag${i}"]`,
      photos: '[]',
    }));
  }

  describe('Database Initialization Performance', () => {
    it('should initialize database within acceptable time', async () => {
      const startTime = Date.now();
      
      await DatabaseService.initializeDatabase();
      
      const initTime = Date.now() - startTime;
      expect(initTime).toBeLessThan(1000); // Should complete within 1 second
      expect(DatabaseService.isReady()).toBe(true);
    });

    it('should handle concurrent initialization requests efficiently', async () => {
      const startTime = Date.now();
      
      // Simulate multiple components trying to initialize at once
      const promises = Array.from({ length: 5 }, () => 
        DatabaseService.initializeDatabase()
      );
      
      await Promise.all(promises);
      
      const totalTime = Date.now() - startTime;
      expect(totalTime).toBeLessThan(1500); // Should not significantly slow down
      expect(mockDb.execAsync).toHaveBeenCalledTimes(6); // Only one actual initialization
    });
  });

  describe('Query Performance Benchmarks', () => {
    beforeEach(async () => {
      await DatabaseService.initializeDatabase();
    });

    it('should retrieve all hazards within performance threshold', async () => {
      const startTime = Date.now();
      
      const hazards = await DatabaseService.getHazards(false); // Bypass cache
      
      const queryTime = Date.now() - startTime;
      expect(queryTime).toBeLessThan(100); // Should complete within 100ms
      expect(hazards).toHaveLength(100);
    });

    it('should benefit from caching on repeated queries', async () => {
      // First query (cache miss)
      const startTime1 = Date.now();
      await DatabaseService.getHazards(true);
      const firstQueryTime = Date.now() - startTime1;
      
      // Second query (cache hit)
      const startTime2 = Date.now();
      await DatabaseService.getHazards(true);
      const secondQueryTime = Date.now() - startTime2;
      
      expect(secondQueryTime).toBeLessThan(firstQueryTime / 2); // Cache should be much faster
      expect(mockDb.getAllAsync).toHaveBeenCalledTimes(1); // Only one database call
    });

    it('should handle pagination efficiently', async () => {
      const startTime = Date.now();
      
      const page1 = await DatabaseService.getHazardsPaginated(1, 10);
      const page2 = await DatabaseService.getHazardsPaginated(2, 10);
      
      const totalTime = Date.now() - startTime;
      expect(totalTime).toBeLessThan(50); // Should be fast for small pages
      expect(page1.hazards).toHaveLength(10);
      expect(page2.hazards).toHaveLength(10);
      expect(page1.totalCount).toBe(1000);
    });

    it('should perform single record lookups quickly', async () => {
      const startTime = Date.now();
      
      const hazard = await DatabaseService.getHazardById('hazard_1', false);
      
      const lookupTime = Date.now() - startTime;
      expect(lookupTime).toBeLessThan(25); // Should be very fast
      expect(hazard).toBeTruthy();
    });
  });

  describe('Write Operation Performance', () => {
    beforeEach(async () => {
      await DatabaseService.initializeDatabase();
    });

    it('should create single hazard within performance threshold', async () => {
      const hazardData: Omit<Hazard, 'id'> = {
        title: 'Performance Test Hazard',
        description: 'Testing create performance',
        category: 'Flight Operations',
        riskLevel: 'Medium',
        status: 'Open',
        reportedBy: 'Performance Tester',
        reportedDate: new Date(),
        tags: ['performance'],
      };

      const startTime = Date.now();
      
      const hazardId = await DatabaseService.createHazard(hazardData);
      
      const createTime = Date.now() - startTime;
      expect(createTime).toBeLessThan(50); // Should complete within 50ms
      expect(hazardId).toMatch(/^hazard_/);
    });

    it('should handle batch operations efficiently', async () => {
      const batchSize = 20;
      const hazardBatch: Array<Omit<Hazard, 'id'>> = Array.from({ length: batchSize }, (_, i) => ({
        title: `Batch Hazard ${i}`,
        description: `Batch description ${i}`,
        category: 'Flight Operations',
        riskLevel: 'Medium',
        status: 'Open',
        reportedBy: 'Batch Tester',
        reportedDate: new Date(),
        tags: [`batch${i}`],
      }));

      const startTime = Date.now();
      
      const ids = await DatabaseService.createHazardsBatch(hazardBatch);
      
      const batchTime = Date.now() - startTime;
      const avgTimePerRecord = batchTime / batchSize;
      
      expect(batchTime).toBeLessThan(1000); // Batch should complete within 1 second
      expect(avgTimePerRecord).toBeLessThan(25); // Should be faster per record than individual creates
      expect(ids).toHaveLength(batchSize);
    });

    it('should update records efficiently', async () => {
      const startTime = Date.now();
      
      await DatabaseService.updateHazard('hazard_1', { status: 'In Progress' });
      
      const updateTime = Date.now() - startTime;
      expect(updateTime).toBeLessThan(30); // Should complete within 30ms
    });
  });

  describe('Performance Monitoring', () => {
    beforeEach(async () => {
      await DatabaseService.initializeDatabase();
    });

    it('should track query performance metrics', async () => {
      // Perform several operations
      await DatabaseService.getHazards(false);
      await DatabaseService.getHazardById('hazard_1', false);
      await DatabaseService.createHazard({
        title: 'Metrics Test',
        description: 'Testing metrics',
        category: 'Flight Operations',
        riskLevel: 'Low',
        status: 'Open',
        reportedBy: 'Metrics Tester',
        reportedDate: new Date(),
        tags: ['metrics'],
      });

      const metrics = await DatabaseService.getDatabaseMetrics();
      
      expect(metrics.performanceMetrics.length).toBeGreaterThan(0);
      expect(metrics.performanceMetrics.every(m => m.time >= 0)).toBe(true);
      expect(metrics.performanceMetrics.every(m => m.query)).toBe(true);
      expect(metrics.performanceMetrics.every(m => m.timestamp instanceof Date)).toBe(true);
    });

    it('should collect database size and statistics', async () => {
      const metrics = await DatabaseService.getDatabaseMetrics();
      
      expect(metrics.size).toBeGreaterThan(0);
      expect(metrics.tableCount).toBeGreaterThan(0);
      expect(metrics.recordCounts).toBeDefined();
      expect(metrics.cacheStats.size).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Memory Management Performance', () => {
    beforeEach(async () => {
      await DatabaseService.initializeDatabase();
    });

    it('should manage cache size efficiently', async () => {
      // Fill cache with many different queries
      for (let i = 0; i < 150; i++) {
        await DatabaseService.getHazardById(`hazard_${i}`, true);
      }

      const metrics = await DatabaseService.getDatabaseMetrics();
      expect(metrics.cacheStats.size).toBeLessThanOrEqual(100); // Should respect max cache size
    });

    it('should perform cleanup efficiently', async () => {
      const startTime = Date.now();
      
      await DatabaseService.cleanup();
      
      const cleanupTime = Date.now() - startTime;
      expect(cleanupTime).toBeLessThan(100); // Should cleanup quickly
      expect(DatabaseService.isReady()).toBe(false);
    });

    it('should optimize database efficiently', async () => {
      const startTime = Date.now();
      
      await DatabaseService.optimizeDatabase();
      
      const optimizeTime = Date.now() - startTime;
      expect(optimizeTime).toBeLessThan(200); // Should optimize within reasonable time
      expect(mockDb.execAsync).toHaveBeenCalledWith('VACUUM');
      expect(mockDb.execAsync).toHaveBeenCalledWith('ANALYZE');
    });
  });

  describe('Stress Testing', () => {
    beforeEach(async () => {
      await DatabaseService.initializeDatabase();
    });

    it('should handle concurrent read operations', async () => {
      const concurrentReads = 10;
      const startTime = Date.now();
      
      const promises = Array.from({ length: concurrentReads }, (_, i) =>
        DatabaseService.getHazardById(`hazard_${i}`, false)
      );
      
      const results = await Promise.all(promises);
      
      const totalTime = Date.now() - startTime;
      expect(totalTime).toBeLessThan(300); // Should handle concurrent reads efficiently
      expect(results).toHaveLength(concurrentReads);
    });

    it('should handle mixed read/write operations', async () => {
      const operations = [];
      
      // Mix of reads and writes
      for (let i = 0; i < 5; i++) {
        operations.push(DatabaseService.getHazards(false));
        operations.push(DatabaseService.createHazard({
          title: `Stress Test Hazard ${i}`,
          description: 'Stress testing',
          category: 'Flight Operations',
          riskLevel: 'Low',
          status: 'Open',
          reportedBy: 'Stress Tester',
          reportedDate: new Date(),
          tags: ['stress'],
        }));
      }

      const startTime = Date.now();
      
      await Promise.all(operations);
      
      const totalTime = Date.now() - startTime;
      expect(totalTime).toBeLessThan(500); // Should handle mixed operations efficiently
    });
  });

  describe('Resource Usage Benchmarks', () => {
    beforeEach(async () => {
      await DatabaseService.initializeDatabase();
    });

    it('should validate database schema efficiently', async () => {
      const startTime = Date.now();
      
      const validation = await DatabaseService.validateDatabaseSchema();
      
      const validationTime = Date.now() - startTime;
      expect(validationTime).toBeLessThan(50); // Should validate quickly
      expect(validation.isValid).toBe(true);
    });

    it('should cleanup old data efficiently', async () => {
      const startTime = Date.now();
      
      await DatabaseService.cleanupOldData(30);
      
      const cleanupTime = Date.now() - startTime;
      expect(cleanupTime).toBeLessThan(100); // Should cleanup quickly
      expect(mockDb.runAsync).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM hazards'),
        expect.any(Array)
      );
    });
  });

  describe('Performance Regression Detection', () => {
    beforeEach(async () => {
      await DatabaseService.initializeDatabase();
    });

    it('should detect slow queries in performance metrics', async () => {
      // Mock a slow query
      mockDb.getAllAsync.mockImplementationOnce(async () => {
        await simulateLatency(600); // Slow query > 500ms threshold
        return generateMockHazards(100);
      });

      await DatabaseService.getHazards(false);
      const health = DatabaseService.getHealthStatus();
      
      expect(health.performance.slowQueries).toBeGreaterThan(0);
    });

    it('should maintain performance metrics history', async () => {
      // Perform multiple operations to build history
      for (let i = 0; i < 5; i++) {
        await DatabaseService.getHazards(false);
        await DatabaseService.getHazardById(`hazard_${i}`, false);
      }

      const metrics = await DatabaseService.getDatabaseMetrics();
      expect(metrics.performanceMetrics.length).toBeGreaterThan(5);
      
      // Check that metrics are properly ordered by timestamp
      const timestamps = metrics.performanceMetrics.map(m => m.timestamp.getTime());
      const sortedTimestamps = [...timestamps].sort((a, b) => a - b);
      expect(timestamps).toEqual(sortedTimestamps);
    });
  });
});