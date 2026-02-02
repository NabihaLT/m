import React, { useState } from 'react';
import {
  FiMessageSquare,
  FiMic,
  FiImage,
  FiVideo,
  FiFile,
  FiTag,
  FiClock
} from 'react-icons/fi';
import api from '../services/api';
import toast from 'react-hot-toast';

function TimelineEntry({ entry, isLast, sourceTags, onUpdate }) {
  const [showTagMenu, setShowTagMenu] = useState(false);

  const handleTagSelect = async (tagId) => {
    try {
      await api.put(`/timeline/${entry.id}/source-tag`, { sourceTag: tagId });
      toast.success('Kalltagg uppdaterad');
      onUpdate();
    } catch (error) {
      toast.error('Kunde inte uppdatera kalltagg');
    }
    setShowTagMenu(false);
  };

  const getEntryIcon = () => {
    switch (entry.entry_type) {
      case 'voice':
      case 'attachment_audio':
        return <FiMic className="w-4 h-4" />;
      case 'image':
      case 'attachment_image':
        return <FiImage className="w-4 h-4" />;
      case 'video':
      case 'attachment_video':
        return <FiVideo className="w-4 h-4" />;
      case 'file':
      case 'attachment_document':
        return <FiFile className="w-4 h-4" />;
      default:
        return <FiMessageSquare className="w-4 h-4" />;
    }
  };

  const getEntryTypeLabel = () => {
    switch (entry.entry_type) {
      case 'text':
        return 'Meddelande';
      case 'voice':
      case 'attachment_audio':
        return 'Rostinspelning';
      case 'image':
      case 'attachment_image':
        return 'Bild';
      case 'video':
      case 'attachment_video':
        return 'Video';
      case 'file':
      case 'attachment_document':
        return 'Dokument';
      default:
        return 'Post';
    }
  };

  const formattedTime = new Date(entry.timestamp).toLocaleTimeString('sv-SE', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const formattedDate = new Date(entry.timestamp).toLocaleDateString('sv-SE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="relative pl-10 pb-6">
      {/* Connector line */}
      {!isLast && <div className="timeline-connector" />}

      {/* Timeline dot */}
      <div
        className="absolute left-0 w-10 h-10 rounded-full flex items-center justify-center"
        style={{
          backgroundColor: entry.source_tag_color ? `${entry.source_tag_color}20` : '#f3f4f6',
          color: entry.source_tag_color || '#6b7280'
        }}
      >
        {getEntryIcon()}
      </div>

      {/* Content */}
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-gray-300 transition-colors">
        {/* Header */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
              <FiClock className="w-3 h-3" />
              {formattedTime}
            </span>
            <span className="text-xs text-gray-400">{formattedDate}</span>
            <span className="text-xs px-2 py-0.5 bg-gray-200 rounded-full text-gray-600">
              {getEntryTypeLabel()}
            </span>
            {entry.source_tag_name && (
              <span
                className="source-tag"
                style={{
                  backgroundColor: `${entry.source_tag_color}20`,
                  color: entry.source_tag_color
                }}
              >
                {entry.source_tag_name}
              </span>
            )}
          </div>

          {/* Tag button */}
          <div className="relative">
            <button
              onClick={() => setShowTagMenu(!showTagMenu)}
              className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded transition-colors"
              title="Andra kalltagg"
            >
              <FiTag className="w-4 h-4" />
            </button>
            {showTagMenu && (
              <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10">
                <p className="px-3 py-1 text-xs text-gray-500 font-medium">Valj kalltagg</p>
                {sourceTags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => handleTagSelect(tag.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 transition-colors ${
                      entry.source_tag === tag.id ? 'bg-gray-100' : ''
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: tag.color }}
                    />
                    {tag.name}
                  </button>
                ))}
                {entry.source_tag && (
                  <button
                    onClick={() => handleTagSelect(null)}
                    className="w-full px-3 py-2 text-sm text-gray-500 hover:bg-gray-50 transition-colors border-t"
                  >
                    Ta bort tagg
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        <p className="text-gray-800">{entry.summary}</p>

        {/* Reference data preview */}
        {entry.referenceData && (
          <div className="mt-3">
            {entry.referenceData.attachments &&
              entry.referenceData.attachments
                .filter((a) => a.id)
                .map((attachment) => (
                  <AttachmentMini key={attachment.id} attachment={attachment} />
                ))}
            {entry.referenceData.attachment && (
              <AttachmentMini attachment={entry.referenceData.attachment} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AttachmentMini({ attachment }) {
  if (attachment.fileType === 'image') {
    return (
      <img
        src={attachment.filePath}
        alt={attachment.fileName}
        className="max-w-xs rounded border border-gray-200 mt-2 cursor-pointer hover:opacity-90"
        onClick={() => window.open(attachment.filePath, '_blank')}
      />
    );
  }

  if (attachment.fileType === 'audio') {
    return (
      <div className="mt-2">
        <audio controls className="w-full max-w-sm">
          <source src={attachment.filePath} />
        </audio>
        {attachment.transcription && (
          <p className="text-sm text-gray-600 mt-1 italic">
            "{attachment.transcription}"
          </p>
        )}
      </div>
    );
  }

  return (
    <a
      href={attachment.filePath}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 px-3 py-1 bg-gray-200 rounded text-sm text-gray-700 hover:bg-gray-300 transition-colors mt-2"
    >
      <FiFile className="w-4 h-4" />
      {attachment.fileName}
    </a>
  );
}

export default TimelineEntry;
