import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Icon } from '../ui/Icon';
import { useToast } from '../../context/ToastContext';

export const ProfilePage: React.FC = () => {
  const { user, users, addSubUser, deleteSubUser } = useAuth();
  const { addToast } = useToast();

  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const teamMembers = useMemo(() => {
    if (!user) return [];
    return users.filter(u => u.organizationId === user.organizationId && u.id !== user.id);
  }, [user, users]);

  const creatorUser = useMemo(() => {
    if (!user?.createdByUserId) return null;
    return users.find(u => u.id === user.createdByUserId) || null;
  }, [user, users]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const success = await addSubUser(formData);
      if (success) {
        addToast(`User ${formData.name} added successfully. They can log in with the email and password you set.`, 'success');
        setIsAddUserModalOpen(false);
        setFormData({ name: '', email: '', password: '' });
      } else {
        addToast('Failed to add user. Email might already be taken.', 'error');
      }
    } catch (err) {
      addToast('An error occurred.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteMember = async (memberId: string, memberName: string) => {
    if (!window.confirm(`Remove member "${memberName}"? They will no longer be able to log in.`)) {
      return;
    }
    setDeletingId(memberId);
    try {
      const success = await deleteSubUser(memberId);
      if (success) {
        addToast(`Member ${memberName} removed successfully.`, 'success');
      } else {
        addToast('Failed to remove member. Please try again.', 'error');
      }
    } catch {
      addToast('An error occurred while removing the member.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  if (!user) return null;

  return (
    <div className="animate-fade-in p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-8 pb-20">
      {/* Profile Header */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-primary-600 to-indigo-600 relative">
          <div className="absolute -bottom-12 left-8 p-1 bg-white dark:bg-slate-800 rounded-2xl shadow-xl">
            <img
              src={user.avatar}
              alt={user.name}
              className="w-24 h-24 rounded-xl object-cover border-2 border-white dark:border-slate-700"
            />
          </div>
        </div>
        <div className="pt-16 pb-8 px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{user.name}</h1>
              <p className="text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1 font-medium">
                <Icon name="briefcase" size={14} /> {user.businessName}
              </p>
              <div className="mt-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-800 dark:bg-primary-900/40 dark:text-primary-300 uppercase tracking-wider">
                {user.role}
              </div>
            </div>
            <div className="bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
              <p className="text-[10px] uppercase font-bold text-slate-400 mb-1">Organization ID</p>
              <p className="font-mono text-sm font-bold text-slate-700 dark:text-slate-300">{user.organizationId}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Details Column */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-4">Account Information</h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500 font-medium mb-1">Email Address</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{user.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium mb-1">Mobile</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{user.mobile || 'Not linked'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium mb-1">Join Date</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {user.joinDate ? new Date(user.joinDate).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium mb-1">Account Created By</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {user.createdSource === 'created_by_user'
                    ? (user.createdByUserName || (creatorUser ? `${creatorUser.name} (${creatorUser.email})` : null) || 'Another user')
                    : 'You (self signup)'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 font-medium mb-1">Credentials Provided</p>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {user.credentialsProvided ? 'Yes, another user set email/password for this account' : 'No'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Management Column */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Organization Access</h3>
                <p className="text-xs text-slate-500">Add members with email and password. They can then log in and use their own profile.</p>
              </div>
              <button
                onClick={() => setIsAddUserModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-sm font-semibold transition-all shadow-md active:scale-95"
              >
                <Icon name="plus" size={16} /> Add Member
              </button>
            </div>
            <div className="p-6">
              {teamMembers.length > 0 ? (
                <div className="space-y-4">
                  {teamMembers.map(member => (
                    <div key={member.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/30 rounded-xl border border-slate-100 dark:border-slate-700 transition-hover hover:border-primary-200">
                      <div className="flex items-center gap-4">
                        <img src={member.avatar} alt="" className="w-10 h-10 rounded-full border border-slate-200 object-cover" />
                        <div>
                          <h4 className="font-bold text-slate-900 dark:text-white text-sm">{member.name}</h4>
                          <p className="text-xs text-slate-500">{member.email}</p>
                          {member.createdByUserName && (
                            <p className="text-xs text-slate-400 mt-0.5">Created by: {member.createdByUserName}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase px-2 py-1 bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400 rounded-md">Member</span>
                        <button
                          type="button"
                          onClick={() => handleDeleteMember(member.id, member.name)}
                          disabled={deletingId === member.id}
                          className="p-1.5 rounded-full border border-red-200 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 text-xs flex items-center gap-1 disabled:opacity-50"
                        >
                          <Icon name="trash-2" size={14} />
                          <span className="hidden sm:inline">Remove</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">
                  <div className="bg-slate-50 dark:bg-slate-900 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 border border-dashed border-slate-300">
                    <Icon name="users" size={24} className="opacity-50" />
                  </div>
                  <p className="text-sm">No other members in your organization yet.</p>
                  <p className="text-xs mt-1">Use &quot;Add Member&quot; to create an account for someone; they can then log in with the email and password you set.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add User Modal */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="relative bg-white dark:bg-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-slide-in">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-white">Create Member Credentials</h3>
              <button onClick={() => setIsAddUserModalOpen(false)} className="text-slate-400 hover:text-slate-600"><Icon name="x" size={20} /></button>
            </div>
            <form onSubmit={handleAddUser} className="p-6 space-y-4">
              <p className="text-xs text-slate-500 mb-4 bg-primary-50 dark:bg-primary-900/20 p-3 rounded-lg border border-primary-100 dark:border-primary-800">
                Set the email and password for the new user. They will use these to log in; their own profile will be created when they first sign in.
              </p>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border rounded-xl dark:bg-slate-700 dark:border-slate-600 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  placeholder="e.g. Rahul Manager"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2 border rounded-xl dark:bg-slate-700 dark:border-slate-600 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  placeholder="e.g. rahul@business.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={formData.password}
                  onChange={e => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-2 border rounded-xl dark:bg-slate-700 dark:border-slate-600 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none"
                  placeholder="Min 6 characters"
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddUserModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {isLoading ? <Icon name="loader-2" className="animate-spin" size={18} /> : <Icon name="user-plus" size={18} />}
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
