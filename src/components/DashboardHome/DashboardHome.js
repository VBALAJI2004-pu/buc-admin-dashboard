import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { databaseService } from '../../services/databaseService';
import './DashboardHome.css';

const DashboardHome = () => {
  const navigate = useNavigate();
  const [activeEvents, setActiveEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('current');
  const [activeEvent, setActiveEvent] = useState(null);
  const [registeredCount, setRegisteredCount] = useState(0);

  useEffect(() => {
    loadActiveEvent();
  }, []);

  const loadActiveEvent = () => {
    const events = databaseService.getEvents();
    const registrations = databaseService.getRegistrations();
    const today = new Date();
    
    // Find all upcoming active events
    const upcomingActiveEvents = events
      .filter(event => {
        if (!event.isActive) return false;
        const eventDate = new Date(event.eventDate);
        return eventDate >= today;
      })
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
    
    setActiveEvents(upcomingActiveEvents);
    const currentEvent = upcomingActiveEvents[0] || null;

    // Default selection: current (first upcoming active event)
    if (selectedEventId === 'current' && currentEvent) {
      setActiveEvent(currentEvent);
    } else if (selectedEventId !== 'current') {
      const picked = upcomingActiveEvents.find(e => e.id === selectedEventId) || null;
      setActiveEvent(picked);
    } else {
      setActiveEvent(currentEvent);
    }
    
    const eventForCount =
      selectedEventId === 'current'
        ? currentEvent
        : upcomingActiveEvents.find(e => e.id === selectedEventId) || null;

    if (eventForCount) {
      const eventRegistrations = registrations.filter(r => r.eventId === eventForCount.id);
      setRegisteredCount(eventRegistrations.length);
    } else {
      setRegisteredCount(0);
    }
  };

  useEffect(() => {
    // Recompute selected event + count when selection changes
    loadActiveEvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEventId]);

  const handlePostNewEvent = () => {
    navigate('/admin/events');
  };

  const handleViewRegistrations = () => {
    navigate('/admin/registrations');
  };

  const handleViewParticipantsForSelectedEvent = () => {
    // Navigate to registrations and pre-select the event
    const eventIdToPass = selectedEventId === 'current' ? (activeEvents[0]?.id || 'current') : selectedEventId;
    navigate('/admin/registrations', { state: { selectedEventId: eventIdToPass } });
  };

  return (
    <div className="dashboard-home">
      <h1 className="page-title">Admin Dashboard</h1>
      <p className="page-subtitle">Administrative Control Panel</p>

      <div className="active-event-section">
        <h2 className="section-title">Active Event</h2>
        {activeEvents.length > 0 && (
          <div className="dashboard-event-picker">
            <label className="dashboard-event-picker-label">Choose event:</label>
            <select
              className="dashboard-event-picker-select"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              <option value="current">Current (nearest upcoming)</option>
              {activeEvents.map(e => (
                <option key={e.id} value={e.id}>
                  {e.title} ({e.eventDate})
                </option>
              ))}
            </select>
          </div>
        )}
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
            <p className="count-subtitle">
              {activeEvent
                ? `For event: ${activeEvent.title}`
                : 'No active event selected'}
            </p>
            <button
              type="button"
              className="view-participants-button"
              onClick={handleViewParticipantsForSelectedEvent}
              disabled={!activeEvent}
            >
              View Participants
            </button>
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

      <div className="info-note">
        <p><strong>💡 Tip:</strong> Click "View Public Site" in the top navigation to see how your events appear to users. Events you create here will automatically appear on the public events page!</p>
      </div>
    </div>
  );
};

export default DashboardHome;