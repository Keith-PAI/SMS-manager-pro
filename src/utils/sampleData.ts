import { 
  Hazard, 
  CorrectiveAction, 
  ComplianceItem, 
  SafetyAlert, 
  TrainingRecord,
  HazardCategory,
  RiskLevel,
  HazardStatus,
  ActionStatus,
  Priority,
  ComplianceStatus,
  AlertSource,
  AlertType,
  TrainingType,
  TrainingStatus,
  FlightPhase
} from '../types';
import { DatabaseService } from '../services/DatabaseService';

export const sampleHazards: Omit<Hazard, 'id'>[] = [
  {
    title: 'Bird Strike During Approach',
    description: 'Aircraft experienced bird strike on final approach to runway 09. Bird contact occurred at approximately 500 feet AGL. Minimal damage observed to radome, no immediate flight safety impact. Continued approach and landed normally.',
    category: 'Flight Operations' as HazardCategory,
    riskLevel: 'High' as RiskLevel,
    status: 'Under Review' as HazardStatus,
    reportedBy: 'Captain J. Smith',
    reportedDate: new Date('2024-01-15T14:30:00Z'),
    location: 'Runway 09, KORD',
    aircraftType: 'Boeing 737-800',
    flightPhase: 'Approach' as FlightPhase,
    weatherConditions: 'Clear, winds 090/15',
    tags: ['wildlife', 'approach', 'aircraft-damage'],
  },
  {
    title: 'Fuel Leak During Preflight',
    description: 'During preflight inspection, pilot discovered fuel leak from left wing fuel drain. Approximately 2-3 drops per minute observed. Maintenance called immediately. Flight delayed pending inspection and repair.',
    category: 'Maintenance' as HazardCategory,
    riskLevel: 'Critical' as RiskLevel,
    status: 'Action Assigned' as HazardStatus,
    reportedBy: 'First Officer M. Johnson',
    reportedDate: new Date('2024-01-14T08:15:00Z'),
    location: 'Gate 12, Terminal A',
    aircraftType: 'Cessna 172',
    flightPhase: 'Pre-flight' as FlightPhase,
    weatherConditions: 'Overcast, light rain',
    assignedTo: 'Maintenance Manager',
    tags: ['fuel-system', 'preflight', 'maintenance-required'],
  },
  {
    title: 'Ground Crew Communication Issue',
    description: 'Ground crew member used incorrect hand signals during pushback operation. Confusion resulted in momentary uncertainty about pushback direction. No damage occurred, but potential for miscommunication identified.',
    category: 'Ground Operations' as HazardCategory,
    riskLevel: 'Medium' as RiskLevel,
    status: 'In Progress' as HazardStatus,
    reportedBy: 'Ground Supervisor',
    reportedDate: new Date('2024-01-13T16:45:00Z'),
    location: 'Gate 5, Ramp Area',
    flightPhase: 'Taxi' as FlightPhase,
    weatherConditions: 'Clear, calm winds',
    assignedTo: 'Ground Operations Manager',
    tags: ['communication', 'ground-ops', 'training'],
  },
  {
    title: 'Ice Accumulation on Wings',
    description: 'Pilot observed ice accumulation on wing leading edges during taxi. Ground deicing was performed, but process took longer than expected due to continued precipitation. Departure delayed 45 minutes.',
    category: 'Weather' as HazardCategory,
    riskLevel: 'High' as RiskLevel,
    status: 'Closed' as HazardStatus,
    reportedBy: 'Captain R. Williams',
    reportedDate: new Date('2024-01-10T06:30:00Z'),
    location: 'Taxiway B, KMDW',
    aircraftType: 'Embraer E175',
    flightPhase: 'Taxi' as FlightPhase,
    weatherConditions: 'Freezing rain, temp 28°F',
    completedDate: new Date('2024-01-12T10:00:00Z'),
    tags: ['icing', 'weather', 'deicing'],
  },
];

export const sampleActions: Omit<CorrectiveAction, 'id'>[] = [
  {
    hazardId: 'hazard_1',
    title: 'Inspect Radome for Bird Strike Damage',
    description: 'Conduct detailed inspection of radome for structural damage from bird strike. Check for cracks, dents, or other damage that could affect aircraft systems or aerodynamics. Document findings with photos.',
    assignedTo: 'Maintenance Manager',
    createdDate: new Date('2024-01-15T15:00:00Z'),
    dueDate: new Date('2024-01-17T17:00:00Z'),
    status: 'In Progress' as ActionStatus,
    priority: 'High' as Priority,
    notes: ['Initial visual inspection completed', 'No obvious structural damage visible'],
  },
  {
    hazardId: 'hazard_2',
    title: 'Repair Fuel System Leak',
    description: 'Identify source of fuel leak and perform necessary repairs. Replace seals, gaskets, or components as required. Test system for proper operation and leak-free performance.',
    assignedTo: 'Chief Mechanic',
    createdDate: new Date('2024-01-14T08:30:00Z'),
    dueDate: new Date('2024-01-14T12:00:00Z'),
    status: 'Completed' as ActionStatus,
    priority: 'Critical' as Priority,
    completedDate: new Date('2024-01-14T11:30:00Z'),
    notes: ['Replaced fuel drain valve', 'System tested leak-free', 'Aircraft returned to service'],
    validatedBy: 'Quality Assurance Manager',
    validatedDate: new Date('2024-01-14T12:00:00Z'),
  },
  {
    hazardId: 'hazard_3',
    title: 'Conduct Ground Crew Refresher Training',
    description: 'Organize refresher training session for all ground crew members on proper hand signals and communication procedures during aircraft ground operations.',
    assignedTo: 'Ground Operations Manager',
    createdDate: new Date('2024-01-13T17:00:00Z'),
    dueDate: new Date('2024-01-20T17:00:00Z'),
    status: 'Pending' as ActionStatus,
    priority: 'Medium' as Priority,
    notes: ['Training materials being prepared', 'Scheduling sessions for all shifts'],
  },
];

