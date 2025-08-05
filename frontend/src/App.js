import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from './components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Alert, AlertDescription } from './components/ui/alert';
import { Badge } from './components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Upload, Download, Trash2, Edit, FileText, Star, Users, Shield, Phone, Mail, MapPin } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Auth Context
const AuthContext = React.createContext();

const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token'));
  
  useEffect(() => {
    if (token) {
      // Set axios default header
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);
  
  const login = async (username, password) => {
    try {
      const response = await axios.post(`${API}/login`, { username, password });
      const { access_token, user: userData } = response.data;
      
      setToken(access_token);
      setUser(userData);
      localStorage.setItem('token', access_token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.detail || 'Login failed' };
    }
  };
  
  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    // Force a page refresh to ensure UI state is completely reset
    window.location.reload();
  };
  
  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Header Component
const Header = ({ currentPage, setCurrentPage }) => {
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  
  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 10;
      if (isScrolled !== scrolled) {
        setScrolled(isScrolled);
      }
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [scrolled]);
  
  const navigationItems = [
    { id: 'home', label: 'Home', icon: FileText },
    { id: 'about', label: 'About', icon: Users },
    { id: 'contact', label: 'Contact', icon: Phone },
    { id: 'privacy', label: 'Privacy', icon: Shield }
  ];
  
  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled 
        ? 'bg-white/95 backdrop-blur-md shadow-lg border-b border-orange-100' 
        : 'bg-white shadow-sm border-b border-gray-100'
    }`}>
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-3 group">
            <div className="relative w-10 h-10 bg-gradient-to-r from-orange-400 via-pink-500 to-purple-600 rounded-xl flex items-center justify-center transform transition-all duration-300 group-hover:scale-110 group-hover:rotate-12">
              <div className="absolute inset-0 bg-gradient-to-r from-orange-400 via-pink-500 to-purple-600 rounded-xl blur opacity-75 group-hover:opacity-100 transition-opacity"></div>
              <FileText className="relative w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                MJDOCS
              </h1>
              <div className="h-0.5 bg-gradient-to-r from-orange-400 to-pink-500 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
            </div>
          </div>
          
          {/* Navigation Menu - Centered and Prominent */}
          <nav className="hidden md:flex items-center space-x-2">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`relative px-6 py-3 rounded-lg transition-all duration-300 group font-medium ${
                  currentPage === item.id
                    ? 'text-white bg-gradient-to-r from-orange-500 to-pink-500 shadow-lg'
                    : 'text-gray-700 hover:text-white hover:bg-gradient-to-r hover:from-orange-400 hover:to-pink-400 hover:shadow-md'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
                
                {/* Glow effect for active item */}
                {currentPage === item.id && (
                  <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-pink-500 rounded-lg blur opacity-25 -z-10"></div>
                )}
              </button>
            ))}
          </nav>

          {/* Mobile Navigation */}
          <nav className="md:hidden flex items-center space-x-1">
            {navigationItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`relative p-2 rounded-lg transition-all duration-300 ${
                  currentPage === item.id
                    ? 'text-white bg-gradient-to-r from-orange-500 to-pink-500'
                    : 'text-gray-700 hover:text-orange-600 hover:bg-orange-50'
                }`}
              >
                <item.icon className="w-4 h-4" />
              </button>
            ))}
          </nav>
          
          {/* Admin Login / User Info */}
          <div className="flex items-center space-x-3">
            {user ? (
              <>
                <Badge variant="secondary" className="bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border-green-200 px-3 py-1">
                  <Shield className="w-3 h-3 mr-1" />
                  Admin
                </Badge>
                <Button 
                  onClick={logout} 
                  variant="outline" 
                  size="sm"
                  className="border-red-200 text-red-700 hover:bg-red-50 hover:scale-105 transition-all duration-200"
                >
                  Logout
                </Button>
              </>
            ) : (
              <LoginDialog />
            )}
          </div>
        </div>
      </div>
      
      {/* Enhanced 2D Line Effect */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-orange-400 to-transparent opacity-50"></div>
      <div className="absolute bottom-0 left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-pink-400 to-transparent opacity-30"></div>
    </header>
  );
};

// Login Dialog
const LoginDialog = () => {
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  
  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    const result = await login(username, password);
    
    if (result.success) {
      setOpen(false);
      setUsername('');
      setPassword('');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white rounded-lg px-6 py-3 font-medium shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200">
          <Shield className="w-4 h-4 mr-2" />
          Admin Login
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Admin Login</DialogTitle>
          <DialogDescription>
            Enter your admin credentials to manage documents
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleLogin} className="space-y-4">
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}
          
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              disabled={loading}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              disabled={loading}
            />
          </div>
          
          <Button 
            type="submit" 
            className="w-full bg-orange-500 hover:bg-orange-600" 
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

