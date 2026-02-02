import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCaseStore } from '../store/caseStore';
import { useMessageStore } from '../store/messageStore';
import Sidebar from '../components/Sidebar';
import ChatContainer from '../components/ChatContainer';
import ChatInput from '../components/ChatInput';
import CaseHeader from '../components/CaseHeader';
import WelcomeScreen from '../components/WelcomeScreen';

function ChatPage() {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { currentCase, fetchCase, fetchCases } = useCaseStore();
  const { messages, fetchMessages, clearMessages } = useMessageStore();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  useEffect(() => {
    if (caseId) {
      fetchCase(caseId);
      fetchMessages(caseId);
    } else {
      clearMessages();
    }
  }, [caseId, fetchCase, fetchMessages, clearMessages]);

  const handleCaseSelect = (selectedCaseId) => {
    navigate(`/case/${selectedCaseId}`);
  };

  const handleNewCase = () => {
    navigate('/');
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        onCaseSelect={handleCaseSelect}
        onNewCase={handleNewCase}
        currentCaseId={caseId}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        {currentCase && (
          <CaseHeader
            caseData={currentCase}
            onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            sidebarOpen={sidebarOpen}
          />
        )}

        {/* Chat Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {caseId && currentCase ? (
            <>
              <ChatContainer messages={messages} />
              <ChatInput caseId={caseId} />
            </>
          ) : (
            <WelcomeScreen onCaseCreated={(newCaseId) => navigate(`/case/${newCaseId}`)} />
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatPage;
