import { DatabaseService } from '../services/DatabaseService';
import { Hazard, CorrectiveAction, ComplianceItem, SafetyAlert } from '../types';

// Mock database for integration tests with more realistic behavior
const mockDb = {
  execAsync: jest.fn(),
  runAsync: jest.fn(),
  getAllAsync: jest.fn(),
  getFirstAsync: jest.fn(),
  closeAsync: jest.fn(),
  withTransactionAsync: jest.fn(),
};

// Store data in memory to simulate database persistence
const mockData = {
  hazards: new Map<string, any>(),
  actions: new Map<string, any>(),
  compliance: new Map<string, any>(),
  alerts: new Map<string, any>(),
};

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(() => Promise.resolve(mockDb)),
}));

describe('DatabaseService Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset in-memory storage
    mockData.hazards.clear();
    mockData.actions.clear();
    mockData.compliance.clear();
    mockData.alerts.clear();
    
    // Reset database service
    (DatabaseService as any).db = null;
    (DatabaseService as any).isInitialized = false;
    (DatabaseService as any).initializationPromise = null;
    (DatabaseService as any).queryCache.clear();
    
    // Setup realistic mock implementations
    setupRealisticMocks();
  });

  function setupRealisticMocks() {
    // Mock table creation
    mockDb.execAsync.mockImplementation(async (query: string) => {
      if (query.includes('CREATE TABLE') || query.includes('CREATE INDEX')) {
        return Promise.resolve();
      }
      throw new Error(`Unexpected execAsync call: ${query}`);
    });

    // Mock withTransactionAsync to execute callback
    mockDb.withTransactionAsync.mockImplementation(async (callback: () => Promise<void>) => {
      return await callback();
    });

    // Mock data insertion
    mockDb.runAsync.mockImplementation(async (query: string, params: any[] = []) => {
      if (query.includes('INSERT INTO hazards')) {
        const hazardData = {
          id: params[0],
          title: params[1],
          description: params[2],
          category: params[3],
          riskLevel: params[4],
          status: params[5],
          reportedBy: params[6],
          reportedDate: params[7],
          location: params[8],
          photos: params[9],
          aircraftType: params[10],
          flightPhase: params[11],
          weatherConditions: params[12],
          assignedTo: params[13],
          dueDate: params[14],
          completedDate: params[15],
          tags: params[16],
        };
        mockData.hazards.set(params[0], hazardData);
        return { changes: 1 };
      }
      
      if (query.includes('INSERT INTO corrective_actions')) {
        const actionData = {
          id: params[0],
          hazardId: params[1],
          title: params[2],
          description: params[3],
          assignedTo: params[4],
          createdDate: params[5],
          dueDate: params[6],
          status: params[7],
          priority: params[8],
          completedDate: params[9],
          beforePhotos: params[10],
          afterPhotos: params[11],
          notes: params[12],
          validatedBy: params[13],
          validatedDate: params[14],
        };
        mockData.actions.set(params[0], actionData);
        return { changes: 1 };
      }
      
      if (query.includes('UPDATE hazards')) {
        const hazardId = params[params.length - 1];
        const existingHazard = mockData.hazards.get(hazardId);
        if (existingHazard) {
          // Simple update logic for testing
          if (query.includes('status = ?')) {
            existingHazard.status = params[0];
          }
          mockData.hazards.set(hazardId, existingHazard);
          return { changes: 1 };
        }
        return { changes: 0 };
      }
      
      if (query.includes('DELETE FROM hazards')) {
        const hazardId = params[0];
        const deleted = mockData.hazards.delete(hazardId);
        return { changes: deleted ? 1 : 0 };
      }
      
      if (query.includes('DELETE FROM corrective_actions WHERE hazardId')) {
        const hazardId = params[0];
        let deletedCount = 0;
        for (const [actionId, action] of mockData.actions.entries()) {
          if (action.hazardId === hazardId) {
            mockData.actions.delete(actionId);
            deletedCount++;
          }
        }
        return { changes: deletedCount };
      }
      
      return { changes: 0 };
    });

    // Mock data retrieval
    mockDb.getAllAsync.mockImplementation(async (query: string, params: any[] = []) => {
      if (query.includes('SELECT * FROM hazards ORDER BY reportedDate DESC')) {
        return Array.from(mockData.hazards.values()).sort((a, b) => 
          new Date(b.reportedDate).getTime() - new Date(a.reportedDate).getTime()
        );
      }
      
      if (query.includes('SELECT * FROM corrective_actions WHERE hazardId')) {
        const hazardId = params[0];
        return Array.from(mockData.actions.values())
          .filter(action => action.hazardId === hazardId)
          .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
      }
      
      if (query.includes('SELECT * FROM corrective_actions ORDER BY dueDate')) {
        return Array.from(mockData.actions.values())
          .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
      }
      
      if (query.includes('LIMIT') && query.includes('OFFSET')) {
        const allHazards = Array.from(mockData.hazards.values())
          .sort((a, b) => new Date(b.reportedDate).getTime() - new Date(a.reportedDate).getTime());
        
        const limitMatch = query.match(/LIMIT (\d+)/);
        const offsetMatch = query.match(/OFFSET (\d+)/);
        
        const limit = limitMatch ? parseInt(limitMatch[1]) : 50;
        const offset = offsetMatch ? parseInt(offsetMatch[1]) : 0;
        
        return allHazards.slice(offset, offset + limit);
      }
      
      return [];
    });

    mockDb.getFirstAsync.mockImplementation(async (query: string, params: any[] = []) => {
      if (query.includes('SELECT * FROM hazards WHERE id')) {
        const hazardId = params[0];
        return mockData.hazards.get(hazardId) || null;
      }
      
      if (query.includes('SELECT COUNT(*) as total FROM hazards')) {
        return { total: mockData.hazards.size };
      }
      
      if (query.includes('SELECT COUNT(*) as count')) {
        const tableName = query.match(/FROM (\w+)/)?.[1];
        switch (tableName) {
          case 'hazards':
            return { count: mockData.hazards.size };
          case 'corrective_actions':
            return { count: mockData.actions.size };
          default:
            return { count: 0 };
        }
      }
      
      if (query.includes('PRAGMA page_count')) {
        return { page_count: Math.ceil(mockData.hazards.size / 10) || 1 };
      }
      
      if (query.includes('PRAGMA page_size')) {
        return { page_size: 4096 };
      }
      
      if (query.includes('PRAGMA integrity_check')) {
        return { integrity_check: 'ok' };
      }
      
      return null;
    });
  }

  describe('Complete Hazard Management Workflow', () => {
    it('should handle full hazard lifecycle with actions', async () => {
      // Initialize database
      await DatabaseService.initializeDatabase();
      expect(DatabaseService.isReady()).toBe(true);

      // Create a hazard
      const hazardData: Omit<Hazard, 'id'> = {
        title: 'Engine Oil Leak During Preflight',
        description: 'Noticed oil dripping from engine during preflight inspection',
        category: 'Maintenance',
        riskLevel: 'High',
        status: 'Open',
        reportedBy: 'John Pilot',
        reportedDate: new Date('2024-01-15T08:00:00Z'),
        location: 'KFOO Ramp Area 3',
        aircraftType: 'Cessna 172',
        flightPhase: 'Pre-flight',
        tags: ['engine', 'oil', 'maintenance'],
      };

      const hazardId = await DatabaseService.createHazard(hazardData);
      expect(hazardId).toMatch(/^hazard_/);

      // Verify hazard was created
      const createdHazard = await DatabaseService.getHazardById(hazardId, false);
      expect(createdHazard).toBeTruthy();
      expect(createdHazard?.title).toBe(hazardData.title);
      expect(createdHazard?.status).toBe('Open');

      // Create corrective actions for the hazard
      const actionData1: Omit<CorrectiveAction, 'id'> = {
        hazardId,
        title: 'Inspect Engine Oil System',
        description: 'Conduct thorough inspection of oil lines and connections',
        assignedTo: 'Mike Mechanic',
        createdDate: new Date('2024-01-15T09:00:00Z'),
        dueDate: new Date('2024-01-16T17:00:00Z'),
        status: 'Pending',
        priority: 'High',
        notes: [],
      };

      const actionData2: Omit<CorrectiveAction, 'id'> = {
        hazardId,
        title: 'Replace Oil Lines if Necessary',
        description: 'Replace any damaged or worn oil lines found during inspection',
        assignedTo: 'Mike Mechanic',
        createdDate: new Date('2024-01-15T09:00:00Z'),
        dueDate: new Date('2024-01-17T17:00:00Z'),
        status: 'Pending',
        priority: 'Medium',
        notes: [],
      };

      const actionId1 = await DatabaseService.createAction(actionData1);
      const actionId2 = await DatabaseService.createAction(actionData2);

      expect(actionId1).toMatch(/^action_/);
      expect(actionId2).toMatch(/^action_/);

      // Verify actions were created and linked to hazard
      const actions = await DatabaseService.getActionsByHazardId(hazardId);
      expect(actions).toHaveLength(2);
      expect(actions.every(action => action.hazardId === hazardId)).toBe(true);

      // Update hazard status as work progresses
      await DatabaseService.updateHazard(hazardId, { 
        status: 'In Progress',
        assignedTo: 'Mike Mechanic'
      });

      const updatedHazard = await DatabaseService.getHazardById(hazardId, false); // Skip cache
      expect(updatedHazard?.status).toBe('In Progress');
      expect(updatedHazard?.assignedTo).toBe('Mike Mechanic');

      // Complete the hazard resolution
      await DatabaseService.updateHazard(hazardId, {
        status: 'Completed',
        completedDate: new Date('2024-01-17T16:30:00Z'),
      });

      const completedHazard = await DatabaseService.getHazardById(hazardId, false);
      expect(completedHazard?.status).toBe('Completed');
      expect(completedHazard?.completedDate).toBeTruthy();

      // Verify the hazard appears in the full list
      const allHazards = await DatabaseService.getHazards(false);
      expect(allHazards.some(h => h.id === hazardId)).toBe(true);
    });
  });

  describe('Batch Operations and Performance', () => {
    it('should handle large batch operations efficiently', async () => {
      await DatabaseService.initializeDatabase();

      // Create multiple hazards in batch
      const hazardBatch: Array<Omit<Hazard, 'id'>> = [];
      for (let i = 1; i <= 10; i++) {
        hazardBatch.push({
          title: `Batch Hazard ${i}`,
          description: `Description for hazard ${i}`,
          category: 'Flight Operations',
          riskLevel: i <= 3 ? 'High' : i <= 6 ? 'Medium' : 'Low',
          status: 'Open',
          reportedBy: `Reporter ${i}`,
          reportedDate: new Date(`2024-01-${i.toString().padStart(2, '0')}T12:00:00Z`),
          tags: [`tag${i}`],
        });
      }

      const batchIds = await DatabaseService.createHazardsBatch(hazardBatch);
      expect(batchIds).toHaveLength(10);

      // Verify all hazards were created
      const allHazards = await DatabaseService.getHazards(false);
      expect(allHazards.length).toBeGreaterThanOrEqual(10);

      // Test pagination
      const page1 = await DatabaseService.getHazardsPaginated(1, 5);
      expect(page1.hazards).toHaveLength(5);
      expect(page1.totalCount).toBe(10);
      expect(page1.hasMore).toBe(true);

      const page2 = await DatabaseService.getHazardsPaginated(2, 5);
      expect(page2.hazards).toHaveLength(5);
      expect(page2.hasMore).toBe(false);

      // Verify no duplicate IDs between pages
      const page1Ids = new Set(page1.hazards.map(h => h.id));
      const page2Ids = new Set(page2.hazards.map(h => h.id));
      const intersection = new Set([...page1Ids].filter(x => page2Ids.has(x)));
      expect(intersection.size).toBe(0);
    });
  });

  describe('Data Integrity and Relationships', () => {
    it('should maintain referential integrity when deleting hazards', async () => {
      await DatabaseService.initializeDatabase();

      // Create hazard
      const hazardId = await DatabaseService.createHazard({
        title: 'Test Hazard for Deletion',
        description: 'This hazard will be deleted along with its actions',
        category: 'Maintenance',
        riskLevel: 'Medium',
        status: 'Open',
        reportedBy: 'Test User',
        reportedDate: new Date(),
        tags: ['test'],
      });

      // Create multiple actions for the hazard
      const actionIds = [];
      for (let i = 1; i <= 3; i++) {
        const actionId = await DatabaseService.createAction({
          hazardId,
          title: `Action ${i}`,
          description: `Description ${i}`,
          assignedTo: 'Test User',
          createdDate: new Date(),
          dueDate: new Date(Date.now() + 86400000), // Tomorrow
          status: 'Pending',
          priority: 'Medium',
          notes: [],
        });
        actionIds.push(actionId);
      }

      // Verify actions exist
      const actionsBeforeDelete = await DatabaseService.getActionsByHazardId(hazardId);
      expect(actionsBeforeDelete).toHaveLength(3);

      // Delete hazard
      await DatabaseService.deleteHazard(hazardId);

      // Verify hazard is deleted
      const deletedHazard = await DatabaseService.getHazardById(hazardId, false);
      expect(deletedHazard).toBeNull();

      // Verify associated actions are also deleted
      const actionsAfterDelete = await DatabaseService.getActionsByHazardId(hazardId);
      expect(actionsAfterDelete).toHaveLength(0);
    });
  });

  describe('Performance Monitoring and Metrics', () => {
    it('should track performance metrics across operations', async () => {
      await DatabaseService.initializeDatabase();

      // Perform various operations
      const hazardId = await DatabaseService.createHazard({
        title: 'Performance Test Hazard',
        description: 'For testing performance metrics',
        category: 'Flight Operations',
        riskLevel: 'Low',
        status: 'Open',
        reportedBy: 'Performance Tester',
        reportedDate: new Date(),
        tags: ['performance'],
      });

      await DatabaseService.getHazards(false); // Ensure database hit
      await DatabaseService.getHazardById(hazardId, false);
      await DatabaseService.updateHazard(hazardId, { status: 'In Progress' });

      // Check metrics
      const metrics = await DatabaseService.getDatabaseMetrics();
      expect(metrics.performanceMetrics.length).toBeGreaterThan(0);
      expect(metrics.recordCounts.hazards).toBe(1);
      expect(metrics.size).toBeGreaterThan(0);
    });
  });

  describe('Database Optimization and Cleanup', () => {
    it('should perform database optimization and cleanup', async () => {
      await DatabaseService.initializeDatabase();

      // Create some test data
      await DatabaseService.createHazard({
        title: 'Cleanup Test Hazard',
        description: 'Will be cleaned up',
        category: 'Maintenance',
        riskLevel: 'Low',
        status: 'Closed',
        reportedBy: 'Test User',
        reportedDate: new Date('2020-01-01'), // Old date
        completedDate: new Date('2020-01-02'),
        tags: ['cleanup'],
      });

      // Test optimization
      await expect(DatabaseService.optimizeDatabase()).resolves.not.toThrow();

      // Test cleanup of old data
      await expect(DatabaseService.cleanupOldData(365)).resolves.not.toThrow();

      // Test schema validation
      const validation = await DatabaseService.validateDatabaseSchema();
      expect(validation.isValid).toBe(true);
    });
  });

  describe('Cache Behavior in Complex Scenarios', () => {
    it('should handle cache invalidation correctly across related operations', async () => {
      await DatabaseService.initializeDatabase();

      // Create initial data
      const hazardId = await DatabaseService.createHazard({
        title: 'Cache Test Hazard',
        description: 'Testing cache behavior',
        category: 'Flight Operations',
        riskLevel: 'Medium',
        status: 'Open',
        reportedBy: 'Cache Tester',
        reportedDate: new Date(),
        tags: ['cache'],
      });

      // Populate cache
      const hazards1 = await DatabaseService.getHazards(true);
      expect(hazards1).toHaveLength(1);

      // Modify data (should invalidate cache)
      await DatabaseService.updateHazard(hazardId, { status: 'In Progress' });

      // Get fresh data (should not use stale cache)
      const hazards2 = await DatabaseService.getHazards(false);
      expect(hazards2[0].status).toBe('In Progress');

      // Test individual hazard cache
      const cachedHazard = await DatabaseService.getHazardById(hazardId, true);
      expect(cachedHazard?.status).toBe('In Progress');

      // Update again
      await DatabaseService.updateHazard(hazardId, { status: 'Completed' });

      // Cached version should be cleared
      const freshHazard = await DatabaseService.getHazardById(hazardId, false);
      expect(freshHazard?.status).toBe('Completed');
    });
  });
});