// Document Manager (Admin only)
const DocumentManager = () => {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const { user } = useAuth();
  
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  
  const fetchDocuments = async () => {
    try {
      const response = await axios.get(`${API}/documents`);
      setDocuments(response.data);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    }
  };
  
  useEffect(() => {
    fetchDocuments();
  }, []);
  
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;
    
    setUploading(true);
    setUploadError('');
    
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      
      await axios.post(`${API}/documents/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setSelectedFile(null);
      await fetchDocuments();
    } catch (error) {
      setUploadError(error.response?.data?.detail || 'Upload failed');
    }
    
    setUploading(false);
  };
  
  const handleDelete = async (documentId) => {
    if (!window.confirm('Are you sure you want to delete this document?')) return;
    
    try {
      await axios.delete(`${API}/documents/${documentId}`);
      await fetchDocuments();
    } catch (error) {
      alert('Delete failed: ' + (error.response?.data?.detail || error.message));
    }
  };
  
  const handleUpdate = async (documentId, file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      await axios.put(`${API}/documents/${documentId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      await fetchDocuments();
    } catch (error) {
      alert('Update failed: ' + (error.response?.data?.detail || error.message));
    }
  };
  
  if (!user || user.role !== 'admin') {
    return null;
  }
  
  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Upload className="w-5 h-5" />
          <span>Document Manager</span>
        </CardTitle>
        <CardDescription>
          Upload, edit, and manage documents (Admin only)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleUpload} className="mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                type="file"
                onChange={(e) => setSelectedFile(e.target.files[0])}
                disabled={uploading}
                className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-medium file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"
              />
            </div>
            <Button 
              type="submit" 
              disabled={!selectedFile || uploading}
              className="bg-orange-500 hover:bg-orange-600"
            >
              {uploading ? 'Uploading...' : 'Upload Document'}
            </Button>
          </div>
          {uploadError && (
            <Alert className="mt-4 border-red-200 bg-red-50">
              <AlertDescription className="text-red-800">{uploadError}</AlertDescription>
            </Alert>
          )}
        </form>
        
        {/* Document list for admin */}
        <div className="space-y-4">
          {documents.map((doc) => (
            <div key={doc.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg bg-gray-50">
              <div className="flex-1">
                <h4 className="font-medium text-gray-900">{doc.original_filename}</h4>
                <p className="text-sm text-gray-600">
                  Size: {formatFileSize(doc.file_size)} • 
                  Uploaded: {new Date(doc.uploaded_at).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(`${API}/documents/${doc.id}`, '_blank')}
                  className="text-blue-600 border-blue-200 hover:bg-blue-50"
                >
                  <Download className="w-4 h-4" />
                </Button>
                <input
                  type="file"
                  id={`update-${doc.id}`}
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files[0]) {
                      handleUpdate(doc.id, e.target.files[0]);
                    }
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => document.getElementById(`update-${doc.id}`).click()}
                  className="text-green-600 border-green-200 hover:bg-green-50"
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(doc.id)}
                  className="text-red-600 border-red-200 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Public Document Viewer
const PublicDocuments = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const fetchDocuments = async () => {
    try {
      const response = await axios.get(`${API}/documents`);
      setDocuments(response.data);
    } catch (error) {
      console.error('Failed to fetch documents:', error);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchDocuments();
  }, []);
  
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  
  if (loading) {
    return <div className="text-center py-8">Loading documents...</div>;
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <FileText className="w-5 h-5" />
          <span>Available Documents</span>
        </CardTitle>
        <CardDescription>
          Browse and download available documents
        </CardDescription>
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>No documents available yet</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {documents.map((doc) => (
              <div key={doc.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900 mb-1">{doc.original_filename}</h4>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                    <span>Size: {formatFileSize(doc.file_size)}</span>
                    <span>Uploaded: {new Date(doc.uploaded_at).toLocaleDateString()}</span>
                    <span>Type: {doc.content_type}</span>
                  </div>
                </div>
                <Button
                  onClick={() => window.open(`${API}/documents/${doc.id}`, '_blank')}
                  className="bg-orange-500 hover:bg-orange-600 text-white"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Main App Pages with Scroll Animations
const HomePage = () => {
  const { user } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [documentsCount, setDocumentsCount] = useState(0);
  
  useEffect(() => {
    setIsVisible(true);
    
    // Fetch documents count for animation
    const fetchCount = async () => {
      try {
        const response = await axios.get(`${API}/documents`);
        setDocumentsCount(response.data.length);
      } catch (error) {
        console.error('Failed to fetch documents count:', error);
      }
    };
    
    fetchCount();
  }, []);
  
  return (
    <div className="space-y-12 pt-4">
      {/* Hero Section with Parallax */}
      <section className={`relative py-20 px-8 bg-gradient-to-br from-orange-50 via-pink-50 to-purple-50 rounded-3xl overflow-hidden transform transition-all duration-1000 ${
        isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
      }`}>
        {/* Animated Background Lines */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-10 left-10 w-32 h-px bg-gradient-to-r from-orange-300 to-transparent animate-pulse"></div>
          <div className="absolute top-20 right-20 w-24 h-px bg-gradient-to-l from-pink-300 to-transparent animate-pulse delay-300"></div>
          <div className="absolute bottom-20 left-1/4 w-40 h-px bg-gradient-to-r from-purple-300 to-transparent animate-pulse delay-700"></div>
          <div className="absolute bottom-10 right-10 w-28 h-px bg-gradient-to-l from-orange-300 to-transparent animate-pulse delay-1000"></div>
          
          {/* Floating geometric shapes */}
          <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-orange-400 rounded-full animate-bounce delay-500"></div>
          <div className="absolute top-1/3 right-1/3 w-3 h-3 bg-pink-400 rounded-full animate-bounce delay-700"></div>
          <div className="absolute bottom-1/4 left-1/3 w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-1000"></div>
        </div>
        
        <div className="relative text-center max-w-4xl mx-auto">
          <div className="flex justify-center mb-8">
            <div className="relative">
              <Star className="w-16 h-16 text-orange-500 animate-pulse" />
              <div className="absolute inset-0 w-16 h-16 bg-orange-500/20 rounded-full animate-ping"></div>
            </div>
          </div>
          
          <h1 className={`text-6xl md:text-7xl font-bold mb-6 transform transition-all duration-1000 delay-300 ${
            isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
          }`}>
            Welcome to{' '}
            <span className="relative">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-500 via-pink-600 to-purple-600 animate-gradient">
                MJDOCS
              </span>
              <div className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 via-pink-600 to-purple-600 transform scale-x-0 animate-scale-x delay-1000"></div>
            </span>
          </h1>
          
          <p className={`text-xl text-gray-600 mb-10 max-w-3xl mx-auto leading-relaxed transform transition-all duration-1000 delay-500 ${
            isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
          }`}>
            Your secure document storage solution. Store, manage, and share documents with ease.
            Admin controls for management, public access for viewing and downloading.
          </p>
          
          {/* Stats Counter */}
          <div className={`flex justify-center items-center space-x-8 mb-10 transform transition-all duration-1000 delay-700 ${
            isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
          }`}>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600 mb-1">
                <CountUp end={documentsCount} duration={2} delay={1} />
              </div>
              <div className="text-sm text-gray-600">Documents</div>
            </div>
            <div className="w-px h-12 bg-gradient-to-b from-transparent via-gray-300 to-transparent"></div>
            <div className="text-center">
              <div className="text-3xl font-bold text-pink-600 mb-1">100%</div>
              <div className="text-sm text-gray-600">Secure</div>
            </div>
            <div className="w-px h-12 bg-gradient-to-b from-transparent via-gray-300 to-transparent"></div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600 mb-1">24/7</div>
              <div className="text-sm text-gray-600">Available</div>
            </div>
          </div>
          
          {!user && (
            <div className={`transform transition-all duration-1000 delay-1000 ${
              isVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-10 opacity-0 scale-95'
            }`}>
              <LoginDialog />
            </div>
          )}
        </div>
      </section>
      
      {/* Admin Document Manager with Scroll Trigger */}
      <ScrollReveal>
        <DocumentManager />
      </ScrollReveal>
      
      {/* Public Documents with Scroll Trigger */}
      <ScrollReveal delay={200}>
        <PublicDocuments />
      </ScrollReveal>
    </div>
  );
};

// Simple Counter Component
const CountUp = ({ end, duration, delay }) => {
  const [count, setCount] = useState(0);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      const increment = end / (duration * 60);
      const interval = setInterval(() => {
        setCount(prev => {
          const next = prev + increment;
          if (next >= end) {
            clearInterval(interval);
            return end;
          }
          return next;
        });
      }, 1000 / 60);
      
      return () => clearInterval(interval);
    }, delay * 1000);
    
    return () => clearTimeout(timer);
  }, [end, duration, delay]);
  
  return Math.floor(count);
};

// Scroll Reveal Component
const ScrollReveal = ({ children, delay = 0 }) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);
  
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTimeout(() => setIsVisible(true), delay);
        }
      },
      { threshold: 0.1 }
    );
    
    if (ref.current) observer.observe(ref.current);
    
    return () => observer.disconnect();
  }, [delay]);
  
  return (
    <div
      ref={ref}
      className={`transform transition-all duration-700 ${
        isVisible 
          ? 'translate-y-0 opacity-100' 
          : 'translate-y-8 opacity-0'
      }`}
    >
      {children}
    </div>
  );
};

