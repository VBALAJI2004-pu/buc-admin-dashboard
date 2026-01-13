import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { databaseService } from '../../services/databaseService';
import './DashboardHome.css';

const DashboardHome = () => {
  const navigate = useNavigate();
  const [activeEvent, setActiveEvent] = useState(null);
  const [registeredCount, setRegisteredCount] = useState(0);

  useEffect(() => {
    loadActiveEvent();
  }, []);

  const loadActiveEvent = () => {
    const events = databaseService.getEvents();
    const registrations = databaseService.getRegistrations();
    const today = new Date();
    
    // Find the most recent active event
    const activeEvents = events
      .filter(event => {
        if (!event.isActive) return false;
        const eventDate = new Date(event.eventDate);
        return eventDate >= today;
      })
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
    
    const currentEvent = activeEvents[0] || null;
    setActiveEvent(currentEvent);
    
    if (currentEvent) {
      const eventRegistrations = registrations.filter(r => r.eventId === currentEvent.id);
      setRegisteredCount(eventRegistrations.length);
    } else {
      setRegisteredCount(0);
    }
  };

  const handlePostNewEvent = () => {
    navigate('/admin/events');
  };

  const handleViewRegistrations = () => {
    navigate('/admin/registrations');
  };

  return (
    <div className="dashboard-home">
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="page-subtitle">Administrative Control Panel</p>

      <div className="active-event-section">
        <h2 className="section-title">Active Event</h2>
        {activeEvent ? (
          <div className="active-event-card">
            <div className="event-header-info">
              <h3>{activeEvent.title}</h3>
              <span className="active-badge">Active</span>
            </div>
            <p className="event-description">{activeEvent.description}</p>
            <div className="event-meta">
              <div className="meta-item">
                <span className="meta-label">Date:</span>
                <span className="meta-value">{activeEvent.eventDate} at {activeEvent.eventTime}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">Location:</span>
                <span className="meta-value">{activeEvent.location}</span>
              </div>
              {activeEvent.meetingPoint && (
                <div className="meta-item">
                  <span className="meta-label">Meeting Point:</span>
                  <span className="meta-value">{activeEvent.meetingPoint}</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="no-active-event">
            <p>No active event at the moment.</p>
          </div>
        )}
        
        <div className="registered-count-card">
          <div className="count-display">
            <h3>{registeredCount}</h3>
            <p>Registered Participants</p>
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <h2 className="section-title">Quick Actions</h2>
        <div className="actions-grid">
          <div className="action-card" onClick={handlePostNewEvent}>
            <h3>Post New Event</h3>
            <p>Create and publish a new event for the community</p>
          </div>
          <div className="action-card" onClick={handleViewRegistrations}>
            <h3>View Registrations</h3>
            <p>See all registered participants and export data</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardHome;