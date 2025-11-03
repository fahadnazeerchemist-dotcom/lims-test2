import React, { useState, useEffect, FormEvent } from 'react';
import Modal from '../ui/Modal';
import { useFirebase, UserProfile } from '../../services/firebaseService';

interface TeamManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TeamManagementModal: React.FC<TeamManagementModalProps> = ({ isOpen, onClose }) => {
  const { userProfile, inviteUser, fetchCompanyUsers } = useFirebase();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Manager' | 'Analyst'>('Analyst');
  const [companyUsers, setCompanyUsers] = useState<UserProfile[]>([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Fetch the list of users in the company whenever the modal is open
  useEffect(() => {
    if (isOpen && userProfile) {
      const unsubscribe = fetchCompanyUsers(userProfile.companyId, setCompanyUsers);
      // Clean up the listener when the component unmounts or modal closes
      return () => unsubscribe();
    }
  }, [isOpen, userProfile, fetchCompanyUsers]);

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
        await inviteUser(email, role);
        setMessage(`Invitation sent to ${email}. They must now sign up with this email to join your company.`);
        setEmail(''); // Clear the email field on success
    } catch (err: any) {
        setError("Failed to send invitation. Please try again.");
    }
    setLoading(false);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Team Management" className="max-w-3xl">
      <div className="space-y-8">
        {/* Invite User Section */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mb-4">Invite New User</h3>
          <p className="text-sm text-gray-600 mb-4">The new user will receive an "invitation". They must then go to the normal Sign Up page and create an account using the exact email you invite.</p>
          <form onSubmit={handleInvite} className="flex flex-col sm:flex-row items-end gap-4">
            <div className="flex-grow w-full">
              <label htmlFor="invite-email" className="block text-sm font-medium">Email Address</label>
              <input type="email" id="invite-email" className="input-field w-full" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            <div className="w-full sm:w-auto">
              <label htmlFor="invite-role" className="block text-sm font-medium">Assign Role</label>
              <select id="invite-role" className="input-field" value={role} onChange={e => setRole(e.target.value as any)}>
                <option value="Manager">Manager</option>
                <option value="Analyst">Analyst</option>
              </select>
            </div>
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={loading}>{loading ? 'Sending...' : 'Send Invite'}</button>
          </form>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
          {message && <p className="text-green-600 text-sm mt-2">{message}</p>}
        </div>

        {/* Current Team Members Section */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mb-4">Current Team Members</h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {companyUsers.length > 0 ? companyUsers.map(user => (
                <div key={user.uid} className="flex justify-between items-center bg-gray-100 p-3 rounded-lg">
                    <span className="text-gray-800">{user.email}</span>
                    <span className="font-bold text-sm bg-blue-200 text-blue-800 px-3 py-1 rounded-full">{user.role}</span>
                </div>
            )) : <p className="text-gray-500">No other team members yet.</p>}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default TeamManagementModal;