export const sampleComplianceItems: Omit<ComplianceItem, 'id'>[] = [
  {
    regulation: '14 CFR Part 5',
    requirement: 'Annual SMS Review',
    description: 'Conduct comprehensive annual review of Safety Management System effectiveness, including hazard identification processes, risk assessment procedures, and safety assurance activities.',
    dueDate: new Date('2024-03-31T23:59:59Z'),
    status: 'Due Soon' as ComplianceStatus,
    lastReview: new Date('2023-03-15T10:00:00Z'),
    nextReview: new Date('2024-03-31T23:59:59Z'),
    responsiblePerson: 'Safety Manager',
    documents: ['SMS Manual', 'Annual Review Checklist', 'Previous Review Results'],
    notes: 'Review should include analysis of all hazards reported in past year and effectiveness of corrective actions.',
  },
  {
    regulation: '14 CFR Part 91.409',
    requirement: '100-Hour Inspection',
    description: 'Aircraft must receive 100-hour inspection as required by regulation for aircraft used for commercial operations.',
    dueDate: new Date('2024-02-15T23:59:59Z'),
    status: 'Compliant' as ComplianceStatus,
    lastReview: new Date('2024-01-10T14:00:00Z'),
    nextReview: new Date('2024-02-15T23:59:59Z'),
    responsiblePerson: 'Maintenance Manager',
    documents: ['Inspection Checklist', 'Maintenance Records', 'Airworthiness Certificate'],
    notes: 'Next inspection scheduled for aircraft N12345.',
  },
  {
    regulation: '14 CFR Part 61.57',
    requirement: 'Pilot Currency Requirements',
    description: 'Ensure all pilots maintain currency requirements including recent flight experience and instrument proficiency checks.',
    dueDate: new Date('2024-01-30T23:59:59Z'),
    status: 'Overdue' as ComplianceStatus,
    nextReview: new Date('2024-01-30T23:59:59Z'),
    responsiblePerson: 'Chief Pilot',
    documents: ['Pilot Records', 'Training Records', 'Medical Certificates'],
    notes: 'Two pilots require instrument proficiency checks.',
  },
];

export const sampleSafetyAlerts: Omit<SafetyAlert, 'id'>[] = [
  {
    source: 'FAA SAFO' as AlertSource,
    title: 'Winter Weather Operations - Ice Crystal Icing',
    content: 'Recent incidents have highlighted the hazard of ice crystal icing in high altitude cruise flight. Pilots should be aware of atmospheric conditions conducive to ice crystal formation and appropriate response procedures.',
    alertType: 'Safety Alert' as AlertType,
    publishedDate: new Date('2024-01-12T10:00:00Z'),
    expirationDate: new Date('2024-04-12T10:00:00Z'),
    isRead: false,
    isArchived: false,
    applicableAircraft: ['All turbine aircraft'],
    tags: ['weather', 'icing', 'high-altitude'],
  },
  {
    source: 'FAA SAIB' as AlertSource,
    title: 'Engine Oil Pressure Fluctuations',
    content: 'Several reports of engine oil pressure fluctuations during flight operations. Operators should monitor oil pressure indications closely and follow manufacturer guidance for abnormal indications.',
    alertType: 'Service Bulletin' as AlertType,
    publishedDate: new Date('2024-01-10T14:30:00Z'),
    isRead: true,
    isArchived: false,
    applicableAircraft: ['Lycoming IO-360', 'Lycoming IO-540'],
    tags: ['engine', 'oil-pressure', 'monitoring'],
  },
  {
    source: 'NTSB' as AlertSource,
    title: 'Runway Incursion Prevention',
    content: 'Recent runway incursion incidents emphasize the importance of clear communication between pilots and air traffic control. Enhanced awareness and standardized phraseology are critical for safe ground operations.',
    alertType: 'Safety Alert' as AlertType,
    publishedDate: new Date('2024-01-08T09:00:00Z'),
    isRead: true,
    isArchived: false,
    tags: ['runway-safety', 'communication', 'ground-ops'],
  },
];

