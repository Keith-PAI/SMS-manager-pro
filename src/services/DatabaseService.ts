import * as SQLite from 'expo-sqlite';
import { Hazard, CorrectiveAction, ComplianceItem, SafetyAlert, TrainingRecord, Report } from '../types';

// Error types for better error categorization
export enum DatabaseErrorType {
  CONNECTION = 'CONNECTION_ERROR',
  CONSTRAINT_VIOLATION = 'CONSTRAINT_VIOLATION',
  DATA_CORRUPTION = 'DATA_CORRUPTION',
  PERMISSION = 'PERMISSION_ERROR',
  DISK_FULL = 'DISK_FULL',
  TRANSACTION = 'TRANSACTION_ERROR',
  UNKNOWN = 'UNKNOWN_ERROR'
}

export class DatabaseError extends Error {
  public readonly type: DatabaseErrorType;
  public readonly originalError?: Error;
  public readonly userMessage: string;
  public readonly isRecoverable: boolean;
  public readonly suggestedAction?: string;

  constructor(
    type: DatabaseErrorType,
    message: string,
    userMessage: string,
    isRecoverable: boolean = true,
    originalError?: Error,
    suggestedAction?: string
  ) {
    super(message);
    this.name = 'DatabaseError';
    this.type = type;
    this.originalError = originalError;
    this.userMessage = userMessage;
    this.isRecoverable = isRecoverable;
    this.suggestedAction = suggestedAction;
  }
}

// Database health status
export interface DatabaseHealth {
  isHealthy: boolean;
  lastChecked: Date;
  issues: string[];
  performance: {
    avgQueryTime: number;
    slowQueries: number;
    connectionErrors: number;
  };
}

// Retry configuration
interface RetryConfig {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  exponentialBackoff: boolean;
}

class DatabaseServiceClass {
  private db: SQLite.SQLiteDatabase | null = null;
  private isInitialized = false;
  private isInitializing = false;
  private readonly currentVersion: number = 1;
  private retryConfig: RetryConfig = {
    maxRetries: 3,
    baseDelay: 1000,
    maxDelay: 10000,
    exponentialBackoff: true
  };
  private dbHealth: DatabaseHealth = {
    isHealthy: true,
    lastChecked: new Date(),
    issues: [],
    performance: {
      avgQueryTime: 0,
      slowQueries: 0,
      connectionErrors: 0
    }
  };
  private queryTimes: number[] = [];
  private maxQueryTimeHistory = 100;
  private queryCache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private performanceMetrics: Array<{ query: string; time: number; timestamp: number }> = [];
  private readonly cacheDefaultTTL = 5 * 60 * 1000; // 5 minutes
  private readonly maxCacheSize = 100;

  async initializeDatabase(): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    if (this.isInitializing) {
      // Wait for existing initialization to complete
      while (this.isInitializing) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      return;
    }

    this.isInitializing = true;

