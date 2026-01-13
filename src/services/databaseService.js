// Database Service - Manages all data operations
// In production, replace localStorage with API calls to your backend

const EVENTS_KEY = 'buc_events';
const REGISTRATIONS_KEY = 'buc_registrations';

export const databaseService = {
  // Event Management
  getEvents: () => {
    try {
      const events = localStorage.getItem(EVENTS_KEY);
      return events ? JSON.parse(events) : [];
    } catch (error) {
      console.error('Error getting events:', error);
      return [];
    }
  },

  saveEvent: (event) => {
    try {
      const events = databaseService.getEvents();
      const newEvent = {
        ...event,
        id: Date.now().toString(),
        createdAt: new Date().toISOString()
      };
      events.push(newEvent);
      localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
      return newEvent;
    } catch (error) {
      console.error('Error saving event:', error);
      throw error;
    }
  },

  updateEvent: (eventId, updatedEvent) => {
    try {
      const events = databaseService.getEvents();
      const index = events.findIndex(e => e.id === eventId);
      if (index !== -1) {
        events[index] = { ...events[index], ...updatedEvent };
        localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
        return events[index];
      }
      return null;
    } catch (error) {
      console.error('Error updating event:', error);
      throw error;
    }
  },

  deleteEvent: (eventId) => {
    try {
      const events = databaseService.getEvents();
      const filteredEvents = events.filter(e => e.id !== eventId);
      localStorage.setItem(EVENTS_KEY, JSON.stringify(filteredEvents));
      return true;
    } catch (error) {
      console.error('Error deleting event:', error);
      throw error;
    }
  },

  // Registration Management
  getRegistrations: () => {
    try {
      const registrations = localStorage.getItem(REGISTRATIONS_KEY);
      return registrations ? JSON.parse(registrations) : [];
    } catch (error) {
      console.error('Error getting registrations:', error);
      return [];
    }
  },

  saveRegistration: (registration) => {
    try {
      const registrations = databaseService.getRegistrations();
      const newRegistration = {
        ...registration,
        id: Date.now().toString(),
        registeredAt: new Date().toISOString()
      };
      registrations.push(newRegistration);
      localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(registrations));
      return newRegistration;
    } catch (error) {
      console.error('Error saving registration:', error);
      throw error;
    }
  },

  getRegistrationsByEvent: (eventId) => {
    try {
      const registrations = databaseService.getRegistrations();
      return registrations.filter(r => r.eventId === eventId);
    } catch (error) {
      console.error('Error getting registrations by event:', error);
      return [];
    }
  },

  deleteRegistration: (registrationId) => {
    try {
      const registrations = databaseService.getRegistrations();
      const filteredRegistrations = registrations.filter(r => r.id !== registrationId);
      localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify(filteredRegistrations));
      return true;
    } catch (error) {
      console.error('Error deleting registration:', error);
      throw error;
    }
  }
};

// Initialize database with empty tables if they don't exist
if (!localStorage.getItem(EVENTS_KEY)) {
  localStorage.setItem(EVENTS_KEY, JSON.stringify([]));
}

if (!localStorage.getItem(REGISTRATIONS_KEY)) {
  localStorage.setItem(REGISTRATIONS_KEY, JSON.stringify([]));
}