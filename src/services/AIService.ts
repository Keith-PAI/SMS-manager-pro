import { Hazard, HazardCategory, RiskLevel, FlightPhase } from '../types';

// Simulated AI service - in production, this would integrate with actual AI APIs
class AIServiceClass {
  
  /**
   * AI-powered risk scoring based on hazard characteristics
   */
  suggestRiskLevel(hazardData: {
    title: string;
    description: string;
    category: HazardCategory;
    flightPhase?: FlightPhase;
    weatherConditions?: string;
    aircraftType?: string;
  }): { suggestedRisk: RiskLevel; confidence: number; reasoning: string } {
    
    let riskScore = 2; // Default medium risk (1=Low, 2=Medium, 3=High, 4=Critical)
    let reasoning = '';
    
    const title = hazardData.title.toLowerCase();
    const description = hazardData.description.toLowerCase();
    const combined = `${title} ${description}`;
    
    // Critical indicators
    const criticalKeywords = ['fire', 'explosion', 'structural failure', 'engine failure', 'emergency landing', 'evacuation'];
    if (criticalKeywords.some(keyword => combined.includes(keyword))) {
      riskScore = 4;
      reasoning = 'Contains critical safety keywords indicating immediate flight safety impact.';
    }
    
    // High risk indicators
    else if (combined.includes('bird strike') && (hazardData.flightPhase === 'Takeoff' || hazardData.flightPhase === 'Landing')) {
      riskScore = 3;
      reasoning = 'Bird strike during critical flight phase poses significant safety risk.';
    }
    else if (combined.includes('fuel leak') || combined.includes('hydraulic leak')) {
      riskScore = 4;
      reasoning = 'Fuel or hydraulic leaks pose immediate safety risks requiring urgent attention.';
    }
    else if (combined.includes('severe turbulence') || combined.includes('windshear')) {
      riskScore = 3;
      reasoning = 'Severe weather conditions pose high risk to flight operations.';
    }
    else if (combined.includes('runway incursion') || combined.includes('near miss')) {
      riskScore = 3;
      reasoning = 'Ground collision risks require immediate attention and investigation.';
    }
    
    // Medium risk indicators
    else if (hazardData.category === 'Maintenance' && combined.includes('worn') || combined.includes('corroded')) {
      riskScore = 2;
      reasoning = 'Maintenance issues require attention but may not pose immediate flight risk.';
    }
    else if (combined.includes('communication') && hazardData.category === 'Ground Operations') {
      riskScore = 2;
      reasoning = 'Communication issues in ground operations can lead to incidents if not addressed.';
    }
    
    // Weather-related adjustments
    if (hazardData.weatherConditions) {
      const weather = hazardData.weatherConditions.toLowerCase();
      if (weather.includes('icing') || weather.includes('freezing')) {
        riskScore = Math.max(riskScore, 3);
        reasoning = 'Icing conditions significantly increase operational risk.';
      }
      if (weather.includes('low visibility') || weather.includes('fog')) {
        riskScore = Math.max(riskScore, 2);
      }
    }
    
    // Flight phase adjustments
    if (hazardData.flightPhase === 'Takeoff' || hazardData.flightPhase === 'Landing') {
      riskScore = Math.min(riskScore + 1, 4); // Increase risk for critical phases
      reasoning += ' Critical flight phase increases risk level.';
    }
    
    const riskLevels: RiskLevel[] = ['Low', 'Medium', 'High', 'Critical'];
    const suggestedRisk = riskLevels[riskScore - 1];
    
    // Calculate confidence based on keyword matches and specificity
    let confidence = 0.7; // Base confidence
    if (criticalKeywords.some(keyword => combined.includes(keyword))) confidence = 0.95;
    else if (combined.includes('bird strike') || combined.includes('fuel leak')) confidence = 0.9;
    else if (hazardData.weatherConditions || hazardData.flightPhase) confidence = 0.8;
    
    return {
      suggestedRisk,
      confidence: Math.round(confidence * 100) / 100,
      reasoning: reasoning || 'Risk assessment based on hazard category and operational context.'
    };
  }

