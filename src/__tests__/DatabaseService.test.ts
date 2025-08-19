import { DatabaseService } from '../services/DatabaseService';
import { DatabaseError, DatabaseErrorType } from '../services/DatabaseService';
import { Hazard, CorrectiveAction, ComplianceItem, SafetyAlert } from '../types';

// Mock database implementation
const mockDb = {
  execAsync: jest.fn(),
  runAsync: jest.fn(),
  getAllAsync: jest.fn(),
  getFirstAsync: jest.fn(),
  closeAsync: jest.fn(),
  withTransactionAsync: jest.fn(),
};

// Mock expo-sqlite
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(() => Promise.resolve(mockDb)),
}));

describe('DatabaseService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset the database service instance
    (DatabaseService as any).db = null;
    (DatabaseService as any).isInitialized = false;
    (DatabaseService as any).initializationPromise = null;
    (DatabaseService as any).queryCache.clear();
    (DatabaseService as any).performanceMetrics.length = 0;
  });

  describe('Database Initialization', () => {
    it('should initialize database successfully', async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      
      await DatabaseService.initializeDatabase();
      
      expect(mockDb.execAsync).toHaveBeenCalled();
      expect(DatabaseService.isReady()).toBe(true);
    });

    it('should handle initialization errors', async () => {
      const error = new Error('Database connection failed');
      mockDb.execAsync.mockRejectedValue(error);
      
      await expect(DatabaseService.initializeDatabase()).rejects.toThrow();
    });

    it('should not reinitialize if already initialized', async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      
      // First initialization
      await DatabaseService.initializeDatabase();
      const callCount1 = mockDb.execAsync.mock.calls.length;
      
      // Second initialization attempt
      await DatabaseService.initializeDatabase();
      const callCount2 = mockDb.execAsync.mock.calls.length;
      
      expect(callCount2).toBe(callCount1);
    });
  });

  describe('Hazard CRUD Operations', () => {
    beforeEach(async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      await DatabaseService.initializeDatabase();
    });

    const mockHazard: Omit<Hazard, 'id'> = {
      title: 'Test Hazard',
      description: 'Test Description',
      category: 'Flight Operations',
      riskLevel: 'Medium',
      status: 'Open',
      reportedBy: 'Test User',
      reportedDate: new Date('2024-01-01'),
      tags: ['test'],
    };

    it('should create a hazard successfully', async () => {
      mockDb.runAsync.mockResolvedValue({ changes: 1 });
      
      const hazardId = await DatabaseService.createHazard(mockHazard);
      
      expect(hazardId).toMatch(/^hazard_/);
      expect(mockDb.runAsync).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO hazards'),
        expect.any(Array)
      );
    });

    it('should get all hazards with caching', async () => {
      const mockRows = [
        {
          id: 'hazard_1',
          title: 'Test Hazard',
          description: 'Test Description',
          category: 'Flight Operations',
          riskLevel: 'Medium',
          status: 'Open',
          reportedBy: 'Test User',
          reportedDate: '2024-01-01T00:00:00.000Z',
          tags: '["test"]',
          photos: '[]',
        },
      ];
      
      mockDb.getAllAsync.mockResolvedValue(mockRows);
      
      // First call should hit database
      const hazards1 = await DatabaseService.getHazards(true);
      expect(mockDb.getAllAsync).toHaveBeenCalledTimes(1);
      expect(hazards1).toHaveLength(1);
      
      // Second call should hit cache
      const hazards2 = await DatabaseService.getHazards(true);
      expect(mockDb.getAllAsync).toHaveBeenCalledTimes(1); // Still 1, not 2
      expect(hazards2).toEqual(hazards1);
    });

    it('should get hazard by ID with caching', async () => {
      const mockRow = {
        id: 'hazard_1',
        title: 'Test Hazard',
        description: 'Test Description',
        category: 'Flight Operations',
        riskLevel: 'Medium',
        status: 'Open',
        reportedBy: 'Test User',
        reportedDate: '2024-01-01T00:00:00.000Z',
        tags: '["test"]',
        photos: '[]',
      };
      
      mockDb.getFirstAsync.mockResolvedValue(mockRow);
      
      // First call should hit database
      const hazard1 = await DatabaseService.getHazardById('hazard_1', true);
      expect(hazard1).toBeTruthy();
      expect(hazard1?.id).toBe('hazard_1');
      expect(mockDb.getFirstAsync).toHaveBeenCalledTimes(1);
      
      // Second call should hit cache
      const hazard2 = await DatabaseService.getHazardById('hazard_1', true);
      expect(hazard2).toEqual(hazard1);
      expect(mockDb.getFirstAsync).toHaveBeenCalledTimes(1); // Still 1, not 2
    });

    it('should update hazard and clear cache', async () => {
      mockDb.runAsync.mockResolvedValue({ changes: 1 });
      
      const updates = { status: 'Closed' as const };
      await DatabaseService.updateHazard('hazard_1', updates);
      
      expect(mockDb.runAsync).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE hazards SET'),
        expect.any(Array)
      );
    });

    it('should delete hazard and related actions', async () => {
      mockDb.runAsync.mockResolvedValue({ changes: 1 });
      
      await DatabaseService.deleteHazard('hazard_1');
      
      expect(mockDb.runAsync).toHaveBeenCalledWith(
        'DELETE FROM hazards WHERE id = ?',
        ['hazard_1']
      );
      expect(mockDb.runAsync).toHaveBeenCalledWith(
        'DELETE FROM corrective_actions WHERE hazardId = ?',
        ['hazard_1']
      );
    });
  });

  describe('Pagination', () => {
    beforeEach(async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      await DatabaseService.initializeDatabase();
    });

    it('should return paginated hazards with metadata', async () => {
      mockDb.getFirstAsync.mockResolvedValue({ total: 100 });
      mockDb.getAllAsync.mockResolvedValue([
        {
          id: 'hazard_1',
          title: 'Test Hazard 1',
          description: 'Test Description',
          category: 'Flight Operations',
          riskLevel: 'Medium',
          status: 'Open',
          reportedBy: 'Test User',
          reportedDate: '2024-01-01T00:00:00.000Z',
          tags: '["test"]',
          photos: '[]',
        },
      ]);
      
      const result = await DatabaseService.getHazardsPaginated(1, 10);
      
      expect(result.totalCount).toBe(100);
      expect(result.hazards).toHaveLength(1);
      expect(result.hasMore).toBe(true);
      expect(mockDb.getAllAsync).toHaveBeenCalledWith(
        'SELECT * FROM hazards ORDER BY reportedDate DESC LIMIT ? OFFSET ?',
        [10, 0]
      );
    });
  });

  describe('Batch Operations', () => {
    beforeEach(async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      mockDb.withTransactionAsync.mockImplementation((callback) => callback());
      await DatabaseService.initializeDatabase();
    });

    it('should create multiple hazards in a transaction', async () => {
      mockDb.runAsync.mockResolvedValue({ changes: 1 });
      
      const hazards = [mockHazard, { ...mockHazard, title: 'Second Hazard' }];
      
      const ids = await DatabaseService.createHazardsBatch(hazards);
      
      expect(ids).toHaveLength(2);
      expect(mockDb.withTransactionAsync).toHaveBeenCalled();
      expect(mockDb.runAsync).toHaveBeenCalledTimes(2);
    });
  });

  describe('Performance Monitoring', () => {
    beforeEach(async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      await DatabaseService.initializeDatabase();
    });

    it('should record query performance metrics', async () => {
      mockDb.getAllAsync.mockImplementation(() => {
        return new Promise(resolve => {
          setTimeout(() => resolve([]), 50); // Simulate 50ms query
        });
      });
      
      await DatabaseService.getHazards(false); // Disable cache to ensure database hit
      
      const metrics = await DatabaseService.getDatabaseMetrics();
      expect(metrics.performanceMetrics.length).toBeGreaterThan(0);
      expect(metrics.performanceMetrics[0].time).toBeGreaterThan(0);
    });

    it('should get database metrics', async () => {
      mockDb.getFirstAsync
        .mockResolvedValueOnce({ page_count: 100 })
        .mockResolvedValueOnce({ page_size: 4096 })
        .mockResolvedValueOnce({ count: 10 });
      mockDb.getAllAsync.mockResolvedValue([{ name: 'hazards' }]);
      
      const metrics = await DatabaseService.getDatabaseMetrics();
      
      expect(metrics.size).toBe(409600); // 100 * 4096
      expect(metrics.tableCount).toBe(1);
      expect(metrics.recordCounts.hazards).toBe(10);
    });
  });

  describe('Database Validation', () => {
    beforeEach(async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      await DatabaseService.initializeDatabase();
    });

    it('should validate database schema successfully', async () => {
      mockDb.getAllAsync.mockResolvedValue([
        { name: 'hazards' },
        { name: 'corrective_actions' },
        { name: 'compliance_items' },
        { name: 'safety_alerts' },
        { name: 'training_records' },
        { name: 'reports' },
      ]);
      mockDb.getFirstAsync
        .mockResolvedValueOnce(null) // foreign key check
        .mockResolvedValueOnce({ integrity_check: 'ok' });
      
      const validation = await DatabaseService.validateDatabaseSchema();
      
      expect(validation.isValid).toBe(true);
      expect(validation.issues).toHaveLength(0);
    });

    it('should detect missing tables', async () => {
      mockDb.getAllAsync.mockResolvedValue([{ name: 'hazards' }]); // Missing other tables
      
      const validation = await DatabaseService.validateDatabaseSchema();
      
      expect(validation.isValid).toBe(false);
      expect(validation.issues.length).toBeGreaterThan(0);
      expect(validation.issues.some(issue => issue.includes('Missing required table'))).toBe(true);
    });
  });

  describe('Cache Management', () => {
    beforeEach(async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      await DatabaseService.initializeDatabase();
    });

    it('should clear cache after data modifications', async () => {
      // First, populate cache
      mockDb.getAllAsync.mockResolvedValue([]);
      await DatabaseService.getHazards(true);
      
      // Verify cache is populated
      const cacheSize1 = (DatabaseService as any).queryCache.size;
      expect(cacheSize1).toBeGreaterThan(0);
      
      // Update data (should clear cache)
      mockDb.runAsync.mockResolvedValue({ changes: 1 });
      await DatabaseService.updateHazard('hazard_1', { status: 'Closed' });
      
      // Cache should be cleared for affected items
      const cacheSize2 = (DatabaseService as any).queryCache.size;
      expect(cacheSize2).toBeLessThan(cacheSize1);
    });
  });

  describe('Cleanup and Memory Management', () => {
    beforeEach(async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      await DatabaseService.initializeDatabase();
    });

    it('should cleanup database resources', async () => {
      await DatabaseService.cleanup();
      
      expect(mockDb.closeAsync).toHaveBeenCalled();
      expect(DatabaseService.isReady()).toBe(false);
    });

    it('should cleanup old data', async () => {
      mockDb.withTransactionAsync.mockImplementation((callback) => callback());
      mockDb.runAsync.mockResolvedValue({ changes: 5 });
      
      await DatabaseService.cleanupOldData(30);
      
      expect(mockDb.runAsync).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM hazards WHERE status = ? AND completedDate < ?'),
        expect.any(Array)
      );
    });
  });

  describe('Error Handling', () => {
    it('should categorize database errors properly', async () => {
      const connectionError = new Error('SQLITE_CANTOPEN: unable to open database file');
      mockDb.execAsync.mockRejectedValue(connectionError);
      
      try {
        await DatabaseService.initializeDatabase();
        fail('Should have thrown an error');
      } catch (error) {
        expect(error).toBeInstanceOf(DatabaseError);
        expect((error as DatabaseError).type).toBe(DatabaseErrorType.CONNECTION);
      }
    });

    it('should handle retry logic', async () => {
      mockDb.execAsync
        .mockRejectedValueOnce(new Error('Temporary failure'))
        .mockResolvedValueOnce(undefined);
      
      // Should eventually succeed after retry
      await expect(DatabaseService.initializeDatabase()).resolves.not.toThrow();
    });
  });

  describe('App Lifecycle Management', () => {
    beforeEach(async () => {
      mockDb.execAsync.mockResolvedValue(undefined);
      await DatabaseService.initializeDatabase();
    });

    it('should optimize database on background', async () => {
      await DatabaseService.onAppBackground();
      
      expect(mockDb.execAsync).toHaveBeenCalledWith('VACUUM');
      expect(mockDb.execAsync).toHaveBeenCalledWith('ANALYZE');
    });

    it('should cleanup on app termination', async () => {
      await DatabaseService.onAppTerminate();
      
      expect(mockDb.closeAsync).toHaveBeenCalled();
    });
  });
});