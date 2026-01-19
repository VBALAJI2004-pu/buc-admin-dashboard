import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import logo from '../../logo copy copy.jpg';
import './PublicNavbar.css';

const PublicNavbar = () => {
  const location = useLocation();

  return (
    <nav className="public-navbar">
      <div className="navbar-container">
        <Link to="/" className="navbar-brand">
          <img src={logo} alt="BUC India Logo" className="navbar-logo" />
          <div className="brand-text">
            <h2>BUC India</h2>
            <p>Ride Together, Stand Together</p>
          </div>
        </Link>
        <div className="navbar-links">
          <Link 
            to="/" 
            className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}
          >
            Home
          </Link>
          <Link 
            to="/events" 
            className={`nav-link ${location.pathname === '/events' ? 'active' : ''}`}
          >
            Events
          </Link>
          <Link 
            to="/admin/login" 
            className="nav-link admin-link"
          >
            Admin
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default PublicNavbar;
