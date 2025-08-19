export interface Hazard {
  id: string;
  title: string;
  description: string;
  category: HazardCategory;
  riskLevel: RiskLevel;
  status: HazardStatus;
  reportedBy: string;
  reportedDate: Date;
  location?: string;
  photos?: string[];
  aircraftType?: string;
  flightPhase?: FlightPhase;
  weatherConditions?: string;
  assignedTo?: string;
  dueDate?: Date;
  completedDate?: Date;
  tags: string[];
}

export interface CorrectiveAction {
  id: string;
  hazardId: string;
  title: string;
  description: string;
  assignedTo: string;
  createdDate: Date;
  dueDate: Date;
  status: ActionStatus;
  priority: Priority;
  completedDate?: Date;
  beforePhotos?: string[];
  afterPhotos?: string[];
  notes: string[];
  validatedBy?: string;
  validatedDate?: Date;
}

export interface ComplianceItem {
  id: string;
  regulation: string;
  requirement: string;
  description: string;
  dueDate: Date;
  status: ComplianceStatus;
  lastReview?: Date;
  nextReview: Date;
  responsiblePerson: string;
  documents: string[];
  notes: string;
}

export interface SafetyAlert {
  id: string;
  source: AlertSource;
  title: string;
  content: string;
  alertType: AlertType;
  publishedDate: Date;
  expirationDate?: Date;
  isRead: boolean;
  isArchived: boolean;
  applicableAircraft?: string[];
  tags: string[];
}

export interface TrainingRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  topic: string;
  date: Date;
  duration: number; // minutes
  instructor?: string;
  type: TrainingType;
  status: TrainingStatus;
  certificateUrl?: string;
  notes?: string;
}

export interface Report {
  id: string;
  type: ReportType;
  title: string;
  generatedDate: Date;
  period: {
    start: Date;
    end: Date;
  };
  data: any;
  fileUrl?: string;
}

export type HazardCategory = 
  | 'Flight Operations' 
  | 'Maintenance' 
  | 'Ground Operations' 
  | 'Weather' 
  | 'Human Factors' 
  | 'Security' 
  | 'Other';

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export type HazardStatus = 
  | 'Open' 
  | 'Under Review' 
  | 'Action Assigned' 
  | 'In Progress' 
  | 'Completed' 
  | 'Closed';

export type FlightPhase = 
  | 'Pre-flight' 
  | 'Taxi' 
  | 'Takeoff' 
  | 'Climb' 
  | 'Cruise' 
  | 'Descent' 
  | 'Approach' 
  | 'Landing' 
  | 'Post-flight';

export type ActionStatus = 
  | 'Pending' 
  | 'In Progress' 
  | 'Completed' 
  | 'Overdue' 
  | 'Cancelled';

export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';

export type ComplianceStatus = 
  | 'Compliant' 
  | 'Due Soon' 
  | 'Overdue' 
  | 'Not Applicable';

export type AlertSource = 
  | 'FAA SAFO' 
  | 'FAA SAIB' 
  | 'NTSB' 
  | 'OEM' 
  | 'Internal' 
  | 'Industry';

export type AlertType = 
  | 'Safety Alert' 
  | 'Airworthiness Directive' 
  | 'Service Bulletin' 
  | 'Weather Advisory' 
  | 'NOTAM' 
  | 'Training Update';

export type TrainingType = 
  | 'Initial' 
  | 'Recurrent' 
  | 'Proficiency Check' 
  | 'Safety Meeting' 
  | 'Online Course' 
  | 'Simulator';

export type TrainingStatus = 
  | 'Completed' 
  | 'In Progress' 
  | 'Scheduled' 
  | 'Overdue' 
  | 'Cancelled';

export type ReportType = 
  | 'Monthly Safety' 
  | 'Quarterly Review' 
  | 'Annual SMS' 
  | 'Hazard Analysis' 
  | 'Action Summary' 
  | 'Compliance Status';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export type UserRole = 
  | 'Safety Manager' 
  | 'Pilot' 
  | 'Mechanic' 
  | 'Ground Crew' 
  | 'Administrator';

export interface AppSettings {
  organizationName: string;
  certificateNumber: string;
  aircraftTypes: string[];
  darkMode: boolean;
  notifications: boolean;
  syncEnabled: boolean;
  autoBackup: boolean;
}

// Error state management types
export interface AppError {
  id: string;
  type: 'database' | 'network' | 'permission' | 'storage' | 'unknown';
  title: string;
  message: string;
  isRecoverable: boolean;
  suggestedAction?: string;
  timestamp: Date;
  dismissed: boolean;
  retryAction?: string;
}

export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface DatabaseStatus {
  isConnected: boolean;
  isHealthy: boolean;
  lastHealthCheck?: Date;
  backupAvailable: boolean;
  issues: string[];
}