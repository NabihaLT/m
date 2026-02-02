import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiPlus,
  FiSearch,
  FiFolder,
  FiMoreVertical,
  FiEdit2,
  FiTrash2,
  FiChevronLeft,
  FiUser,
  FiLogOut,
  FiSettings
} from 'react-icons/fi';
import { useCaseStore } from '../store/caseStore';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';

function Sidebar({ isOpen, onToggle, onCaseSelect, onNewCase, currentCaseId }) {
  const navigate = useNavigate();
  const { cases, deleteCase, updateCase } = useCaseStore();
  const { user, logout } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCaseId, setEditingCaseId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [menuOpen, setMenuOpen] = useState(null);

  const filteredCases = cases.filter(
    (c) =>
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.case_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (caseId) => {
    if (window.confirm('Ar du saker pa att du vill ta bort detta arende?')) {
      const result = await deleteCase(caseId);
      if (result.success) {
        toast.success('Arende borttaget');
        if (currentCaseId === caseId) {
          onNewCase();
        }
      } else {
        toast.error(result.error);
      }
    }
    setMenuOpen(null);
  };

  const handleRename = async (caseId) => {
    if (editTitle.trim()) {
      const result = await updateCase(caseId, { title: editTitle.trim() });
      if (result.success) {
        toast.success('Arende omdopt');
      } else {
        toast.error(result.error);
      }
    }
    setEditingCaseId(null);
    setEditTitle('');
  };

  const startEditing = (caseData) => {
    setEditingCaseId(caseData.id);
    setEditTitle(caseData.title);
    setMenuOpen(null);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!isOpen) {
    return (
      <div className="w-0 overflow-hidden transition-all duration-300">
        <button
          onClick={onToggle}
          className="fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg hover:bg-gray-100"
        >
          <FiFolder className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <div className="w-72 bg-gray-900 text-white flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-lg font-semibold">Polisassistent</h1>
          <button
            onClick={onToggle}
            className="p-1 hover:bg-gray-700 rounded transition-colors"
          >
            <FiChevronLeft className="w-5 h-5" />
          </button>
        </div>
        <button
          onClick={onNewCase}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-police-600 hover:bg-police-700 rounded-lg transition-colors"
        >
          <FiPlus className="w-4 h-4" />
          Nytt arende
        </button>
      </div>

      {/* Search */}
      <div className="p-4">
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Sok arenden..."
            className="w-full pl-10 pr-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-white placeholder-gray-400 focus:outline-none focus:border-police-500"
          />
        </div>
      </div>

      {/* Cases List */}
      <div className="flex-1 overflow-y-auto px-2">
        {filteredCases.length === 0 ? (
          <p className="text-center text-gray-500 text-sm py-4">Inga arenden hittades</p>
        ) : (
          <div className="space-y-1">
            {filteredCases.map((caseData) => (
              <div
                key={caseData.id}
                className={`group relative rounded-lg transition-colors ${
                  currentCaseId === caseData.id
                    ? 'bg-gray-700'
                    : 'hover:bg-gray-800'
                }`}
              >
                {editingCaseId === caseData.id ? (
                  <div className="p-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      onBlur={() => handleRename(caseData.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleRename(caseData.id);
                        if (e.key === 'Escape') {
                          setEditingCaseId(null);
                          setEditTitle('');
                        }
                      }}
                      autoFocus
                      className="w-full px-2 py-1 bg-gray-600 border border-gray-500 rounded text-sm text-white focus:outline-none focus:border-police-500"
                    />
                  </div>
                ) : (
                  <button
                    onClick={() => onCaseSelect(caseData.id)}
                    className="w-full text-left p-3 pr-10"
                  >
                    <div className="flex items-start gap-3">
                      <FiFolder className="w-4 h-4 mt-0.5 text-gray-400 flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{caseData.title}</p>
                        <p className="text-xs text-gray-400 truncate">
                          {caseData.case_number} - {caseData.messageCount || 0} meddelanden
                        </p>
                      </div>
                    </div>
                  </button>
                )}

                {/* Actions Menu */}
                {editingCaseId !== caseData.id && (
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMenuOpen(menuOpen === caseData.id ? null : caseData.id);
                      }}
                      className="p-1 opacity-0 group-hover:opacity-100 hover:bg-gray-600 rounded transition-all"
                    >
                      <FiMoreVertical className="w-4 h-4" />
                    </button>
                    {menuOpen === caseData.id && (
                      <div className="absolute right-0 mt-1 w-36 bg-gray-800 border border-gray-700 rounded-lg shadow-lg py-1 z-10">
                        <button
                          onClick={() => startEditing(caseData)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-700 transition-colors"
                        >
                          <FiEdit2 className="w-4 h-4" />
                          Byt namn
                        </button>
                        <button
                          onClick={() => handleDelete(caseData.id)}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-gray-700 transition-colors"
                        >
                          <FiTrash2 className="w-4 h-4" />
                          Ta bort
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* User Section */}
      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-police-600 rounded-full flex items-center justify-center">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.name}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <FiUser className="w-5 h-5" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{user?.name || 'Anvandare'}</p>
            <p className="text-xs text-gray-400 truncate">{user?.badge_number || user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
            title="Logga ut"
          >
            <FiLogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default Sidebar;
