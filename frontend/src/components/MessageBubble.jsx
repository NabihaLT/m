import React, { useState, useEffect } from 'react';
import {
  FiImage,
  FiMic,
  FiFile,
  FiVideo,
  FiMoreVertical,
  FiEdit2,
  FiTrash2,
  FiTag,
  FiClock
} from 'react-icons/fi';
import { useMessageStore } from '../store/messageStore';
import { fetchSourceTags } from '../services/api';
import toast from 'react-hot-toast';

function MessageBubble({ message }) {
  const { updateMessage, deleteMessage } = useMessageStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [showTagMenu, setShowTagMenu] = useState(false);
  const [sourceTags, setSourceTags] = useState([]);

  useEffect(() => {
    fetchSourceTags().then(setSourceTags).catch(console.error);
  }, []);

  const handleSave = async () => {
    if (editContent.trim() !== message.content) {
      const result = await updateMessage(message.id, { content: editContent.trim() });
      if (result.success) {
        toast.success('Meddelande uppdaterat');
      } else {
        toast.error(result.error);
      }
    }
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (window.confirm('Ar du saker pa att du vill ta bort detta meddelande?')) {
      const result = await deleteMessage(message.id);
      if (result.success) {
        toast.success('Meddelande borttaget');
      } else {
        toast.error(result.error);
      }
    }
    setMenuOpen(false);
  };

  const handleTagSelect = async (tagId) => {
    const result = await updateMessage(message.id, { sourceTag: tagId });
    if (result.success) {
      toast.success('Kalltagg uppdaterad');
    } else {
      toast.error(result.error);
    }
    setShowTagMenu(false);
  };

  const getTypeIcon = () => {
    switch (message.message_type) {
      case 'voice':
        return <FiMic className="w-4 h-4" />;
      case 'image':
        return <FiImage className="w-4 h-4" />;
      case 'video':
        return <FiVideo className="w-4 h-4" />;
      case 'file':
        return <FiFile className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const currentTag = sourceTags.find((t) => t.id === message.source_tag);

  return (
    <div className="message-enter group relative">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow">
        {/* Header */}
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            {getTypeIcon() && (
              <span className="p-1 bg-gray-100 rounded text-gray-600">
                {getTypeIcon()}
              </span>
            )}
            <span className="text-xs text-gray-500 flex items-center gap-1">
              <FiClock className="w-3 h-3" />
              {new Date(message.timestamp).toLocaleTimeString('sv-SE', {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
            {currentTag && (
              <span
                className="source-tag"
                style={{ backgroundColor: `${currentTag.color}20`, color: currentTag.color }}
              >
                {currentTag.name}
              </span>
            )}
          </div>

          {/* Actions Menu */}
          <div className="relative opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1 hover:bg-gray-100 rounded transition-colors"
            >
              <FiMoreVertical className="w-4 h-4 text-gray-400" />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-1 w-40 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10">
                <button
                  onClick={() => {
                    setIsEditing(true);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
                >
                  <FiEdit2 className="w-4 h-4" />
                  Redigera
                </button>
                <button
                  onClick={() => {
                    setShowTagMenu(true);
                    setMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
                >
                  <FiTag className="w-4 h-4" />
                  Ange kalltagg
                </button>
                <button
                  onClick={handleDelete}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <FiTrash2 className="w-4 h-4" />
                  Ta bort
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        {isEditing ? (
          <div>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-police-500"
              rows={3}
              autoFocus
            />
            <div className="flex justify-end gap-2 mt-2">
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditContent(message.content);
                }}
                className="px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded transition-colors"
              >
                Avbryt
              </button>
              <button
                onClick={handleSave}
                className="px-3 py-1 text-sm bg-police-600 text-white rounded hover:bg-police-700 transition-colors"
              >
                Spara
              </button>
            </div>
          </div>
        ) : (
          <p className="text-gray-800 whitespace-pre-wrap">{message.content}</p>
        )}

        {/* Attachments */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="mt-3 space-y-2">
            {message.attachments.map((attachment) => (
              <AttachmentPreview key={attachment.id} attachment={attachment} />
            ))}
          </div>
        )}

        {/* Source Tag Menu */}
        {showTagMenu && (
          <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-sm font-medium text-gray-700 mb-2">Valj kalltagg:</p>
            <div className="flex flex-wrap gap-2">
              {sourceTags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => handleTagSelect(tag.id)}
                  className="source-tag hover:opacity-80 transition-opacity"
                  style={{ backgroundColor: `${tag.color}20`, color: tag.color }}
                >
                  {tag.name}
                </button>
              ))}
              <button
                onClick={() => setShowTagMenu(false)}
                className="text-xs text-gray-500 hover:text-gray-700 ml-2"
              >
                Avbryt
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AttachmentPreview({ attachment }) {
  const isImage = attachment.fileType === 'image';
  const isAudio = attachment.fileType === 'audio';
  const isVideo = attachment.fileType === 'video';

  if (isImage) {
    return (
      <div className="mt-2">
        <img
          src={attachment.filePath}
          alt={attachment.fileName}
          className="max-w-sm rounded-lg border border-gray-200 cursor-pointer hover:opacity-90 transition-opacity"
          onClick={() => window.open(attachment.filePath, '_blank')}
        />
        {attachment.description && (
          <p className="text-sm text-gray-500 mt-1">{attachment.description}</p>
        )}
      </div>
    );
  }

  if (isAudio) {
    return (
      <div className="mt-2 p-3 bg-gray-100 rounded-lg">
        <audio controls className="w-full">
          <source src={attachment.filePath} type={attachment.mimeType} />
        </audio>
        {attachment.transcription && (
          <div className="mt-2 p-2 bg-white rounded border border-gray-200">
            <p className="text-xs text-gray-500 mb-1">Transkription:</p>
            <p className="text-sm text-gray-700">{attachment.transcription}</p>
          </div>
        )}
      </div>
    );
  }

  if (isVideo) {
    return (
      <div className="mt-2">
        <video controls className="max-w-sm rounded-lg border border-gray-200">
          <source src={attachment.filePath} type={attachment.mimeType} />
        </video>
      </div>
    );
  }

  return (
    <a
      href={attachment.filePath}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 p-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
    >
      <FiFile className="w-4 h-4 text-gray-500" />
      <span className="text-sm text-gray-700">{attachment.fileName}</span>
    </a>
  );
}

export default MessageBubble;