export const sampleTrainingRecords: Omit<TrainingRecord, 'id'>[] = [
  {
    employeeId: 'emp_001',
    employeeName: 'Captain J. Smith',
    topic: 'Crew Resource Management',
    date: new Date('2024-01-05T09:00:00Z'),
    duration: 480, // 8 hours
    instructor: 'Training Manager',
    type: 'Recurrent' as TrainingType,
    status: 'Completed' as TrainingStatus,
    notes: 'Excellent participation, demonstrated strong leadership skills.',
  },
  {
    employeeId: 'emp_002',
    employeeName: 'First Officer M. Johnson',
    topic: 'Emergency Procedures',
    date: new Date('2024-01-12T10:00:00Z'),
    duration: 240, // 4 hours
    instructor: 'Safety Manager',
    type: 'Initial' as TrainingType,
    status: 'Completed' as TrainingStatus,
    notes: 'Performed well in simulator scenarios.',
  },
  {
    employeeId: 'emp_003',
    employeeName: 'Maintenance Tech A. Brown',
    topic: 'Human Factors in Maintenance',
    date: new Date('2024-01-20T14:00:00Z'),
    duration: 180, // 3 hours
    type: 'Safety Meeting' as TrainingType,
    status: 'Scheduled' as TrainingStatus,
  },
];

export const initializeSampleData = async () => {
  try {
    console.log('Initializing sample data...');
    
    await DatabaseService.withTransaction(async () => {
      // Create sample hazards and capture their IDs
      const hazardIds: string[] = [];
      for (let i = 0; i < sampleHazards.length; i++) {
        const hazardData = sampleHazards[i];
        const id = await DatabaseService.createHazard(hazardData);
        hazardIds.push(id);
        console.log(`Created hazard ${i}: "${hazardData.title}" with ID: ${id}`);
      }
      
      // Create sample actions with correct hazard IDs
      // Map the hardcoded hazard references to actual IDs
      const actionHazardMap: { [key: string]: number } = {
        'hazard_1': 0, // Bird Strike -> first hazard
        'hazard_2': 1, // Fuel Leak -> second hazard  
        'hazard_3': 2, // Ground Crew Communication -> third hazard
      };
      
      for (const actionData of sampleActions) {
        const hazardIndex = actionHazardMap[actionData.hazardId];
        if (hazardIndex !== undefined && hazardIds[hazardIndex]) {
          const actionWithCorrectHazardId = {
            ...actionData,
            hazardId: hazardIds[hazardIndex]
          };
          const actionId = await DatabaseService.createAction(actionWithCorrectHazardId);
          console.log(`Created action "${actionData.title}" with ID: ${actionId}, linked to hazard ID: ${hazardIds[hazardIndex]}`);
        } else {
          console.warn(`Skipping action with invalid hazardId: ${actionData.hazardId}`);
        }
      }
      
      // Create sample compliance items
      for (const complianceData of sampleComplianceItems) {
        await DatabaseService.createComplianceItem(complianceData);
      }
      
      // Create sample safety alerts
      for (const alertData of sampleSafetyAlerts) {
        await DatabaseService.createSafetyAlert(alertData);
      }
      
      // Create sample training records
      for (const trainingData of sampleTrainingRecords) {
        await DatabaseService.createTrainingRecord(trainingData);
      }
    });
    
    console.log('Sample data initialized successfully');
  } catch (error) {
    console.error('Failed to initialize sample data:', error);
    throw error;
  }
};

export const getSampleAircraftTypes = (): string[] => [
  'Boeing 737-800',
  'Boeing 737 MAX 8',
  'Airbus A320',
  'Airbus A321',
  'Embraer E175',
  'Bombardier CRJ-900',
  'Cessna 172',
  'Cessna 182',
  'Piper Cherokee',
  'King Air 350',
];

export const getSampleSafetyTopics = (): string[] => [
  'Runway Safety and Incursion Prevention',
  'Weather Hazards and Decision Making',
  'Fatigue Management',
  'Communication and Crew Resource Management',
  'Emergency Response Procedures',
  'Ground Handling Safety',
  'Maintenance Safety Practices',
  'Security Awareness',
  'Wildlife Hazard Management',
  'Human Factors in Aviation Safety',
];

// Validation function to check sample data integrity
export const validateSampleDataIntegrity = async (): Promise<boolean> => {
  try {
    console.log('Validating sample data integrity...');
    
    const hazards = await DatabaseService.getHazards();
    const actions = await DatabaseService.getActions();
    
    console.log(`Found ${hazards.length} hazards and ${actions.length} actions`);
    
    let validActions = 0;
    for (const action of actions) {
      const associatedHazard = hazards.find(h => h.id === action.hazardId);
      if (associatedHazard) {
        validActions++;
        console.log(`✓ Action "${action.title}" is correctly linked to hazard "${associatedHazard.title}"`);
      } else {
        console.error(`✗ Action "${action.title}" has invalid hazardId: ${action.hazardId}`);
      }
    }
    
    const isValid = validActions === actions.length;
    console.log(`Sample data integrity check: ${isValid ? 'PASSED' : 'FAILED'} (${validActions}/${actions.length} valid action links)`);
    
    return isValid;
  } catch (error) {
    console.error('Failed to validate sample data integrity:', error);
    return false;
  }
};