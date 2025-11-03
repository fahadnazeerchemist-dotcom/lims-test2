import React, { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFirebase } from '../../services/firebaseService';

const Signup: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUpAndCreateCompany } = useFirebase();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }
    
    // The backend will handle the logic. If an invite exists, it will use that.
    // If not, it will use the companyName. The form no longer needs to block this.
    setError('');
    setLoading(true);
    try {
      await signUpAndCreateCompany(email, password, companyName);
      navigate('/dashboard');
    } catch (err: any) {
      console.error("Firebase Signup Error:", err.code);
      switch (err.code) {
        case 'auth/email-already-in-use':
          setError('This email address is already registered. Please log in.');
          break;
        case 'auth/weak-password':
          setError('Password is too weak. It should be at least 6 characters.');
          break;
        case 'auth/invalid-email':
          setError('Please enter a valid email address.');
          break;
        default:
          setError('Failed to create an account. Please try again.');
          break;
      }
    }
    setLoading(false);
  };

  return React.createElement(
    'div',
    { className: 'flex items-center justify-center min-h-screen bg-gray-100' },
    React.createElement(
      'div',
      { className: 'w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-xl border-t-4 border-blue-600' },
      React.createElement(
        'div',
        { className: 'text-center' },
        React.createElement('h1', { className: 'text-3xl font-bold text-gray-900' }, 'Create an Account'),
        React.createElement('p', { className: 'mt-2 text-sm text-gray-600' }, 'Enter your details below. If you were invited, use your invited email.')
      ),
      error && React.createElement(
        'div',
        { className: 'p-3 my-2 text-center text-sm text-red-700 bg-red-100 rounded-lg' },
        error
      ),
      React.createElement(
        'form',
        { className: 'space-y-6', onSubmit: handleSubmit },
        // Company Name Field (Now optional for invited users)
        React.createElement(
          'div',
          null,
          React.createElement('label', { htmlFor: 'company-name', className: 'text-sm font-bold text-gray-600 block' }, 'Company Name (if creating a new company)'),
          React.createElement('input', {
            id: 'company-name',
            type: 'text',
            className: 'w-full p-3 mt-1 input-field',
            value: companyName,
            onChange: (e) => setCompanyName(e.target.value)
            // The "required" attribute is now removed.
          })
        ),
        // Email Field
        React.createElement(
          'div',
          null,
          React.createElement('label', { htmlFor: 'email', className: 'text-sm font-bold text-gray-600 block' }, 'Your Email Address'),
          React.createElement('input', {
            id: 'email',
            type: 'email',
            className: 'w-full p-3 mt-1 input-field',
            autoComplete: 'email',
            value: email,
            onChange: (e) => setEmail(e.target.value),
            required: true
          })
        ),
        // Password Fields
        React.createElement(
          'div',
          null,
          React.createElement('label', { htmlFor: 'password', className: 'text-sm font-bold text-gray-600 block' }, 'Password (min. 6 characters)'),
          React.createElement('input', { id: 'password', type: 'password', className: 'w-full p-3 mt-1 input-field', autoComplete: 'new-password', value: password, onChange: (e) => setPassword(e.target.value), required: true })
        ),
        React.createElement(
          'div',
          null,
          React.createElement('label', { htmlFor: 'confirm-password', className: 'text-sm font-bold text-gray-600 block' }, 'Confirm Password'),
          React.createElement('input', { id: 'confirm-password', type: 'password', className: 'w-full p-3 mt-1 input-field', autoComplete: 'new-password', value: confirmPassword, onChange: (e) => setConfirmPassword(e.target.value), required: true })
        ),
        // Submit Button
        React.createElement(
          'div',
          null,
          React.createElement('button', { type: 'submit', className: 'w-full btn-primary py-3', disabled: loading }, loading ? 'Creating Account...' : 'Sign Up')
        ),
        // Link to Login
        React.createElement(
          'p',
          { className: 'text-sm text-center text-gray-600' }, "Already have an account? ",
          React.createElement(Link, { to: '/login', className: 'font-medium text-blue-600 hover:underline' }, 'Log in')
        )
      )
    )
  );
};

export default Signup;