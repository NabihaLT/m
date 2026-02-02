import React, { useState, useRef, useEffect } from 'react';
import { FiSend, FiMic, FiImage, FiPaperclip, FiX, FiTag, FiSquare } from 'react-icons/fi';
import { useMessageStore } from '../store/messageStore';
import { uploadFile, fetchSourceTags } from '../services/api';
import VoiceRecorder from './VoiceRecorder';
import toast from 'react-hot-toast';

function ChatInput({ caseId }) {
  const { sendMessage, sending, addLocalMessage, updateLocalMessage } = useMessageStore();
  const [content, setContent] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [selectedTag, setSelectedTag] = useState(null);
  const [showTagMenu, setShowTagMenu] = useState(false);
  const [sourceTags, setSourceTags] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  useEffect(() => {
    fetchSourceTags().then(setSourceTags).catch(console.error);
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  }, [content]);

  const handleSubmit = async (e) => {
    e?.preventDefault();

    const trimmedContent = content.trim();
    if (!trimmedContent && attachments.length === 0) return;

    // Send message
    const result = await sendMessage({
      caseId,
      content: trimmedContent || 'Bilaga uppladdad',
      messageType: 'text',
      sourceTag: selectedTag
    });

    if (result.success) {
      setContent('');
      setSelectedTag(null);
      setAttachments([]);
    } else {
      toast.error(result.error);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileSelect = async (e, type = 'file') => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);

    for (const file of files) {
      try {
        // Create temporary local message
        const tempId = `temp-${Date.now()}`;
        const messageType = file.type.startsWith('image/') ? 'image' :
                          file.type.startsWith('audio/') ? 'voice' :
                          file.type.startsWith('video/') ? 'video' : 'file';

        addLocalMessage({
          id: tempId,
          case_id: caseId,
          content: `Laddar upp ${file.name}...`,
          message_type: messageType,
          timestamp: new Date().toISOString(),
          attachments: []
        });

        // Upload file
        const result = await uploadFile(file, caseId, '', (progress) => {
          updateLocalMessage(tempId, {
            content: `Laddar upp ${file.name}... ${progress}%`
          });
        });

        // Update message with result
        updateLocalMessage(tempId, {
          id: result.attachment.message_id || tempId,
          content: result.attachment.transcription || `${file.name}`,
          attachments: [{
            id: result.attachment.id,
            fileName: result.attachment.file_name,
            filePath: result.attachment.file_path,
            fileType: result.attachment.file_type,
            mimeType: result.attachment.mime_type,
            transcription: result.attachment.transcription
          }]
        });

        toast.success(`${file.name} uppladdad`);
      } catch (error) {
        toast.error(`Kunde inte ladda upp ${file.name}`);
        console.error(error);
      }
    }

    setUploading(false);
    e.target.value = '';
  };

  const handleVoiceRecorded = async (audioBlob) => {
    setIsRecording(false);
    setUploading(true);

    try {
      const tempId = `temp-${Date.now()}`;

      addLocalMessage({
        id: tempId,
        case_id: caseId,
        content: 'Bearbetar rostinspelning...',
        message_type: 'voice',
        timestamp: new Date().toISOString(),
        attachments: []
      });

      const file = new File([audioBlob], `voice-${Date.now()}.webm`, {
        type: 'audio/webm'
      });

      const result = await uploadFile(file, caseId, 'Rostinspelning');

      updateLocalMessage(tempId, {
        id: result.attachment.message_id || tempId,
        content: result.attachment.transcription || 'Rostinspelning (ingen transkription)',
        attachments: [{
          id: result.attachment.id,
          fileName: result.attachment.file_name,
          filePath: result.attachment.file_path,
          fileType: result.attachment.file_type,
          mimeType: result.attachment.mime_type,
          transcription: result.attachment.transcription
        }]
      });

      toast.success('Rostinspelning sparad');
    } catch (error) {
      toast.error('Kunde inte spara rostinspelning');
      console.error(error);
    }

    setUploading(false);
  };

  const currentTagData = sourceTags.find((t) => t.id === selectedTag);

  return (
    <div className="border-t border-gray-200 bg-white p-4">
      <div className="max-w-3xl mx-auto">
        {/* Voice Recorder */}
        {isRecording && (
          <VoiceRecorder
            onStop={handleVoiceRecorded}
            onCancel={() => setIsRecording(false)}
          />
        )}

        {/* Source Tag Indicator */}
        {selectedTag && currentTagData && (
          <div className="mb-2 flex items-center gap-2">
            <span className="text-sm text-gray-600">Kalltagg:</span>
            <span
              className="source-tag"
              style={{ backgroundColor: `${currentTagData.color}20`, color: currentTagData.color }}
            >
              {currentTagData.name}
            </span>
            <button
              onClick={() => setSelectedTag(null)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              <FiX className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Main Input Area */}
        {!isRecording && (
          <form onSubmit={handleSubmit} className="relative">
            <div className="flex items-end gap-2 bg-gray-100 rounded-xl p-2">
              {/* Attachment Buttons */}
              <div className="flex gap-1">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleFileSelect(e, 'image')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={uploading}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                  title="Ladda upp bild"
                >
                  <FiImage className="w-5 h-5" />
                </button>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,video/*,.pdf"
                  multiple
                  onChange={(e) => handleFileSelect(e, 'file')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                  title="Ladda upp fil"
                >
                  <FiPaperclip className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setIsRecording(true)}
                  disabled={uploading}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                  title="Spela in rost"
                >
                  <FiMic className="w-5 h-5" />
                </button>

                {/* Source Tag Button */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowTagMenu(!showTagMenu)}
                    className={`p-2 rounded-lg transition-colors ${
                      selectedTag
                        ? 'text-police-600 bg-police-100'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200'
                    }`}
                    title="Valj kalltagg"
                  >
                    <FiTag className="w-5 h-5" />
                  </button>
                  {showTagMenu && (
                    <div className="absolute bottom-full left-0 mb-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10">
                      <p className="px-3 py-1 text-xs text-gray-500 font-medium">Valj kalltagg</p>
                      {sourceTags.map((tag) => (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => {
                            setSelectedTag(tag.id);
                            setShowTagMenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
                        >
                          <span
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: tag.color }}
                          />
                          {tag.name}
                        </button>
                      ))}
                      {selectedTag && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTag(null);
                            setShowTagMenu(false);
                          }}
                          className="w-full px-3 py-2 text-sm text-gray-500 hover:bg-gray-50 transition-colors border-t"
                        >
                          Rensa val
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Text Input */}
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Skriv ett meddelande..."
                rows={1}
                className="flex-1 bg-transparent border-none outline-none resize-none text-gray-800 placeholder-gray-500 py-2 px-2 chat-input"
                disabled={sending || uploading}
              />

              {/* Send Button */}
              <button
                type="submit"
                disabled={(!content.trim() && attachments.length === 0) || sending || uploading}
                className="p-2 bg-police-600 text-white rounded-lg hover:bg-police-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiSend className="w-5 h-5" />
              </button>
            </div>
          </form>
        )}

        {/* Helper Text */}
        <p className="text-xs text-gray-400 mt-2 text-center">
          Tryck Enter for att skicka, Shift+Enter for ny rad
        </p>
      </div>
    </div>
  );
}

export default ChatInput;