  /**
   * Generate smart tags based on hazard content
   */
  suggestTags(hazardData: {
    title: string;
    description: string;
    category: HazardCategory;
    flightPhase?: FlightPhase;
    weatherConditions?: string;
    aircraftType?: string;
    location?: string;
  }): string[] {
    const tags: Set<string> = new Set();
    const combined = `${hazardData.title} ${hazardData.description}`.toLowerCase();
    
    // Category-based tags
    tags.add(hazardData.category.toLowerCase().replace(/ /g, '-'));
    
    // Flight phase tags
    if (hazardData.flightPhase) {
      tags.add(hazardData.flightPhase.toLowerCase());
    }
    
    // Weather tags
    if (hazardData.weatherConditions) {
      const weather = hazardData.weatherConditions.toLowerCase();
      if (weather.includes('ice') || weather.includes('freezing')) tags.add('icing');
      if (weather.includes('wind')) tags.add('wind');
      if (weather.includes('rain')) tags.add('precipitation');
      if (weather.includes('fog') || weather.includes('visibility')) tags.add('visibility');
    }
    
    // Content-based tags
    const tagMap = {
      'bird': 'wildlife',
      'fuel': 'fuel-system',
      'engine': 'propulsion',
      'landing gear': 'landing-gear',
      'communication': 'communications',
      'navigation': 'avionics',
      'hydraulic': 'hydraulics',
      'electrical': 'electrical-system',
      'tire': 'landing-gear',
      'brake': 'landing-gear',
      'runway': 'airport-ops',
      'taxi': 'ground-ops',
      'maintenance': 'mx-related',
      'inspection': 'inspection',
      'training': 'human-factors',
      'fatigue': 'human-factors',
      'emergency': 'emergency-response',
      'security': 'security',
    };
    
    Object.entries(tagMap).forEach(([keyword, tag]) => {
      if (combined.includes(keyword)) {
        tags.add(tag);
      }
    });
    
    // Location-based tags
    if (hazardData.location) {
      const location = hazardData.location.toLowerCase();
      if (location.includes('runway')) tags.add('runway');
      if (location.includes('gate') || location.includes('ramp')) tags.add('ramp-ops');
      if (location.includes('hangar')) tags.add('maintenance');
    }
    
    // Aircraft type tags
    if (hazardData.aircraftType) {
      const aircraft = hazardData.aircraftType.toLowerCase();
      if (aircraft.includes('boeing') || aircraft.includes('airbus')) tags.add('commercial-aircraft');
      if (aircraft.includes('cessna') || aircraft.includes('piper')) tags.add('general-aviation');
    }
    
    return Array.from(tags).slice(0, 8); // Limit to 8 tags
  }

  /**
   * Generate corrective action suggestions based on hazard analysis
   */
  suggestCorrectiveActions(hazard: Hazard): Array<{
    title: string;
    description: string;
    priority: 'Low' | 'Medium' | 'High' | 'Critical';
    estimatedDays: number;
  }> {
    const actions: Array<{
      title: string;
      description: string;
      priority: 'Low' | 'Medium' | 'High' | 'Critical';
      estimatedDays: number;
    }> = [];
    
    const combined = `${hazard.title} ${hazard.description}`.toLowerCase();
    
    // Bird strike actions
    if (combined.includes('bird strike')) {
      actions.push({
        title: 'Inspect Aircraft for Damage',
        description: 'Conduct thorough inspection of aircraft structure, engines, and systems for bird strike damage.',
        priority: hazard.riskLevel as any,
        estimatedDays: 1
      });
      actions.push({
        title: 'Review Wildlife Hazard Management',
        description: 'Review and update wildlife hazard management procedures for this airport.',
        priority: 'Medium',
        estimatedDays: 14
      });
    }
    
    // Fuel system issues
    if (combined.includes('fuel leak') || combined.includes('fuel system')) {
      actions.push({
        title: 'Emergency Fuel System Inspection',
        description: 'Immediate inspection and repair of fuel system components to eliminate leak.',
        priority: 'Critical',
        estimatedDays: 1
      });
      actions.push({
        title: 'Review Fuel System Maintenance',
        description: 'Review maintenance procedures for fuel system components and update as needed.',
        priority: 'High',
        estimatedDays: 7
      });
    }
    
    // Communication issues
    if (combined.includes('communication') || combined.includes('radio')) {
      actions.push({
        title: 'Communication Equipment Check',
        description: 'Test and verify all communication equipment is functioning properly.',
        priority: 'High',
        estimatedDays: 1
      });
      actions.push({
        title: 'Communication Procedures Training',
        description: 'Provide refresher training on communication procedures and phraseology.',
        priority: 'Medium',
        estimatedDays: 7
      });
    }
    
    // Weather-related issues
    if (hazard.category === 'Weather' || combined.includes('weather')) {
      actions.push({
        title: 'Weather Decision-Making Review',
        description: 'Review weather decision-making procedures and minimum operating conditions.',
        priority: 'Medium',
        estimatedDays: 7
      });
      actions.push({
        title: 'Weather Equipment Calibration',
        description: 'Calibrate and test weather detection and reporting equipment.',
        priority: 'Medium',
        estimatedDays: 3
      });
    }
    
    // Ground operations
    if (hazard.category === 'Ground Operations') {
      actions.push({
        title: 'Ground Operations Procedure Review',
        description: 'Review and update ground operations procedures to prevent recurrence.',
        priority: 'Medium',
        estimatedDays: 14
      });
      actions.push({
        title: 'Ground Crew Retraining',
        description: 'Conduct refresher training for ground crew on proper procedures and safety.',
        priority: 'High',
        estimatedDays: 7
      });
    }
    
    // Human factors
    if (combined.includes('fatigue') || combined.includes('human factor') || combined.includes('crew')) {
      actions.push({
        title: 'Fatigue Risk Assessment',
        description: 'Conduct fatigue risk assessment and review duty time limitations.',
        priority: 'High',
        estimatedDays: 7
      });
      actions.push({
        title: 'Human Factors Training',
        description: 'Provide human factors awareness training for all operational personnel.',
        priority: 'Medium',
        estimatedDays: 14
      });
    }
    
    // Generic actions if no specific matches
    if (actions.length === 0) {
      actions.push({
        title: 'Root Cause Analysis',
        description: 'Conduct thorough root cause analysis to identify underlying factors.',
        priority: hazard.riskLevel === 'Critical' ? 'Critical' : 'High',
        estimatedDays: hazard.riskLevel === 'Critical' ? 3 : 7
      });
      
      if (hazard.category === 'Maintenance') {
        actions.push({
          title: 'Maintenance Procedure Review',
          description: 'Review maintenance procedures and update as necessary.',
          priority: 'Medium',
          estimatedDays: 14
        });
      }
    }
    
    // Always suggest documentation review
    actions.push({
      title: 'Update Safety Documentation',
      description: 'Review and update relevant safety procedures and documentation based on lessons learned.',
      priority: 'Low',
      estimatedDays: 14
    });
    
    return actions.slice(0, 5); // Limit to 5 suggestions
  }

