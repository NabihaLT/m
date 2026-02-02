import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FiArrowLeft, FiFilter, FiDownload, FiCalendar, FiClock } from 'react-icons/fi';
import { useCaseStore } from '../store/caseStore';
import { fetchTimeline, fetchTimelineSummary, fetchSourceTags, generateReport } from '../services/api';
import TimelineEntry from '../components/TimelineEntry';
import toast from 'react-hot-toast';

function TimelinePage() {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { currentCase, fetchCase } = useCaseStore();
  const [timeline, setTimeline] = useState([]);
  const [summary, setSummary] = useState(null);
  const [sourceTags, setSourceTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    sourceTag: '',
    startDate: '',
    endDate: ''
  });
  const [generatingReport, setGeneratingReport] = useState(false);

  useEffect(() => {
    if (caseId) {
      fetchCase(caseId);
      loadData();
    }
  }, [caseId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [timelineData, summaryData, tagsData] = await Promise.all([
        fetchTimeline(caseId, filters),
        fetchTimelineSummary(caseId),
        fetchSourceTags()
      ]);
      setTimeline(timelineData);
      setSummary(summaryData);
      setSourceTags(tagsData);
    } catch (error) {
      toast.error('Kunde inte ladda tidslinje');
    }
    setLoading(false);
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const applyFilters = () => {
    loadData();
  };

  const handleGenerateReport = async () => {
    setGeneratingReport(true);
    try {
      const result = await generateReport(caseId);
      toast.success('Rapport genererad!');
      // Open report in new tab
      window.open(result.downloadUrl, '_blank');
    } catch (error) {
      toast.error('Kunde inte generera rapport');
    }
    setGeneratingReport(false);
  };

  if (loading && !currentCase) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-police-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate(`/case/${caseId}`)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <FiArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Tidslinje</h1>
                <p className="text-sm text-gray-500">{currentCase?.title}</p>
              </div>
            </div>
            <button
              onClick={handleGenerateReport}
              disabled={generatingReport}
              className="flex items-center gap-2 px-4 py-2 bg-police-600 text-white rounded-lg hover:bg-police-700 transition-colors disabled:opacity-50"
            >
              <FiDownload className="w-4 h-4" />
              {generatingReport ? 'Genererar...' : 'Generera rapport'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <p className="text-sm text-gray-500">Totalt antal poster</p>
              <p className="text-2xl font-semibold text-gray-900">{summary.totalEntries}</p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <p className="text-sm text-gray-500">Tidigaste</p>
              <p className="text-sm font-medium text-gray-900">
                {summary.dateRange?.earliest
                  ? new Date(summary.dateRange.earliest).toLocaleDateString('sv-SE')
                  : '-'}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <p className="text-sm text-gray-500">Senaste</p>
              <p className="text-sm font-medium text-gray-900">
                {summary.dateRange?.latest
                  ? new Date(summary.dateRange.latest).toLocaleDateString('sv-SE')
                  : '-'}
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
              <p className="text-sm text-gray-500">Kalltyper</p>
              <p className="text-2xl font-semibold text-gray-900">
                {summary.bySourceTag?.filter((t) => t.source_tag).length || 0}
              </p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <FiFilter className="w-4 h-4 text-gray-500" />
            <span className="font-medium text-gray-700">Filter</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Kalltagg</label>
              <select
                value={filters.sourceTag}
                onChange={(e) => handleFilterChange('sourceTag', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                <option value="">Alla kallor</option>
                {sourceTags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Fran datum</label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Till datum</label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={applyFilters}
                className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
              >
                Tillampla filter
              </button>
            </div>
          </div>
        </div>

        {/* Timeline */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-4 border-b border-gray-200">
            <h2 className="font-medium text-gray-900 flex items-center gap-2">
              <FiClock className="w-4 h-4" />
              Handelsforlopp
            </h2>
          </div>
          <div className="p-4">
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-police-600"></div>
              </div>
            ) : timeline.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <FiCalendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Inga tidslinjeposter hittades</p>
              </div>
            ) : (
              <div className="space-y-0">
                {timeline.map((entry, index) => (
                  <TimelineEntry
                    key={entry.id}
                    entry={entry}
                    isLast={index === timeline.length - 1}
                    sourceTags={sourceTags}
                    onUpdate={loadData}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TimelinePage;
