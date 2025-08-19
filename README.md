# SMS Manager Pro

A comprehensive Safety Management System (SMS) mobile application designed specifically for single safety managers at small aviation operators.

## Overview

SMS Manager Pro helps small aviation operators implement and maintain effective Safety Management Systems that comply with 14 CFR Part 5 and follow FAA Advisory Circular AC 120-92D guidance. The app is designed to scale with your operation, focusing on practical implementation rather than complex enterprise features.

## Features

### 🛡️ Smart Hazard Registry
- Form-based hazard reporting with photo upload
- AI-powered risk assessment and categorization
- Visual risk matrix with color coding
- Advanced filtering and search capabilities
- Voice-to-text reporting for quick field submissions

### 📊 Intelligent Compliance Dashboard
- Real-time 14 CFR Part 5 compliance tracking
- Automated reminders for reviews and assessments
- Document management with OCR capabilities
- External safety alert integration (FAA SAFO, SAIB, NTSB)
- Pre-built checklists from AC 120-92D

### ✅ Streamlined Action Tracking
- Kanban-style corrective action management
- AI-suggested corrective actions based on hazard analysis
- Before/after photo validation
- Progress tracking with visual indicators
- Automated notifications and reminders

### 📱 Safety Communication Hub
- Safety topic generator for meetings
- Staff training record management
- Push notifications for critical alerts
- Safety bulletin creation and distribution
- Meeting agenda templates with safety integration

### 📈 Smart Analytics & Reporting
- Trend analysis with interactive charts
- Risk heat maps by operation type
- Automated monthly/quarterly reports
- Export capabilities for audits
- Customizable dashboards

### 🔧 Advanced Features
- **Offline Mode**: Full functionality without internet
- **AI-Powered Risk Scoring**: Machine learning suggests risk ratings
- **QR Code Integration**: Link physical locations to digital reports
- **Weather Integration**: Correlate incidents with conditions
- **Flight Data Import**: Auto-populate operational context

## Technology Stack

- **Frontend**: React Native with Expo
- **UI Components**: React Native Paper (Material Design)
- **Navigation**: React Navigation 6
- **Database**: SQLite with cloud sync capability
- **Charts**: React Native Chart Kit
- **Notifications**: Expo Notifications
- **Camera**: Expo Image Picker
- **Location**: Expo Location

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (Mac) or Android Studio (for testing)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd sms-manager-pro
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

4. Run on your preferred platform:
```bash
# iOS
npm run ios

# Android
npm run android

# Web
npm run web
```

### Development Commands

```bash
# Start development server
npm start

# Run tests
npm test

# Type checking
npm run typecheck

# Lint code
npm run lint

# Build for production
npm run build:android
npm run build:ios
```

## Project Structure

```
src/
├── components/          # Reusable UI components
├── context/            # React Context providers
├── navigation/         # Navigation configuration
├── screens/           # Screen components
├── services/          # Business logic and data services
├── theme/             # Theme and styling
├── types/             # TypeScript type definitions
└── utils/             # Utility functions and helpers
```

## Key Components

### DatabaseService
Handles all local data operations using SQLite:
- Hazard CRUD operations
- Corrective action management
- Compliance item tracking
- Offline data synchronization

### NotificationService
Manages push notifications:
- Action reminders (3-day and 1-day warnings)
- Compliance deadline alerts
- High-risk hazard notifications
- Safety alert broadcasts

### AIService
Provides intelligent features:
- Risk level suggestions based on hazard content
- Smart tag generation
- Corrective action recommendations
- Voice-to-text transcription simulation

## Regulatory Compliance

This application helps operators comply with:

- **14 CFR Part 5**: Safety Management Systems
- **AC 120-92D**: Safety Management Systems for Aviation Service Providers
- **14 CFR Part 91.409**: Equipment and operating information requirements
- **14 CFR Part 61.57**: Recent flight experience requirements

## Configuration

### Settings
The app supports various configuration options:
- Organization information (name, certificate number)
- Aircraft types
- Notification preferences
- Dark/light theme
- Offline sync settings

### Sample Data
The app includes sample data for demonstration:
- Example hazards from different categories
- Sample corrective actions with various priorities
- Compliance items for common regulations
- Safety alerts from FAA and NTSB sources

## Data Privacy & Security

- All sensitive data is encrypted locally
- No personal information is transmitted without user consent
- Offline-first architecture protects data privacy
- Optional cloud sync with end-to-end encryption
- Audit trail for all safety data modifications

## Contributing

We welcome contributions from the aviation safety community. Please read our contributing guidelines and submit pull requests for any improvements.

## Support

For technical support or questions about SMS implementation:
- Review the built-in help system
- Check the FAQ section in settings
- Contact support through the app's help interface

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Built with guidance from FAA AC 120-92D
- Designed for compliance with 14 CFR Part 5
- Inspired by real-world SMS implementation challenges
- Community feedback from aviation safety professionals

---

**SMS Manager Pro** - Making aviation safety management practical and effective for small operators.