  /**
   * Voice-to-text simulation for hazard reporting
   */
  processVoiceInput(audioData: string): Promise<{
    transcription: string;
    confidence: number;
    suggestedCategory?: HazardCategory;
    suggestedRiskLevel?: RiskLevel;
  }> {
    // This would integrate with speech recognition APIs in production
    return new Promise((resolve) => {
      setTimeout(() => {
        // Simulated transcription
        const sampleTranscriptions = [
          "During preflight inspection discovered fuel leak from left wing drain valve approximately two drops per minute observed maintenance called immediately",
          "Bird strike occurred during approach to runway zero nine at approximately five hundred feet above ground level minimal damage to radome continued approach and landed normally",
          "Ground crew member used incorrect hand signals during pushback operation causing confusion about direction no damage occurred but potential for miscommunication identified"
        ];
        
        const transcription = sampleTranscriptions[Math.floor(Math.random() * sampleTranscriptions.length)];
        
        // Analyze transcription for category and risk
        let suggestedCategory: HazardCategory = 'Other';
        let suggestedRiskLevel: RiskLevel = 'Medium';
        
        if (transcription.includes('fuel leak')) {
          suggestedCategory = 'Maintenance';
          suggestedRiskLevel = 'Critical';
        } else if (transcription.includes('bird strike')) {
          suggestedCategory = 'Flight Operations';
          suggestedRiskLevel = 'High';
        } else if (transcription.includes('ground crew')) {
          suggestedCategory = 'Ground Operations';
          suggestedRiskLevel = 'Medium';
        }
        
        resolve({
          transcription,
          confidence: 0.89,
          suggestedCategory,
          suggestedRiskLevel
        });
      }, 2000); // Simulate processing time
    });
  }

  /**
   * Generate safety topic suggestions for training
   */
  generateSafetyTopics(recentHazards: Hazard[]): Array<{
    topic: string;
    description: string;
    priority: 'High' | 'Medium' | 'Low';
    relevantHazards: string[];
  }> {
    const topics: Array<{
      topic: string;
      description: string;
      priority: 'High' | 'Medium' | 'Low';
      relevantHazards: string[];
    }> = [];
    
    // Analyze hazard patterns
    const categoryCount = new Map<string, number>();
    const riskCount = new Map<string, number>();
    
    recentHazards.forEach(hazard => {
      categoryCount.set(hazard.category, (categoryCount.get(hazard.category) || 0) + 1);
      riskCount.set(hazard.riskLevel, (riskCount.get(hazard.riskLevel) || 0) + 1);
    });
    
    // Suggest topics based on hazard patterns
    if (categoryCount.get('Flight Operations') && categoryCount.get('Flight Operations')! > 1) {
      topics.push({
        topic: 'Flight Operations Safety Review',
        description: 'Review recent flight operations incidents and discuss prevention strategies',
        priority: 'High',
        relevantHazards: recentHazards
          .filter(h => h.category === 'Flight Operations')
          .map(h => h.id)
      });
    }
    
    if (categoryCount.get('Weather') && categoryCount.get('Weather')! > 0) {
      topics.push({
        topic: 'Weather Decision Making',
        description: 'Training on weather assessment and go/no-go decision making',
        priority: 'High',
        relevantHazards: recentHazards
          .filter(h => h.category === 'Weather')
          .map(h => h.id)
      });
    }
    
    if (riskCount.get('High') || riskCount.get('Critical')) {
      topics.push({
        topic: 'High Risk Situation Management',
        description: 'Strategies for identifying and managing high-risk operational scenarios',
        priority: 'High',
        relevantHazards: recentHazards
          .filter(h => h.riskLevel === 'High' || h.riskLevel === 'Critical')
          .map(h => h.id)
      });
    }
    
    // Always include general topics
    topics.push({
      topic: 'Hazard Identification and Reporting',
      description: 'Best practices for identifying and reporting safety hazards',
      priority: 'Medium',
      relevantHazards: []
    });
    
    return topics.slice(0, 4);
  }
}

export const AIService = new AIServiceClass();