const AboutPage = () => {
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    setIsVisible(true);
  }, []);
  
  return (
    <div className="max-w-4xl mx-auto space-y-12 pt-4">
      <ScrollReveal>
        <div className="text-center py-12">
          <h1 className={`text-5xl font-bold mb-4 transform transition-all duration-1000 ${
            isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
          }`}>
            About <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600">MJDOCS</span>
          </h1>
          <div className="w-24 h-1 bg-gradient-to-r from-orange-400 to-pink-500 mx-auto rounded-full mb-6"></div>
          <p className="text-xl text-gray-600">Secure document management made simple</p>
        </div>
      </ScrollReveal>
      
      <div className="grid md:grid-cols-3 gap-8">
        {[
          { icon: Shield, title: 'Secure Storage', desc: 'Your documents are stored securely with admin-only upload and management capabilities.', color: 'orange' },
          { icon: Users, title: 'Public Access', desc: 'Anyone can view and download documents, making sharing easy and accessible.', color: 'pink' },
          { icon: FileText, title: 'All File Types', desc: 'Support for all document types and sizes, from PDFs to images and everything in between.', color: 'purple' }
        ].map((feature, index) => (
          <ScrollReveal key={index} delay={index * 100}>
            <Card className="card-hover group">
              <CardHeader className="text-center">
                <div className={`w-16 h-16 mx-auto mb-4 bg-gradient-to-r ${
                  feature.color === 'orange' ? 'from-orange-400 to-orange-600' :
                  feature.color === 'pink' ? 'from-pink-400 to-pink-600' :
                  'from-purple-400 to-purple-600'
                } rounded-full flex items-center justify-center transform transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12`}>
                  <feature.icon className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="text-xl font-bold">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-center leading-relaxed">{feature.desc}</p>
              </CardContent>
            </Card>
          </ScrollReveal>
        ))}
      </div>
      
      <ScrollReveal delay={400}>
        <div className="bg-gradient-to-r from-orange-50 via-pink-50 to-purple-50 rounded-3xl p-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Choose MJDOCS?</h2>
          <p className="text-gray-600 leading-relaxed max-w-2xl mx-auto">
            Built with modern technology and security in mind, MJDOCS provides a seamless 
            experience for document storage and sharing. Whether you're an admin managing 
            files or a visitor downloading documents, our platform ensures speed, security, 
            and simplicity.
          </p>
        </div>
      </ScrollReveal>
    </div>
  );
};

