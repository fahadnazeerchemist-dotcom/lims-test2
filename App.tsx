import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useFirebase } from './services/firebaseService';

import MainLayout from './components/layout/MainLayout';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import LoadingSpinner from './components/ui/LoadingSpinner';
import ConnectionStatus from './components/layout/ConnectionStatus';

const App: React.FC = () => {
  const { currentUser, loading } = useFirebase();

  // Show a loading spinner while Firebase is checking the auth state
  if (loading) {
    return React.createElement(
      'div', 
      { className: 'flex items-center justify-center min-h-screen bg-gray-100' },
      React.createElement(LoadingSpinner, { message: "Initializing LIMS..." })
    );
  }

  return React.createElement(
    React.Fragment,
    null,
    React.createElement(
      Routes,
      null,
      // If user is logged in, navigate to the dashboard. Otherwise, show login page.
      React.createElement(Route, {
        path: "/",
        element: currentUser ? React.createElement(Navigate, { to: "/dashboard" }) : React.createElement(Navigate, { to: "/login" })
      }),
      // Auth routes
      React.createElement(Route, { path: "/login", element: !currentUser ? React.createElement(Login, null) : React.createElement(Navigate, { to: "/dashboard" }) }),
      React.createElement(Route, { path: "/signup", element: !currentUser ? React.createElement(Signup, null) : React.createElement(Navigate, { to: "/dashboard" }) }),
      // Protected application route
      React.createElement(Route, {
        path: "/dashboard",
        element: currentUser ? React.createElement(MainLayout, null) : React.createElement(Navigate, { to: "/login" })
      }),
       // Fallback for any other route
      React.createElement(Route, { path: "*", element: React.createElement(Navigate, { to: "/" }) })
    ),
    React.createElement(ConnectionStatus, null) // Global connection status indicator
  );
};

export default App;