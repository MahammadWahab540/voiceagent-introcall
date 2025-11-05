import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useGeminiLive } from '../hooks/useGeminiLive';
import { STAGES } from '../constants';
import { ChatMessage, MessageSender, SessionStatus, AvatarState } from '../types';
import Stepper from './Stepper';
import Avatar from './Avatar';
import MicButton from './MicButton';
import ChatBubble from './ChatBubble';
import Modal from './Modal';
import { HeadphoneIcon } from './Icons';

interface OnboardingProps {
  studentName: string;
  onOnboardingComplete: () => void;
}

const Onboarding: React.FC<OnboardingProps> = ({ studentName, onOnboardingComplete }) => {
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    try {
      const savedHistory = localStorage.getItem(`chatHistory_${studentName}`);
      return savedHistory ? JSON.parse(savedHistory) : [];
    } catch (error) {
      console.error("Failed to parse chat history from localStorage", error);
      return [];
    }
  });
  const [avatarState, setAvatarState] = useState<AvatarState>(AvatarState.Idle);
  const [isModalOpen, setIsModalOpen] = useState(true);
  const [endCallModalInfo, setEndCallModalInfo] = useState<{
    title: string;
    message: string;
    buttonText: string;
    onClose: () => void;
  } | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const [endCallReason, setEndCallReason] = useState<string | null>(null);
  const [isMayaThinking, setIsMayaThinking] = useState(false);
  const thinkingTimeoutRef = useRef<number | null>(null);

  const handleTurnComplete = useCallback((userInput: string, mayaResponse: string) => {
    const newMessages: ChatMessage[] = [];
    if (userInput) {
        newMessages.push({ sender: MessageSender.User, text: userInput });
    }
    if (mayaResponse) {
        newMessages.push({ sender: MessageSender.Maya, text: mayaResponse });
    }
    
    setChatHistory(prev => [...prev, ...newMessages]);

    if (mayaResponse.includes('---END CALL:')) {
      if (mayaResponse.includes('REDIRECT')) {
        setEndCallReason('REDIRECT');
      } else if (mayaResponse.includes('EXPERT_HELP')) {
        setEndCallReason('EXPERT_HELP');
      } else if (mayaResponse.includes('KYC')) {
        setEndCallReason('KYC');
      }
      return;
    }

    if (mayaResponse.includes('---STAGE COMPLETE---') && currentStageIndex < STAGES.length - 1) {
      setCurrentStageIndex(prev => prev + 1);
    }
  }, [currentStageIndex]);

  const { status, startSession, stopSession, userTranscript, mayaTranscript, isSpeaking } = useGeminiLive({
    onTurnComplete: handleTurnComplete,
    studentName,
  });

  useEffect(() => {
    if (endCallReason) {
      stopSession();
      if (endCallReason === 'REDIRECT') {
        setEndCallModalInfo({
          title: "Next Steps",
          message: "Thank you! Our team will contact you shortly to complete the payment process.",
          buttonText: "Back to Home",
          onClose: () => {
            setEndCallModalInfo(null);
            onOnboardingComplete();
          },
        });
      } else if (endCallReason === 'EXPERT_HELP') {
        setEndCallModalInfo({
          title: "Help is on the way!",
          message: "Our expert will contact you shortly to provide detailed assistance.",
          buttonText: "Okay",
          onClose: () => {
            setEndCallModalInfo(null);
            setEndCallReason(null);
          },
        });
      } else if (endCallReason === 'KYC') {
        setEndCallModalInfo({
          title: "Onboarding Complete!",
          message: "You've successfully completed the voice onboarding. You will receive a link for the next steps. Thank you!",
          buttonText: "Finish",
          onClose: () => {
            setEndCallModalInfo(null);
            onOnboardingComplete();
          }
        });
      }
    }
  }, [endCallReason, stopSession, onOnboardingComplete]);


  useEffect(() => {
    if (status === SessionStatus.Connected) {
      if (isSpeaking) {
        setAvatarState(AvatarState.Speaking);
      } else {
        setAvatarState(AvatarState.Listening);
      }
    } else if (status === SessionStatus.Connecting) {
        setAvatarState(AvatarState.Thinking);
    }
    else {
      setAvatarState(AvatarState.Idle);
    }
  }, [status, isSpeaking]);
  
  useEffect(() => {
    try {
      localStorage.setItem(`chatHistory_${studentName}`, JSON.stringify(chatHistory));
    } catch (error) {
      console.error("Failed to save chat history to localStorage", error);
    }
  }, [chatHistory, studentName]);

  useEffect(() => {
      chatContainerRef.current?.scrollTo({
          top: chatContainerRef.current.scrollHeight,
          behavior: 'smooth'
      });
  }, [chatHistory, userTranscript, mayaTranscript, isMayaThinking]);

  useEffect(() => {
    if (thinkingTimeoutRef.current) {
      clearTimeout(thinkingTimeoutRef.current);
    }

    const userHasSpoken = userTranscript.trim().length > 0;
    const mayaHasNotReplied = mayaTranscript.trim().length === 0 && !isSpeaking;

    if (status === SessionStatus.Connected && userHasSpoken && mayaHasNotReplied) {
      thinkingTimeoutRef.current = window.setTimeout(() => {
        if (mayaTranscript.trim().length === 0 && !isSpeaking) {
          setIsMayaThinking(true);
        }
      }, 1200);
    } else {
      setIsMayaThinking(false);
    }

    return () => {
      if (thinkingTimeoutRef.current) {
        clearTimeout(thinkingTimeoutRef.current);
      }
    };
  }, [userTranscript, mayaTranscript, isSpeaking, status]);

  const displayedChat = status === SessionStatus.Connected ? (
    <>
        {chatHistory.map((msg, index) => <ChatBubble key={index} message={msg} />)}
        {userTranscript && <ChatBubble message={{sender: MessageSender.User, text: userTranscript}} />}
        {mayaTranscript && <ChatBubble message={{sender: MessageSender.Maya, text: mayaTranscript}} />}
        {isMayaThinking && <ChatBubble message={{ sender: MessageSender.Maya, text: '' }} isTyping={true} />}
    </>
  ) : (
    chatHistory.map((msg, index) => <ChatBubble key={index} message={msg} />)
  );

  return (
    <div className="flex flex-col h-screen w-full bg-gray-900 overflow-hidden">
      <header className="bg-gray-800/50 backdrop-blur-sm border-b border-gray-700">
        <Stepper stages={STAGES} currentStageIndex={currentStageIndex} />
      </header>

      <main className="flex-1 flex flex-col items-center justify-between p-4 overflow-hidden">
        <div className="w-full max-w-4xl h-1/2 flex flex-col items-center justify-center">
            <Avatar state={avatarState} />
        </div>

        <div ref={chatContainerRef} className="w-full max-w-4xl flex-1 overflow-y-auto p-4 bg-black/20 rounded-lg scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800">
            {chatHistory.length === 0 && status === SessionStatus.Disconnected && !isMayaThinking &&(
                <div className="flex flex-col items-center justify-center h-full text-gray-500 text-center">
                    <h3 className="text-xl font-medium">Ready to start?</h3>
                    <p>Click the microphone button below to begin your onboarding with Maya.</p>
                </div>
            )}
            {displayedChat}
        </div>
      </main>

      <footer className="flex items-center justify-center p-4 bg-gray-900/80 backdrop-blur-sm">
        <MicButton status={status} onStart={startSession} onStop={stopSession} />
      </footer>
      
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Quick Tip">
        <div className="flex flex-col items-center gap-4">
            <HeadphoneIcon className="w-16 h-16 text-blue-400"/>
            <p>For the best experience, please use earphones or headphones.</p>
        </div>
      </Modal>

      {endCallModalInfo && (
        <Modal
          isOpen={!!endCallModalInfo}
          onClose={endCallModalInfo.onClose}
          title={endCallModalInfo.title}
          buttonText={endCallModalInfo.buttonText}
        >
          <p>{endCallModalInfo.message}</p>
        </Modal>
      )}

      <style>{`
        .scrollbar-thin {
          scrollbar-width: thin;
          scrollbar-color: #4B5563 #1F2937;
        }
        .scrollbar-thin::-webkit-scrollbar {
          width: 8px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: #1F2937;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background-color: #4B5563;
          border-radius: 20px;
          border: 3px solid #1F2937;
        }
      `}</style>
    </div>
  );
};

export default Onboarding;