const ContactPage = () => {
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    setIsVisible(true);
  }, []);
  
  return (
    <div className="max-w-2xl mx-auto space-y-12 pt-4">
      <ScrollReveal>
        <div className="text-center py-12">
          <h1 className={`text-5xl font-bold mb-4 transform transition-all duration-1000 ${
            isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
          }`}>
            Contact <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600">Us</span>
          </h1>
          <div className="w-24 h-1 bg-gradient-to-r from-orange-400 to-pink-500 mx-auto rounded-full mb-6"></div>
          <p className="text-xl text-gray-600">Get in touch for support or questions</p>
        </div>
      </ScrollReveal>
      
      <ScrollReveal delay={200}>
        <Card className="card-hover">
          <CardContent className="space-y-8 pt-8">
            {[
              { icon: Mail, title: 'Email', info: 'support@mjdocs.com', color: 'orange' },
              { icon: Phone, title: 'Phone', info: '+1 (555) 123-4567', color: 'pink' },
              { icon: MapPin, title: 'Address', info: '123 Document St, File City, FC 12345', color: 'purple' }
            ].map((contact, index) => (
              <div key={index} className="flex items-center space-x-6 group">
                <div className={`w-12 h-12 bg-gradient-to-r ${
                  contact.color === 'orange' ? 'from-orange-400 to-orange-600' :
                  contact.color === 'pink' ? 'from-pink-400 to-pink-600' :
                  'from-purple-400 to-purple-600'
                } rounded-full flex items-center justify-center transform transition-transform duration-300 group-hover:scale-110`}>
                  <contact.icon className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg text-gray-900">{contact.title}</h3>
                  <p className="text-gray-600">{contact.info}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </ScrollReveal>
    </div>
  );
};

const PrivacyPage = () => {
  const [isVisible, setIsVisible] = useState(false);
  
  useEffect(() => {
    setIsVisible(true);
  }, []);
  
  return (
    <div className="max-w-4xl mx-auto space-y-12 pt-4">
      <ScrollReveal>
        <div className="text-center py-12">
          <h1 className={`text-5xl font-bold mb-4 transform transition-all duration-1000 ${
            isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
          }`}>
            Privacy <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600">Policy</span>
          </h1>
          <div className="w-24 h-1 bg-gradient-to-r from-orange-400 to-pink-500 mx-auto rounded-full mb-6"></div>
          <p className="text-xl text-gray-600">How we protect and handle your data</p>
        </div>
      </ScrollReveal>
      
      <ScrollReveal delay={200}>
        <Card className="card-hover">
          <CardContent className="prose prose-gray max-w-none pt-8 space-y-8">
            {[
              { title: 'Data Collection', content: 'We collect only the necessary information to provide our document storage services, including uploaded files and basic usage statistics.' },
              { title: 'Data Usage', content: 'Your documents are used solely for storage and sharing purposes as intended by the service. We do not analyze or use your document contents for any other purpose.' },
              { title: 'Data Security', content: 'All documents are stored securely with admin-level access controls. Only authorized administrators can upload, edit, or delete documents.' },
              { title: 'Data Sharing', content: 'Documents uploaded to the system are made available for public viewing and download as intended by the service design. We do not share your data with third parties.' },
              { title: 'Contact', content: 'If you have any questions about this privacy policy, please contact us at support@mjdocs.com.' }
            ].map((section, index) => (
              <div key={index} className="group">
                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                  <div className="w-1 h-8 bg-gradient-to-b from-orange-400 to-pink-500 rounded-full mr-4"></div>
                  {section.title}
                </h2>
                <p className="text-gray-600 leading-relaxed pl-6">{section.content}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </ScrollReveal>
    </div>
  );
};

// Main App Component
function App() {
  const [currentPage, setCurrentPage] = useState('home');
  
  const renderPage = () => {
    switch (currentPage) {
      case 'home': return <HomePage />;
      case 'about': return <AboutPage />;
      case 'contact': return <ContactPage />;
      case 'privacy': return <PrivacyPage />;
      default: return <HomePage />;
    }
  };
  
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
        <Header currentPage={currentPage} setCurrentPage={setCurrentPage} />
        
        {/* Add padding for fixed header */}
        <main className="pt-24 max-w-6xl mx-auto px-6 py-8">
          {renderPage()}
        </main>
        
        <footer className="relative bg-white border-t border-gray-200 mt-16 overflow-hidden">
          {/* Footer decoration lines */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-orange-400 to-transparent"></div>
          
          <div className="max-w-6xl mx-auto px-6 py-12">
            <div className="text-center">
              <div className="flex justify-center items-center space-x-3 mb-6">
                <div className="w-8 h-8 bg-gradient-to-r from-orange-400 via-pink-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <FileText className="w-4 h-4 text-white" />
                </div>
                <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 via-pink-600 to-purple-600 bg-clip-text text-transparent">
                  MJDOCS
                </span>
              </div>
              
              <p className="text-gray-600 mb-6">Secure document storage made simple</p>
              
              {/* Footer navigation */}
              <div className="flex justify-center space-x-8 text-sm text-gray-500 mb-6">
                {['Home', 'About', 'Contact', 'Privacy'].map((item) => (
                  <button
                    key={item}
                    onClick={() => setCurrentPage(item.toLowerCase())}
                    className="hover:text-orange-600 transition-colors"
                  >
                    {item}
                  </button>
                ))}
              </div>
              
              <div className="border-t border-gray-200 pt-6">
                <p className="text-gray-500">&copy; 2024 MJDOCS. All rights reserved.</p>
              </div>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute bottom-4 left-8 w-16 h-px bg-gradient-to-r from-orange-300 to-transparent opacity-50"></div>
          <div className="absolute bottom-4 right-8 w-16 h-px bg-gradient-to-l from-pink-300 to-transparent opacity-50"></div>
        </footer>
      </div>
    </AuthProvider>
  );
}

export default App;