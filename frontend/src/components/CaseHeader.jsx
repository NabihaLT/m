import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiMenu,
  FiClock,
  FiFileText,
  FiEdit2,
  FiCheck,
  FiX,
  FiDownload,
  FiInfo
} from 'react-icons/fi';
import { useCaseStore } from '../store/caseStore';
import { generateReport } from '../services/api';
import toast from 'react-hot-toast';

function CaseHeader({ caseData, onToggleSidebar, sidebarOpen }) {
  const { updateCase } = useCaseStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: caseData.title,
    description: caseData.description || '',
    incident_location: caseData.incident_location || '',
    incident_type: caseData.incident_type || ''
  });
  const [showDetails, setShowDetails] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  const handleSave = async () => {
    const result = await updateCase(caseData.id, {
      title: editData.title,
      description: editData.description,
      incidentLocation: editData.incident_location,
      incidentType: editData.incident_type
    });
    if (result.success) {
      toast.success('Arende uppdaterat');
      setIsEditing(false);
    } else {
      toast.error(result.error);
    }
  };

  const handleGenerateReport = async () => {
    setGeneratingReport(true);
    try {
      const result = await generateReport(caseData.id);
      toast.success('Rapport genererad!');
      window.open(result.downloadUrl, '_blank');
    } catch (error) {
      toast.error('Kunde inte generera rapport');
    }
    setGeneratingReport(false);
  };

  const incidentTypes = [
    { value: '', label: 'Valj typ...' },
    { value: 'theft', label: 'Stold' },
    { value: 'assault', label: 'Misshandel' },
    { value: 'burglary', label: 'Inbrott' },
    { value: 'vandalism', label: 'Skadegorelse' },
    { value: 'traffic', label: 'Trafikbrott' },
    { value: 'fraud', label: 'Bedrageri' },
    { value: 'drugs', label: 'Narkotikabrott' },
    { value: 'domestic', label: 'Familjevald' },
    { value: 'other', label: 'Ovrigt' }
  ];

  return (
    <div className="bg-white border-b border-gray-200">
      <div className="px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {!sidebarOpen && (
              <button
                onClick={onToggleSidebar}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FiMenu className="w-5 h-5" />
              </button>
            )}
            <div className="flex-1">
              {isEditing ? (
                <input
                  type="text"
                  value={editData.title}
                  onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                  className="text-lg font-semibold bg-gray-100 px-2 py-1 rounded border border-gray-300 focus:outline-none focus:border-police-500"
                />
              ) : (
                <h1 className="text-lg font-semibold text-gray-900">{caseData.title}</h1>
              )}
              <p className="text-sm text-gray-500">
                {caseData.case_number} - {caseData.status === 'active' ? 'Aktivt' : 'Avslutat'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isEditing ? (
              <>
                <button
                  onClick={handleSave}
                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                >
                  <FiCheck className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <FiX className="w-5 h-5" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setShowDetails(!showDetails)}
                  className={`p-2 rounded-lg transition-colors ${
                    showDetails ? 'bg-police-100 text-police-600' : 'hover:bg-gray-100'
                  }`}
                  title="Visa detaljer"
                >
                  <FiInfo className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setIsEditing(true)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Redigera"
                >
                  <FiEdit2 className="w-5 h-5" />
                </button>
                <Link
                  to={`/case/${caseData.id}/timeline`}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Tidslinje"
                >
                  <FiClock className="w-5 h-5" />
                </Link>
                <button
                  onClick={handleGenerateReport}
                  disabled={generatingReport}
                  className="flex items-center gap-2 px-3 py-2 bg-police-600 text-white rounded-lg hover:bg-police-700 transition-colors disabled:opacity-50 text-sm"
                >
                  <FiDownload className="w-4 h-4" />
                  {generatingReport ? 'Genererar...' : 'Rapport'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Expanded Details */}
        {(showDetails || isEditing) && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Plats
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={editData.incident_location}
                    onChange={(e) =>
                      setEditData({ ...editData, incident_location: e.target.value })
                    }
                    placeholder="Ange plats..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-police-500"
                  />
                ) : (
                  <p className="text-sm text-gray-600">
                    {caseData.incident_location || '-'}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Typ av arende
                </label>
                {isEditing ? (
                  <select
                    value={editData.incident_type}
                    onChange={(e) =>
                      setEditData({ ...editData, incident_type: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-police-500"
                  >
                    {incidentTypes.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-sm text-gray-600">
                    {incidentTypes.find((t) => t.value === caseData.incident_type)?.label || '-'}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Skapad
                </label>
                <p className="text-sm text-gray-600">
                  {new Date(caseData.created_at).toLocaleString('sv-SE')}
                </p>
              </div>
            </div>
            {(isEditing || caseData.description) && (
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Beskrivning
                </label>
                {isEditing ? (
                  <textarea
                    value={editData.description}
                    onChange={(e) =>
                      setEditData({ ...editData, description: e.target.value })
                    }
                    placeholder="Ange beskrivning..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-police-500"
                  />
                ) : (
                  <p className="text-sm text-gray-600">{caseData.description}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default CaseHeader;
