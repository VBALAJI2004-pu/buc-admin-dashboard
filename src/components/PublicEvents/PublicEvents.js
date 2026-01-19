import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { databaseService } from '../../services/databaseService';
import './PublicEvents.css';

const PublicEvents = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [filterName, setFilterName] = useState('');
  const [filterDate, setFilterDate] = useState('');

  useEffect(() => {
    loadEvents();
    // Refresh events every 5 seconds to catch new events from admin
    const interval = setInterval(() => {
      loadEvents();
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    filterEvents();
  }, [events, filterName, filterDate]);

  const loadEvents = () => {
    const allEvents = databaseService.getEvents();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Show only active events
    const activeEvents = allEvents
      .filter(event => {
        if (!event.isActive) return false;
        const eventDate = new Date(event.eventDate);
        eventDate.setHours(0, 0, 0, 0);
        return eventDate >= today;
      })
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

    setEvents(activeEvents);
  };

  const filterEvents = () => {
    let filtered = [...events];

    // Filter by event name
    if (filterName.trim()) {
      filtered = filtered.filter(event =>
        event.title.toLowerCase().includes(filterName.toLowerCase())
      );
    }

    // Filter by event date
    if (filterDate) {
      filtered = filtered.filter(event => event.eventDate === filterDate);
    }

    setFilteredEvents(filtered);
  };

  return (
    <div className="public-events">
      <div className="events-header">
        <h1 className="page-title">Upcoming Events</h1>
        <p className="page-subtitle">
          Join us for amazing biking adventures. Find your next ride!
        </p>
        <div className="events-filters">
          <input
            type="text"
            placeholder="Search by event name..."
            value={filterName}
            onChange={(e) => setFilterName(e.target.value)}
            className="filter-input"
          />
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="filter-input"
          />
          {(filterName || filterDate) && (
            <button
              onClick={() => {
                setFilterName('');
                setFilterDate('');
              }}
              className="clear-filters-button"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      <div className="events-container">
        {filteredEvents.length === 0 ? (
          <div className="empty-state">
            <p>
              {events.length === 0
                ? 'No upcoming events at the moment. Check back soon!'
                : 'No events match your filters. Try adjusting your search criteria.'}
            </p>
          </div>
        ) : (
          <div className="events-grid">
            {filteredEvents.map(event => (
              <div key={event.id} className="event-card">
                {event.eventImage && (
                  <div className="event-card-image">
                    <img
                      src={event.eventImage}
                      alt={event.title}
                      className="event-image"
                    />
                  </div>
                )}
                <div className="event-card-header">
                  <h2>{event.title}</h2>
                  <div className="event-date-time">
                    <span className="event-date">
                      {new Date(event.eventDate).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                    {event.eventTime && (
                      <span className="event-time">⏰ {event.eventTime}</span>
                    )}
                  </div>
                </div>
                <div className="event-card-body">
                  <p className="event-description">{event.description}</p>
                  <div className="event-details">
                    <div className="detail-item">
                      <span className="detail-label">📍 Location:</span>
                      <span className="detail-value">{event.location}</span>
                    </div>
                    {event.meetingPoint && (
                      <div className="detail-item">
                        <span className="detail-label">🚩 Meeting Point:</span>
                        <span className="detail-value">{event.meetingPoint}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="event-card-footer">
                  <button
                    onClick={() => navigate(`/register/${event.id}`)}
                    className="register-button"
                  >
                    Register Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PublicEvents;
