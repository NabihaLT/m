import React, { useState } from 'react';
import {
  FiMessageSquare,
  FiMic,
  FiImage,
  FiClock,
  FiFileText,
  FiTag,
  FiPlus
} from 'react-icons/fi';
import { useCaseStore } from '../store/caseStore';
import toast from 'react-hot-toast';

function WelcomeScreen({ onCaseCreated }) {
  const { createCase } = useCaseStore();
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    incidentLocation: '',
    incidentType: ''
  });
  const [loading, setLoading] = useState(false);

  const features = [
    {
      icon: FiMessageSquare,
      title: 'Chatta',
      description: 'Dokumentera med textmeddelanden'
    },
    {
      icon: FiMic,
      title: 'Rostinspelning',
      description: 'Spela in och transkribera automatiskt'
    },
    {
      icon: FiImage,
      title: 'Bilder',
      description: 'Ladda upp bilder och bevis'
    },
    {
      icon: FiTag,
      title: 'Kalltaggning',
      description: 'Markera informationskallor'
    },
    {
      icon: FiClock,
      title: 'Tidslinje',
      description: 'Automatisk kronologi'
    },
    {
      icon: FiFileText,
      title: 'Rapport',
      description: 'Generera polisrapport som PDF'
    }
  ];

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

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      toast.error('Rubrik kravs');
      return;
    }

    setLoading(true);
    const result = await createCase(formData);
    setLoading(false);

    if (result.success) {
      toast.success('Arende skapat!');
      onCaseCreated(result.case.id);
    } else {
      toast.error(result.error);
    }
  };

  const handleQuickCreate = async () => {
    setLoading(true);
    const result = await createCase({
      title: `Nytt arende ${new Date().toLocaleDateString('sv-SE')}`
    });
    setLoading(false);

    if (result.success) {
      toast.success('Arende skapat!');
      onCaseCreated(result.case.id);
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center bg-gray-50 p-8">
      <div className="max-w-2xl w-full">
        {!showForm ? (
          <>
            {/* Welcome Header */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-police-100 rounded-full mb-4">
                <FiMessageSquare className="w-8 h-8 text-police-600" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Valj ett arende
              </h1>
              <p className="text-gray-600">
                Valj ett befintligt arende fran sidomenyn eller skapa ett nytt for att borja dokumentera.
              </p>
            </div>

            {/* Create Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-12">
              <button
                onClick={handleQuickCreate}
                disabled={loading}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-police-600 text-white rounded-lg hover:bg-police-700 transition-colors disabled:opacity-50"
              >
                <FiPlus className="w-5 h-5" />
                Snabbskapa arende
              </button>
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center justify-center gap-2 px-6 py-3 border-2 border-police-600 text-police-600 rounded-lg hover:bg-police-50 transition-colors"
              >
                <FiFileText className="w-5 h-5" />
                Skapa med detaljer
              </button>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className="p-4 bg-white rounded-lg border border-gray-200 text-center"
                >
                  <feature.icon className="w-8 h-8 text-police-500 mx-auto mb-2" />
                  <h3 className="font-medium text-gray-900">{feature.title}</h3>
                  <p className="text-sm text-gray-500">{feature.description}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* Create Case Form */
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6">
              Skapa nytt arende
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Rubrik *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="T.ex. Stold pa Storgatan"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-police-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Typ av arende
                </label>
                <select
                  value={formData.incidentType}
                  onChange={(e) => setFormData({ ...formData, incidentType: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-police-500 focus:border-transparent"
                >
                  {incidentTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Plats
                </label>
                <input
                  type="text"
                  value={formData.incidentLocation}
                  onChange={(e) => setFormData({ ...formData, incidentLocation: e.target.value })}
                  placeholder="T.ex. Storgatan 1, Stockholm"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-police-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Beskrivning
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Kortfattad beskrivning av arendet..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-police-500 focus:border-transparent"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Avbryt
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-police-600 text-white rounded-lg hover:bg-police-700 transition-colors disabled:opacity-50"
                >
                  {loading ? 'Skapar...' : 'Skapa arende'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default WelcomeScreen;
