import React, { createContext, useContext, useState, useEffect } from 'react';
import { AppNotification } from '../types';
import { apiStore } from '../services/api';

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  trigger2DayAdvanceAlert: () => void;
  recentToast: AppNotification | null;
  dismissToast: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<AppNotification[]>(() => apiStore.getNotifications());
  const [recentToast, setRecentToast] = useState<AppNotification | null>(null);

  const refresh = () => {
    setNotifications(apiStore.getNotifications());
  };

  useEffect(() => {
    refresh();
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAsRead = (id: string) => {
    apiStore.markNotificationAsRead(id);
    refresh();
  };

  const markAllAsRead = () => {
    apiStore.markAllNotificationsAsRead();
    refresh();
  };

  const trigger2DayAdvanceAlert = () => {
    const newNotif = apiStore.addNotification({
      projectId: 'proj-vad-002',
      projectName: 'Akota-Dandia Bazar Bridge Structural Resurfacing',
      type: 'UPCOMING_START_2_DAYS',
      title: '🚧 Roadwork starting in 2 days near your route',
      message: 'Notice from Roads & Buildings Dept: Akota-Dandia Bazar Bridge corridor work starts in 48 hours. Expect lane restrictions between 08:00 - 20:00.',
      targetArea: 'Akota / Dandia Bazar',
      location: { lat: 22.2982, lng: 73.1856 },
    });

    refresh();
    setRecentToast(newNotif);

    // Auto-dismiss toast after 6 seconds
    setTimeout(() => {
      setRecentToast(null);
    }, 6000);
  };

  const dismissToast = () => setRecentToast(null);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        trigger2DayAdvanceAlert,
        recentToast,
        dismissToast,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
