import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

class NotificationServiceClass {
  async initializeNotifications() {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });

      await Notifications.setNotificationChannelAsync('safety-alerts', {
        name: 'Safety Alerts',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });

      await Notifications.setNotificationChannelAsync('action-reminders', {
        name: 'Action Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });

      await Notifications.setNotificationChannelAsync('compliance', {
        name: 'Compliance Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('Failed to get push token for push notification!');
      return;
    }

    console.log('Notifications initialized successfully');
  }

  async scheduleActionReminder(actionId: string, title: string, dueDate: Date) {
    const now = new Date();
    const oneDayBefore = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);
    const threeDaysBefore = new Date(dueDate.getTime() - 3 * 24 * 60 * 60 * 1000);

    if (threeDaysBefore > now) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Action Due Soon',
          body: `"${title}" is due in 3 days`,
          data: { actionId, type: 'action-reminder' },
        },
        trigger: {
          date: threeDaysBefore,
          channelId: 'action-reminders',
        },
        identifier: `action-3day-${actionId}`,
      });
    }

    if (oneDayBefore > now) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Action Due Tomorrow',
          body: `"${title}" is due tomorrow`,
          data: { actionId, type: 'action-reminder' },
        },
        trigger: {
          date: oneDayBefore,
          channelId: 'action-reminders',
        },
        identifier: `action-1day-${actionId}`,
      });
    }
  }

  async scheduleComplianceReminder(itemId: string, requirement: string, dueDate: Date) {
    const now = new Date();
    const oneWeekBefore = new Date(dueDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneDayBefore = new Date(dueDate.getTime() - 24 * 60 * 60 * 1000);

    if (oneWeekBefore > now) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Compliance Review Due Soon',
          body: `"${requirement}" review is due in 1 week`,
          data: { itemId, type: 'compliance-reminder' },
        },
        trigger: {
          date: oneWeekBefore,
          channelId: 'compliance',
        },
        identifier: `compliance-7day-${itemId}`,
      });
    }

    if (oneDayBefore > now) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Compliance Review Due Tomorrow',
          body: `"${requirement}" review is due tomorrow`,
          data: { itemId, type: 'compliance-reminder' },
        },
        trigger: {
          date: oneDayBefore,
          channelId: 'compliance',
        },
        identifier: `compliance-1day-${itemId}`,
      });
    }
  }

  async sendSafetyAlert(title: string, body: string, alertId?: string) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `🚨 Safety Alert: ${title}`,
        body,
        data: { alertId, type: 'safety-alert' },
      },
      trigger: null, // Send immediately
      identifier: `safety-alert-${alertId || Date.now()}`,
    });
  }

  async sendHazardAlert(hazardId: string, title: string, riskLevel: string) {
    const isHighRisk = riskLevel === 'High' || riskLevel === 'Critical';
    
    if (isHighRisk) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `⚠️ ${riskLevel} Risk Hazard Reported`,
          body: title,
          data: { hazardId, type: 'hazard-alert' },
        },
        trigger: null,
        identifier: `hazard-alert-${hazardId}`,
      });
    }
  }

  async cancelActionReminders(actionId: string) {
    await Promise.all([
      Notifications.cancelScheduledNotificationAsync(`action-3day-${actionId}`),
      Notifications.cancelScheduledNotificationAsync(`action-1day-${actionId}`),
    ]);
  }

  async cancelComplianceReminders(itemId: string) {
    await Promise.all([
      Notifications.cancelScheduledNotificationAsync(`compliance-7day-${itemId}`),
      Notifications.cancelScheduledNotificationAsync(`compliance-1day-${itemId}`),
    ]);
  }

  async getScheduledNotifications() {
    return await Notifications.getAllScheduledNotificationsAsync();
  }

  async cancelAllNotifications() {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  async sendTestNotification() {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'SMS Manager Pro Test',
        body: 'Notifications are working correctly!',
        data: { type: 'test' },
      },
      trigger: { seconds: 1 },
    });
  }
}

export const NotificationService = new NotificationServiceClass();