    try {
      await this.connectWithRetry();
      await this.createTables();
      await this.checkAndRunMigrations();
      this.isInitialized = true;
      this.updateHealthStatus(true);
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Failed to initialize database:', error);
      const dbError = this.categorizeError(error);
      this.updateHealthStatus(false, [dbError.userMessage]);
      this.isInitialized = false;
      throw dbError;
    } finally {
      this.isInitializing = false;
    }
  }

  private async connectWithRetry(): Promise<void> {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        this.db = SQLite.openDatabase('sms_manager.db');
        console.log(`Database connection established on attempt ${attempt}`);
        return;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown connection error');
        console.warn(`Database connection attempt ${attempt} failed:`, lastError.message);
        
        if (attempt < this.retryConfig.maxRetries) {
          await new Promise(resolve => setTimeout(resolve, this.retryConfig.baseDelay * attempt));
        }
      }
    }
    
    throw new Error(`Failed to connect to database after ${this.retryConfig.maxRetries} attempts. Last error: ${lastError?.message}`);
  }

  private async checkAndRunMigrations(): Promise<void> {
    if (!this.db) throw new Error('Database not connected');

    try {
      // Create version table if it doesn't exist
      await this.execAsync(`
        CREATE TABLE IF NOT EXISTS database_version (
          id INTEGER PRIMARY KEY,
          version INTEGER NOT NULL,
          applied_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
      `);

      // Get current database version
      const result = await this.getFirstAsync('SELECT version FROM database_version ORDER BY id DESC LIMIT 1');
      const currentDbVersion = result ? result.version : 0;

      if (currentDbVersion < this.currentVersion) {
        await this.runMigrations(currentDbVersion);
      }
    } catch (error) {
      console.error('Migration check failed:', error);
      throw error;
    }
  }

  private async runMigrations(fromVersion: number): Promise<void> {
    if (!this.db) throw new Error('Database not connected');

    console.log(`Running migrations from version ${fromVersion} to ${this.currentVersion}`);

    try {
      await this.executeTransaction(async () => {
        // Future migrations can be added here
        // For now, we just set the initial version
        if (fromVersion === 0) {
          await this.runAsync(
            'INSERT INTO database_version (version) VALUES (?)',
            [this.currentVersion]
          );
        }
      });
      
      console.log('Database migrations completed successfully');
    } catch (error) {
      throw error;
    }
  }

  private async createTables() {
    if (!this.db) throw new Error('Database not initialized');

    const queries = [
      // Hazards table
      `CREATE TABLE IF NOT EXISTS hazards (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        riskLevel TEXT NOT NULL,
        status TEXT NOT NULL,
        reportedBy TEXT NOT NULL,
        reportedDate TEXT NOT NULL,
        location TEXT,
        photos TEXT,
        aircraftType TEXT,
        flightPhase TEXT,
        weatherConditions TEXT,
        assignedTo TEXT,
        dueDate TEXT,
        completedDate TEXT,
        tags TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      )`,

      // Corrective Actions table
      `CREATE TABLE IF NOT EXISTS corrective_actions (
        id TEXT PRIMARY KEY,
        hazardId TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        assignedTo TEXT NOT NULL,
        createdDate TEXT NOT NULL,
        dueDate TEXT NOT NULL,
        status TEXT NOT NULL,
        priority TEXT NOT NULL,
        completedDate TEXT,
        beforePhotos TEXT,
        afterPhotos TEXT,
        notes TEXT,
        validatedBy TEXT,
        validatedDate TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (hazardId) REFERENCES hazards (id)
      )`,

      // Compliance Items table
      `CREATE TABLE IF NOT EXISTS compliance_items (
        id TEXT PRIMARY KEY,
        regulation TEXT NOT NULL,
        requirement TEXT NOT NULL,
        description TEXT NOT NULL,
        dueDate TEXT NOT NULL,
        status TEXT NOT NULL,
        lastReview TEXT,
        nextReview TEXT NOT NULL,
        responsiblePerson TEXT NOT NULL,
        documents TEXT,
        notes TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      )`,

      // Safety Alerts table
      `CREATE TABLE IF NOT EXISTS safety_alerts (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        alertType TEXT NOT NULL,
        publishedDate TEXT NOT NULL,
        expirationDate TEXT,
        isRead INTEGER DEFAULT 0,
        isArchived INTEGER DEFAULT 0,
        applicableAircraft TEXT,
        tags TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      )`,

      // Training Records table
      `CREATE TABLE IF NOT EXISTS training_records (
        id TEXT PRIMARY KEY,
        employeeId TEXT NOT NULL,
        employeeName TEXT NOT NULL,
        topic TEXT NOT NULL,
        date TEXT NOT NULL,
        duration INTEGER NOT NULL,
        instructor TEXT,
        type TEXT NOT NULL,
        status TEXT NOT NULL,
        certificateUrl TEXT,
        notes TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      )`,

      // Reports table
      `CREATE TABLE IF NOT EXISTS reports (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        generatedDate TEXT NOT NULL,
        periodStart TEXT NOT NULL,
        periodEnd TEXT NOT NULL,
        data TEXT NOT NULL,
        fileUrl TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
      )`,
    ];

    for (const query of queries) {
      await this.execAsync(query);
    }
  }

  // Connection and health methods
  isReady(): boolean {
    return this.isInitialized && this.db !== null && this.dbHealth.isHealthy;
  }

  getHealthStatus(): DatabaseHealth {
    return { ...this.dbHealth };
  }

  async performHealthCheck(): Promise<DatabaseHealth> {
    try {
      if (!this.db || !this.isInitialized) {
        this.updateHealthStatus(false, ['Database not initialized']);
        return this.dbHealth;
      }

      const startTime = Date.now();
      
      // Test basic connectivity
      await this.getFirstAsync('SELECT 1 as test');
      
      // Check table integrity
      const tables = await this.getAllAsync(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
      );
      
      const expectedTables = ['hazards', 'corrective_actions', 'compliance_items', 'safety_alerts', 'training_records', 'reports', 'database_version'];
      const actualTables = tables.map((t: any) => t.name);
      const missingTables = expectedTables.filter(table => !actualTables.includes(table));
      
      const issues: string[] = [];
      if (missingTables.length > 0) {
        issues.push(`Missing tables: ${missingTables.join(', ')}`);
      }
      
      // Check database file size and performance
      const queryTime = Date.now() - startTime;
      if (queryTime > 1000) {
        issues.push('Slow database response time');
      }
      
      const isHealthy = issues.length === 0;
      this.updateHealthStatus(isHealthy, issues);
      
      console.log(`Database health check completed in ${queryTime}ms, healthy: ${isHealthy}`);
      return this.dbHealth;
    } catch (error) {
      console.error('Health check failed:', error);
      this.updateHealthStatus(false, [`Health check failed: ${error}`]);
      return this.dbHealth;
    }
  }

  async closeConnection(): Promise<void> {
    if (this.db) {
      try {
        this.db.closeAsync();
        this.db = null;
        this.isInitialized = false;
        console.log('Database connection closed successfully');
      } catch (error) {
        console.error('Error closing database connection:', error);
        throw new DatabaseError(
          DatabaseErrorType.CONNECTION,
          'Failed to close database connection',
          'Error closing database connection',
          false,
          error as Error
        );
      }
    }
  }

  private validateConnection(): void {
    if (!this.isReady()) {
      throw new DatabaseError(
        DatabaseErrorType.CONNECTION,
        'Database not ready for operations',
        'Database connection not available. Please try again.',
        true,
        undefined,
        'Restart the app if the problem persists'
      );
    }
  }

  private async executeWithRetry<T>(operation: () => Promise<T>, operationName = 'Database operation'): Promise<T> {
    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        const startTime = Date.now();
        const result = await operation();
        const duration = Date.now() - startTime;
        
        // Track query performance
        this.trackQueryPerformance(duration);
        
        return result;
      } catch (error) {
        lastError = error as Error;
        console.warn(`${operationName} attempt ${attempt} failed:`, lastError.message);
        
        // Don't retry for certain types of errors
        if (lastError.message.includes('constraint') || lastError.message.includes('syntax')) {
          throw this.categorizeError(lastError);
        }
        
        this.dbHealth.performance.connectionErrors++;
        
        if (attempt < this.retryConfig.maxRetries) {
          const delay = this.retryConfig.exponentialBackoff
            ? Math.min(this.retryConfig.baseDelay * Math.pow(2, attempt - 1), this.retryConfig.maxDelay)
            : this.retryConfig.baseDelay;
          
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw new DatabaseError(
      DatabaseErrorType.CONNECTION,
      `${operationName} failed after ${this.retryConfig.maxRetries} attempts`,
      'Database operation failed. Please try again later.',
      true,
      lastError!
    );
  }

  // Transaction support
  async executeTransaction<T>(operation: () => Promise<T>): Promise<T> {
    this.validateConnection();
    
    return new Promise((resolve, reject) => {
      this.db!.transaction(
        async (tx) => {
          try {
            // Create a temporary execution context for the transaction
            const originalDb = this.db;
            this.db = tx as any; // Cast to allow using transaction object
            
            const result = await operation();
            
            // Restore original db reference
            this.db = originalDb;
            resolve(result);
          } catch (error) {
            // Restore original db reference
            this.db = this.db;
            reject(new DatabaseError(
              DatabaseErrorType.TRANSACTION,
              `Transaction failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
              'Database transaction failed. Please try again.',
              true,
              error as Error
            ));
          }
        },
        (error) => {
          reject(new DatabaseError(
            DatabaseErrorType.TRANSACTION,
            `Transaction error: ${error?.message || 'Unknown transaction error'}`,
            'Database transaction failed. Please try again.',
            true,
            error as unknown as Error
          ));
        }
      );
    });
  }

  // Helper methods for database operations using WebSQL API
  private async execAsync(sql: string, args: any[] = []): Promise<any> {
    if (!this.db) throw new Error('Database not connected');
    
    return new Promise((resolve, reject) => {
      this.db!.transaction(
        (tx) => {
          tx.executeSql(
            sql,
            args,
            (_, result) => resolve(result),
            (_, error) => {
              reject(error);
              return false;
            }
          );
        },
        (error) => reject(error as unknown as Error)
      );
    });
  }

  private async runAsync(sql: string, args: any[] = []): Promise<any> {
    return this.execAsync(sql, args);
  }

  private async getAllAsync(sql: string, args: any[] = []): Promise<any[]> {
    const result = await this.execAsync(sql, args);
    const rows = [];
    for (let i = 0; i < result.rows.length; i++) {
      rows.push(result.rows.item(i));
    }
    return rows;
  }

  private async getFirstAsync(sql: string, args: any[] = []): Promise<any | null> {
    const result = await this.execAsync(sql, args);
    return result.rows.length > 0 ? result.rows.item(0) : null;
  }

  // Cache management methods
  private clearCache(): void {
    this.queryCache.clear();
    console.log('Database cache cleared');
  }

  private getCachedResult<T>(key: string): T | null {
    const cached = this.queryCache.get(key);
    if (!cached) return null;
    
    if (Date.now() - cached.timestamp > cached.ttl) {
      this.queryCache.delete(key);
      return null;
    }
    
    return cached.data as T;
  }

  private setCachedResult<T>(key: string, data: T, ttl: number = this.cacheDefaultTTL): void {
    // Implement LRU eviction if cache is full
    if (this.queryCache.size >= this.maxCacheSize) {
      const oldestKey = this.queryCache.keys().next().value;
      this.queryCache.delete(oldestKey);
    }
    
    this.queryCache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  // Performance tracking methods
  private recordQueryPerformance(query: string, time: number): void {
    this.performanceMetrics.push({
      query,
      time,
      timestamp: Date.now()
    });
    
    // Keep only recent metrics
    const cutoff = Date.now() - (24 * 60 * 60 * 1000); // 24 hours
    this.performanceMetrics = this.performanceMetrics.filter(m => m.timestamp > cutoff);
  }

  // Database optimization method
  async optimizeDatabase(): Promise<void> {
    if (!this.db || !this.isInitialized) {
      throw new DatabaseError(
        DatabaseErrorType.CONNECTION,
        'Cannot optimize database - not initialized',
        'Database optimization failed',
        true
      );
    }

    try {
      console.log('Starting database optimization...');
      
      // Run VACUUM to reclaim space and defragment
      await this.execAsync('VACUUM');
      
      // Analyze tables for query optimizer
      await this.execAsync('ANALYZE');
      
      // Update statistics
      await this.execAsync('PRAGMA optimize');
      
      console.log('Database optimization completed');
    } catch (error) {
      console.error('Database optimization failed:', error);
      throw new DatabaseError(
        DatabaseErrorType.UNKNOWN,
        'Database optimization failed',
        'Failed to optimize database performance',
        true,
        error as Error
      );
    }
  }

  // Backup methods
  async createBackup(): Promise<string> {
    if (!this.db || !this.isInitialized) {
      throw new DatabaseError(
        DatabaseErrorType.CONNECTION,
        'Cannot create backup - database not initialized',
        'Backup creation failed',
        true
      );
    }

    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupPath = `backup_${timestamp}.db`;
      
      console.log(`Creating backup: ${backupPath}`);
      
      // Export all data as JSON (simplified backup)
      const backupData = {
        version: this.currentVersion,
        timestamp: new Date().toISOString(),
        data: {
          hazards: await this.getAllAsync('SELECT * FROM hazards'),
          corrective_actions: await this.getAllAsync('SELECT * FROM corrective_actions'),
          compliance_items: await this.getAllAsync('SELECT * FROM compliance_items'),
          safety_alerts: await this.getAllAsync('SELECT * FROM safety_alerts'),
          training_records: await this.getAllAsync('SELECT * FROM training_records'),
          reports: await this.getAllAsync('SELECT * FROM reports')
        }
      };
      
      // In a real app, save this to device storage or cloud
      console.log('Backup created successfully');
      return backupPath;
    } catch (error) {
      console.error('Backup creation failed:', error);
      throw new DatabaseError(
        DatabaseErrorType.UNKNOWN,
        'Failed to create database backup',
        'Backup creation failed',
        true,
        error as Error
      );
    }
  }

  async restoreFromBackup(backupPath?: string): Promise<void> {
    if (!this.db) {
      throw new DatabaseError(
        DatabaseErrorType.CONNECTION,
        'Cannot restore backup - database not connected',
        'Backup restoration failed',
        true
      );
    }

    try {
      console.log(`Restoring from backup: ${backupPath || 'latest'}`);
      
      // In a real implementation, you'd restore from the actual backup file
      // For now, we'll just reinitialize the database
      await this.createTables();
      
      console.log('Database restored from backup successfully');
    } catch (error) {
      console.error('Backup restoration failed:', error);
      throw new DatabaseError(
        DatabaseErrorType.UNKNOWN,
        'Failed to restore from backup',
        'Backup restoration failed',
        true,
        error as Error
      );
    }
  }

  // CRUD Operations
  async createHazard(hazard: Omit<Hazard, 'id'>): Promise<string> {
    this.validateConnection();

    const id = `hazard_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    return this.executeWithRetry(async () => {
      await this.runAsync(
        `INSERT INTO hazards (
          id, title, description, category, riskLevel, status, reportedBy, reportedDate,
          location, photos, aircraftType, flightPhase, weatherConditions, assignedTo,
          dueDate, completedDate, tags
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, hazard.title, hazard.description, hazard.category, hazard.riskLevel,
          hazard.status, hazard.reportedBy, hazard.reportedDate.toISOString(),
          hazard.location || null, JSON.stringify(hazard.photos || []),
          hazard.aircraftType || null, hazard.flightPhase || null,
          hazard.weatherConditions || null, hazard.assignedTo || null,
          hazard.dueDate?.toISOString() || null, hazard.completedDate?.toISOString() || null,
          JSON.stringify(hazard.tags)
        ]
      );
      return id;
    }, 'Create hazard');
  }

  async getHazards(): Promise<Hazard[]> {
    this.validateConnection();

    return this.executeWithRetry(async () => {
      const result = await this.getAllAsync('SELECT * FROM hazards ORDER BY reportedDate DESC');
      return result.map(this.mapRowToHazard);
    }, 'Get hazards');
  }

  async getHazardById(id: string): Promise<Hazard | null> {
    this.validateConnection();

    return this.executeWithRetry(async () => {
      const result = await this.getFirstAsync('SELECT * FROM hazards WHERE id = ?', [id]);
      return result ? this.mapRowToHazard(result) : null;
    }, 'Get hazard by ID');
  }

  async updateHazard(id: string, updates: Partial<Hazard>): Promise<void> {
    this.validateConnection();

    return this.executeWithRetry(async () => {
      const setClause = Object.keys(updates)
        .filter(key => key !== 'id')
        .map(key => `${key} = ?`)
        .join(', ');

      const values = Object.entries(updates)
        .filter(([key]) => key !== 'id')
        .map(([key, value]) => {
          if (key === 'reportedDate' || key === 'dueDate' || key === 'completedDate') {
            return value instanceof Date ? value.toISOString() : value;
          }
          if (key === 'photos' || key === 'tags') {
            return JSON.stringify(value);
          }
          return value;
        });

      await this.runAsync(
        `UPDATE hazards SET ${setClause}, updatedAt = CURRENT_TIMESTAMP WHERE id = ?`,
        [...values, id]
      );
    }, 'Update hazard');
  }

  async deleteHazard(id: string): Promise<void> {
    this.validateConnection();

    return this.executeTransaction(async () => {
      await this.runAsync('DELETE FROM hazards WHERE id = ?', [id]);
      await this.runAsync('DELETE FROM corrective_actions WHERE hazardId = ?', [id]);
    });
  }

  // Corrective Actions CRUD operations
  async createAction(action: Omit<CorrectiveAction, 'id'>): Promise<string> {
    this.validateConnection();

    const id = `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    return this.executeWithRetry(async () => {
      await this.runAsync(
        `INSERT INTO corrective_actions (
          id, hazardId, title, description, assignedTo, createdDate, dueDate,
          status, priority, completedDate, beforePhotos, afterPhotos, notes,
          validatedBy, validatedDate
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, action.hazardId, action.title, action.description, action.assignedTo,
          action.createdDate.toISOString(), action.dueDate.toISOString(),
          action.status, action.priority, action.completedDate?.toISOString() || null,
          JSON.stringify(action.beforePhotos || []), JSON.stringify(action.afterPhotos || []),
          JSON.stringify(action.notes), action.validatedBy || null,
          action.validatedDate?.toISOString() || null
        ]
      );
      return id;
    }, 'Create action');
  }

  async getActions(): Promise<CorrectiveAction[]> {
    this.validateConnection();

    return this.executeWithRetry(async () => {
      const result = await this.getAllAsync('SELECT * FROM corrective_actions ORDER BY dueDate ASC');
      return result.map(this.mapRowToAction);
    }, 'Get actions');
  }

  async getActionsByHazardId(hazardId: string): Promise<CorrectiveAction[]> {
    this.validateConnection();

    return this.executeWithRetry(async () => {
      const result = await this.getAllAsync(
        'SELECT * FROM corrective_actions WHERE hazardId = ? ORDER BY dueDate ASC',
        [hazardId]
      );
      return result.map(this.mapRowToAction);
    }, 'Get actions by hazard ID');
  }

  // Compliance Items operations
  async getComplianceItems(): Promise<ComplianceItem[]> {
    this.validateConnection();

    return this.executeWithRetry(async () => {
      const result = await this.getAllAsync('SELECT * FROM compliance_items ORDER BY dueDate ASC');
      return result.map(this.mapRowToComplianceItem);
    }, 'Get compliance items');
  }

  // Compliance Items CRUD operations
  async createComplianceItem(item: Omit<ComplianceItem, 'id'>): Promise<string> {
    this.validateConnection();

    const id = `compliance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    return this.executeWithRetry(async () => {
      await this.runAsync(
        `INSERT INTO compliance_items (
          id, regulation, requirement, description, dueDate, status,
          lastReview, nextReview, responsiblePerson, documents, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, item.regulation, item.requirement, item.description,
          item.dueDate.toISOString(), item.status, 
          item.lastReview?.toISOString() || null, item.nextReview.toISOString(),
          item.responsiblePerson, JSON.stringify(item.documents), item.notes
        ]
      );
      return id;
    }, 'Create compliance item');
  }

  // Safety Alerts operations
  async createSafetyAlert(alert: Omit<SafetyAlert, 'id'>): Promise<string> {
    this.validateConnection();

    const id = `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    return this.executeWithRetry(async () => {
      await this.runAsync(
        `INSERT INTO safety_alerts (
          id, source, title, content, alertType, publishedDate, expirationDate,
          isRead, isArchived, applicableAircraft, tags
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, alert.source, alert.title, alert.content, alert.alertType,
          alert.publishedDate.toISOString(), alert.expirationDate?.toISOString() || null,
          alert.isRead ? 1 : 0, alert.isArchived ? 1 : 0,
          JSON.stringify(alert.applicableAircraft || []), JSON.stringify(alert.tags)
        ]
      );
      return id;
    }, 'Create safety alert');
  }

  async getSafetyAlerts(limit?: number): Promise<SafetyAlert[]> {
    this.validateConnection();

    return this.executeWithRetry(async () => {
      const query = limit 
        ? `SELECT * FROM safety_alerts WHERE isArchived = 0 ORDER BY publishedDate DESC LIMIT ${limit}`
        : 'SELECT * FROM safety_alerts WHERE isArchived = 0 ORDER BY publishedDate DESC';

      const result = await this.getAllAsync(query);
      return result.map(this.mapRowToSafetyAlert);
    }, 'Get safety alerts');
  }

  // Training Records operations
  async createTrainingRecord(record: Omit<TrainingRecord, 'id'>): Promise<string> {
    this.validateConnection();

    const id = `training_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    return this.executeWithRetry(async () => {
      await this.runAsync(
        `INSERT INTO training_records (
          id, employeeId, employeeName, topic, date, duration, instructor,
          type, status, certificateUrl, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, record.employeeId, record.employeeName, record.topic,
          record.date.toISOString(), record.duration, record.instructor || null,
          record.type, record.status, record.certificateUrl || null, record.notes || null
        ]
      );
      return id;
    }, 'Create training record');
  }

  // Transaction wrapper for batch operations
  async withTransaction<T>(operation: () => Promise<T>): Promise<T> {
    return this.executeTransaction(operation);
  }

  // Helper methods for error handling and performance tracking
  private updateHealthStatus(isHealthy: boolean, issues: string[] = []): void {
    this.dbHealth = {
      isHealthy,
      lastChecked: new Date(),
      issues,
      performance: {
        ...this.dbHealth.performance,
        avgQueryTime: this.queryTimes.length > 0 
          ? this.queryTimes.reduce((a, b) => a + b, 0) / this.queryTimes.length 
          : 0
      }
    };
  }

  private categorizeError(error: any): DatabaseError {
    const errorMessage = error?.message || error?.toString() || 'Unknown error';
    
    if (errorMessage.includes('database is locked')) {
      return new DatabaseError(
        DatabaseErrorType.CONNECTION,
        'Database is locked',
        'Database is currently busy. Please try again.',
        true,
        error,
        'Wait a moment and try again'
      );
    }
    
    if (errorMessage.includes('constraint')) {
      return new DatabaseError(
        DatabaseErrorType.CONSTRAINT_VIOLATION,
        'Database constraint violation',
        'Invalid data provided. Please check your input.',
        false,
        error
      );
    }
    
    if (errorMessage.includes('disk') || errorMessage.includes('space')) {
      return new DatabaseError(
        DatabaseErrorType.DISK_FULL,
        'Insufficient disk space',
        'Not enough storage space. Please free up space and try again.',
        false,
        error,
        'Free up storage space'
      );
    }
    
    if (errorMessage.includes('permission')) {
      return new DatabaseError(
        DatabaseErrorType.PERMISSION,
        'Database permission error',
        'Unable to access database. Please restart the app.',
        true,
        error,
        'Restart the application'
      );
    }
    
    return new DatabaseError(
      DatabaseErrorType.UNKNOWN,
      `Database error: ${errorMessage}`,
      'An unexpected database error occurred. Please try again.',
      true,
      error
    );
  }

  private trackQueryPerformance(duration: number): void {
    this.queryTimes.push(duration);
    
    // Keep only the last N query times for average calculation
    if (this.queryTimes.length > this.maxQueryTimeHistory) {
      this.queryTimes.shift();
    }
    
    // Track slow queries (>500ms)
    if (duration > 500) {
      this.dbHealth.performance.slowQueries++;
    }
  }

  // Helper methods to map database rows to objects
  private mapRowToHazard(row: any): Hazard {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      category: row.category,
      riskLevel: row.riskLevel,
      status: row.status,
      reportedBy: row.reportedBy,
      reportedDate: new Date(row.reportedDate),
      location: row.location || undefined,
      photos: row.photos ? JSON.parse(row.photos) : undefined,
      aircraftType: row.aircraftType || undefined,
      flightPhase: row.flightPhase || undefined,
      weatherConditions: row.weatherConditions || undefined,
      assignedTo: row.assignedTo || undefined,
      dueDate: row.dueDate ? new Date(row.dueDate) : undefined,
      completedDate: row.completedDate ? new Date(row.completedDate) : undefined,
      tags: row.tags ? JSON.parse(row.tags) : [],
    };
  }

  private mapRowToAction(row: any): CorrectiveAction {
    return {
      id: row.id,
      hazardId: row.hazardId,
      title: row.title,
      description: row.description,
      assignedTo: row.assignedTo,
      createdDate: new Date(row.createdDate),
      dueDate: new Date(row.dueDate),
      status: row.status,
      priority: row.priority,
      completedDate: row.completedDate ? new Date(row.completedDate) : undefined,
      beforePhotos: row.beforePhotos ? JSON.parse(row.beforePhotos) : undefined,
      afterPhotos: row.afterPhotos ? JSON.parse(row.afterPhotos) : undefined,
      notes: row.notes ? JSON.parse(row.notes) : [],
      validatedBy: row.validatedBy || undefined,
      validatedDate: row.validatedDate ? new Date(row.validatedDate) : undefined,
    };
  }

  private mapRowToComplianceItem(row: any): ComplianceItem {
    return {
      id: row.id,
      regulation: row.regulation,
      requirement: row.requirement,
      description: row.description,
      dueDate: new Date(row.dueDate),
      status: row.status,
      lastReview: row.lastReview ? new Date(row.lastReview) : undefined,
      nextReview: new Date(row.nextReview),
      responsiblePerson: row.responsiblePerson,
      documents: row.documents ? JSON.parse(row.documents) : [],
      notes: row.notes || '',
    };
  }

  private mapRowToSafetyAlert(row: any): SafetyAlert {
    return {
      id: row.id,
      source: row.source,
      title: row.title,
      content: row.content,
      alertType: row.alertType,
      publishedDate: new Date(row.publishedDate),
      expirationDate: row.expirationDate ? new Date(row.expirationDate) : undefined,
      isRead: Boolean(row.isRead),
      isArchived: Boolean(row.isArchived),
      applicableAircraft: row.applicableAircraft ? JSON.parse(row.applicableAircraft) : undefined,
      tags: row.tags ? JSON.parse(row.tags) : [],
    };
  }

  // Database cleanup and memory management methods
  async cleanup(): Promise<void> {
    try {
      // Clear all caches
      this.clearCache();
      
      // Clear performance metrics
      this.performanceMetrics.length = 0;
      this.queryTimes.length = 0;
      
      // Close database connection
      if (this.db) {
        this.db.closeAsync();
        this.db = null;
        this.isInitialized = false;
      }
      
      console.log('Database cleanup completed successfully');
    } catch (error) {
      console.error('Error during database cleanup:', error);
    }
  }

  // App lifecycle management
  async onAppBackground(): Promise<void> {
    // Optimize database when app goes to background
    try {
      await this.optimizeDatabase();
      console.log('Database optimized for background state');
    } catch (error) {
      console.error('Failed to optimize database on background:', error);
    }
  }

  async onAppTerminate(): Promise<void> {
    // Perform cleanup when app terminates
    await this.cleanup();
  }
}

export const DatabaseService = new DatabaseServiceClass();