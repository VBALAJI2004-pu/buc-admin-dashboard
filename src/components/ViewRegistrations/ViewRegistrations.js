import React, { useState, useEffect } from 'react';
import { databaseService } from '../../services/databaseService';
import { exportToExcel, exportToPDF } from '../../utils/exportUtils';
import './ViewRegistrations.css';

const ViewRegistrations = () => {
  const [registrations, setRegistrations] = useState([]);
  const [filteredRegistrations, setFilteredRegistrations] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('current');
  const [events, setEvents] = useState([]);
  const [viewingLicense, setViewingLicense] = useState(null);
  const [filterEventName, setFilterEventName] = useState('');
  const [filterEventDate, setFilterEventDate] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterRegistrations();
  }, [selectedEvent, registrations, filterEventName, filterEventDate]);

  const loadData = () => {
    const allRegistrations = databaseService.getRegistrations();
    const allEvents = databaseService.getEvents();
    setRegistrations(allRegistrations);
    setEvents(allEvents);
    
    // Find current active event
    const today = new Date();
    const activeEvents = allEvents
      .filter(event => {
        if (!event.isActive) return false;
        const eventDate = new Date(event.eventDate);
        return eventDate >= today;
      })
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
    
    const currentEventId = activeEvents[0]?.id || 'all';
    setSelectedEvent(currentEventId === 'all' ? 'all' : currentEventId);
  };

  const filterRegistrations = () => {
    let filtered = [];

    // First filter by selected event
    if (selectedEvent === 'all') {
      filtered = [...registrations];
    } else if (selectedEvent === 'current') {
      // Find current active event
      const today = new Date();
      const activeEvents = events
        .filter(event => {
          if (!event.isActive) return false;
          const eventDate = new Date(event.eventDate);
          return eventDate >= today;
        })
        .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
      
      const currentEventId = activeEvents[0]?.id;
      if (currentEventId) {
        filtered = registrations.filter(r => r.eventId === currentEventId);
      } else {
        filtered = [];
      }
    } else {
      filtered = registrations.filter(r => r.eventId === selectedEvent);
    }

    // Then apply event name filter
    if (filterEventName.trim()) {
      filtered = filtered.filter(reg => {
        const event = events.find(e => e.id === reg.eventId);
        return event && event.title.toLowerCase().includes(filterEventName.toLowerCase());
      });
    }

    // Then apply event date filter
    if (filterEventDate) {
      filtered = filtered.filter(reg => {
        const event = events.find(e => e.id === reg.eventId);
        return event && event.eventDate === filterEventDate;
      });
    }

    setFilteredRegistrations(filtered);
  };

  const handleExportExcel = () => {
    exportToExcel(filteredRegistrations, getEventName);
  };

  const handleExportPDF = () => {
    exportToPDF(filteredRegistrations, getEventName);
  };

  const handleViewLicense = (registration) => {
    // Find the license field dynamically
    const licenseField = Object.keys(registration).find(key => 
      key.toLowerCase().includes('license') || key.toLowerCase().includes('proof')
    );
    setViewingLicense({
      ...registration,
      licenseField: licenseField,
      licenseValue: registration[licenseField]
    });
  };

  const closeLicenseViewer = () => {
    setViewingLicense(null);
  };

  const handleDelete = (registrationId) => {
    if (window.confirm('Are you sure you want to delete this registration?')) {
      databaseService.deleteRegistration(registrationId);
      loadData();
    }
  };

  const getEventName = (eventId) => {
    const event = events.find(e => e.id === eventId);
    return event ? event.title : 'Unknown Event';
  };

  // Convert camelCase to readable format
  const formatColumnName = (key) => {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  };

  // Dynamically generate columns from registration data
  const getDynamicColumns = () => {
    // Fields to exclude from display
    const excludeFields = ['id', 'eventId'];
    
    // If we have registrations, extract columns from the first one
    if (filteredRegistrations.length > 0) {
      const firstReg = filteredRegistrations[0];
      const keys = Object.keys(firstReg).filter(key => !excludeFields.includes(key));
      
      // Create columns array
      const dynamicColumns = [
        { key: 'sno', label: 'S.No', type: 'sno', width: '60px' },
        ...keys.map(key => ({
          key: key,
          label: formatColumnName(key),
          type: 'text',
          width: 'auto'
        })),
        { key: 'eventName', label: 'Event', type: 'text', width: '200px' },
        { key: 'actions', label: 'Actions', type: 'action', width: '100px' }
      ];
      
      return dynamicColumns;
    }
    
    // If no registrations, return empty array
    return [];
  };

  const columns = getDynamicColumns();

  const renderCellValue = (column, reg, index) => {
    if (column.key === 'sno') {
      return index + 1;
    }
    
    if (column.key === 'eventName') {
      return getEventName(reg.eventId) || '-';
    }
    
    if (column.key === 'actions') {
      return (
        <button
          onClick={() => handleDelete(reg.id)}
          className="delete-button-small"
          title="Delete"
        >
          Delete
        </button>
      );
    }
    
    // Check if the field contains license proof (handle various field name variations)
    const value = reg[column.key];
    const keyLower = column.key.toLowerCase();
    
    if ((keyLower.includes('license') || keyLower.includes('proof') || keyLower.includes('document')) && value) {
      return (
        <button
          onClick={() => handleViewLicense(reg)}
          className="view-license-button"
          title="View License"
        >
          View
        </button>
      );
    }
    
    // Handle date fields
    if (column.key.toLowerCase().includes('date') || column.key.toLowerCase().includes('at')) {
      if (value) {
        try {
          const date = new Date(value);
          if (!isNaN(date.getTime())) {
            return date.toLocaleDateString();
          }
        } catch (e) {
          // Not a valid date
        }
      }
    }
    
    // For regular fields, return the value or '-'
    if (value === null || value === undefined || value === '') {
      return '-';
    }
    
    // If value is an object, stringify it
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    
    return value;
  };

  return (
    <div className="view-registrations">
      <div className="page-header">
        <div>
          <h1 className="page-title">View Registrations</h1>
          <p className="page-subtitle">
            Total: {filteredRegistrations.length} registration(s)
          </p>
        </div>
        <div className="header-actions">
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="event-filter"
          >
            <option value="current">Current Event</option>
            <option value="all">All Events</option>
            {events.map(event => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Filter by event name..."
            value={filterEventName}
            onChange={(e) => setFilterEventName(e.target.value)}
            className="filter-input"
          />
          <input
            type="date"
            value={filterEventDate}
            onChange={(e) => setFilterEventDate(e.target.value)}
            className="filter-input"
            placeholder="Filter by date"
          />
          {(filterEventName || filterEventDate) && (
            <button
              onClick={() => {
                setFilterEventName('');
                setFilterEventDate('');
              }}
              className="clear-filters-button"
            >
              Clear Filters
            </button>
          )}
          <button onClick={handleExportExcel} className="export-button excel">
            Export Excel
          </button>
          <button onClick={handleExportPDF} className="export-button pdf">
            Export PDF
          </button>
        </div>
      </div>

      {columns.length === 0 ? (
        <div className="empty-state">
          <p>No registrations found. Columns will be created automatically when the first registration is saved.</p>
        </div>
      ) : (
        <div className="registrations-table-container">
          <table className="registrations-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.key} style={column.width !== 'auto' ? { width: column.width } : {}}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRegistrations.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="empty-table-message">
                    No registrations found.
                  </td>
                </tr>
              ) : (
                filteredRegistrations.map((reg, index) => (
                  <tr key={reg.id}>
                    {columns.map((column) => (
                      <td key={column.key}>
                        {renderCellValue(column, reg, index)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {viewingLicense && (
        <div className="license-viewer-overlay" onClick={closeLicenseViewer}>
          <div className="license-viewer" onClick={(e) => e.stopPropagation()}>
            <div className="license-viewer-header">
              <h3>License Proof - {viewingLicense.nameAsPerGovtId || viewingLicense.email || 'Viewer'}</h3>
              <button onClick={closeLicenseViewer} className="close-button">
                ✕
              </button>
            </div>
            <div className="license-viewer-content">
              {viewingLicense.licenseValue ? (
                viewingLicense.licenseValue.startsWith('data:image') ||
                viewingLicense.licenseValue.startsWith('blob:') ||
                viewingLicense.licenseValue.startsWith('http') ? (
                  <img
                    src={viewingLicense.licenseValue}
                    alt="License Proof"
                    className="license-image"
                  />
                ) : (
                  <div className="license-file-info">
                    <p>File: {viewingLicense.licenseValue}</p>
                    <p className="license-note">
                      Note: Please check the uploaded file in your storage system.
                    </p>
                  </div>
                )
              ) : (
                <p>No license proof available</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewRegistrations;