import React, { useState, FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFirebase } from '../../services/firebaseService';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { logIn } = useFirebase();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await logIn(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError('Failed to log in. Please check your email and password.');
      console.error(err);
    }
    setLoading(false);
  };

  return React.createElement(
    'div',
    { className: 'flex items-center justify-center min-h-screen bg-gray-100' },
    React.createElement(
      'div',
      { className: 'w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-md' },
      React.createElement(
        'div',
        { className: 'text-center' },
        React.createElement('h1', { className: 'text-3xl font-bold text-gray-900' }, 'LIMS Login'),
        React.createElement('p', { className: 'mt-2 text-sm text-gray-600' }, 'Access your Laboratory Information Management System')
      ),
      error && React.createElement(
        'div',
        { className: 'p-3 text-center text-sm text-red-700 bg-red-100 rounded-lg' },
        error
      ),
      React.createElement(
        'form',
        { className: 'space-y-6', onSubmit: handleSubmit },
        React.createElement(
          'div',
          null,
          React.createElement('label', { htmlFor: 'email', className: 'text-sm font-bold text-gray-600 block' }, 'Email'),
          React.createElement('input', {
            id: 'email',
            type: 'email',
            className: 'w-full p-2 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500',
            value: email,
            onChange: (e) => setEmail(e.target.value),
            required: true
          })
        ),
        React.createElement(
          'div',
          null,
          React.createElement('label', { htmlFor: 'password', className: 'text-sm font-bold text-gray-600 block' }, 'Password'),
          React.createElement('input', {
            id: 'password',
            type: 'password',
            className: 'w-full p-2 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500',
            value: password,
            onChange: (e) => setPassword(e.target.value),
            required: true
          })
        ),
        React.createElement(
          'div',
          null,
          React.createElement(
            'button',
            { type: 'submit', className: 'w-full btn-primary py-2.5', disabled: loading },
            loading ? 'Logging in...' : 'Log In'
          )
        ),
        React.createElement(
          'p',
          { className: 'text-sm text-center text-gray-600' },
          "Don't have an account? ",
          React.createElement(Link, { to: '/signup', className: 'font-medium text-blue-600 hover:underline' }, 'Sign up')
        )
      )
    )
  );
};

export default Login;