import React, { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFirebase } from '../../services/firebaseService';

const Join: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // We reuse the same signup function, but we pass an empty string for companyName
  const { signUpAndCreateCompany } = useFirebase();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }
    setError('');
    setLoading(true);
    try {
      // The backend function will check for an invite associated with this email
      await signUpAndCreateCompany(email, password, ""); // Pass empty company name
      navigate('/dashboard');
    } catch (err: any) {
      console.error("Firebase Join Error:", err.code);
      switch (err.code) {
        case 'auth/email-already-in-use':
          setError('This email address is already registered. Please log in instead.');
          break;
        case 'auth/weak-password':
          setError('Password is too weak. It should be at least 6 characters.');
          break;
        case 'auth/invalid-email':
          setError('Please enter a valid email address.');
          break;
        default:
          setError('Failed to create account. Do you have a valid invitation?');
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
      { className: 'w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-xl border-t-4 border-green-600' }, // Green theme for joining
      React.createElement(
        'div',
        { className: 'text-center' },
        React.createElement('h1', { className: 'text-3xl font-bold text-gray-900' }, 'Accept Your Invitation'),
        React.createElement('p', { className: 'mt-2 text-sm text-gray-600' }, 'Create your account to join the team.')
      ),
      error && React.createElement(
        'div',
        { className: 'p-3 my-2 text-center text-sm text-red-700 bg-red-100 rounded-lg' },
        error
      ),
      React.createElement(
        'form',
        { className: 'space-y-6', onSubmit: handleSubmit },
        React.createElement('div', null,
          React.createElement('label', { htmlFor: 'email', className: 'text-sm font-bold text-gray-600 block' }, 'Your Invited Email Address'),
          React.createElement('input', { id: 'email', type: 'email', className: 'w-full p-3 mt-1 input-field', autoComplete: 'email', value: email, onChange: (e) => setEmail(e.target.value), required: true })
        ),
        React.createElement('div', null,
          React.createElement('label', { htmlFor: 'password', className: 'text-sm font-bold text-gray-600 block' }, 'Set Your Password'),
          React.createElement('input', { id: 'password', type: 'password', className: 'w-full p-3 mt-1 input-field', autoComplete: 'new-password', value: password, onChange: (e) => setPassword(e.target.value), required: true })
        ),
        React.createElement('div', null,
          React.createElement('label', { htmlFor: 'confirm-password', className: 'text-sm font-bold text-gray-600 block' }, 'Confirm Password'),
          React.createElement('input', { id: 'confirm-password', type: 'password', className: 'w-full p-3 mt-1 input-field', autoComplete: 'new-password', value: confirmPassword, onChange: (e) => setConfirmPassword(e.target.value), required: true })
        ),
        React.createElement('div', null,
          React.createElement('button', { type: 'submit', className: 'w-full btn-success py-3', disabled: loading }, loading ? 'Joining...' : 'Join Company')
        ),
        React.createElement('p', { className: 'text-sm text-center text-gray-600' }, "Just need to log in? ",
          React.createElement(Link, { to: '/login', className: 'font-medium text-blue-600 hover:underline' }, 'Log in here')
        )
      )
    )
  );
};

export default Join;