import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { databaseService } from '../../services/databaseService';
import { exportToExcel, exportToPDF } from '../../utils/exportUtils';
import './ViewRegistrations.css';

const ViewRegistrations = () => {
  const location = useLocation();
  const [registrations, setRegistrations] = useState([]);
  const [filteredRegistrations, setFilteredRegistrations] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState('current');
  const [events, setEvents] = useState([]);
  const [viewingLicense, setViewingLicense] = useState(null);
  const [filterEventName, setFilterEventName] = useState('');
  const [filterEventDate, setFilterEventDate] = useState('');
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportType, setExportType] = useState(null); // 'excel' or 'pdf'
  const [availableFields, setAvailableFields] = useState([]);
  const [selectedFields, setSelectedFields] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const preselected = location.state?.selectedEventId;
    if (preselected) {
      setSelectedEvent(preselected);
    }
  }, [location.state]);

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

  const getAvailableFields = () => {
    if (filteredRegistrations.length === 0) return [];
    
    const excludeFields = ['id', 'eventId'];
    const firstReg = filteredRegistrations[0];
    const keys = Object.keys(firstReg).filter(key => !excludeFields.includes(key));
    
    const fields = keys.map(key => ({
      key: key,
      label: formatColumnName(key)
    }));
    
    // Add Event Name as a special field
    fields.push({
      key: 'eventName',
      label: 'Event Name'
    });
    
    return fields;
  };

  const handleExportClick = (type) => {
    if (filteredRegistrations.length === 0) {
      alert('No registrations to export');
      return;
    }
    
    const fields = getAvailableFields();
    setAvailableFields(fields);
    // Select all fields by default
    setSelectedFields(fields.map(f => f.key));
    setExportType(type);
    setShowExportModal(true);
  };

  const handleExportConfirm = () => {
    if (selectedFields.length === 0) {
      alert('Please select at least one field to export');
      return;
    }
    
    setShowExportModal(false);

    const exportEventTitle = getCurrentEventHeading();
    
    if (exportType === 'excel') {
      exportToExcel(filteredRegistrations, getEventName, selectedFields);
    } else if (exportType === 'pdf') {
      exportToPDF(filteredRegistrations, getEventName, selectedFields, { eventTitle: exportEventTitle });
    }
    
    setExportType(null);
    setSelectedFields([]);
  };

  const handleExportCancel = () => {
    setShowExportModal(false);
    setExportType(null);
    setSelectedFields([]);
  };

  const toggleFieldSelection = (fieldKey) => {
    setSelectedFields(prev => {
      if (prev.includes(fieldKey)) {
        return prev.filter(key => key !== fieldKey);
      } else {
        return [...prev, fieldKey];
      }
    });
  };

  const selectAllFields = () => {
    setSelectedFields(availableFields.map(f => f.key));
  };

  const deselectAllFields = () => {
    setSelectedFields([]);
  };

  const handleViewLicense = (registration) => {
    // Find the license field dynamically - check common field names
    const licenseField = Object.keys(registration).find(key => 
      key.toLowerCase().includes('license') && key.toLowerCase().includes('proof')
    ) || Object.keys(registration).find(key => 
      key.toLowerCase().includes('licenseproof')
    ) || Object.keys(registration).find(key => 
      key.toLowerCase().includes('proof')
    ) || Object.keys(registration).find(key => 
      key.toLowerCase().includes('license')
    );
    
    const licenseValue = licenseField ? registration[licenseField] : null;
    const userName = registration.fullName || registration.name || registration.email || 'User';
    
    setViewingLicense({
      ...registration,
      licenseField: licenseField,
      licenseValue: licenseValue,
      userName: userName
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

  const getCurrentEventHeading = () => {
    if (selectedEvent === 'all') {
      return 'All Events';
    }

    if (selectedEvent === 'current') {
      const today = new Date();
      const activeEvents = events
        .filter(event => {
          if (!event.isActive) return false;
          const eventDate = new Date(event.eventDate);
          return eventDate >= today;
        })
        .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

      const currentEvent = activeEvents[0];
      return currentEvent ? currentEvent.title : 'Current Active Event';
    }

    return getEventName(selectedEvent);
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
          <p className="page-subtitle event-heading">
            Event: {getCurrentEventHeading()}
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
          <button onClick={() => handleExportClick('excel')} className="export-button excel">
            Export Excel
          </button>
          <button onClick={() => handleExportClick('pdf')} className="export-button pdf">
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
              <h3>License Proof - {viewingLicense.userName || viewingLicense.fullName || viewingLicense.name || viewingLicense.email || 'User'}</h3>
              <button onClick={closeLicenseViewer} className="close-button">
                ✕
              </button>
            </div>
            <div className="license-viewer-content">
              {viewingLicense.licenseValue ? (
                (typeof viewingLicense.licenseValue === 'string' && 
                 (viewingLicense.licenseValue.startsWith('data:image') ||
                  viewingLicense.licenseValue.startsWith('blob:') ||
                  viewingLicense.licenseValue.startsWith('http'))) ? (
                  <div className="license-image-container">
                    <img
                      src={viewingLicense.licenseValue}
                      alt="License Proof"
                      className="license-image"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'block';
                      }}
                    />
                    <div className="license-image-error" style={{ display: 'none' }}>
                      <p>Unable to display image. The file may be corrupted or in an unsupported format.</p>
                      <p className="license-note">File data exists but cannot be rendered.</p>
                    </div>
                  </div>
                ) : (
                  <div className="license-file-info">
                    <p><strong>File Reference:</strong> {String(viewingLicense.licenseValue).substring(0, 100)}</p>
                    <p className="license-note">
                      Note: This appears to be a file reference. Please check the uploaded file in your storage system.
                    </p>
                  </div>
                )
              ) : (
                <div className="no-license">
                  <p>No license proof available for this registration.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showExportModal && (
        <div className="export-modal-overlay" onClick={handleExportCancel}>
          <div className="export-modal" onClick={(e) => e.stopPropagation()}>
            <div className="export-modal-header">
              <h3>Select Fields to Export ({exportType === 'excel' ? 'Excel' : 'PDF'})</h3>
              <button onClick={handleExportCancel} className="close-button">
                ✕
              </button>
            </div>
            <div className="export-modal-content">
              <div className="export-modal-actions">
                <button onClick={selectAllFields} className="select-all-button">
                  Select All
                </button>
                <button onClick={deselectAllFields} className="deselect-all-button">
                  Deselect All
                </button>
                <span className="selected-count">
                  {selectedFields.length} of {availableFields.length} fields selected
                </span>
              </div>
              <div className="fields-list">
                {availableFields.map(field => (
                  <label key={field.key} className="field-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedFields.includes(field.key)}
                      onChange={() => toggleFieldSelection(field.key)}
                    />
                    <span>{field.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="export-modal-footer">
              <button onClick={handleExportCancel} className="cancel-export-button">
                Cancel
              </button>
              <button 
                onClick={handleExportConfirm} 
                className="confirm-export-button"
                disabled={selectedFields.length === 0}
              >
                Export {exportType === 'excel' ? 'Excel' : 'PDF'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewRegistrations;