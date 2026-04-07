import React, { useState, useEffect } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Link, 
  useNavigate, 
  useParams 
} from 'react-router-dom';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
  User 
} from 'firebase/auth';
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  increment,
  getDocFromServer
} from 'firebase/firestore';
import { 
  QrCode, 
  Users, 
  Calendar, 
  CheckCircle, 
  Search, 
  LogOut, 
  Plus, 
  Download, 
  Smartphone,
  ShieldCheck,
  Menu,
  X,
  ArrowRight
} from 'lucide-react';
import { auth, db, googleProvider } from './firebase';
import { QRCodeSVG } from 'qrcode.react';
import QrScanner from 'react-qr-scanner';
import { format } from 'date-fns';

// --- Components ---

const Navbar = ({ user }: { user: User | null }) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <QrCode className="text-white w-5 h-5" />
              </div>
              <span className="text-xl font-bold text-gray-900 tracking-tight">EventFlow</span>
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-6">
            {user ? (
              <>
                <Link to="/dashboard" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">Dashboard</Link>
                <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
                  <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full border border-gray-200" />
                  <button onClick={handleLogout} className="text-gray-500 hover:text-red-600 transition-colors">
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </>
            ) : (
              <button 
                onClick={() => signInWithPopup(auth, googleProvider)}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-all shadow-sm"
              >
                Organizer Login
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-500">
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      {isOpen && (
        <div className="md:hidden bg-white border-b border-gray-100 px-4 pt-2 pb-4 space-y-2">
          {user ? (
            <>
              <Link to="/dashboard" className="block px-3 py-2 text-gray-600 font-medium">Dashboard</Link>
              <button onClick={handleLogout} className="w-full text-left px-3 py-2 text-red-600 font-medium">Logout</button>
            </>
          ) : (
            <button 
              onClick={() => signInWithPopup(auth, googleProvider)}
              className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium"
            >
              Organizer Login
            </button>
          )}
        </div>
      )}
    </nav>
  );
};

