import React, { useState, useEffect } from 'react';
import { databaseService } from '../../services/databaseService';
import TimePicker from '../EventPicker/TimePicker';
import './EventManagement.css';

const EventManagement = () => {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [filterName, setFilterName] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    eventDate: '',
    eventTime: '',
    location: '',
    meetingPoint: '',
    eventImage: '',
    isActive: true
  });

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    filterEvents();
  }, [events, filterName, filterDate]);

  const loadEvents = () => {
    const allEvents = databaseService.getEvents();
    const sortedEvents = allEvents.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    setEvents(sortedEvents);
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

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData(prev => ({
        ...prev,
        eventImage: reader.result
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (editingEvent) {
      databaseService.updateEvent(editingEvent.id, formData);
    } else {
      databaseService.saveEvent(formData);
    }
    
    resetForm();
    loadEvents();
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      eventDate: '',
      eventTime: '',
      location: '',
      meetingPoint: '',
      eventImage: '',
      isActive: true
    });
    setEditingEvent(null);
    setShowForm(false);
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormData({
      title: event.title || '',
      description: event.description || '',
      eventDate: event.eventDate || '',
      eventTime: event.eventTime || '',
      location: event.location || '',
      meetingPoint: event.meetingPoint || '',
      eventImage: event.eventImage || '',
      isActive: event.isActive !== undefined ? event.isActive : true
    });
    setShowForm(true);
  };

  const handleDelete = (eventId) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      databaseService.deleteEvent(eventId);
      loadEvents();
    }
  };

  return (
    <div className="event-management">
      <div className="page-header">
        <h1 className="page-title">Event Management</h1>
        <button 
          onClick={() => {
            resetForm();
            setShowForm(true);
          }} 
          className="add-event-button"
        >
          + Post New Event
        </button>
      </div>

      {showForm && (
        <div className="event-form-container">
          <div className="event-form">
            <h2>{editingEvent ? 'Edit Event' : 'Create New Event'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Event Title *</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter event title"
                  />
                </div>
                <div className="form-group">
                  <label>Event Date *</label>
                  <input
                    type="date"
                    name="eventDate"
                    value={formData.eventDate}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group time-input-group">
                  <label>Event Time *</label>
                  <TimePicker
                    name="eventTime"
                    value={formData.eventTime}
                    onChange={handleInputChange}
                  />
                </div>
                <div className="form-group">
                  <label>Location *</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    required
                    placeholder="Event location"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Meeting Point</label>
                <input
                  type="text"
                  name="meetingPoint"
                  value={formData.meetingPoint}
                  onChange={handleInputChange}
                  placeholder="Starting point/meeting location"
                />
              </div>

              <div className="form-group">
                <label>Event Image / Banner</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />
                {formData.eventImage && (
                  <p className="file-selected">✓ Image selected</p>
                )}
              </div>

              <div className="form-group">
                <label>Event Description *</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  required
                  rows="4"
                  placeholder="Describe the event details..."
                />
              </div>

              <div className="form-group checkbox-group">
                <label>
                  <input
                    type="checkbox"
                    name="isActive"
                    checked={formData.isActive}
                    onChange={handleInputChange}
                  />
                  Active (Event visible on frontend)
                </label>
              </div>

              <div className="form-actions">
                <button type="submit" className="submit-button">
                  {editingEvent ? 'Update Event' : 'Create Event'}
                </button>
                <button type="button" onClick={resetForm} className="cancel-button">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="events-list">
        <div className="events-list-header">
          <h2>All Events ({filteredEvents.length} of {events.length})</h2>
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
        {filteredEvents.length === 0 ? (
          <div className="empty-state">
            <p>
              {events.length === 0
                ? 'No events yet. Create your first event!'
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
                  <h3>{event.title}</h3>
                  <span className={`status-badge ${event.isActive ? 'active' : 'inactive'}`}>
                    {event.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="event-card-body">
                  <p className="event-description">{event.description}</p>
                  <div className="event-details">
                    <div className="detail-item">
                      <span className="detail-label">Date:</span>
                      <span>{event.eventDate} at {event.eventTime}</span>
                    </div>
                    <div className="detail-item">
                      <span className="detail-label">Location:</span>
                      <span>{event.location}</span>
                    </div>
                    {event.meetingPoint && (
                      <div className="detail-item">
                        <span className="detail-label">Meeting Point:</span>
                        <span>{event.meetingPoint}</span>
                      </div>
                    )}
                  </div>
                </div>
                <div className="event-card-actions">
                  <button onClick={() => handleEdit(event)} className="edit-button">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(event.id)} className="delete-button">
                    Delete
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

export default EventManagement;