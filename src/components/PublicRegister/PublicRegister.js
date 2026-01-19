import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { databaseService } from '../../services/databaseService';
import './PublicRegister.css';

const PublicRegister = () => {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  
  // OTP verification state for mobile
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  
  // If no eventId in URL, try to get from location state or show event selection
  const actualEventId = eventId || location.state?.eventId;

  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    bikeModel: '',
    bikeRegistrationNumber: '',
    licenseNumber: '',
    licenseProof: null,
    dateOfBirth: '',
    bloodGroup: '',
    anyMedicalCondition: '',
    tShirtSize: '',
    previousRideExperience: '',
    additionalNotes: ''
  });

  useEffect(() => {
    loadEvent();
  }, [actualEventId]);

  // OTP Timer countdown
  useEffect(() => {
    let interval;
    if (otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [otpTimer]);

  const loadEvent = () => {
    try {
      if (!actualEventId) {
        // If no event ID, redirect to events page
        setLoading(false);
        setTimeout(() => {
          navigate('/events');
        }, 2000);
        setError('No event selected. Redirecting to events page...');
        return;
      }

      const events = databaseService.getEvents();
      const foundEvent = events.find(e => e.id === actualEventId);
      
      if (!foundEvent || !foundEvent.isActive) {
        setError('Event not found or not available for registration.');
        setLoading(false);
        return;
      }

      // Check if event date is in the past
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const eventDate = new Date(foundEvent.eventDate);
      eventDate.setHours(0, 0, 0, 0);

      if (eventDate < today) {
        setError('This event has already passed.');
        setLoading(false);
        return;
      }

      setEvent(foundEvent);
      setLoading(false);
    } catch (err) {
      setError('Error loading event details.');
      setLoading(false);
    }
  };

  // Validate Indian mobile number (10 digits, starting with 6-9)
  const validatePhoneNumber = (phone) => {
    const cleanPhone = getCleanPhone(phone);
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(cleanPhone);
  };

  // Get clean phone number (10 digits only)
  const getCleanPhone = (phone) => {
    return phone.replace(/[\s\-]/g, '').replace(/^\+91/, '').replace(/^91/, '');
  };

  // Validate email format
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Generate 6-digit OTP
  const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  // Send OTP to mobile number
  const handleSendOtp = async () => {
    const cleanPhone = getCleanPhone(formData.phone);
    
    // Validate phone first
    if (!cleanPhone || !validatePhoneNumber(formData.phone)) {
      setOtpError('Please enter a valid 10-digit mobile number first.');
      return;
    }

    setSendingOtp(true);
    setOtpError('');

    try {
      // Generate OTP
      const otp = generateOtp();
      setGeneratedOtp(otp);
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // ============================================================
      // PRODUCTION INTEGRATION OPTIONS (Free/Trial tiers available):
      // ============================================================
      // 
      // 1. MSG91 (India) - Free trial available
      //    API: https://msg91.com/
      //    
      // 2. 2Factor.in (India) - Free tier for testing
      //    API: https://2factor.in/
      //    Example:
      //    fetch(`https://2factor.in/API/V1/{api_key}/SMS/${cleanPhone}/${otp}`)
      //
      // 3. Twilio - Free trial credits ($15)
      //    API: https://www.twilio.com/
      //
      // 4. TextLocal (India) - Free trial
      //    API: https://www.textlocal.in/
      //
      // 5. Fast2SMS (India) - Free tier available
      //    API: https://www.fast2sms.com/
      //    Example:
      //    fetch('https://www.fast2sms.com/dev/bulkV2', {
      //      method: 'POST',
      //      headers: {
      //        'authorization': 'YOUR_API_KEY',
      //        'Content-Type': 'application/json'
      //      },
      //      body: JSON.stringify({
      //        route: 'otp',
      //        variables_values: otp,
      //        numbers: cleanPhone
      //      })
      //    })
      // ============================================================
      
      // Store OTP in sessionStorage for verification (demo purposes)
      sessionStorage.setItem('registration_otp', otp);
      sessionStorage.setItem('registration_phone', cleanPhone);
      
      setOtpSent(true);
      setOtpTimer(120); // 2 minutes timer
      
      // Show OTP in console for testing (remove in production)
      console.log(`OTP sent to +91 ${cleanPhone}: ${otp}`);
      
      // Alert for demo (in production, OTP would be sent via SMS)
      alert(`Demo Mode: Your OTP is ${otp}\n\nIn production, this would be sent via SMS to: +91 ${cleanPhone}\n\nYou can integrate with free SMS services like:\n- Fast2SMS\n- 2Factor.in\n- MSG91`);
      
    } catch (err) {
      setOtpError('Failed to send OTP. Please try again.');
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP
  const handleVerifyOtp = () => {
    setOtpError('');
    
    if (!enteredOtp || enteredOtp.length !== 6) {
      setOtpError('Please enter a valid 6-digit OTP.');
      return;
    }

    const storedOtp = sessionStorage.getItem('registration_otp');
    const storedPhone = sessionStorage.getItem('registration_phone');
    const currentPhone = getCleanPhone(formData.phone);

    if (storedPhone !== currentPhone) {
      setOtpError('Mobile number has changed. Please request a new OTP.');
      setOtpSent(false);
      setOtpVerified(false);
      return;
    }

    if (enteredOtp === storedOtp || enteredOtp === generatedOtp) {
      setOtpVerified(true);
      setOtpError('');
      // Clear stored OTP
      sessionStorage.removeItem('registration_otp');
      sessionStorage.removeItem('registration_phone');
    } else {
      setOtpError('Invalid OTP. Please try again.');
    }
  };

  // Resend OTP
  const handleResendOtp = () => {
    if (otpTimer > 0) return;
    setEnteredOtp('');
    setOtpVerified(false);
    handleSendOtp();
  };

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    
    // Clear field error when user starts typing
    if (fieldErrors[name]) {
      setFieldErrors(prev => ({ ...prev, [name]: '' }));
    }
    
    if (type === 'file') {
      const file = files[0];
      if (file) {
        // Convert file to base64 for storage
        const reader = new FileReader();
        reader.onloadend = () => {
          setFormData(prev => ({
            ...prev,
            [name]: reader.result
          }));
        };
        reader.readAsDataURL(file);
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));

      // Reset OTP verification if phone changes
      if (name === 'phone' && otpSent) {
        const newCleanPhone = getCleanPhone(value);
        const storedPhone = sessionStorage.getItem('registration_phone');
        if (newCleanPhone !== storedPhone) {
          setOtpSent(false);
          setOtpVerified(false);
          setEnteredOtp('');
          setGeneratedOtp('');
          setOtpError('');
        }
      }
    }
  };

  const validateForm = () => {
    const errors = {};
    
    // Required personal fields
    if (!formData.fullName.trim()) {
      errors.fullName = 'Full name is required.';
    }
    
    if (!formData.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!validateEmail(formData.email)) {
      errors.email = 'Please enter a valid email address.';
    }
    
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required.';
    } else if (!validatePhoneNumber(formData.phone)) {
      errors.phone = 'Please enter a valid 10-digit Indian mobile number (starting with 6-9).';
    }
    
    // Required bike details
    if (!formData.bikeModel.trim()) {
      errors.bikeModel = 'Bike model is required.';
    }
    
    if (!formData.bikeRegistrationNumber.trim()) {
      errors.bikeRegistrationNumber = 'Bike registration number is required.';
    }
    
    if (!formData.licenseNumber.trim()) {
      errors.licenseNumber = 'License number is required.';
    }
    
    // OTP verification
    if (!otpVerified) {
      errors.otp = 'Please verify your mobile number with OTP before submitting.';
    }
    
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate all fields
    if (!validateForm()) {
      setError('Please fix the errors below and verify your mobile number with OTP.');
      return;
    }

    setSubmitting(true);

    try {
      // Create registration object with clean phone number
      const registration = {
        ...formData,
        phone: getCleanPhone(formData.phone),
        mobileVerified: true,
        eventId: actualEventId,
        registeredAt: new Date().toISOString()
      };

      // Save registration
      databaseService.saveRegistration(registration);

      setSuccess(true);
      setTimeout(() => {
        navigate('/events');
      }, 3000);
    } catch (err) {
      setError('Error submitting registration. Please try again.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="public-register">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading event details...</p>
        </div>
      </div>
    );
  }

  if (error && !event) {
    return (
      <div className="public-register">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/events')} className="btn-primary">
            View All Events
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="public-register">
        <div className="success-container">
          <div className="success-icon">✓</div>
          <h2>Registration Successful!</h2>
          <p>Thank you for registering for <strong>{event?.title}</strong>.</p>
          <p>We'll contact you soon with more details.</p>
          <p className="redirect-message">Redirecting to events page...</p>
        </div>
      </div>
    );
  }

  const cleanPhone = getCleanPhone(formData.phone);
  const isPhoneValid = validatePhoneNumber(formData.phone);

  return (
    <div className="public-register">
      <div className="register-container">
        <div className="register-header">
          <h1>Event Registration</h1>
          <div className="event-info-box">
            <h2>{event?.title}</h2>
            <div className="event-info-details">
              <p><strong>Date:</strong> {new Date(event?.eventDate).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}</p>
              {event?.eventTime && <p><strong>Time:</strong> {event.eventTime}</p>}
              <p><strong>Location:</strong> {event?.location}</p>
              {event?.meetingPoint && <p><strong>Meeting Point:</strong> {event.meetingPoint}</p>}
            </div>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="registration-form">
          <div className="form-section">
            <h3>Personal Information</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleInputChange}
                  placeholder="Enter your full name"
                  className={fieldErrors.fullName ? 'input-error' : ''}
                />
                {fieldErrors.fullName && <span className="field-error">{fieldErrors.fullName}</span>}
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="your.email@example.com"
                  className={fieldErrors.email ? 'input-error' : ''}
                />
                {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Phone Number * <span className="label-hint">(10-digit Indian mobile)</span></label>
                <div className="phone-otp-group">
                  <div className="phone-input-wrapper">
                    <span className="phone-prefix">+91</span>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="9876543210"
                      className={fieldErrors.phone ? 'input-error' : ''}
                      maxLength="10"
                      disabled={otpVerified}
                    />
                  </div>
                  {otpVerified ? (
                    <span className="verified-badge">✓ Verified</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={sendingOtp || !isPhoneValid || otpTimer > 0}
                      className="send-otp-btn"
                    >
                      {sendingOtp ? 'Sending...' : otpSent && otpTimer > 0 ? `Resend (${otpTimer}s)` : otpSent ? 'Resend OTP' : 'Send OTP'}
                    </button>
                  )}
                </div>
                {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
                {formData.phone && isPhoneValid && !otpVerified && !otpSent && (
                  <span className="field-success">✓ Valid mobile number - Click "Send OTP" to verify</span>
                )}
                
                {/* OTP Input Section */}
                {otpSent && !otpVerified && (
                  <div className="otp-section">
                    <p className="otp-info">Enter the 6-digit OTP sent to +91 {cleanPhone}</p>
                    <div className="otp-input-group">
                      <input
                        type="text"
                        maxLength="6"
                        value={enteredOtp}
                        onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="Enter 6-digit OTP"
                        className="otp-input"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        disabled={enteredOtp.length !== 6}
                        className="verify-otp-btn"
                      >
                        Verify OTP
                      </button>
                    </div>
                    {otpTimer > 0 && (
                      <p className="otp-timer">OTP expires in {Math.floor(otpTimer / 60)}:{(otpTimer % 60).toString().padStart(2, '0')}</p>
                    )}
                    {otpTimer === 0 && otpSent && !otpVerified && (
                      <button type="button" onClick={handleResendOtp} className="resend-btn">
                        Resend OTP
                      </button>
                    )}
                    {otpError && <span className="field-error">{otpError}</span>}
                  </div>
                )}
                {fieldErrors.otp && !otpVerified && <span className="field-error otp-required-error">{fieldErrors.otp}</span>}
              </div>
              <div className="form-group">
                <label>Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth}
                  onChange={handleInputChange}
                />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Blood Group</label>
                <select
                  name="bloodGroup"
                  value={formData.bloodGroup}
                  onChange={handleInputChange}
                >
                  <option value="">Select Blood Group</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>
              </div>
              <div className="form-group">
                <label>T-Shirt Size</label>
                <select
                  name="tShirtSize"
                  value={formData.tShirtSize}
                  onChange={handleInputChange}
                >
                  <option value="">Select Size</option>
                  <option value="XS">XS</option>
                  <option value="S">S</option>
                  <option value="M">M</option>
                  <option value="L">L</option>
                  <option value="XL">XL</option>
                  <option value="XXL">XXL</option>
                </select>
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Address</h3>
            <div className="form-group">
              <label>Address</label>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                rows="3"
                placeholder="Street address"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="City"
                />
              </div>
              <div className="form-group">
                <label>State</label>
                <input
                  type="text"
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  placeholder="State"
                />
              </div>
              <div className="form-group">
                <label>Pincode</label>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleInputChange}
                  placeholder="Pincode"
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Emergency Contact</h3>
            <div className="form-row">
              <div className="form-group">
                <label>Emergency Contact Name</label>
                <input
                  type="text"
                  name="emergencyContactName"
                  value={formData.emergencyContactName}
                  onChange={handleInputChange}
                  placeholder="Contact person name"
                />
              </div>
              <div className="form-group">
                <label>Emergency Contact Phone</label>
                <input
                  type="tel"
                  name="emergencyContactPhone"
                  value={formData.emergencyContactPhone}
                  onChange={handleInputChange}
                  placeholder="+91 1234567890"
                />
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Bike Information <span className="section-required">(All fields required)</span></h3>
            <div className="form-row">
              <div className="form-group">
                <label>Bike Model *</label>
                <input
                  type="text"
                  name="bikeModel"
                  value={formData.bikeModel}
                  onChange={handleInputChange}
                  placeholder="e.g., Royal Enfield Classic 350"
                  className={fieldErrors.bikeModel ? 'input-error' : ''}
                />
                {fieldErrors.bikeModel && <span className="field-error">{fieldErrors.bikeModel}</span>}
              </div>
              <div className="form-group">
                <label>Bike Registration Number *</label>
                <input
                  type="text"
                  name="bikeRegistrationNumber"
                  value={formData.bikeRegistrationNumber}
                  onChange={handleInputChange}
                  placeholder="e.g., TN01AB1234"
                  className={fieldErrors.bikeRegistrationNumber ? 'input-error' : ''}
                />
                {fieldErrors.bikeRegistrationNumber && <span className="field-error">{fieldErrors.bikeRegistrationNumber}</span>}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>License Number *</label>
                <input
                  type="text"
                  name="licenseNumber"
                  value={formData.licenseNumber}
                  onChange={handleInputChange}
                  placeholder="Driving license number"
                  className={fieldErrors.licenseNumber ? 'input-error' : ''}
                />
                {fieldErrors.licenseNumber && <span className="field-error">{fieldErrors.licenseNumber}</span>}
              </div>
              <div className="form-group">
                <label>License Proof (Photo)</label>
                <input
                  type="file"
                  name="licenseProof"
                  accept="image/*"
                  onChange={handleInputChange}
                />
                {formData.licenseProof && (
                  <p className="file-selected">✓ File selected</p>
                )}
              </div>
            </div>
          </div>

          <div className="form-section">
            <h3>Additional Information</h3>
            <div className="form-group">
              <label>Medical Conditions (if any)</label>
              <textarea
                name="anyMedicalCondition"
                value={formData.anyMedicalCondition}
                onChange={handleInputChange}
                rows="2"
                placeholder="Please mention any medical conditions or allergies"
              />
            </div>
            <div className="form-group">
              <label>Previous Ride Experience</label>
              <textarea
                name="previousRideExperience"
                value={formData.previousRideExperience}
                onChange={handleInputChange}
                rows="2"
                placeholder="Tell us about your previous biking experience"
              />
            </div>
            <div className="form-group">
              <label>Additional Notes</label>
              <textarea
                name="additionalNotes"
                value={formData.additionalNotes}
                onChange={handleInputChange}
                rows="3"
                placeholder="Any additional information you'd like to share"
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              onClick={() => navigate('/events')}
              className="btn-secondary"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={submitting || !otpVerified}
            >
              {submitting ? 'Submitting...' : 'Submit Registration'}
            </button>
          </div>
          
          {!otpVerified && (
            <p className="otp-notice">
              * Please verify your mobile number with OTP before submitting the registration.
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

export default PublicRegister;