const LandingPage = () => {
  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center px-4 bg-gradient-to-b from-white to-indigo-50/30">
      <div className="max-w-3xl text-center space-y-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-sm font-medium">
          <ShieldCheck className="w-4 h-4" />
          Secure Event Management
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 tracking-tight leading-tight">
          Seamless Registration & <span className="text-indigo-600">Real-Time Check-In</span>
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          The all-in-one platform for church events, conferences, and gatherings. Manage multiple events, scan QR codes, and track attendance in real-time.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
          <Link
            to="/register"
            className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-semibold text-lg hover:bg-indigo-700 transition-all shadow-lg hover:shadow-indigo-200 flex items-center justify-center gap-2"
          >
            Register for an Event <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            to="/attendee-login"
            className="px-8 py-4 bg-white text-indigo-600 border-2 border-indigo-600 rounded-xl font-semibold text-lg hover:bg-indigo-50 transition-all shadow-sm flex items-center justify-center gap-2"
          >
            Retrieve My Ticket <QrCode className="w-5 h-5" />
          </Link>
          <button
            onClick={() => signInWithPopup(auth, googleProvider)}
            className="px-8 py-4 bg-white text-gray-900 border border-gray-200 rounded-xl font-semibold text-lg hover:bg-gray-50 transition-all shadow-sm flex items-center justify-center gap-2"
          >
            Organizer Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

const RegistrationForm = () => {
  const [step, setStep] = useState(1); // 1: Mobile, 2: PIN, 3: Details, 4: Success
  const [mobile, setMobile] = useState('');
  const [pin, setPin] = useState('');
  const [events, setEvents] = useState<any[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<string>('');
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    email: '',
    churchAffiliate: '',
    leadershipCapacity: ''
  });
  const [qrData, setQrData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchEvents = async () => {
      const q = query(collection(db, 'events'));
      const snapshot = await getDocs(q);
      setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchEvents();
  }, []);

  const handleSendPin = () => {
    if (!mobile) return setError('Please enter mobile number');
    setLoading(true);
    // Mock sending PIN
    setTimeout(() => {
      setLoading(false);
      setStep(2);
      setError('');
    }, 1000);
  };

  const handleVerifyPin = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/verify-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, pin })
      });
      const data = await res.json();
      if (data.success) {
        setStep(3);
        setError('');
      } else {
        setError(data.message);
      }
    } catch (err) {
      setError('Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return setError('Please select an event');
    setLoading(true);
    try {
      // 1. Create Attendee
      const attendeeRef = await addDoc(collection(db, 'attendees'), {
        name: formData.name,
        surname: formData.surname,
        email: formData.email,
        mobile,
        churchAffiliate: formData.churchAffiliate,
        leadershipCapacity: formData.leadershipCapacity,
        isVerified: true,
        registeredAt: serverTimestamp()
      });

      // 2. Create Registration
      const qrCode = `${selectedEvent}:${attendeeRef.id}`;
      await addDoc(collection(db, `events/${selectedEvent}/registrations`), {
        eventId: selectedEvent,
        attendeeId: attendeeRef.id,
        status: 'registered',
        registeredAt: serverTimestamp(),
        qrCode
      });

      // 3. Update Event Count
      await updateDoc(doc(db, 'events', selectedEvent), {
        registrationCount: increment(1)
      });

      setQrData(qrCode);
      setStep(4);
    } catch (err) {
      setError('Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 px-4">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-indigo-600 px-6 py-8 text-center text-white">
          <Smartphone className="w-12 h-12 mx-auto mb-4 opacity-80" />
          <h2 className="text-2xl font-bold">Attendee Registration</h2>
          <p className="text-indigo-100 mt-2">Complete the steps to receive your ticket</p>
        </div>

        <div className="p-8">
          {error && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm font-medium">{error}</div>}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number</label>
                <input 
                  type="tel" 
                  value={mobile} 
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="e.g. +27 12 345 6789"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>
              <button 
                onClick={handleSendPin}
                disabled={loading}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? 'Sending...' : 'Send PIN via SMS'}
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Enter 4-digit PIN</label>
                <input 
                  type="text" 
                  maxLength={4}
                  value={pin} 
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="1234"
                  className="w-full px-4 py-3 text-center text-2xl tracking-[1em] rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <button 
                onClick={handleVerifyPin}
                disabled={loading}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify PIN'}
              </button>
              <button onClick={() => setStep(1)} className="w-full text-sm text-gray-500 hover:text-indigo-600">Change number</button>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Event</label>
                <select 
                  value={selectedEvent} 
                  onChange={(e) => setSelectedEvent(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Choose an event...</option>
                  {events.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                  <input
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Surname</label>
                  <input
                    required
                    value={formData.surname}
                    onChange={(e) => setFormData({...formData, surname: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Church Affiliate</label>
                <input
                  required
                  value={formData.churchAffiliate}
                  onChange={(e) => setFormData({...formData, churchAffiliate: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Leadership Capacity</label>
                <input 
                  required
                  value={formData.leadershipCapacity} 
                  onChange={(e) => setFormData({...formData, leadershipCapacity: e.target.value})}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none"
                />
              </div>
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? 'Registering...' : 'Complete Registration'}
              </button>
            </form>
          )}

          {step === 4 && qrData && (
            <div className="text-center space-y-6">
              <div className="bg-green-50 text-green-700 p-4 rounded-xl font-medium">
                Registration Successful!
              </div>
              <div className="p-4 bg-white border-2 border-dashed border-indigo-100 rounded-2xl inline-block">
                <QRCodeSVG value={qrData} size={200} />
              </div>
              <p className="text-sm text-gray-500">
                Show this QR code at the event entrance for check-in. A copy has been sent to your mobile.
              </p>
              <button 
                onClick={() => window.print()}
                className="w-full py-3 border border-gray-200 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-gray-50"
              >
                <Download className="w-5 h-5" /> Download PDF Ticket
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AttendeeLogin = () => {
  const [step, setStep] = useState(1); // 1: Identity, 2: PIN, 3: Redirect
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attendeeId, setAttendeeId] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleVerifyIdentity = async () => {
    if (!name || !surname || (!mobile && !email)) {
      return setError('Please enter name, surname, and mobile or email');
    }
    setLoading(true);
    try {
      // Query attendees collection for matching record
      let q;
      if (email) {
        q = query(collection(db, 'attendees'), where('email', '==', email), where('name', '==', name), where('surname', '==', surname));
      } else {
        q = query(collection(db, 'attendees'), where('mobile', '==', mobile), where('name', '==', name), where('surname', '==', surname));
      }

      const snapshot = await getDocs(q);
      if (snapshot.empty) {
        setError('No registration found with these details');
        setLoading(false);
        return;
      }

      const foundAttendee = snapshot.docs[0];
      const attendeeDocId = foundAttendee.id;
      setAttendeeId(attendeeDocId);

      // Generate a 4-digit PIN
      const generatedPin = Math.floor(1000 + Math.random() * 9000).toString();
      const pinExpiry = Date.now() + 15 * 60 * 1000; // 15 minutes from now

      // Store PIN in Firestore
      await updateDoc(doc(db, 'attendees', attendeeDocId), {
        loginPin: generatedPin,
        pinExpiry: pinExpiry
      });

      // Display PIN on screen (mocked - in production, send via SMS/email)
      alert(`Your verification PIN is: ${generatedPin}\n(This PIN is valid for 15 minutes)`);
      setStep(2);
      setError('');
    } catch (err) {
      setError('Failed to verify identity');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPin = async () => {
    if (!pin || !attendeeId) return setError('Invalid request');
    setLoading(true);
    try {
      const res = await fetch('/api/verify-attendee-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendeeId, pin })
      });
      const data = await res.json();
      if (data.success) {
        // Store attendee session
        sessionStorage.setItem('attendeeId', attendeeId);
        navigate('/attendee-portal');
      } else {
        setError(data.message || 'Invalid PIN');
      }
    } catch (err) {
      setError('Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-12 px-4">
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="bg-indigo-600 px-6 py-8 text-center text-white">
          <QrCode className="w-12 h-12 mx-auto mb-4 opacity-80" />
          <h2 className="text-2xl font-bold">Retrieve Your Ticket</h2>
          <p className="text-indigo-100 mt-2">Verify your identity to download your QR code</p>
        </div>

        <div className="p-8">
          {error && <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg text-sm font-medium">{error}</div>}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your first name"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Surname</label>
                <input
                  type="text"
                  value={surname}
                  onChange={(e) => setSurname(e.target.value)}
                  placeholder="Enter your surname"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none"
                />
              </div>
              <div className="relative">
                <p className="text-xs text-gray-400 text-center mb-3">Enter either mobile or email</p>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="Mobile number (e.g. +27 12 345 6789)"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none mb-2"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Or email address"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none"
                />
              </div>
              <button
                onClick={handleVerifyIdentity}
                disabled={loading}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Continue'}
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Enter 4-digit PIN</label>
                <input
                  type="text"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="0000"
                  className="w-full px-4 py-3 text-center text-2xl tracking-[1em] rounded-xl border border-gray-200 outline-none"
                />
              </div>
              <button
                onClick={handleVerifyPin}
                disabled={loading}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {loading ? 'Verifying...' : 'Verify PIN'}
              </button>
              <button onClick={() => setStep(1)} className="w-full text-sm text-gray-500 hover:text-indigo-600">
                Back
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const AttendeePortal = () => {
  const [attendee, setAttendee] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<any>({});
  const navigate = useNavigate();

  useEffect(() => {
    const attendeeId = sessionStorage.getItem('attendeeId');
    if (!attendeeId) {
      navigate('/attendee-login');
      return;
    }

    const loadAttendeeData = async () => {
      try {
        // Fetch attendee details
        const attendeeDoc = await getDoc(doc(db, 'attendees', attendeeId));
        if (attendeeDoc.exists()) {
          setAttendee({ id: attendeeId, ...attendeeDoc.data() });
          setEditData(attendeeDoc.data());
        }

        // Fetch all events and their registrations for this attendee
        const eventsSnapshot = await getDocs(collection(db, 'events'));
        const allRegs: any[] = [];

        for (const eventDoc of eventsSnapshot.docs) {
          const regsSnapshot = await getDocs(
            query(collection(db, `events/${eventDoc.id}/registrations`), where('attendeeId', '==', attendeeId))
          );
          regsSnapshot.forEach((regDoc) => {
            allRegs.push({
              id: regDoc.id,
              eventId: eventDoc.id,
              eventName: eventDoc.data().name,
              eventDate: eventDoc.data().date,
              ...regDoc.data()
            });
          });
        }
        setRegistrations(allRegs);
      } catch (err) {
        console.error('Error loading attendee data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadAttendeeData();
  }, [navigate]);

  const handleLogout = () => {
    sessionStorage.removeItem('attendeeId');
    navigate('/');
  };

  const handleUpdateDetails = async (attendeeId: string) => {
    try {
      await updateDoc(doc(db, 'attendees', attendeeId), editData);
      setEditingId(null);
      setAttendee({ ...attendee, ...editData });
    } catch (err) {
      console.error('Error updating details:', err);
    }
  };

  const handleDeregister = async (registrationId: string, eventId: string) => {
    if (!confirm('Are you sure you want to deregister from this event?')) return;
    try {
      await deleteDoc(doc(db, `events/${eventId}/registrations`, registrationId));
      await updateDoc(doc(db, 'events', eventId), {
        registrationCount: increment(-1)
      });
      setRegistrations(registrations.filter(r => r.id !== registrationId));
    } catch (err) {
      console.error('Error deregistering:', err);
    }
  };

  if (loading) return <div className="p-12 text-center">Loading...</div>;
  if (!attendee) return <div className="p-12 text-center">Attendee not found</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Tickets</h1>
          <p className="text-gray-500 mt-1">Welcome, {attendee.name} {attendee.surname}</p>
        </div>
        <button
          onClick={handleLogout}
          className="px-4 py-2 text-red-600 font-semibold hover:bg-red-50 rounded-lg transition-all"
        >
          Logout
        </button>
      </div>

      {/* Attendee Details Card */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 mb-8">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-xl font-bold mb-4">Your Details</h2>
            {editingId === 'details' ? (
              <div className="space-y-3">
                <input
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  placeholder="First Name"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  value={editData.surname}
                  onChange={(e) => setEditData({ ...editData, surname: e.target.value })}
                  placeholder="Surname"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  type="email"
                  value={editData.email}
                  onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                  placeholder="Email"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  value={editData.mobile}
                  onChange={(e) => setEditData({ ...editData, mobile: e.target.value })}
                  placeholder="Mobile"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  value={editData.churchAffiliate}
                  onChange={(e) => setEditData({ ...editData, churchAffiliate: e.target.value })}
                  placeholder="Church"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
                <input
                  value={editData.leadershipCapacity}
                  onChange={(e) => setEditData({ ...editData, leadershipCapacity: e.target.value })}
                  placeholder="Leadership Capacity"
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => handleUpdateDetails(attendee.id)}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-4 py-2 border border-gray-200 rounded-lg text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Name:</span> {attendee.name} {attendee.surname}</p>
                <p><span className="font-medium">Email:</span> {attendee.email}</p>
                <p><span className="font-medium">Mobile:</span> {attendee.mobile}</p>
                <p><span className="font-medium">Church:</span> {attendee.churchAffiliate}</p>
                <p><span className="font-medium">Role:</span> {attendee.leadershipCapacity}</p>
                <button
                  onClick={() => setEditingId('details')}
                  className="mt-4 text-indigo-600 text-sm font-semibold hover:underline"
                >
                  Edit Details
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Registered Events */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Registered Events</h2>
        {registrations.length === 0 ? (
          <div className="bg-gray-50 rounded-2xl p-8 text-center text-gray-500">
            No registered events
          </div>
        ) : (
          registrations.map((reg) => (
            <div key={reg.id} className="bg-white rounded-2xl border border-gray-100 p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{reg.eventName}</h3>
                  <p className="text-sm text-gray-500">{format(new Date(reg.eventDate), 'PPP p')}</p>
                  <p className="text-sm text-gray-600 mt-2">
                    Status: <span className={reg.status === 'checked-in' ? 'text-green-600 font-semibold' : 'text-gray-600'}>{reg.status}</span>
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${reg.status === 'checked-in' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>
                  {reg.status === 'checked-in' ? 'Checked In' : 'Registered'}
                </span>
              </div>

              {reg.status === 'registered' && (
                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <div className="bg-white border-2 border-dashed border-indigo-100 rounded-2xl p-4 inline-block">
                    <QRCodeSVG value={reg.qrCode} size={150} />
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => window.print()}
                      className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" /> Download QR
                    </button>
                    <button
                      onClick={() => handleDeregister(reg.id, reg.eventId)}
                      className="flex-1 px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-semibold hover:bg-red-50"
                    >
                      Deregister
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const Dashboard = ({ user }: { user: User }) => {
  const [events, setEvents] = useState<any[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEvent, setNewEvent] = useState({ name: '', date: '', location: '', capacity: 100 });

  useEffect(() => {
    const q = query(collection(db, 'events'), where('organizerId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return unsubscribe;
  }, [user.uid]);

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    await addDoc(collection(db, 'events'), {
      ...newEvent,
      organizerId: user.uid,
      registrationCount: 0,
      checkinCount: 0,
      createdAt: serverTimestamp()
    });
    setShowAddModal(false);
    setNewEvent({ name: '', date: '', location: '', capacity: 100 });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Organizer Dashboard</h1>
          <p className="text-gray-500 mt-1">Manage your events and track attendance</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
        >
          <Plus className="w-5 h-5" /> Create New Event
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map(event => (
          <Link 
            key={event.id} 
            to={`/event/${event.id}`}
            className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-xl transition-all group"
          >
            <div className="flex justify-between items-start mb-4">
              <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center group-hover:bg-indigo-600 transition-colors">
                <Calendar className="text-indigo-600 w-6 h-6 group-hover:text-white" />
              </div>
              <span className="px-3 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-full uppercase tracking-wider">Active</span>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">{event.name}</h3>
            <div className="space-y-2 text-sm text-gray-500 mb-6">
              <p className="flex items-center gap-2"><Calendar className="w-4 h-4" /> {event.date}</p>
              <p className="flex items-center gap-2"><Smartphone className="w-4 h-4" /> {event.location}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-50">
              <div>
                <p className="text-xs text-gray-400 uppercase font-bold tracking-widest mb-1">Registered</p>
                <p className="text-2xl font-black text-gray-900">{event.registrationCount}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase font-bold tracking-widest mb-1">Checked In</p>
                <p className="text-2xl font-black text-indigo-600">{event.checkinCount}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-8 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">Create Event</h2>
              <button onClick={() => setShowAddModal(false)}><X className="w-6 h-6 text-gray-400" /></button>
            </div>
            <form onSubmit={handleAddEvent} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Event Name</label>
                <input required value={newEvent.name} onChange={e => setNewEvent({...newEvent, name: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none" placeholder="e.g. Annual Youth Conference" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time</label>
                <input required type="datetime-local" value={newEvent.date} onChange={e => setNewEvent({...newEvent, date: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input required value={newEvent.location} onChange={e => setNewEvent({...newEvent, location: e.target.value})} className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none" placeholder="e.g. Main Sanctuary" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Capacity</label>
                <input required type="number" value={newEvent.capacity} onChange={e => setNewEvent({...newEvent, capacity: parseInt(e.target.value)})} className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none" />
              </div>
              <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all">Create Event</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const EventDetails = () => {
  const { id } = useParams();
  const [event, setEvent] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!id) return;
    const eventRef = doc(db, 'events', id);
    const unsubEvent = onSnapshot(eventRef, (doc) => setEvent({ id: doc.id, ...doc.data() }));
    
    const regRef = collection(db, `events/${id}/registrations`);
    const unsubReg = onSnapshot(regRef, (snapshot) => {
      setRegistrations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => { unsubEvent(); unsubReg(); };
  }, [id]);

  const handleCheckIn = async (qrData: string) => {
    if (!id) return;
    const [eventId, attendeeId] = qrData.split(':');
    if (eventId !== id) return alert('Invalid QR for this event');

    const q = query(collection(db, `events/${id}/registrations`), where('attendeeId', '==', attendeeId));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const regDoc = snapshot.docs[0];
      if (regDoc.data().status === 'checked-in') {
        alert('Already checked in!');
      } else {
        await updateDoc(doc(db, `events/${id}/registrations`, regDoc.id), {
          status: 'checked-in',
          checkedInAt: serverTimestamp()
        });
        await updateDoc(doc(db, 'events', id), {
          checkinCount: increment(1)
        });
        alert('Check-in successful!');
      }
    }
    setScanning(false);
  };

  const exportCSV = () => {
    window.open(`/api/export-registrations/${id}`);
  };

  if (!event) return <div className="p-12 text-center">Loading...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-12">
        <div>
          <Link to="/dashboard" className="text-indigo-600 text-sm font-bold flex items-center gap-1 mb-2">
            <ArrowRight className="w-4 h-4 rotate-180" /> Back to Dashboard
          </Link>
          <h1 className="text-4xl font-black text-gray-900">{event.name}</h1>
          <p className="text-gray-500 flex items-center gap-2 mt-2">
            <Calendar className="w-4 h-4" /> {format(new Date(event.date), 'PPP p')}
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setScanning(true)}
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-100"
          >
            <QrCode className="w-5 h-5" /> Scan QR Code
          </button>
          <button 
            onClick={exportCSV}
            className="bg-white text-gray-900 border border-gray-200 px-6 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-gray-50"
          >
            <Download className="w-5 h-5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
          <p className="text-xs text-gray-400 uppercase font-black tracking-widest mb-2">Total Registered</p>
          <div className="flex items-end gap-3">
            <p className="text-5xl font-black text-gray-900">{event.registrationCount}</p>
            <p className="text-gray-400 mb-1">/ {event.capacity}</p>
          </div>
          <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-600" style={{ width: `${(event.registrationCount / event.capacity) * 100}%` }}></div>
          </div>
        </div>
        <div className="bg-indigo-600 p-8 rounded-3xl shadow-xl shadow-indigo-100 text-white">
          <p className="text-xs text-indigo-200 uppercase font-black tracking-widest mb-2">Checked In</p>
          <p className="text-5xl font-black">{event.checkinCount}</p>
          <p className="text-indigo-200 mt-2 font-medium">
            {Math.round((event.checkinCount / event.registrationCount) * 100 || 0)}% Attendance Rate
          </p>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
          <p className="text-xs text-gray-400 uppercase font-black tracking-widest mb-2">Remaining</p>
          <p className="text-5xl font-black text-gray-900">{event.registrationCount - event.checkinCount}</p>
          <p className="text-gray-400 mt-2 font-medium">Attendees yet to arrive</p>
        </div>
      </div>

      {/* Search & List */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 flex flex-col md:flex-row justify-between items-center gap-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Users className="text-indigo-600 w-6 h-6" /> Attendee List
          </h2>
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input 
              type="text" 
              placeholder="Search by name, mobile or church..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/50 text-xs text-gray-400 uppercase font-black tracking-widest">
                <th className="px-6 py-4">Attendee</th>
                <th className="px-6 py-4">Church / Capacity</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {registrations.map(reg => (
                <tr key={reg.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-bold text-gray-900">Attendee ID: {reg.attendeeId.slice(0, 8)}</p>
                    <p className="text-xs text-gray-500">Registered: {reg.registeredAt?.toDate().toLocaleDateString()}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-gray-700">Church Member</p>
                    <p className="text-xs text-gray-400">Leadership</p>
                  </td>
                  <td className="px-6 py-4">
                    {reg.status === 'checked-in' ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-full">
                        <CheckCircle className="w-3 h-3" /> Checked In
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-500 text-xs font-bold rounded-full">
                        Registered
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {reg.status !== 'checked-in' && (
                      <button 
                        onClick={() => handleCheckIn(`${id}:${reg.attendeeId}`)}
                        className="text-indigo-600 text-sm font-bold hover:underline"
                      >
                        Manual Check-in
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scanner Modal */}
      {scanning && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center z-[100] p-4">
          <button onClick={() => setScanning(false)} className="absolute top-8 right-8 text-white">
            <X className="w-10 h-10" />
          </button>
          <div className="w-full max-w-md aspect-square bg-white rounded-3xl overflow-hidden shadow-2xl relative">
            <QrScanner
              delay={300}
              onError={(err: any) => console.error(err)}
              onScan={(data: any) => data && handleCheckIn(data.text)}
              style={{ width: '100%' }}
            />
            <div className="absolute inset-0 border-[40px] border-black/20 pointer-events-none">
              <div className="w-full h-full border-2 border-indigo-500 rounded-2xl animate-pulse"></div>
            </div>
          </div>
          <p className="text-white mt-8 text-xl font-bold">Align QR Code within the frame</p>
        </div>
      )}
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
  </div>;

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
        <Navbar user={user} />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegistrationForm />} />
          <Route path="/attendee-login" element={<AttendeeLogin />} />
          <Route path="/attendee-portal" element={<AttendeePortal />} />
          <Route path="/dashboard" element={user ? <Dashboard user={user} /> : <LandingPage />} />
          <Route path="/event/:id" element={user ? <EventDetails /> : <LandingPage />} />
        </Routes>
      </div>
    </Router>
  );
}
