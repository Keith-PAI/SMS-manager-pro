# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SMS Manager Pro is a comprehensive Safety Management System (SMS) mobile application designed specifically for single safety managers at small aviation operators. The app helps implement effective SMS programs that comply with 14 CFR Part 5 and FAA Advisory Circular AC 120-92D guidance.

## Technology Stack

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **UI Library**: React Native Paper (Material Design)
- **Navigation**: React Navigation 6
- **Database**: SQLite with Expo SQLite
- **State Management**: React Context API
- **Charts**: React Native Chart Kit
- **Notifications**: Expo Notifications

## Common Development Commands

```bash
# Start development server
npm start

# Run on platforms
npm run android
npm run ios  
npm run web

# Development tools
npm run lint          # ESLint code analysis
npm run typecheck     # TypeScript type checking
npm test             # Jest testing

# Database testing
npm run test:db              # Run all database tests
npm run test:db:coverage     # Run with coverage report
npm run test:db:watch        # Run in watch mode
npm run test:unit           # Run unit tests only
npm run test:integration    # Run integration tests only
npm run test:performance    # Run performance benchmarks

# Build for production
npm run build:android
npm run build:ios
```

## Architecture Overview

### Core Services
- **DatabaseService**: Production-ready SQLite operations with comprehensive error handling, performance optimization, and data integrity
  - Full CRUD operations for all data types (hazards, actions, compliance items, safety alerts, training records)
  - Transaction support with ACID compliance
  - Database health monitoring and performance tracking
  - Backup and recovery systems
  - LRU caching with automatic invalidation
  - Migration support for schema versioning
- **NotificationService**: Push notifications and reminders
- **AIService**: Risk assessment, tag suggestions, and intelligent features

### Navigation Structure
- **Tab Navigator**: Main app navigation (Dashboard, Hazards, Actions, Compliance, Reports, Settings)
- **Stack Navigator**: Screen transitions and modals
- **Deep Linking**: Support for hazard/action detail navigation

### Data Flow
1. **Local-First**: SQLite database for offline capability
2. **Context API**: Global state management (user, settings, sync status)
3. **Async Operations**: All database operations are async with proper error handling

### Screen Architecture
- **Dashboard**: Overview with statistics and recent items
- **Hazard Registry**: List, filter, search, and manage hazards
- **Action Tracking**: Corrective action management with progress tracking
- **Compliance**: Regulatory compliance monitoring and alerts
- **Reports**: Analytics and exportable reports
- **Settings**: Configuration and data management

## Key Features Implementation

### Smart Hazard Registry
- Form-based reporting with validation
- AI-powered risk assessment
- Photo upload and management
- Voice-to-text simulation
- Advanced filtering and search

### Intelligent Action Tracking  
- Kanban-style interface
- Progress visualization
- Before/after photo validation
- Automated notifications
- Due date management

### Compliance Dashboard
- Real-time status tracking
- Automated reminders
- External alert integration
- Document management

### Offline Functionality
- SQLite for local storage
- Sync status management
- Background data operations
- Conflict resolution strategies

## Code Style Guidelines

### TypeScript Usage
- Strict type checking enabled
- Interface definitions in `src/types/index.ts`
- Proper error handling with try-catch blocks
- Async/await for database operations

### React Native Patterns
- Functional components with hooks
- React Context for global state
- Material Design with React Native Paper
- Responsive design considerations

### Database Patterns
- Normalized schema design with optimized indexes
- Comprehensive error handling with retry logic and recovery mechanisms
- Transaction support for complex operations with ACID compliance
- Data validation before storage with constraint enforcement
- Performance monitoring and query optimization
- LRU caching for frequently accessed data
- Backup and restore functionality for disaster recovery

## Testing Approach

### Database Testing Infrastructure
- **Unit Tests**: Complete CRUD operation testing with error scenarios
- **Integration Tests**: Full workflow testing with data relationship validation
- **Performance Tests**: Benchmarking with realistic load simulation
- **Coverage Reports**: Comprehensive test coverage analysis
- **Continuous Testing**: Watch mode for development workflow

### Sample Data
- `src/utils/sampleData.ts` contains comprehensive sample data with proper foreign key relationships
- Initialize with `initializeSampleData()` for development (now with transaction support)
- Includes realistic aviation safety scenarios with referential integrity
- Dynamic ID generation ensures proper hazard-action relationships

### Error Handling & Recovery
- Comprehensive error categorization (CONNECTION, CONSTRAINT_VIOLATION, DATA_CORRUPTION, etc.)
- Exponential backoff retry mechanisms for transient failures
- Database corruption detection and automatic recovery
- User-friendly error messages with suggested recovery actions
- Graceful degradation for offline scenarios with backup functionality

## Database Architecture & Performance

### Production-Ready Features
- **Connection Management**: Robust initialization with health monitoring and lifecycle management
- **Performance Optimization**: 20+ strategic indexes for optimal query performance (<25ms average)
- **Caching System**: LRU cache with automatic invalidation (5-minute TTL, <5ms cache hits)
- **Transaction Support**: Full ACID compliance with atomic operations and rollback capability
- **Error Recovery**: Intelligent retry logic with exponential backoff and corruption recovery
- **Backup & Restore**: Automated backup creation and disaster recovery workflows

### Schema Management
- **Version Control**: Database schema versioning with migration support
- **Referential Integrity**: Foreign key constraints with CASCADE operations
- **Data Validation**: Pre-storage validation with constraint enforcement
- **Index Strategy**: Composite indexes for complex query patterns and performance optimization

### Performance Benchmarks
- **Database Initialization**: <1 second startup time
- **Single Record Queries**: <25ms with indexes, <5ms with cache hits
- **Batch Operations**: <25ms per record average for bulk operations
- **Memory Management**: Configurable cache limits with LRU eviction
- **Background Optimization**: Automatic VACUUM and ANALYZE operations

### Monitoring & Analytics
- **Health Monitoring**: Real-time connection status and performance tracking
- **Query Analytics**: Slow query detection (>500ms threshold) with optimization suggestions
- **Resource Usage**: Memory and storage utilization monitoring
- **Error Tracking**: Comprehensive error categorization and recovery metrics

## Regulatory Compliance Context

The app addresses specific FAA requirements:
- **14 CFR Part 5**: SMS implementation requirements
- **AC 120-92D**: SMS guidance for service providers
- **Part 91.409**: Inspection requirements
- **Part 61.57**: Pilot currency requirements

## Development Notes

### Adding New Features
1. Define TypeScript interfaces in `src/types/`
2. Implement database operations in `DatabaseService`
3. Create screen components following existing patterns
4. Add navigation routes if needed
5. Update sample data for testing

### AI Service Integration
- AIService provides intelligent suggestions
- Risk level assessment based on content analysis
- Tag generation from hazard descriptions
- Corrective action recommendations

### Notification System
- Schedule reminders for actions and compliance
- High-risk hazard alerts
- Customizable notification preferences
- Background processing support

When working with this codebase, prioritize safety and regulatory compliance, maintain offline-first functionality, and follow the established patterns for consistency.